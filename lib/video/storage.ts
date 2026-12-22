import {
  S3Client,
  CopyObjectCommand,
  HeadObjectCommand,
  GetObjectCommand,
  PutObjectCommand,
  DeleteObjectCommand,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { eq } from "drizzle-orm";
import { maxMovementBytes, movementTypes } from "@/lib/references";
import type { Video } from "@/types/video";
import { db } from "@/db";
import { videos, type VideoRow } from "@/db/videos";

const {
  R2_ACCOUNT_ID,
  R2_ACCESS_KEY_ID,
  R2_SECRET_ACCESS_KEY,
  R2_BUCKET: Bucket,
} = process.env;
const storage =
  R2_ACCOUNT_ID && R2_ACCESS_KEY_ID && R2_SECRET_ACCESS_KEY && Bucket
    ? new S3Client({
        region: "auto",
        endpoint: "https://" + R2_ACCOUNT_ID + ".r2.cloudflarestorage.com",
        credentials: {
          accessKeyId: R2_ACCESS_KEY_ID,
          secretAccessKey: R2_SECRET_ACCESS_KEY,
        },
        requestChecksumCalculation: "WHEN_REQUIRED",
      })
    : null;
export const storageEnabled = !!storage;

export async function signedMediaUrl(Key: string) {
  if (!storage) throw new Error("Private media storage is unavailable.");
  return getSignedUrl(storage, new GetObjectCommand({ Bucket, Key }), {
    expiresIn: 3600,
  });
}

function uploadKey(userId: string, movementId: string) {
  return `uploads/motion/${encodeURIComponent(userId)}/${movementId}`;
}

function movementKey(id: string) {
  return `frames/${id}/movement`;
}

export async function startMovementUpload(
  userId: string,
  type: string,
  size: number,
  localFile?: File,
) {
  if (!storage) throw new Error("Private media storage is unavailable.");
  const movementId = crypto.randomUUID();
  const command = new PutObjectCommand({
    Bucket,
    Key: uploadKey(userId, movementId),
    ContentType: type,
    ContentLength: size,
    Body: localFile ? new Uint8Array(await localFile.arrayBuffer()) : undefined,
  });
  if (localFile) {
    await storage.send(command);
    return { movementId };
  }
  const url = await getSignedUrl(storage, command, {
    expiresIn: 600,
    signableHeaders: new Set(["content-type"]),
  });
  return { movementId, url };
}

// Freeze the authenticated user's upload under a private, server-only key.
// A still-valid upload URL must never be able to replace a submitted reference.
export async function attachMovement(
  userId: string,
  movementId: string,
  id: string,
) {
  if (!storage) throw new Error("Private media storage is unavailable.");
  const Key = uploadKey(userId, movementId);
  const source = await storage
    .send(new HeadObjectCommand({ Bucket, Key }))
    .catch((error) => {
      if (error.name === "NotFound") return null;
      throw error;
    });
  if (
    !source?.ETag ||
    !source.ContentLength ||
    source.ContentLength > maxMovementBytes ||
    !movementTypes.some((type) => type === source.ContentType)
  )
    return false;
  await storage.send(
    new CopyObjectCommand({
      Bucket,
      Key: movementKey(id),
      CopySource: `${Bucket}/${encodeURIComponent(Key)}`,
      CopySourceIfMatch: source.ETag,
    }),
  );
  await storage
    .send(new DeleteObjectCommand({ Bucket, Key }))
    .catch(() => console.warn("Movement upload cleanup failed", id));
  return true;
}

export async function readMovement(id: string) {
  if (!storage) throw new Error("Private media storage is unavailable.");
  const Key = movementKey(id);
  const { Body, ContentLength, ContentType } = await storage.send(
    new GetObjectCommand({ Bucket, Key }),
  );
  const mediaType = movementTypes.find((type) => type === ContentType);
  if (
    !Body ||
    !ContentLength ||
    ContentLength > maxMovementBytes ||
    !mediaType
  ) {
    if (Body && "destroy" in Body) Body.destroy();
    throw new Error("Invalid movement upload.");
  }
  return {
    bytes: await Body.transformToByteArray(),
    mediaType,
    url: await signedMediaUrl(Key),
  };
}

function frameKey(id: string, index: number) {
  return `frames/${id}/${index}.jpg`;
}

export async function readFrame(clip: Video, index: number) {
  if (!storage) throw new Error("Private media storage is unavailable.");
  const Key = frameKey(clip.id, index);
  if (clip.model === "Seedance 2.5") return signedMediaUrl(Key);
  const { Body } = await storage.send(new GetObjectCommand({ Bucket, Key }));
  if (!Body) throw new Error("Missing video frame.");
  return Body.transformToByteArray();
}

export async function uploadFrame(id: string, index: number, image: Buffer) {
  if (!storage) throw new Error("Private media storage is unavailable.");
  const Key = frameKey(id, index);
  await storage.send(
    new PutObjectCommand({
      Bucket,
      Key,
      Body: image,
      ContentType: "image/jpeg",
    }),
  );
}

export async function saveVideo(id: string, bytes: Uint8Array) {
  if (!storage) throw new Error("Private media storage is unavailable.");
  const output = "videos/" + id + ".mp4";
  await storage.send(
    new PutObjectCommand({
      Bucket,
      Key: output,
      Body: bytes,
      ContentType: "video/mp4",
    }),
  );
  return output;
}

export async function cleanupFrames(clip: Video) {
  await removeFrames(clip).catch(() =>
    console.warn("Frame cleanup failed", clip.id),
  );
}

async function removeFrames(row: Video) {
  if (!storage) return;
  for (const [index, role] of row.references.entries()) {
    await storage.send(
      new DeleteObjectCommand({
        Bucket,
        Key:
          role === "Movement video"
            ? movementKey(row.id)
            : frameKey(row.id, index),
      }),
    );
  }
}

export async function removeMedia(row: VideoRow) {
  await removeFrames(row);
  if (row.output?.startsWith("videos/")) {
    if (!storage) throw new Error("Private media storage is unavailable.");
    await storage.send(new DeleteObjectCommand({ Bucket, Key: row.output }));
  }
}

export async function removeAccountMedia(userId: string) {
  // Remove private objects before the user deletion cascades to video rows.
  const rows = await db.select().from(videos).where(eq(videos.userId, userId));
  for (const row of rows) await removeMedia(row);
}
