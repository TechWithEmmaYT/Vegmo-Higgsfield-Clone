import { productRoles } from "./video/ads";
import type { Studio, Draft } from "./vegmo";

export const motionModes = ["motion-transfer", "character-swap"] as const;
export type MotionMode = (typeof motionModes)[number];

export const movementTypes = ["video/mp4", "video/quicktime"] as const;
export const maxMovementBytes = 100 * 1024 * 1024;

export const roles = {
  "create-video": ["First frame", "Last frame"],
  "motion-transfer": ["Subject photo", "Movement video"],
  "ads-studio": productRoles,
  "cinema-studio": [],
} as const;
export type Role = (typeof roles)[Studio][number];
export type References = Partial<Record<Role, File>>;
export type Editor = {
  studio: Studio;
  draft: Draft;
  edit: (change: Partial<Draft>) => void;
};
export type Attachments = {
  files: References;
  attach: (role: Role, file?: File, duration?: number) => void;
};

export function referenceLabel(role: Role, mode?: MotionMode) {
  if (mode === "character-swap") {
    if (role === "Subject photo") return "New character";
    if (role === "Movement video") return "Original video";
  }
  return role;
}

export function missingMotionReferences(mode?: MotionMode) {
  return mode === "character-swap"
    ? "Add a new character photo and the original video."
    : "Add a subject photo and a movement video.";
}

export function validate(studio: Studio, draft: Draft, files: References) {
  if (files["Last frame"] && !files["First frame"])
    return "Add a first frame to use the last frame.";
  if (studio === "motion-transfer")
    return files["Subject photo"] && files["Movement video"]
      ? ""
      : missingMotionReferences(draft.motionMode);
  if (
    studio === "ads-studio" &&
    (!productRoles.some((role) => files[role]) || !draft.product.trim())
  )
    return "Add a product photo and description.";
  if (studio !== "ads-studio" && !draft.prompt.trim() && !files["First frame"])
    return "Describe the video you want to create.";
  return "";
}

export async function inspectFile(file: File, motion: boolean) {
  if (!file.size || file.size > (motion ? maxMovementBytes : 10 * 1024 * 1024))
    throw new Error(
      motion ? "Choose a video up to 100 MB." : "Choose an image up to 10 MB.",
    );
  if (!motion) {
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type))
      throw new Error("Choose a JPEG, PNG or WebP image.");
    const bitmap = await createImageBitmap(file).catch(() => null);
    if (!bitmap) throw new Error("This image could not be opened.");
    bitmap.close();
    return;
  }
  if (!movementTypes.some((type) => type === file.type))
    throw new Error("Choose an MP4 or MOV video.");
  const video = document.createElement("video");
  video.preload = "metadata";
  const url = URL.createObjectURL(file);
  try {
    await new Promise<void>((resolve, reject) => {
      video.onloadedmetadata = () => resolve();
      video.onerror = () =>
        reject(new Error("Choose a video your browser can play."));
      video.src = url;
    });
    if (!video.videoWidth || !(video.duration >= 2 && video.duration <= 10))
      throw new Error("Choose a movement video between 2 and 10 seconds.");
    return video.duration;
  } finally {
    URL.revokeObjectURL(url);
  }
}

// Leave room for multipart headers when uploading multiple images.
// Drafts keep the original files.
export async function frameForUpload(
  file: File,
  limit = 2 * 1024 * 1024,
  product = false,
) {
  if (file.size <= limit) return file;
  const image = await createImageBitmap(file);
  try {
    const scale = Math.min(1, 1920 / Math.max(image.width, image.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(image.width * scale);
    canvas.height = Math.round(image.height * scale);
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Could not prepare this frame.");
    if (product) {
      context.fillStyle = "white";
      context.fillRect(0, 0, canvas.width, canvas.height);
    }
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    for (const quality of [0.92, 0.8, 0.65]) {
      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob(resolve, "image/jpeg", quality),
      );
      if (blob && blob.size <= limit)
        return new File([blob], "frame.jpg", { type: blob.type });
    }
    throw new Error("Choose a smaller frame image.");
  } finally {
    image.close();
  }
}
