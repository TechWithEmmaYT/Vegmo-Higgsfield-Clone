import type { Draft, Studio } from "../vegmo";

export const models = ["Auto", "Veo 3.1 Fast", "Seedance 2.5"] as const;
export type ModelChoice = (typeof models)[number];
export type VideoModel = Exclude<ModelChoice, "Auto">;

type Output = Pick<Draft, "model" | "ratio" | "seconds" | "quality">;

function veoRestriction(
  { ratio, seconds, quality }: Output,
  lastFrame: boolean,
  studio: Studio,
) {
  if (studio !== "create-video") return "This studio uses Seedance 2.5";
  if (lastFrame) return "Two frames require Seedance 2.5";
  if (ratio === "1:1") return "Square video requires Seedance 2.5";
  if (seconds === 10) return "Veo supports up to 8 seconds";
  if (quality === "1080p" && seconds !== 8)
    return "Veo at 1080p requires 8 seconds";
  return "";
}

export function selectVideoModel(
  output: Output,
  lastFrame = false,
  studio: Studio = "create-video",
) {
  const reason = veoRestriction(output, lastFrame, studio);
  const resolved: VideoModel =
    output.model === "Auto"
      ? reason
        ? "Seedance 2.5"
        : "Veo 3.1 Fast"
      : output.model;
  return {
    resolved,
    reason,
    blocked: !!reason && output.model === "Veo 3.1 Fast",
  };
}

const creditRates = {
  "Veo 3.1 Fast": [12, 16],
  "Seedance 2.5": [24, 56],
  "motion-transfer": [30, 68],
} as const;

export function quote(studio: Studio, output: Output, lastFrame = false) {
  const selection = selectVideoModel(output, lastFrame, studio);
  const rates =
    creditRates[studio === "motion-transfer" ? studio : selection.resolved];
  const rate = rates[output.quality === "1080p" ? 1 : 0];
  return { ...selection, rate, cost: Math.ceil(output.seconds * rate) };
}
