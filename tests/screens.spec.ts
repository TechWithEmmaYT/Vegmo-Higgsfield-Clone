import { expect, test } from "@playwright/test";

for (const width of [1440, 390]) {
  test("screen layout at " + width + "px", async ({ page }) => {
    test.setTimeout(90000);
    const phone = width === 390;
    await page.setViewportSize({ width, height: phone ? 844 : 960 });
    await page.route("**/api/**", (route) =>
      route.fulfill({ status: 401, json: {} }),
    );
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    async function snapshot(id: string, theme: string) {
      await page.evaluate(() => document.fonts.ready);
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
      ).toBeLessThanOrEqual(width);
      if (process.env.VEGMO_CAPTURE) {
        await page.waitForFunction(
          () =>
            Array.from(document.images).every((img) => {
              const box = img.getBoundingClientRect();
              return (
                box.top >= innerHeight ||
                box.left >= innerWidth ||
                !box.width ||
                (img.complete && img.naturalWidth > 0)
              );
            }),
          undefined,
          { timeout: 6000 },
        );
        await page.screenshot({
          path: "design/vegmo/" + id + "-" + theme + "-" + width + ".jpg",
          quality: 88,
          animations: "disabled",
        });
      }
    }
    for (const theme of ["dark", "light"]) {
      await page.goto("/");
      if (theme === "light") await page.getByLabel("Switch theme").click();
      await expect(page.locator("html")).toHaveClass(new RegExp(theme));
      await snapshot("explore", theme);
      await page.getByText("Sign in", { exact: true }).click();
      await expect(page.getByText("Continue with Google")).toBeVisible();
      await snapshot("sign-in", theme);
      await page.keyboard.press("Escape");
      for (const route of [
        "create-video",
        "cinema-studio",
        "ads-studio",
        "motion-transfer",
        "pricing",
        "my-creations",
      ]) {
        await page.goto("/" + route);
        await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
        if (route !== "pricing" && route !== "my-creations")
          await expect(
            page.getByRole("button", { name: /Generate/ }),
          ).toBeInViewport();
        if (phone && ["cinema-studio", "ads-studio"].includes(route)) {
          await page
            .getByText(
              route === "cinema-studio" ? "Camera settings" : "Ad templates",
              { exact: true },
            )
            .click();
          await expect(page.getByRole("dialog")).toBeVisible();
        }
        await snapshot(route, theme);
      }
    }
    expect(errors).toEqual([]);
  });
}
