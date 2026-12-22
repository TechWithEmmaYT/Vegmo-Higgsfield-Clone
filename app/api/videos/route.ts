import { auth, tasks } from "@trigger.dev/sdk";
import type { VideoTask } from "@/trigger/create-video";
import { and, desc, eq, isNotNull, or, sql } from "drizzle-orm";
import { db } from "@/db";
import { videos } from "@/db/videos";
import { CreditError, reserveVideo, settleVideo } from "@/lib/credits";
import { currentUser, currentAccount } from "@/lib/session";
import { productRoles } from "@/lib/video/ads";
import { videoInputSchema } from "@/lib/video/input";
import { quote } from "@/lib/video/models";
import {
  attachMovement,
  cleanupFrames,
  storageEnabled,
  uploadFrame,
} from "@/lib/video/storage";
import {
  prepareFrame,
  videoFields,
  validOrigin,
  videoError,
  videoResponse,
} from "@/lib/video/service";
import type { Video } from "@/types/video";

export async function GET() {
  const account = await currentUser();
  if (!account) return videoError("Sign in to continue.", 401);
  const rows = await db
    .select({
      ...videoFields,
      runId: sql<string | null>`${videos.operation}->>'runId'`,
    })
    .from(videos)
    .where(
      and(
        eq(videos.userId, account.id),
        or(
          isNotNull(videos.output),
          sql`${videos.operation}->>'runId' is not null`,
        ),
      ),
    )
    .orderBy(desc(videos.createdAt));
  const creations = await Promise.all(
    rows.map(async ({ runId, ...video }) => {
      if (
        !runId ||
        video.status === "ready" ||
        video.status === "failed" ||
        !process.env.TRIGGER_SECRET_KEY
      )
        return video;
      const publicAccessToken = await auth
        .createPublicToken({
          scopes: { read: { runs: [runId] } },
          expirationTime: "1h",
        })
        .catch(() => undefined);
      return {
        ...video,
        run: publicAccessToken
          ? { id: video.id, runId, publicAccessToken }
          : undefined,
      };
    }),
  );
  return videoResponse(creations);
}

export async function POST(request: Request) {
  const account = await currentAccount();
  if (!account) return videoError("Sign in to continue.", 401);
  if (!validOrigin(request)) return videoError("Invalid origin.", 403);
  if (!account.subscription?.active)
    return videoError(
      "An active subscription is required to generate videos.",
      402,
    );
  if (Number(request.headers.get("content-length")) > 21 * 1024 * 1024)
    return videoError("Choose smaller frame images.", 413);
  const form = await request.formData().catch(() => null);
  if (!form)
    return videoError("Expected video settings and optional frames.", 400);
  const parsed = videoInputSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return videoError(parsed.error.issues[0].message, 400);
  const {
    requestId,
    quotedCredits,
    subjectPhoto,
    movementId,
    firstFrame,
    lastFrame,
    "Product 1": product1,
    "Product 2": product2,
    "Product 3": product3,
    ...settings
  } = parsed.data;
  if (settings.motionMode === "character-swap") settings.ratio = "adaptive";
  const { resolved: model, cost } = quote(
    settings.studio,
    settings,
    !!lastFrame,
  );
  if (cost !== quotedCredits)
    return videoError(
      "The render price changed. Review the cost and try again.",
      409,
    );
  if (account.creditBalance < cost)
    return videoError(
      "You need " +
        (cost - account.creditBalance) +
        " more credits for this video.",
      402,
    );
  if (!process.env.TRIGGER_SECRET_KEY)
    return videoError(
      "Video generation needs a Trigger.dev secret key. Your draft is saved.",
      503,
    );
  if (!storageEnabled)
    return videoError(
      "Video generation needs private R2 storage. Your draft is saved.",
      503,
    );

  const references: Video["references"] = [];
  const frames: Buffer[] = [];
  try {
    for (const [index, photo] of [product1, product2, product3].entries()) {
      if (!photo) continue;
      frames.push(await prepareFrame(photo, model, true));
      references.push(productRoles[index]);
    }
    if (subjectPhoto) {
      frames.push(await prepareFrame(subjectPhoto, model));
      references.push("Subject photo", "Movement video");
    }
    if (firstFrame) {
      frames.push(await prepareFrame(firstFrame, model));
      references.push("First frame");
    }
    if (lastFrame) {
      frames.push(await prepareFrame(lastFrame, model));
      references.push("Last frame");
    }
  } catch {
    return videoError(
      "Invalid frame. Use a still JPEG, PNG or WebP image. Seedance requires 300–6,000 pixels per side and a ratio between 2:5 and 5:2.",
      400,
    );
  }

  const id = crypto.randomUUID();
  const clip = { id, model, settings, references };
  try {
    for (const [index, frame] of frames.entries())
      await uploadFrame(id, index, frame);
    if (movementId && !(await attachMovement(account.id, movementId, id))) {
      await cleanupFrames(clip);
      return videoError(
        "The movement upload is missing or invalid. Upload the video again.",
        400,
      );
    }
    const videoId = await reserveVideo(
      { ...clip, userId: account.id, requestId },
      quotedCredits,
    );
    if (videoId !== id) {
      await cleanupFrames(clip);
      const [existing] = await db
        .select({ operation: videos.operation })
        .from(videos)
        .where(and(eq(videos.userId, account.id), eq(videos.id, videoId)));
      const runId = existing?.operation?.runId;
      if (!runId)
        return videoError(
          "This request was already submitted. Check My Creations.",
          409,
        );
      const publicAccessToken = await auth.createPublicToken({
        scopes: { read: { runs: [runId] } },
        expirationTime: "1h",
      });
      return videoResponse({ id: videoId, runId, publicAccessToken }, 202);
    }
  } catch (error) {
    await cleanupFrames(clip);
    if (error instanceof CreditError)
      return videoError(error.message, error.status);
    return videoError(
      "Could not save the video request. Your draft is saved.",
      503,
    );
  }

  try {
    const handle = await tasks.trigger<VideoTask>(
      settings.studio,
      { videoId: id },
      { idempotencyKey: id },
    );
    // A fast worker may already have claimed the row and saved the Gateway operation.
    await db
      .update(videos)
      .set({ operation: { runId: handle.id } })
      .where(and(eq(videos.id, id), eq(videos.status, "queued")))
      .catch(() => console.warn("Worker will record the run ID", id));
    return videoResponse(
      { id, runId: handle.id, publicAccessToken: handle.publicAccessToken },
      202,
    );
  } catch {
    // Only discard inputs if no worker has claimed this request.
    const unclaimed = await db.transaction(async (tx) => {
      const [queued] = await tx
        .update(videos)
        .set({
          status: "failed",
          errorMessage: "Could not start video generation.",
        })
        .where(and(eq(videos.id, id), eq(videos.status, "queued")))
        .returning({ id: videos.id });
      if (queued) await settleVideo(tx, id, "released");
      return queued;
    });
    if (unclaimed) await cleanupFrames(clip);
    return videoError(
      unclaimed
        ? "Could not start video generation. Credits returned. Your draft is saved."
        : "This render has already started. Check My Creations for progress.",
      503,
    );
  }
}
