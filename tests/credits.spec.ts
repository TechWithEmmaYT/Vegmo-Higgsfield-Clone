import { expect, test } from "@playwright/test";
import { modes } from "../lib/vegmo";

const account = {
  id: "credits-user",
  name: "Subscriber",
  email: "paid@example.com",
};
const subscription = { plan: "starter", billing: "monthly", active: true };

test("all studios require an active subscription with credits", async ({
  page,
}) => {
  let active = false;
  let requests = 0;
  await page.route("**/api/account", (r) =>
    r.fulfill({
      json: {
        ...account,
        subscription: active ? subscription : undefined,
        creditBalance: 0,
      },
    }),
  );
  await page.route("**/api/videos", (r) => {
    if (r.request().method() === "POST") requests++;
    return r.fulfill({ json: [] });
  });
  for (const studio of modes) {
    await page.goto("/" + studio);
    await expect(
      page.getByRole("link", { name: /0 credits available/ }),
    ).toBeVisible();
    await expect(page.getByRole("button", { name: /Generate/ })).toBeDisabled();
    await expect(
      page.getByRole("link", { name: "View plans", exact: true }),
    ).toBeVisible();
    active = true;
  }
  expect(requests).toBe(0);
});

test("navbar and Generate respond to the current quote and balance", async ({
  page,
}) => {
  let creditBalance = 95;
  await page.route("**/api/account", (r) =>
    r.fulfill({ json: { ...account, subscription, creditBalance } }),
  );
  await page.goto("/create-video");
  const button = page.getByRole("button", { name: /Generate.*96 credits/ });
  await expect(page.getByText("You need 1 more credit.")).toBeVisible();
  await expect(button).toBeDisabled();
  creditBalance = 96;
  await page.reload();
  await expect(
    page.getByRole("link", { name: /96 credits available/ }),
  ).toBeVisible();
  await expect(button).toBeEnabled();
  await page
    .getByRole("textbox", { name: "Prompt", exact: true })
    .fill("Sunlight on water");
  await page.route("**/api/videos", async (r) => {
    if (r.request().method() !== "POST") return r.fulfill({ json: [] });
    creditBalance = 0;
    return r.fulfill({ status: 402, json: { message: "Not enough credits." } });
  });
  await button.click();
  await expect(button).toBeDisabled();
  await expect(
    page.getByRole("link", { name: /0 credits available/ }),
  ).toBeVisible();
  await expect(
    page.getByRole("textbox", { name: "Prompt", exact: true }),
  ).toHaveValue("Sunlight on water");
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(
    page.getByRole("link", { name: /0 credits available/ }),
  ).toBeInViewport();
});

test("a signed-in account with a past due plan cannot spend old credits", async ({
  page,
}) => {
  await page.route("**/api/account", (route) =>
    route.fulfill({
      json: {
        ...account,
        subscription: { ...subscription, active: false },
        creditBalance: 600,
      },
    }),
  );
  await page.goto("/create-video");
  await expect(
    page.getByText("An active subscription is required."),
  ).toBeVisible();
  await expect(page.getByRole("button", { name: /Generate/ })).toBeDisabled();
});
