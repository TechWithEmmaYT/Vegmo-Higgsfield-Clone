import { expect, test } from "@playwright/test";

test("validate credentials, switch modes and retry sign-in", async ({
  page,
}) => {
  const requests: string[] = [];
  let release!: () => void;
  const pending = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route("**/api/auth/sign-*/email", async (route) => {
    const { email } = route.request().postDataJSON();
    requests.push(email);
    if (requests.length === 1) await pending;
    await route.fulfill({
      status: requests.length === 1 ? 401 : 429,
      json: { message: "Request failed" },
    });
  });

  await page.goto("/");
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  const dialog = page.getByRole("dialog");
  const email = dialog.getByLabel("Email", { exact: true });
  const password = dialog.getByLabel("Password", { exact: true });
  const signIn = dialog.getByRole("button", { name: "Sign in", exact: true });
  await signIn.click();
  await expect(email).toBeFocused();
  await expect(email).toHaveAccessibleDescription(
    "Enter a valid email address.",
  );
  await expect(password).toHaveAccessibleDescription("Enter your password.");

  await email.fill("test@example.com");
  await password.fill("short");
  await dialog.getByText("Sign up", { exact: true }).click();
  await expect(email).toHaveValue("test@example.com");
  await expect(password).toHaveValue("");
  await password.fill("short");
  await dialog.getByRole("button", { name: "Create account" }).click();
  await expect(password).toHaveAccessibleDescription(
    "Use at least 8 characters.",
  );
  expect(requests).toHaveLength(0);

  await signIn.click();
  await expect(dialog.getByRole("alert")).toHaveCount(0);
  await password.fill("short");
  await signIn.click();
  await expect(signIn).toBeDisabled();
  await expect(signIn).toHaveAttribute("aria-busy", "true");
  await expect(signIn.locator('[data-slot="spinner"]')).toBeVisible();
  await expect(dialog.getByText("Continue with Google")).toBeDisabled();
  release();
  await expect(dialog.getByText(/Could not sign in/)).toBeVisible();
  await expect(email).toHaveValue("test@example.com");
  await expect(signIn).toBeEnabled();
  await expect(signIn).toHaveText("Sign in");
  await signIn.click();
  await expect(dialog.getByText(/Too many attempts/)).toBeVisible();
  expect(requests).toEqual(["test@example.com", "test@example.com"]);
  await dialog.getByText("Sign up", { exact: true }).click();
  await expect(dialog.getByRole("alert")).toHaveCount(0);
});
