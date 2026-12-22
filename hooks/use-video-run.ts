"use client";

import { useEffect, useEffectEvent } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useRealtimeRun } from "@trigger.dev/react-hooks";
import type { VideoTask } from "@/trigger/create-video";
import type { VideoRun } from "@/types/video";

const stages: Record<string, string> = {
  queued: "Queued",
  preparing: "Preparing video",
  directing: "Planning your shot with Gemini",
  "analyzing-motion": "Analyzing movement and timing with Gemini",
  "planning-ad": "Reviewing product photos and planning your ad",
  rendering: "Rendering video",
  checking: "Checking render status",
  saving: "Saving video",
  ready: "Finishing up",
};

export function useVideoRun(
  handle?: VideoRun,
  onReady?: () => void,
  status = "queued",
) {
  const { run, error } = useRealtimeRun<VideoTask>(handle?.runId, {
    id: handle?.runId,
    enabled: !!handle,
    accessToken: handle?.publicAccessToken,
    skipColumns: ["payload", "output", "error"],
  });

  const client = useQueryClient();
  const current = run?.id === handle?.runId ? run : undefined;
  const notifyReady = useEffectEvent(() => onReady?.());

  const failed = current?.isFailed || current?.isCancelled;
  useEffect(() => {
    if (current?.isSuccess) notifyReady();
    if (current?.isSuccess || failed)
      void client.invalidateQueries({ queryKey: ["account"] });
    if (!failed) return;
    // Realtime can report failure before the worker commits the refund.
    const refresh = setTimeout(
      () => void client.invalidateQueries({ queryKey: ["account"] }),
      2000,
    );
    return () => clearTimeout(refresh);
  }, [client, current?.id, current?.isSuccess, failed]);

  const stage = current?.metadata?.stage;
  const message = current?.metadata?.message;
  return {
    ready: current?.isSuccess,
    pending: !!handle && !current?.isCompleted && !failed && !error,
    label:
      stages[typeof stage === "string" ? stage : status] ??
      "Checking render status",
    error: failed
      ? typeof message === "string"
        ? message
        : "Video generation failed. Your draft is saved."
      : handle && error && !current?.isSuccess
        ? "Live updates disconnected. Check My Creations before trying again."
        : null,
  };
}
