import { currentUser } from "@/lib/session";
import { signedMediaUrl } from "@/lib/video/storage";
import { ownedVideo, videoError } from "@/lib/video/service";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const account = await currentUser();
  if (!account) return videoError("Sign in to continue.", 401);
  const row = await ownedVideo(account.id, (await params).id);
  if (!row?.output) return videoError("Video not found.", 404);

  const headers = new Headers({
    "Content-Type": "video/mp4",
    "Cache-Control": "private, no-store",
  });
  if (new URL(request.url).searchParams.has("download"))
    headers.set("Content-Disposition", 'attachment; filename="vegmo.mp4"');

  const url = row.output.startsWith("videos/")
    ? await signedMediaUrl(row.output)
    : row.output;
  const range = request.headers.get("range");
  const response = await fetch(url, {
    headers: range ? { range } : undefined,
    cache: "no-store",
    signal: request.signal,
  });
  if (!response.ok) return videoError("Video no longer available.", 410);
  for (const name of ["content-length", "content-range", "accept-ranges"]) {
    const value = response.headers.get(name);
    if (value) headers.set(name, value);
  }
  return new Response(response.body, { status: response.status, headers });
}
