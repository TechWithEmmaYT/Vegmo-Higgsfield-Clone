import "server-only";
import sharp from "sharp";
import type { VideoModel } from "./models";
import { and, eq, inArray } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { videos } from "@/db/videos";
export function videoResponse(data: unknown, status = 200) {
  return Response.json(data, {
    status,
    headers: { "Cache-Control": "private, no-store" },
  });
}
export function videoError(message: string, status: number) {
  return videoResponse({ message }, status);
}
export function validOrigin(request: Request) {
  const origin = request.headers.get("origin");
  return !origin || origin === new URL(process.env.BETTER_AUTH_URL!).origin;
}

export const videoFields = {
  id: videos.id,
  status: videos.status,
  errorMessage: videos.errorMessage,
  model: videos.model,
  settings: videos.settings,
  references: videos.references,
};

export async function ownedVideo(userId: string, id: string) {
  if (!z.uuid().safeParse(id).success) return;
  const [row] = await db
    .select()
    .from(videos)
    .where(
      and(
        eq(videos.userId, userId),
        eq(videos.id, id),
        inArray(videos.status, ["ready", "failed"]),
      ),
    );
  return row;
}

export async function prepareFrame(
  file: File,
  model: VideoModel,
  product = false,
) {
  const image = sharp(await file.arrayBuffer(), {
    limitInputPixels: 36000000,
    failOn: "warning",
  });
  const { format, width, height, pages } = await image.metadata();
  if (
    !["jpeg", "webp", "png"].includes(format) ||
    file.type !== "image/" + format ||
    (pages ?? 1) > 1
  )
    throw new Error("Invalid still image.");
  if (
    model === "Seedance 2.5" &&
    (Math.min(width, height) < 300 ||
      Math.max(width, height) > 6000 ||
      width / height < 0.4 ||
      width / height > 2.5)
  )
    throw new Error("Invalid dimensions.");
  if (product) image.flatten({ background: "white" });
  return image
    .rotate()
    .resize({
      width: 2048,
      height: 2048,
      fit: "inside",
      withoutEnlargement: true,
    })
    .jpeg({ quality: 92 })
    .toBuffer();
}
