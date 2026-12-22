import { expect, test } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  page.setDefaultTimeout(10000);
  await page.route("**/api/account", (route) =>
    route.fulfill({ status: 401, json: null }),
  );
  await page.goto("/");
});

test("featured studios respond to arrows, keyboard and resizing", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 960 });
  const studios = page.getByRole("region", { name: "Featured studios" });
  const next = studios.getByRole("button", { name: "Next studio" });
  const previous = studios.getByRole("button", { name: "Previous studio" });
  const first = studios.getByRole("link").first();
  const last = studios.getByRole("link").last();
  await expect(first).toBeInViewport({ ratio: 0.99 });
  await expect(last).not.toBeInViewport({ ratio: 0.5 });
  await next.click();
  await expect(last).toBeInViewport({ ratio: 0.99 });
  await expect(next).toBeHidden();
  await previous.click();
  await expect(first).toBeInViewport({ ratio: 0.99 });
  await first.focus();
  await page.keyboard.press("ArrowRight");
  await expect(last).toBeInViewport({ ratio: 0.99 });
  await page.keyboard.press("ArrowLeft");
  await expect(first).toBeInViewport({ ratio: 0.99 });
  await page.setViewportSize({ width: 800, height: 900 });
  await expect(studios.getByRole("link").nth(1)).toBeInViewport({
    ratio: 0.99,
  });
  await expect(studios.getByRole("link").nth(2)).not.toBeInViewport({
    ratio: 0.5,
  });
  await next.click();
  await expect(studios.getByRole("link").nth(2)).toBeInViewport({
    ratio: 0.99,
  });
  await previous.click();
  await first.click();
  await expect(page).toHaveURL(/\/create-video\?example=orbit$/);
});

test.describe("phone carousels", () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true });
  test("swiping a studio does not follow its link, and the last category is selectable", async ({
    page,
  }) => {
    const studios = page.getByRole("region", { name: "Featured studios" });
    const categories = page.getByRole("region", { name: "Explore categories" });
    await expect(
      studios.getByRole("button", { name: "Next studio" }),
    ).toBeVisible();
    const touch = await page.context().newCDPSession(page);
    const y = 190;
    await touch.send("Input.dispatchTouchEvent", {
      type: "touchStart",
      touchPoints: [{ x: 300, y }],
    });
    for (const x of [260, 220, 180, 140, 100, 60]) {
      await touch.send("Input.dispatchTouchEvent", {
        type: "touchMove",
        touchPoints: [{ x, y }],
      });
    }
    await touch.send("Input.dispatchTouchEvent", {
      type: "touchEnd",
      touchPoints: [],
    });
    await expect(studios.getByRole("link").nth(1)).toBeInViewport({
      ratio: 0.95,
    });
    await expect(page).toHaveURL(/\/$/);
    await studios.getByRole("button", { name: "Previous studio" }).click();
    await expect(studios.getByRole("link").first()).toBeInViewport({
      ratio: 0.99,
    });
    const next = categories.getByRole("button", { name: "Next categories" });
    const last = categories.getByRole("button", {
      name: "Sci-Fi",
      exact: true,
    });
    await expect(next).toBeEnabled();
    await next.click();
    if (await next.isEnabled()) await next.click();
    await expect(last).toBeInViewport({ ratio: 0.99 });
    await last.click();
    await expect(last).toHaveAttribute("aria-pressed", "true");
    await expect(page.getByRole("article")).toHaveCount(1);
    await expect(page.getByLabel(/Open Orbital Dawn/)).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Previous categories" }),
    ).toBeEnabled();
  });
});
