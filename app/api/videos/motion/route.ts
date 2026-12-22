import { currentAccount } from "@/lib/session";
import { maxMovementBytes } from "@/lib/references";
import { movementUploadSchema } from "@/lib/video/input";
import { validOrigin, videoError, videoResponse } from "@/lib/video/service";
import { startMovementUpload, storageEnabled } from "@/lib/video/storage";

export async function POST(request: Request) {
  const account = await currentAccount();
  if (!account) return videoError("Sign in to continue.", 401);
  if (!validOrigin(request)) return videoError("Invalid origin.", 403);
  if (!account.subscription?.active || account.creditBalance <= 0)
    return videoError(
      "An active subscription with credits is required for Motion Transfer.",
      402,
    );
  if (!storageEnabled || !process.env.TRIGGER_SECRET_KEY)
    return videoError(
      "Motion Transfer needs private storage and a render worker. Your draft is saved.",
      503,
    );

  // Only local development can relay the file when the bucket blocks localhost.
  const local = process.env.NODE_ENV === "development";
  const limit = local ? maxMovementBytes + 4096 : 4096;
  if (Number(request.headers.get("content-length")) > limit)
    return videoError("Upload request too large.", 413);
  const form = await request.formData().catch(() => null);
  if (!form) return videoError("Invalid movement upload.", 400);
  const file = form.get("file");
  if (file !== null && (!local || !(file instanceof File)))
    return videoError("Direct upload required.", 400);
  const parsed = movementUploadSchema.safeParse(
    file ? { type: file.type, size: file.size } : Object.fromEntries(form),
  );
  if (!parsed.success)
    return videoError("Choose an MP4 or MOV video up to 100 MB.", 400);
  const { type, size } = parsed.data;
  try {
    return videoResponse(
      await startMovementUpload(account.id, type, size, file ?? undefined),
    );
  } catch {
    return videoError(
      "Could not prepare the movement upload. Your draft is saved.",
      503,
    );
  }
}
