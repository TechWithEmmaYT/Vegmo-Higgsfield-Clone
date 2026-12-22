import type { Draft } from "@/lib/vegmo";
import type { References, Role } from "@/lib/references";
import type { VideoModel } from "@/lib/video/models";
import type { videoSettingsSchema } from "@/lib/video/input";
import type { z } from "zod";

export type VideoSettings = z.infer<typeof videoSettingsSchema>;
export type CreateVideoInput = {
  studio: VideoSettings["studio"];
  requestId: string;
  draft: Draft;
  files: References;
};
export type Video = {
  id: string;
  settings: VideoSettings;
  model: VideoModel;
  references: Role[];
};

export type VideoRun = {
  id: string;
  runId: string;
  publicAccessToken: string;
};

export type Creation = Video & {
  status: string;
  errorMessage: string | null;
  run?: VideoRun;
};
