import { quote } from "./video/models";
import type { Billing, PlanId } from "./plans";
import { adBrief, productRoles } from "./video/ads";
import { frameForUpload, missingMotionReferences } from "./references";
import { authClient } from "./auth-client";
import type { Account } from "@/types/account";
import type { CreateVideoInput, Creation, VideoRun } from "@/types/video";

export async function getAccountQuery({ signal }: { signal: AbortSignal }) {
  const { data, error } = await authClient.$fetch<Account>("/api/account", {
    baseURL: window.location.origin,
    signal,
    cache: "no-store",
  });
  if (error?.status === 401) return null;
  if (error) throw new Error("Could not load your account.");
  return data;
}

export async function checkoutMutation({
  plan,
  billing,
}: {
  plan: PlanId;
  billing: Billing;
}) {
  const key = "vegmo-checkout-" + plan + "-" + billing;
  const intent = sessionStorage.getItem(key) ?? crypto.randomUUID();
  sessionStorage.setItem(key, intent);
  const { data, error } = await authClient.subscription.upgrade({
    metadata: { intent },
    plan,
    annual: billing === "yearly",
    successUrl: "/pricing?checkout=success&billing=" + billing,
    cancelUrl: "/pricing?checkout=cancel&billing=" + billing,
    returnUrl: "/pricing",
    disableRedirect: true,
  });
  if (error || !data?.url)
    throw new Error("Could not open checkout. Please try again later.");
  sessionStorage.removeItem(key);
  window.location.assign(data.url);
}

export async function billingPortalMutation() {
  const { data, error } = await authClient.subscription.billingPortal({
    returnUrl: "/pricing",
    disableRedirect: true,
  });
  if (error || !data?.url)
    throw new Error("Could not open billing. Please try again later.");
  window.location.assign(data.url);
}

export class VideoApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
  }
}

async function videoRequest<T>(
  path: string,
  options: {
    method?: "POST" | "DELETE";
    body?: FormData;
    signal?: AbortSignal;
  } = {},
) {
  const { data, error } = await authClient.$fetch<T>("/api/videos" + path, {
    baseURL: window.location.origin,
    cache: "no-store",
    ...options,
  });
  if (error)
    throw new VideoApiError(
      error.message || "Could not complete the video request.",
      error.status,
    );
  return data;
}

async function uploadMovement(file: File) {
  const body = new FormData();
  body.set("type", file.type);
  body.set("size", String(file.size));
  const { movementId, url } = await videoRequest<{
    movementId: string;
    url: string;
  }>("/motion", { method: "POST", body });
  const response = await fetch(url, {
    method: "PUT",
    body: file,
    headers: { "Content-Type": file.type },
    credentials: "omit",
  }).catch(() => null);
  if (response?.ok) return movementId;
  if (!response && process.env.NODE_ENV === "development") {
    const local = new FormData();
    local.set("file", file);
    const result = await videoRequest<{ movementId: string }>("/motion", {
      method: "POST",
      body: local,
    });
    return result.movementId;
  }
  throw new Error("Could not upload the movement video. Your draft is saved.");
}

export async function createVideoMutation({
  studio,
  requestId,
  draft,
  files,
}: CreateVideoInput) {
  const { prompt, model, seconds, quality, ratio, audio } = draft;
  const body = new FormData();
  for (const [key, value] of Object.entries({
    requestId,
    quotedCredits: quote(studio, draft, !!files["Last frame"]).cost,
    prompt,
    model,
    seconds,
    quality,
    ratio,
    audio,
  }))
    body.set(key, String(value));
  if (studio !== "create-video") body.set("studio", studio);
  if (studio === "cinema-studio")
    body.set("shot", JSON.stringify(draft.settings));
  if (studio === "ads-studio") {
    body.set("ad", JSON.stringify(adBrief(draft)));
    const selected = productRoles.filter((role) => files[role]);
    const limit = Math.min(
      2 * 1024 * 1024,
      Math.floor((4 * 1024 * 1024) / Math.max(1, selected.length)),
    );
    for (const role of selected)
      body.set(role, await frameForUpload(files[role]!, limit, true));
  }
  if (studio === "motion-transfer") {
    const subject = files["Subject photo"];
    const movement = files["Movement video"];
    if (!subject || !movement)
      throw new Error(missingMotionReferences(draft.motionMode));
    body.set("motionMode", draft.motionMode ?? "motion-transfer");
    body.set("subjectPhoto", await frameForUpload(subject));
    body.set("movementId", await uploadMovement(movement));
  }
  if (files["First frame"])
    body.set("firstFrame", await frameForUpload(files["First frame"]));
  if (files["Last frame"])
    body.set("lastFrame", await frameForUpload(files["Last frame"]));
  return videoRequest<VideoRun>("", { method: "POST", body });
}

export function getVideosQuery({ signal }: { signal: AbortSignal }) {
  return videoRequest<Creation[]>("", { signal });
}

export function deleteVideoMutation(id: string) {
  return videoRequest<{ id: string }>("/" + encodeURIComponent(id), {
    method: "DELETE",
  });
}

export function videoMediaUrl(id: string, download = false) {
  return (
    "/api/videos/" +
    encodeURIComponent(id) +
    "/media" +
    (download ? "?download=1" : "")
  );
}
