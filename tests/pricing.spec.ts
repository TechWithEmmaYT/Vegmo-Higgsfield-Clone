import { expect, test } from "@playwright/test";

test("show the full annual charge and the unchanged monthly allowance", async ({
  page,
}) => {
  await page.route("**/api/account", (r) =>
    r.fulfill({ status: 401, json: {} }),
  );
  await page.goto("/pricing");
  await expect(page.getByText("Let's talk", { exact: true })).toBeVisible();
  await expect(page.getByText("Contact us", { exact: true })).toBeVisible();
  await expect(page.getByText("$15/mo", { exact: true })).toBeVisible();
  await expect(page.getByText("$39/mo", { exact: true })).toBeVisible();
  await page.getByRole("radio", { name: /yearly/i }).click();
  await expect(page.getByText("Let's talk", { exact: true })).toBeVisible();
  await expect(page.getByText("$180/yr", { exact: true })).toBeVisible();
  await expect(page.getByText("$468/yr", { exact: true })).toBeVisible();
  await expect(
    page.getByText("600 credits per month", { exact: true }),
  ).toBeVisible();
  await expect(
    page.getByText("1,800 credits per month", { exact: true }),
  ).toBeVisible();
  await expect(page.locator("main")).not.toContainText(
    /pack|free|discount|%|pay as you go/i,
  );
  await page.getByRole("button", { name: "Choose Starter" }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("radio", { name: /yearly/i })).toBeChecked();
});

test("send the chosen period to Better Auth and reuse the checkout intent after a network failure", async ({
  page,
}) => {
  await page.route("**/api/account", (r) =>
    r.fulfill({
      json: { id: "test", name: "Vegmo", email: "test@example.com" },
    }),
  );
  const checkouts: {
    plan: string;
    annual: boolean;
    metadata: { intent: string };
  }[] = [];
  await page.route("**/api/auth/subscription/upgrade", async (r) => {
    checkouts.push(r.request().postDataJSON());
    await r.fulfill({ status: 400, json: { message: "test" } });
  });
  await page.goto("/pricing");
  await page.getByRole("radio", { name: /yearly/i }).click();
  const choose = page.getByRole("button", { name: "Choose Creator" });
  await choose.click();
  await expect(page.getByText(/Could not open checkout/)).toBeVisible();
  await choose.click();
  await expect.poll(() => checkouts.length).toBe(2);
  expect(checkouts[0]).toMatchObject({
    plan: "creator",
    annual: true,
    metadata: { intent: expect.any(String) },
  });
  expect(checkouts[1]).toEqual(checkouts[0]);
  await page.getByRole("radio", { name: /monthly/i }).click();
  await page.getByRole("button", { name: "Choose Starter" }).click();
  await expect.poll(() => checkouts.length).toBe(3);
  expect(checkouts[2]).toMatchObject({ plan: "starter", annual: false });
});

test("only Creator has a persistent border and follows the pointer", async ({
  page,
}) => {
  await page.route("**/api/account", (r) =>
    r.fulfill({ status: 401, json: {} }),
  );
  await page.goto("/pricing");
  const yearly = page.getByRole("radio", { name: /yearly/i });
  await yearly.click();
  await expect(yearly).toBeChecked();
  const creator = page.getByText("Creator", { exact: true }).locator("..");
  const starter = page.getByText("Starter", { exact: true }).locator("..");
  await expect(creator).toHaveCSS("background-image", /radial-gradient/);
  await expect(creator).toHaveClass(/ring-primary/);
  await starter.hover();
  await creator.hover({ position: { x: 60, y: 90 } });
  await expect(creator).toHaveAttribute("style", /--spot:/);
  await starter.hover();
  await expect(creator).not.toHaveAttribute("style", /--spot:/);
  await expect(starter).toHaveCSS("background-image", "none");
});
