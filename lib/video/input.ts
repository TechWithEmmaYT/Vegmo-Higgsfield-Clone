import { z } from "zod";
import {
  maxMovementBytes,
  missingMotionReferences,
  motionModes,
  movementTypes,
} from "../references";
import {
  adStyles,
  adTemplates,
  isCreatorAd,
  productRoles,
  voiceStyles,
  type AdTemplate,
} from "./ads";
import { models, selectVideoModel } from "./models";

export const shotSchema = z.strictObject({
  Camera: z.enum(["ARRI Alexa", "RED V-Raptor", "Sony Venice"]),
  Lens: z.enum(["Anamorphic", "Spherical", "Vintage"]),
  "Focal length": z.enum(["14mm", "24mm", "35mm", "50mm", "85mm"]),
  Aperture: z.enum([
    "f/1.4",
    "f/2",
    "f/2.8",
    "f/4",
    "f/5.6",
    "f/8",
    "f/11",
    "f/16",
  ]),
  Movement: z.enum(["Dolly", "Orbit", "Handheld", "Tracking", "Crane"]),
  Lighting: z.enum(["Golden hour", "Neon", "Softbox", "Dramatic"]),
  "Film look": z.enum(["Cinematic", "Documentary", "Vintage", "Commercial"]),
});

const adSchema = z.strictObject({
  template: z.enum(Object.keys(adTemplates) as AdTemplate[]).optional(),
  product: z.string().trim().min(1, "Describe the product.").max(500),
  audience: z.string().trim().max(200),
  style: z.enum(adStyles),
  creator: z
    .strictObject({
      appearance: z.string().trim().max(240),
      voice: z.enum(voiceStyles).optional(),
      language: z.string().trim().max(60).optional(),
      script: z.string().trim().max(400).optional(),
    })
    .optional(),
});
const settingsInput = z.string().transform((value, ctx) => {
  try {
    return JSON.parse(value) as unknown;
  } catch {
    ctx.addIssue({ code: "custom", message: "Invalid studio settings." });
    return z.NEVER;
  }
});

export const movementUploadSchema = z.strictObject({
  type: z.enum(movementTypes),
  size: z.coerce.number().int().positive().max(maxMovementBytes),
});

export const videoSettingsSchema = z.object({
  studio: z
    .enum(["create-video", "cinema-studio", "ads-studio", "motion-transfer"])
    .default("create-video"),
  motionMode: z.enum(motionModes).optional(),
  shot: settingsInput.pipe(shotSchema).optional(),
  ad: settingsInput.pipe(adSchema).optional(),
  prompt: z
    .string()
    .trim()
    .max(2000, "Keep your prompt within 2,000 characters.")
    .default(""),
  model: z.enum(models),
  ratio: z.enum(["16:9", "9:16", "1:1", "adaptive"]),
  seconds: z.coerce.number().min(4).max(10),
  quality: z.enum(["720p", "1080p"]),
  audio: z.enum(["true", "false"]).transform((value) => value === "true"),
});

const frame = z
  .file()
  .min(1)
  .max(10 * 1024 * 1024)
  .mime(["image/jpeg", "image/png", "image/webp"])
  .optional();

export const videoInputSchema = videoSettingsSchema
  .extend({
    requestId: z.uuid(),
    quotedCredits: z.coerce.number().int().positive(),
    "Product 1": frame,
    "Product 2": frame,
    "Product 3": frame,
    subjectPhoto: frame,
    movementId: z.uuid().optional(),
    firstFrame: frame,
    lastFrame: frame,
  })
  .strict()
  .superRefine((input, ctx) => {
    const { firstFrame, lastFrame, prompt, studio, shot } = input;
    const { blocked, reason } = selectVideoModel(input, !!lastFrame, studio);
    const { ad, subjectPhoto, movementId } = input;
    const invalid = (message: string) =>
      ctx.addIssue({ code: "custom", message });
    if (blocked) invalid(reason);
    if (input.motionMode !== "character-swap") {
      if (input.ratio === "adaptive") invalid("Choose a fixed aspect ratio.");
      if (![4, 6, 8, 10].includes(input.seconds))
        invalid("Choose 4, 6, 8 or 10 seconds.");
    }
    const hasProducts = productRoles.some((role) => input[role]);
    if (studio === "motion-transfer") {
      if (!subjectPhoto || !movementId)
        invalid(missingMotionReferences(input.motionMode));
      if (shot || ad || hasProducts || firstFrame || lastFrame)
        invalid(
          "Motion Transfer accepts only a subject photo and a movement video.",
        );
      return;
    }
    if (subjectPhoto || movementId || input.motionMode)
      invalid("Subject and movement references require Motion Transfer.");
    if (studio === "ads-studio") {
      if (!hasProducts || !ad) invalid("Add a product photo and description.");
      if (shot || firstFrame || lastFrame)
        invalid("Ads Studio accepts product references only.");
      if (ad?.template && isCreatorAd(ad.template) !== !!ad.creator)
        invalid("Choose matching creator settings.");
      if (
        !input.audio &&
        (ad?.creator?.script || ad?.creator?.voice || ad?.creator?.language)
      )
        invalid("Enable synchronized audio for speech.");
      return;
    }
    if (ad || hasProducts) invalid("Product references require Ads Studio.");
    if (studio === "cinema-studio") {
      if (!shot) invalid("Choose your shot settings.");
      if (!prompt) invalid("Describe your scene.");
      if (firstFrame || lastFrame)
        invalid("Cinema Studio does not accept frame uploads.");
      return;
    }
    if (shot) invalid("Shot settings require Cinema Studio.");
    if (lastFrame && !firstFrame)
      invalid("Add a first frame to use the last frame.");
    if (!prompt && !firstFrame)
      invalid("Describe your video or add a first frame.");
  });
