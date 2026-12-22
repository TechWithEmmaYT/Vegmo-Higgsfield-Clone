import { readFile } from "node:fs/promises";
import { expect, test } from "@playwright/test";
import {
  motionDirection,
  motionDirectionInput,
  movementDuration,
} from "../lib/video/motion";
import { renderRejection, videoTiming } from "../lib/video/gateway";
import type { VideoSettings } from "../types/video";

test("movement validation checks the actual container and video track", async () => {
  const bytes = await readFile("public/media/sunset.mp4");
  expect(await movementDuration(bytes, "video/mp4")).toBeCloseTo(8);
  await expect(movementDuration(bytes, "video/quicktime")).rejects.toThrow();
  await expect(
    movementDuration(bytes.subarray(0, 200), "video/mp4"),
  ).rejects.toThrow();
  await expect(
    movementDuration(await readFile("public/media/bloom.webp"), "video/mp4"),
  ).rejects.toThrow();
});

test("movement duration includes both limits and rejects shorter or longer tracks", async () => {
  const bytes = await readFile("public/media/sunset.mp4");
  // Change the time scale in the sample's version 0 media header without re-encoding.
  const header = bytes.indexOf("mdhd");
  expect(header).toBeGreaterThan(0);
  const ticks = bytes.readUInt32BE(header + 20);
  for (const seconds of [1, 2, 4, 6, 10, 12]) {
    bytes.writeUInt32BE(Math.floor(ticks / seconds), header + 16);
    const duration = movementDuration(bytes, "video/mp4");
    if (seconds >= 2 && seconds <= 10)
      expect(await duration).toBeCloseTo(seconds);
    else await expect(duration).rejects.toThrow("Invalid movement duration");
    const edit = movementDuration(bytes, "video/mp4", "character-swap");
    if (seconds >= 4 && seconds <= 10) expect(await edit).toBeCloseTo(seconds);
    else await expect(edit).rejects.toThrow("Invalid movement duration");
  }
});

test("Gemini sees the movement and target timing, Seedance gets both original roles in order", () => {
  const settings: VideoSettings = {
    studio: "motion-transfer",
    model: "Auto",
    prompt: "Hold the last pose.",
    seconds: 6,
    ratio: "9:16",
    audio: false,
    quality: "720p",
  };
  const photo = "https://private.example/subject";
  const movement = {
    url: "https://private.example/clip",
    mediaType: "video/quicktime" as const,
  };
  const input = motionDirectionInput(settings, movement, 8);
  expect(input.messages[0].content).toEqual([
    {
      type: "text",
      text: JSON.stringify({
        sourceSeconds: 8,
        outputSeconds: 6,
        ratio: "9:16",
        instructions: settings.prompt,
      }),
    },
    {
      type: "file",
      data: new URL(movement.url),
      mediaType: movement.mediaType,
    },
  ]);
  const direction = motionDirection(
    settings,
    photo,
    movement,
    "Step forward, then pause.",
  );
  expect(direction.inputReferences).toEqual([
    { data: photo, mediaType: "image/jpeg" },
    { data: movement.url, mediaType: movement.mediaType },
  ]);
  expect(direction.prompt).toContain("[Image 1]");
  expect(direction.prompt).toContain("[Video 1]");
  expect(direction.prompt).toContain("Step forward, then pause.");
  const swap = { ...settings, motionMode: "character-swap" as const };
  expect(videoTiming(settings)).toEqual({ aspectRatio: "9:16", duration: 6 });
  expect(videoTiming(swap)).toEqual({ aspectRatio: "adaptive", duration: -1 });
  const swapInput = motionDirectionInput(swap, movement, 8);
  expect(swapInput.messages[0].content[0]).toEqual({
    type: "text",
    text: JSON.stringify({ sourceSeconds: 8, instructions: settings.prompt }),
  });
  expect(swapInput.instructions).toContain("original scene");
  expect(swapInput.instructions).not.toContain(
    "Omit identity, appearance, background",
  );
  const replacement = motionDirection(
    swap,
    photo,
    movement,
    "Step forward, then pause.",
  );
  expect(replacement.inputReferences).toEqual(direction.inputReferences);
  expect(replacement.prompt).toContain(
    "Replace only the main character in [Video 1]",
  );
  expect(replacement.prompt).not.toMatch(/6-second|9:16/);
  expect(replacement.prompt).toContain("Preserve the original video's scene");
  expect(replacement.prompt).not.toContain("Never copy its performer");
  expect(direction.prompt).toContain("Silent shot.");
  expect(direction.prompt).toContain("6-second");
  expect(
    motionDirection({ ...settings, audio: true }, photo, movement, "Step.")
      .prompt,
  ).toContain("synchronized");
  expect(() => motionDirection(settings, photo, movement, "   ")).toThrow();
});

test("Motion Transfer identifies the rejected reference without exposing provider data", () => {
  const rejection = (reason: string) =>
    renderRejection(reason, "Seedance 2.5", "motion-transfer");
  const reason =
    "The request failed because the input image 'content[1]' may contain real person. Request id: private";
  expect(rejection(reason)).toBe(
    "Seedance 2.5 rejected the subject photo because it may show a real person. Choose an illustration or a non-human subject.",
  );
  expect(rejection(reason.replace("input image", "input video"))).toContain(
    "reference video",
  );
  expect(rejection("InputImageSensitiveContentDetected.RealPerson")).toContain(
    "subject photo",
  );
  expect(rejection("OutputVideoSensitiveContentDetected")).toContain(
    "content policy",
  );
  expect(rejection("Video generation was cancelled.")).toBe(
    "Video generation was cancelled.",
  );
  expect(
    rejection(
      "The parameters `ratio` and `duration` are not valid. Seedance identified your task as video editing. Request id: private",
    ),
  ).toContain("original video");
  expect(rejection("network timeout")).toBeUndefined();
});
