import { expect, test } from "@playwright/test";
import { newDraft } from "../lib/vegmo";
import { movementUploadSchema, videoInputSchema } from "../lib/video/input";

const input = {
  requestId: crypto.randomUUID(),
  quotedCredits: "96",
  prompt: "A sailboat crossing a lake",
  model: "Auto",
  seconds: "8",
  quality: "720p",
  ratio: "16:9",
  audio: "false",
};

test("server accepts one compatible clip and rejects extra settings", () => {
  expect(videoInputSchema.parse(input)).toMatchObject({
    audio: false,
    seconds: 8,
  });
  for (const override of [
    { n: "2" },
    { seconds: "12" },
    { model: "Veo 3.1 Fast", seconds: "10" },
    { model: "Veo 3.1 Fast", ratio: "1:1" },
    { model: "Veo 3.1 Fast", quality: "1080p", seconds: "4" },
    { model: "custom/provider" },
    { prompt: " " },
    { lastFrame: new File(["test"], "frame.jpg", { type: "image/jpeg" }) },
    { firstFrame: "https://example.invalid/untrusted.jpg" },
  ])
    expect(videoInputSchema.safeParse({ ...input, ...override }).success).toBe(
      false,
    );
});

test("video routes require a session", async ({ request }) => {
  const path = "/api/videos/" + crypto.randomUUID();
  expect((await request.get(path)).status()).toBe(405);
  const responses = await Promise.all([
    request.get("/api/videos"),
    request.post("/api/videos", { multipart: input }),
    request.post("/api/videos/motion", {
      multipart: { type: "video/mp4", size: "1024" },
    }),
    request.get(path + "/media"),
    request.delete(path),
  ]);
  for (const response of responses) expect(response.status()).toBe(401);
});

test("Cinema Studio requires a valid shot and a scene for Seedance", () => {
  const shot = newDraft().settings;
  const cinema = {
    ...input,
    studio: "cinema-studio",
    shot: JSON.stringify(shot),
  };
  for (const model of ["Auto", "Seedance 2.5"]) {
    expect(videoInputSchema.parse({ ...cinema, model })).toMatchObject({
      studio: "cinema-studio",
      shot,
      model,
    });
  }
  for (const invalid of [
    { studio: "create-video" },
    { studio: "ads-studio" },
    { prompt: " " },
    { model: "Veo 3.1 Fast" },
    { shot: undefined },
    { shot: "{" },
    { shot: JSON.stringify({ ...shot, Aperture: "f/32" }) },
    { shot: JSON.stringify({ ...shot, Camera: undefined }) },
    { shot: JSON.stringify({ ...shot, model: "Veo 3.1 Fast" }) },
    { firstFrame: new File(["test"], "frame.jpg", { type: "image/jpeg" }) },
  ])
    expect(videoInputSchema.safeParse({ ...cinema, ...invalid }).success).toBe(
      false,
    );
});

test("Ads Studio validates product references and isolates creator settings", () => {
  const photo = new File(["photo"], "product.png", { type: "image/png" });
  const ad = {
    template: "Woman holding product",
    style: "Luxury",
    product: "VELUNE perfume",
    audience: "Fragrance lovers",
    creator: {
      appearance: "Dark curls",
      voice: "Warm",
      script: "Hello",
      language: "English",
    },
  };
  const request = {
    ...input,
    studio: "ads-studio",
    audio: "true",
    ad: JSON.stringify(ad),
    "Product 2": photo,
  };
  expect(videoInputSchema.parse(request)).toMatchObject({
    studio: "ads-studio",
    ad,
  });
  expect(
    videoInputSchema.safeParse({
      ...request,
      ad: JSON.stringify({
        ...ad,
        template: "Luxury perfume",
        creator: undefined,
      }),
      "Product 1": photo,
      "Product 3": photo,
    }).success,
  ).toBe(true);
  for (const invalid of [
    { "Product 2": undefined },
    { "Product 4": photo },
    { firstFrame: photo },
    { studio: "create-video" },
    { model: "Veo 3.1 Fast" },
    { audio: "false" },
    { ad: JSON.stringify({ ...ad, template: "Skincare" }) },
    { ad: JSON.stringify({ ...ad, product: " " }) },
    { ad: JSON.stringify({ ...ad, template: "unknown" }) },
    {
      ad: JSON.stringify({
        ...ad,
        creator: { ...ad.creator, script: "x".repeat(401) },
      }),
    },
  ])
    expect(videoInputSchema.safeParse({ ...request, ...invalid }).success).toBe(
      false,
    );
});

test("Motion Transfer requires one photo and an upload ID, with optional instructions", () => {
  const subjectPhoto = new File(["photo"], "subject.png", {
    type: "image/png",
  });
  const motion = {
    ...input,
    studio: "motion-transfer",
    prompt: "",
    subjectPhoto,
    movementId: crypto.randomUUID(),
  };
  for (const motionMode of ["motion-transfer", "character-swap"]) {
    expect(videoInputSchema.parse({ ...motion, motionMode }).motionMode).toBe(
      motionMode,
    );
    expect(videoInputSchema.safeParse({ ...input, motionMode }).success).toBe(
      false,
    );
  }
  const swap = {
    ...motion,
    motionMode: "character-swap",
    ratio: "adaptive",
    seconds: "6.5",
  };
  expect(videoInputSchema.parse(swap).seconds).toBe(6.5);
  expect(videoInputSchema.safeParse({ ...swap, seconds: "3" }).success).toBe(
    false,
  );
  expect(
    videoInputSchema.safeParse({ ...motion, ratio: "adaptive" }).success,
  ).toBe(false);
  expect(
    videoInputSchema.safeParse({ ...motion, seconds: "6.5" }).success,
  ).toBe(false);
  expect(videoInputSchema.parse({ ...motion, prompt: undefined }).prompt).toBe(
    "",
  );
  for (const model of ["Auto", "Seedance 2.5"]) {
    expect(videoInputSchema.parse({ ...motion, model })).toMatchObject({
      studio: "motion-transfer",
      prompt: "",
      model,
    });
  }
  for (const invalid of [
    { subjectPhoto: undefined },
    { movementId: undefined },
    { motionMode: "unknown" },
    { movementId: "https://example.com/video.mp4" },
    { model: "Veo 3.1 Fast" },
    { firstFrame: subjectPhoto },
    { "Product 1": subjectPhoto },
    { shot: JSON.stringify(newDraft().settings) },
    { studio: "create-video", prompt: "Copy" },
    { prompt: "a".repeat(2001) },
  ])
    expect(videoInputSchema.safeParse({ ...motion, ...invalid }).success).toBe(
      false,
    );
  const upload = { type: "video/mp4", size: String(100 * 1024 * 1024) };
  expect(movementUploadSchema.safeParse(upload).success).toBe(true);
  expect(
    movementUploadSchema.safeParse({ ...upload, type: "video/quicktime" })
      .success,
  ).toBe(true);
  for (const invalid of [
    { size: 0 },
    { size: 100 * 1024 * 1024 + 1 },
    { type: "video/webm" },
    { userId: "another-user" },
  ])
    expect(
      movementUploadSchema.safeParse({ ...upload, ...invalid }).success,
    ).toBe(false);
});
