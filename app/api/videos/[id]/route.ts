import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { videos } from "@/db/videos";
import { currentUser } from "@/lib/session";
import { removeMedia } from "@/lib/video/storage";
import {
  ownedVideo,
  validOrigin,
  videoError,
  videoResponse,
} from "@/lib/video/service";

type Context = { params: Promise<{ id: string }> };

export async function DELETE(request: Request, { params }: Context) {
  const account = await currentUser();
  if (!account) return videoError("Sign in to continue.", 401);
  if (!validOrigin(request)) return videoError("Invalid origin.", 403);
  const row = await ownedVideo(account.id, (await params).id);
  if (!row) return videoError("Video not found.", 404);
  await removeMedia(row);
  await db
    .delete(videos)
    .where(and(eq(videos.id, row.id), eq(videos.userId, account.id)));
  return videoResponse({ id: row.id });
}
