import { expect, test } from "@playwright/test";
import { newDraft } from "../lib/vegmo";

test("private library plays a real sample and reuse restores a fresh editable copy", async ({
  page,
}) => {
  const draft = { ...newDraft(), prompt: "Sunset over a lake" };
  await page.route("**/api/account", (route) =>
    route.fulfill({
      json: {
        id: "user1",
        name: "Library test",
        email: "library@example.com",
      },
    }),
  );
  await page.route("**/api/videos", (route) =>
    route.fulfill({
      json: [
        {
          id: "1",
          status: "ready",
          settings: draft,
          model: "Veo 3.1 Fast",
          references: [],
        },
      ],
    }),
  );
  await page.route("**/api/videos/1/media*", (route) =>
    route.fulfill({
      path: "public/media/sunset.mp4",
      contentType: "video/mp4",
    }),
  );
  await page.goto("/my-creations");
  const video = page.locator("video");
  await video.evaluate(async (element) => {
    await (element as HTMLVideoElement).play();
  });
  await expect
    .poll(() =>
      video.evaluate((element) => (element as HTMLVideoElement).currentTime),
    )
    .toBeGreaterThan(0);
  const download = page.waitForEvent("download");
  await page.getByText("MP4").click();
  expect((await download).suggestedFilename()).toBe("vegmo.mp4");
  await page.getByText("Reuse settings").click();
  await expect(
    page.getByRole("textbox", { name: "Prompt", exact: true }),
  ).toHaveValue(draft.prompt);
  await expect(
    page.getByRole("button", { name: /Generate.*96 credits/ }),
  ).toBeVisible();
});
