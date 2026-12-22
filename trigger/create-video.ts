import { AbortTaskRunError, metadata, task } from "@trigger.dev/sdk";
import { activeVideoStates, settleVideo } from "@/lib/credits";
import { creditReservations } from "@/db/credits";
import { and, eq, exists, inArray, sql } from "drizzle-orm";
import { db } from "@/db";
import { videos, type VideoRow } from "@/db/videos";
import type { VideoSettings } from "@/types/video";
import {
  prepareDirection,
  generateClip,
  generationError,
} from "@/lib/video/gateway";
import { cleanupFrames, saveVideo, storageEnabled } from "@/lib/video/storage";

function activeRun(id: string, runId: string) {
  return and(
    eq(videos.id, id),
    sql`${videos.operation}->>'runId' = ${runId}`,
    inArray(videos.status, activeVideoStates),
  );
}

async function claimVideo(videoId: string, runId: string) {
  // Only the first worker may start a render. Retries need a saved operation.
  const [claimed] = await db
    .update(videos)
    .set({ status: "preparing", operation: { runId } })
    .where(
      and(
        eq(videos.id, videoId),
        eq(videos.status, "queued"),
        exists(
          db
            .select({ id: creditReservations.videoId })
            .from(creditReservations)
            .where(
              and(
                eq(creditReservations.videoId, videoId),
                eq(creditReservations.state, "held"),
              ),
            ),
        ),
      ),
    )
    .returning();
  if (claimed) return claimed;

  const [existing] = await db
    .select()
    .from(videos)
    .where(activeRun(videoId, runId));
  if (existing?.operation?.gateway == null)
    throw new AbortTaskRunError("No resumable render found.");
  return existing;
}

type RenderUpdate =
  | { status: "rendering"; operation: VideoRow["operation"] }
  | { status: "saving" }
  | { status: "ready"; output: string };

async function updateRender(
  videoId: string,
  runId: string,
  update: RenderUpdate,
) {
  await db.transaction(async (tx) => {
    const changed = await tx
      .update(videos)
      .set(update)
      .where(activeRun(videoId, runId))
      .returning({ id: videos.id });
    if (!changed.length)
      throw new AbortTaskRunError("Video request no longer active.");
    if (update.status === "ready") await settleVideo(tx, videoId, "captured");
  });
  metadata.set("stage", update.status);
}

async function failVideo(id: string, runId: string, errorMessage: string) {
  const clip = await db.transaction(async (tx) => {
    const [failed] = await tx
      .update(videos)
      .set({ status: "failed", errorMessage })
      .where(activeRun(id, runId))
      .returning();
    if (failed) await settleVideo(tx, id, "released");
    return failed;
  });
  if (clip) await cleanupFrames(clip);
}

const preparationStages = {
  "cinema-studio": "directing",
  "ads-studio": "planning-ad",
  "motion-transfer": "analyzing-motion",
} as const;

function videoTask<T extends VideoSettings["studio"]>(studio: T) {
  return task({
    id: studio,
    retry: { maxAttempts: 3 },
    run: async ({ videoId }: { videoId: string }, { ctx, signal }) => {
      if (!process.env.DATABASE_URL)
        throw new AbortTaskRunError("DATABASE_URL is required on the worker.");

      const runId = ctx.run.id;
      metadata.set("stage", "preparing");

      const clip = await claimVideo(videoId, runId);
      const { settings } = clip;
      if ((settings.studio ?? "create-video") !== studio)
        throw new AbortTaskRunError(
          "This request belongs to a different studio.",
        );

      let started = clip.operation?.gateway != null;
      let stage: "directing" | "rendering" | "saving" = "rendering";

      try {
        if (
          !storageEnabled ||
          (!process.env.AI_GATEWAY_API_KEY && !process.env.VERCEL_OIDC_TOKEN)
        )
          throw new AbortTaskRunError(
            "Video generation needs AI Gateway and R2 credentials on the worker.",
          );
        let direction = { prompt: settings.prompt };
        if (started) {
          metadata.set("stage", "checking");
        } else if (settings.studio !== "create-video" && settings.studio) {
          stage = "directing";
          metadata.set("stage", preparationStages[settings.studio]);
          direction = await prepareDirection(clip, signal);
          stage = "rendering";
        }

        const bytes = await generateClip(clip, {
          ...direction,
          signal,
          onStarted: async (gateway) => {
            await updateRender(videoId, runId, {
              status: "rendering",
              operation: { runId, gateway },
            });
            started = true;
          },
        });

        stage = "saving";
        await updateRender(videoId, runId, { status: stage });
        const output = await saveVideo(videoId, bytes);
        await updateRender(videoId, runId, { status: "ready", output });
        await cleanupFrames(clip);
        return { videoId };
      } catch (error) {
        const message =
          error instanceof AbortTaskRunError
            ? error.message
            : generationError(error, clip, stage);
        metadata.set("message", message);
        if (!started || error instanceof AbortTaskRunError)
          throw new AbortTaskRunError(message);
        throw new Error(message);
      }
    },

    onFailure: async ({ payload, ctx }) => {
      if (!process.env.DATABASE_URL) return;
      const message = metadata.current()?.message;
      await failVideo(
        payload.videoId,
        ctx.run.id,
        typeof message === "string" ? message : "Video generation failed.",
      );
    },
    onCancel: async ({ payload, ctx }) => {
      await failVideo(
        payload.videoId,
        ctx.run.id,
        "Video generation was cancelled.",
      );
    },
  });
}

export const createVideo = videoTask("create-video");
export const cinemaStudio = videoTask("cinema-studio");
export const adsStudio = videoTask("ads-studio");
export const motionTransfer = videoTask("motion-transfer");
export type VideoTask =
  | typeof createVideo
  | typeof cinemaStudio
  | typeof adsStudio
  | typeof motionTransfer;
