import { expect, test, type Page, type Request } from "@playwright/test";
import { newDraft, quote, modes } from "../lib/vegmo";

test("model and credit matrix", () => {
  for (const studio of modes)
    for (const quality of ["720p", "1080p"])
      for (const seconds of [4, 6, 8, 10])
        for (const ratio of ["16:9", "9:16", "1:1"])
          for (const audio of [false, true])
            for (const last of [false, true]) {
              const draft = { ...newDraft(), quality, seconds, ratio, audio };
              const canUseVeo =
                studio === "create-video" &&
                !last &&
                ratio !== "1:1" &&
                seconds <= 8 &&
                (quality === "720p" || seconds === 8);
              const hd = quality === "1080p";
              const seedanceRate =
                studio === "motion-transfer" ? (hd ? 68 : 30) : hd ? 56 : 24;
              const auto = quote(studio, draft, last);
              expect(auto.resolved).toBe(
                canUseVeo ? "Veo 3.1 Fast" : "Seedance 2.5",
              );
              expect(auto.cost).toBe(
                seconds * (canUseVeo ? (hd ? 16 : 12) : seedanceRate),
              );
              expect(
                quote(studio, { ...draft, model: "Veo 3.1 Fast" }, last)
                  .blocked,
              ).toBe(!canUseVeo);
              expect(
                quote(studio, { ...draft, model: "Seedance 2.5" }, last).cost,
              ).toBe(seconds * seedanceRate);
            }
});

test.beforeEach(async ({ page }) => {
  await page.route("**/api/**", (route) =>
    route.fulfill({ status: 401, json: {} }),
  );
});

async function choose(page: Page, control: RegExp, value: RegExp) {
  await page.getByRole("combobox", { name: control }).click();
  await page.getByRole("option", { name: value }).click();
}

const paidAccount = {
  creditBalance: 1800,
  subscription: { plan: "creator", billing: "monthly", active: true },
};

test("explore, bookmark, edit, quote and restore a guest draft", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByLabel("Save Petal Rush").click();
  await page.reload();
  await page.getByLabel("Saved examples").click();
  await expect(page.getByRole("article")).toHaveCount(1);
  await page.getByLabel(/Open Petal Rush/).click();
  const prompt = page.getByRole("textbox", { name: "Prompt", exact: true });
  await expect(prompt).toHaveValue(/portrait/);
  await prompt.fill("A lone boat at dusk");
  await choose(page, /Duration/, /^8s/);
  await expect(
    page.getByRole("button", { name: /Generate.*96 credits/ }),
  ).toBeVisible();
  await choose(page, /^Model/, /^Veo/);
  await choose(page, /Duration/, /^10s/);
  await expect(page.getByRole("button", { name: /Generate/ })).toBeDisabled();
  await expect(page.getByRole("main").getByRole("alert")).toContainText(
    "up to 8 seconds",
  );
  await choose(page, /^Model/, /^Auto/);
  await expect(
    page.getByRole("button", { name: /Generate.*240 credits/ }),
  ).toBeDisabled();
  await page
    .getByLabel("First frame", { exact: true })
    .setInputFiles("public/media/bloom.webp");
  await expect(page.getByLabel("Remove First frame")).toBeVisible();
  await page
    .getByLabel("Last frame", { exact: true })
    .setInputFiles("public/media/train.webp");
  await expect(page.getByLabel("Remove Last frame")).toBeVisible();
  await expect(page.getByRole("button", { name: /Generate/ })).toBeDisabled();
  await page.getByRole("button", { name: "Sign in to continue" }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByText("Continue with Google")).toBeVisible();
  await dialog.getByRole("button", { name: "Sign in" }).click();
  await expect(dialog.getByText("Enter a valid email address.")).toBeVisible();
  await expect(dialog.getByText("Forgot password?")).toHaveCount(0);
  await dialog.getByText("Sign up").click();
  await expect(dialog.getByText("Create your account")).toBeVisible();
  await page.keyboard.press("Escape");
  await page.reload();
  await expect(prompt).toHaveValue("A lone boat at dusk");
  await expect(page.getByLabel("Remove Last frame")).toBeVisible();
  await expect(page.getByLabel("Remove First frame")).toBeVisible();
  await expect(
    page.getByRole("button", { name: /Generate.*240 credits/ }),
  ).toBeDisabled();
});

test("mobile tools, templates, switching themes and preserving camera choices", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/cinema-studio");
  await page.getByLabel("Switch theme").click();
  await page.getByText("Camera settings").click();
  await page.getByText("Neon chase").click();
  await page.getByText("Sony Venice").click();
  await choose(page, /^Aperture/, /^f\/8$/);
  await page.reload();
  await expect(page.locator("html")).toHaveClass(/light/);
  await page.getByText("Camera settings").click();
  await expect(
    page.getByLabel("Aperture").locator('[data-slot="select-value"]'),
  ).toHaveText("f/8");
  await expect(
    page.getByLabel("Lighting").locator('[data-slot="select-value"]'),
  ).toHaveText("Neon");
  await page.keyboard.press("Escape");
  await page.getByLabel("Open navigation").click();
  await page.getByRole("dialog").getByText("Ads Studio").click();
  await page.getByText("Ad templates").click();
  await page.getByRole("tab", { name: "Product commercials" }).click();
  await page.getByText("Skincare").click();
  await page.keyboard.press("Escape");
  await expect(page.getByLabel("Creative direction")).toHaveValue(/droplet/);
  await expect(page.getByRole("button", { name: /Generate/ })).toBeInViewport();
});

test("everyday Auto and last frame selection", async ({ page }) => {
  await page.goto("/create-video");
  await expect(
    page.getByRole("button", { name: /Generate.*96 credits/ }),
  ).toBeVisible();
  await page
    .getByLabel("First frame", { exact: true })
    .setInputFiles("public/media/bloom.webp");
  await expect(page.getByLabel("Remove First frame")).toBeVisible();
  await page
    .getByLabel("Last frame", { exact: true })
    .setInputFiles("public/media/wolf.webp");
  await expect(
    page.getByRole("button", { name: /Generate.*192 credits/ }),
  ).toBeVisible();
  await page.getByLabel("Remove Last frame").click();
  await expect(
    page.getByRole("button", { name: /Generate.*96 credits/ }),
  ).toBeVisible();
});

const handle = {
  id: "video-1",
  runId: "run_video",
  publicAccessToken: "test-read-only",
};

// Exercise the SDK's real subscription with local Electric change messages.
function submittedForm(request: Request) {
  return new Response(new Uint8Array(request.postDataBuffer()!), {
    headers: { "Content-Type": request.headers()["content-type"] },
  }).formData();
}

async function mockVideoRun(
  page: Page,
  failure?: string,
  studio = "create-video",
) {
  let release!: () => void;
  const finish = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route(
    "https://api.trigger.dev/realtime/v1/runs/**",
    async (route) => {
      const request = route.request();
      const headers = {
        "access-control-allow-origin": "*",
        "access-control-expose-headers": "*",
        "access-control-allow-headers":
          request.headers()["access-control-request-headers"] ?? "*",
        "electric-handle": "mock",
        "electric-schema": "{}",
        "electric-cursor": "1",
      };
      if (request.method() === "OPTIONS")
        return route.fulfill({ headers, status: 204 });
      const first = new URL(request.url()).searchParams.get("offset") === "-1";
      if (!first) await finish;
      const now = new Date().toISOString().slice(0, -1);
      await route.fulfill({
        headers: { ...headers, "electric-offset": first ? "1_0" : "2_0" },
        json: [
          {
            key: "1",
            headers: { operation: first ? "insert" : "update" },
            value: {
              id: "1",
              friendlyId: handle.runId,
              taskIdentifier: studio,
              createdAt: now,
              updatedAt: now,
              completedAt: first ? null : now,
              status: first
                ? "EXECUTING"
                : failure
                  ? "COMPLETED_WITH_ERRORS"
                  : "COMPLETED_SUCCESSFULLY",
              metadataType: "application/json",
              metadata: JSON.stringify(
                first
                  ? {
                      stage:
                        studio === "ads-studio"
                          ? "planning-ad"
                          : studio === "cinema-studio"
                            ? "directing"
                            : studio === "motion-transfer"
                              ? "analyzing-motion"
                              : "rendering",
                    }
                  : { message: failure },
              ),
            },
          },
          { headers: { control: "up-to-date" } },
        ],
      });
    },
  );
  return release;
}

for (const width of [390, 1440])
  test(`Generate follows the realtime render and plays the saved MP4 at ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 920 });
    let creditBalance = paidAccount.creditBalance;
    await page.route("**/api/account", (route) =>
      route.fulfill({
        json: {
          id: "test-user",
          name: "Test",
          email: "test@example.com",
          ...paidAccount,
          creditBalance,
        },
      }),
    );
    const requests: string[] = [];
    page.on("request", (request) => {
      if (request.url().endsWith("/api/videos"))
        requests.push(request.method());
    });
    const release = await mockVideoRun(page);
    await page.route("**/api/videos/video-1/media*", (route) =>
      route.fulfill({
        path: "public/media/sunset.mp4",
        contentType: "video/mp4",
      }),
    );
    let body;
    await page.route("**/api/videos", async (route) => {
      const request = route.request();
      body = Object.fromEntries(
        await new Response(request.postData(), {
          headers: { "Content-Type": request.headers()["content-type"] },
        }).formData(),
      );
      creditBalance -= Number(body.quotedCredits);
      await route.fulfill({ status: 202, json: handle });
    });
    await page.goto("/create-video");
    await expect(page.getByLabel("Account", { exact: true })).toBeVisible();
    await page
      .getByRole("textbox", { name: "Prompt", exact: true })
      .fill("A glowing sunrise");
    await choose(page, /^Model/, /^Seedance/);
    const button = page.getByRole("button", { name: /Generate.*192 credits/ });
    await button.click();
    await expect(button).toBeDisabled();
    await expect(
      page.getByRole("link", { name: /1,608 credits available/ }),
    ).toBeVisible();
    await expect(page.getByText(/Rendering video/)).toBeVisible();
    release();
    const video = page.getByLabel("Generated video", { exact: true });
    await expect(video).toBeVisible();
    await video.evaluate((el) => (el as HTMLVideoElement).play());
    await expect
      .poll(() => video.evaluate((el) => (el as HTMLVideoElement).currentTime))
      .toBeGreaterThan(0);
    const download = page.waitForEvent("download");
    await page.getByText("Download MP4").click();
    expect((await download).suggestedFilename()).toBe("vegmo.mp4");
    await expect(page).toHaveURL(/\/create-video$/);
    if (width === 390) await page.keyboard.press("Escape");
    await expect(button).toBeEnabled();
    expect(requests).toEqual(["POST"]);
    expect(body).toEqual({
      prompt: "A glowing sunrise",
      model: "Seedance 2.5",
      seconds: "8",
      quality: "720p",
      audio: "true",
      ratio: "16:9",
      requestId: expect.any(String),
      quotedCredits: "192",
    });
  });

for (const [status, message] of [
  [503, "Video generation needs a Trigger.dev secret key."],
  [
    402,
    "Vercel AI Gateway requires a balance of at least $10 to generate video. The app owner needs to add Gateway funds.",
  ],
] as const)
  test(`Request ${status} explains the problem and preserves the draft`, async ({
    page,
  }) => {
    await page.route("**/api/account", (route) =>
      route.fulfill({
        json: {
          id: "test-user",
          name: "Test",
          email: "test@example.com",
          ...paidAccount,
        },
      }),
    );
    await page.route("**/api/videos", (route) =>
      route.fulfill({
        status,
        json: { message },
      }),
    );
    await page.goto("/create-video");
    await expect(page.getByLabel("Account", { exact: true })).toBeVisible();
    const prompt = page.getByRole("textbox", { name: "Prompt", exact: true });
    await prompt.fill("A lake at dawn");
    await page.getByRole("button", { name: /Generate.*96 credits/ }).click();
    await expect(
      page.getByRole("alert").filter({ hasText: message }),
    ).toBeVisible();
    await expect(prompt).toHaveValue("A lake at dawn");
    await expect(page.getByRole("button", { name: /Generate/ })).toBeEnabled();
  });

test("a failed realtime run preserves the draft without submitting again", async ({
  page,
}) => {
  const message = "The video model rejected the request.";
  const release = await mockVideoRun(page, message);
  await page.route("**/api/account", (route) =>
    route.fulfill({
      json: {
        id: "test-user",
        name: "Test",
        email: "test@example.com",
        ...paidAccount,
      },
    }),
  );
  let submissions = 0;
  await page.route("**/api/videos", (route) => {
    submissions++;
    return route.fulfill({ status: 202, json: handle });
  });
  await page.goto("/create-video");
  await expect(page.getByLabel("Account", { exact: true })).toBeVisible();
  const prompt = page.getByRole("textbox", { name: "Prompt", exact: true });
  await prompt.fill("Light on water");
  const button = page.getByRole("button", { name: /Generate.*96 credits/ });
  await button.click();
  await expect(page.getByText(/Rendering video/)).toBeVisible();
  release();
  await expect(
    page.getByRole("alert").filter({ hasText: message }),
  ).toBeVisible();
  await expect(prompt).toHaveValue("Light on water");
  await expect(button).toBeEnabled();
  expect(submissions).toBe(1);
});

test("My Creations reconnects to a running clip and enables download on completion", async ({
  page,
}) => {
  const release = await mockVideoRun(page);
  await page.route("**/api/account", (route) =>
    route.fulfill({
      json: {
        id: "test-user",
        name: "Test",
        email: "test@example.com",
        ...paidAccount,
      },
    }),
  );
  await page.route("**/api/videos", (route) =>
    route.fulfill({
      json: [
        {
          id: handle.id,
          settings: newDraft(),
          references: [],
          model: "Veo 3.1 Fast",
          status: "rendering",
          run: handle,
        },
      ],
    }),
  );
  await page.route("**/api/videos/video-1/media*", (route) =>
    route.fulfill({
      path: "public/media/sunset.mp4",
      contentType: "video/mp4",
    }),
  );
  await page.goto("/my-creations");
  await expect(page.getByText("Rendering video")).toBeVisible();
  await expect(page.getByText("MP4")).toHaveCount(0);
  release();
  await expect(page.getByText("MP4")).toBeVisible();
  await expect(page.locator("video")).toBeVisible();
});

test("Cinema Studio submits the selected shot and restores it from My Creations", async ({
  page,
}) => {
  const scene = "A motorcycle glides through rain at night";
  const shot = {
    Camera: "Sony Venice",
    Lens: "Vintage",
    "Focal length": "85mm",
    Aperture: "f/4",
    Movement: "Tracking",
    Lighting: "Neon",
    "Film look": "Commercial",
  };
  const release = await mockVideoRun(page, undefined, "cinema-studio");
  await page.route("**/api/account", (route) =>
    route.fulfill({
      json: {
        id: "cinema-user",
        name: "Director",
        email: "director@example.com",
        ...paidAccount,
      },
    }),
  );
  await page.route("**/api/videos/video-1/media*", (route) =>
    route.fulfill({
      path: "public/media/sunset.mp4",
      contentType: "video/mp4",
    }),
  );
  let submitted: FormData | undefined;
  await page.route("**/api/videos", async (route) => {
    const request = route.request();
    if (request.method() === "GET")
      return route.fulfill({
        json: [
          {
            id: handle.id,
            model: "Seedance 2.5",
            references: [],
            status: "ready",
            settings: {
              studio: "cinema-studio",
              prompt: scene,
              model: "Auto",
              seconds: 10,
              ratio: "9:16",
              quality: "1080p",
              audio: false,
              shot,
            },
          },
        ],
      });
    submitted = await new Response(request.postData(), {
      headers: { "Content-Type": request.headers()["content-type"] },
    }).formData();
    await route.fulfill({ status: 202, json: handle });
  });
  await page.goto("/cinema-studio");
  await expect(page.getByLabel("Account", { exact: true })).toBeVisible();
  await page.getByRole("combobox", { name: "Model" }).click();
  await expect(page.getByRole("option", { name: /^Veo/ })).toBeDisabled();
  await page.keyboard.press("Escape");
  await page.getByLabel("Scene description").fill(scene);
  for (const name of ["Neon chase", "Sony Venice", "Vintage"])
    await page.getByRole("button", { name, exact: true }).click();
  await choose(page, /Focal length/, /^85mm/);
  await choose(page, /Aperture/, /^f\/4$/);
  await choose(page, /Duration/, /^10s/);
  await choose(page, /Aspect ratio/, /^9:16/);
  await choose(page, /Resolution/, /^1080p/);
  await page.getByRole("switch", { name: "Synchronized audio" }).click();
  await page.getByRole("button", { name: /Generate.*560 credits/ }).click();
  await expect(page.getByText(/Planning your shot with Gemini/)).toBeVisible();
  expect(Object.fromEntries(submitted!)).toMatchObject({
    studio: "cinema-studio",
    model: "Auto",
    prompt: scene,
    seconds: "10",
    ratio: "9:16",
    quality: "1080p",
    audio: "false",
  });
  expect(JSON.parse(String(submitted!.get("shot")))).toEqual(shot);
  release();
  await expect(
    page.getByLabel("Generated video", { exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Edit shot" }).click();
  await expect(
    page.getByLabel("Focal length").locator('[data-slot="select-value"]'),
  ).toHaveText("85mm");
  await page.goto("/my-creations");
  await page.getByText("Reuse settings").click();
  await expect(page).toHaveURL(/cinema-studio\?copy=/);
  await expect(page.getByLabel("Scene description")).toHaveValue(scene);
  await expect(
    page.getByLabel("Aperture").locator('[data-slot="select-value"]'),
  ).toHaveText("f/4");
  await expect(
    page.getByRole("button", { name: "Sony Venice" }),
  ).toHaveAttribute("aria-pressed", "true");
});

test("Ads Studio restores a creator draft, sends the product and plays a simulated ad", async ({
  page,
}) => {
  const release = await mockVideoRun(page, undefined, "ads-studio");
  await page.route("**/api/account", (route) =>
    route.fulfill({
      json: {
        id: "ad-creator",
        name: "Creator",
        email: "creator@example.com",
        ...paidAccount,
      },
    }),
  );
  let body: FormData | undefined;
  await page.route("**/api/videos", async (route) => {
    const req = route.request();
    if (req.method() === "GET") return route.fulfill({ json: [] });
    body = await submittedForm(req);
    await route.fulfill({ status: 202, json: handle });
  });
  await page.route("**/api/videos/video-1/media*", (route) =>
    route.fulfill({
      path: "public/media/sunset.mp4",
      contentType: "video/mp4",
    }),
  );
  await page.goto("/ads-studio");
  await expect(page.getByLabel("Account", { exact: true })).toBeVisible();
  await expect(
    page.getByRole("tab", { name: "UGC & Creator Ads" }),
  ).toHaveAttribute("aria-selected", "true");
  const woman = page.getByRole("button", { name: "Woman holding product" });
  await woman.click();
  await page.getByLabel("Product description").fill("VELUNE Eau de Parfum");
  await page.getByLabel("Audience").fill("Perfume lovers");
  await page
    .getByLabel("Product 1", { exact: true })
    .setInputFiles("public/media/perfume.webp");
  await page
    .getByLabel("Product 3", { exact: true })
    .setInputFiles("public/media/serum.webp");
  await expect(page.getByLabel("Remove Product 3")).toBeVisible();
  await page.getByLabel("Presenter appearance").fill("Short curls");
  await choose(page, /Voice/, /^Warm/);
  await page.getByLabel("Language", { exact: true }).fill("English");
  const script = page.getByLabel("Spoken script");
  await script.fill("Here is VELUNE.");
  const audio = page.getByRole("switch", { name: "Synchronized audio" });
  await audio.click();
  await expect(script).toHaveCount(0);
  await audio.click();
  await expect(script).toHaveValue("Here is VELUNE.");
  await page.reload();
  await expect(woman).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByLabel("Remove Product 1")).toBeVisible();
  await expect(script).toHaveValue("Here is VELUNE.");
  await page.getByRole("button", { name: /Generate/ }).click();
  await expect(page.getByText(/Reviewing product photos/)).toBeVisible();
  expect(body?.get("studio")).toBe("ads-studio");
  expect(body?.get("Product 3")).toBeInstanceOf(File);
  expect(body?.has("Product 2")).toBe(false);
  await page.getByLabel("Remove Product 1").click();
  expect(body?.get("Product 1")).toBeInstanceOf(File);
  expect(body?.has("firstFrame")).toBe(false);
  expect(JSON.parse(String(body?.get("ad")))).toMatchObject({
    template: "Woman holding product",
    product: "VELUNE Eau de Parfum",
    audience: "Perfume lovers",
    creator: {
      appearance: "Short curls",
      voice: "Warm",
      language: "English",
      script: "Here is VELUNE.",
    },
  });
  release();
  await expect(
    page.getByLabel("Generated video", { exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Compare product" }).click();
  const review = page.getByRole("region", { name: "Submitted product photos" });
  await expect(review.getByRole("img", { name: "perfume.webp" })).toBeVisible();
  await review.getByRole("button", { name: "Show Product 3" }).click();
  await expect(review.getByRole("img", { name: "serum.webp" })).toBeVisible();
  await page.getByRole("button", { name: "Hide photos" }).click();
  await expect(review).toHaveCount(0);
  await page.getByRole("button", { name: "Edit shot" }).click();
  await expect(woman).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("tab", { name: "Product commercials" }).click();
  await page.getByRole("button", { name: "Luxury perfume" }).click();
  await expect(script).toHaveCount(0);
  await expect(page.getByLabel("Creative direction")).toHaveValue(/Glide/);
});

for (const width of [390, 1440])
  test(`Motion Transfer previews both references and follows one realtime render at ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 920 });
    const release = await mockVideoRun(page, undefined, "motion-transfer");
    await page.route("**/api/account", (route) =>
      route.fulfill({
        json: {
          id: "motion-user",
          name: "Creator",
          email: "creator@example.com",
          ...paidAccount,
        },
      }),
    );
    const movementId = crypto.randomUUID();
    let uploaded = 0;
    let queued = 0;
    let body: FormData | undefined;
    const url = "https://private.example/movement";
    await page.route("**/api/videos/motion", async (route) => {
      const req = route.request();
      const form = await submittedForm(req);
      if (form.has("file")) {
        uploaded = (form.get("file") as File).size;
        return route.fulfill({ json: { movementId } });
      }
      expect(form.get("type")).toBe("video/mp4");
      expect(Number(form.get("size"))).toBeGreaterThan(0);
      return route.fulfill({ json: { movementId, url } });
    });
    await page.route(url, (route) => {
      if (width === 390) return route.abort();
      const headers = {
        "access-control-allow-origin": "*",
        "access-control-allow-methods": "PUT",
        "access-control-allow-headers": "content-type",
      };
      if (route.request().method() === "PUT")
        uploaded = route.request().postDataBuffer()?.length ?? 0;
      return route.fulfill({ status: 204, headers });
    });
    await page.route("**/api/videos", async (route) => {
      const req = route.request();
      if (req.method() === "GET") return route.fulfill({ json: [] });
      queued++;
      body = await submittedForm(req);
      await route.fulfill({ status: 202, json: handle });
    });
    await page.route("**/api/videos/video-1/media*", (route) =>
      route.fulfill({
        path: "public/media/sunset.mp4",
        contentType: "video/mp4",
      }),
    );
    await page.goto("/motion-transfer");
    await expect(page.getByLabel("Account", { exact: true })).toBeVisible();
    const generate = page.getByRole("button", {
      name: /Generate.*240 credits/,
    });
    await generate.click();
    await expect(
      page.getByText("Add a subject photo and a movement video."),
    ).toBeVisible();
    await page
      .getByLabel("Movement video", { exact: true })
      .setInputFiles("public/media/sunset.mp4");
    await expect(page.getByLabel("Remove Movement video")).toBeVisible();
    await page
      .getByLabel("Subject photo", { exact: true })
      .setInputFiles("public/media/bloom.webp");
    await expect(page.getByLabel("Remove Subject photo")).toBeVisible();
    const transfer = page.getByRole("radio", { name: "Motion Transfer" });
    const swap = page.getByRole("radio", { name: "Character Swap" });
    await expect(transfer).toBeChecked();
    if (width === 390) {
      await choose(page, /Duration/, /^6s/);
      await choose(page, /Aspect ratio/, /^9:16/);
      await expect(
        page.getByRole("button", { name: /Generate.*180 credits/ }),
      ).toBeVisible();
    }
    await page.getByText("Character Swap", { exact: true }).click();
    await expect(swap).toBeChecked();
    await expect(page.getByText("8s · Original ratio")).toBeVisible();
    await expect(page.getByLabel("Duration", { exact: true })).toHaveCount(0);
    await expect(page.getByLabel("Aspect ratio", { exact: true })).toHaveCount(
      0,
    );
    await expect(generate).toBeVisible();
    await expect(page.getByText(/Keep the scene and motion/)).toBeVisible();
    await expect(page.getByLabel("Remove New character")).toBeVisible();
    if (width === 1440) await swap.press("ArrowLeft");
    const labels =
      width === 390
        ? ["New character", "Original video"]
        : ["Subject photo", "Movement video"];
    await page.reload();
    await expect(width === 390 ? swap : transfer).toBeChecked();
    await expect(page.getByLabel("Remove " + labels[1])).toBeVisible();
    if (width === 390)
      await page.getByRole("button", { name: "Preview & examples" }).click();
    await expect(page.locator("figure figcaption")).toHaveText(labels);
    if (width === 390) await page.keyboard.press("Escape");
    await generate.click();
    await expect(page.getByText(/Analyzing movement and timing/)).toBeVisible();
    await expect(generate).toBeDisabled();
    expect(uploaded).toBeGreaterThan(0);
    expect(queued).toBe(1);
    expect(body?.get("studio")).toBe("motion-transfer");
    expect(body?.get("motionMode")).toBe(
      width === 390 ? "character-swap" : "motion-transfer",
    );
    expect(body?.get("ratio")).toBe(width === 390 ? "adaptive" : "16:9");
    expect(body?.get("seconds")).toBe("8");
    expect(body?.get("movementId")).toBe(movementId);
    expect(body?.get("subjectPhoto")).toBeInstanceOf(File);
    expect(body?.get("prompt")).toBe("");
    expect(body?.has("firstFrame")).toBe(false);
    expect(body?.has("Movement video")).toBe(false);
    release();
    await expect(
      page.getByLabel("Generated video", { exact: true }),
    ).toBeVisible();
    await page.getByRole("button", { name: "Edit shot" }).click();
    await expect(page.locator("figure figcaption")).toHaveText(labels);
  });

test("Character Swap shows the corrected render error beside Generate and keeps the draft", async ({
  page,
}) => {
  const reason =
    "Seedance 2.5 rejected fixed timing and framing for a video edit.";
  const release = await mockVideoRun(
    page,
    "Review your inputs before submitting a new request.",
    "motion-transfer",
  );
  await page.route("**/api/account", (route) =>
    route.fulfill({
      json: {
        id: "swap-error-user",
        name: "Test",
        email: "swap@example.com",
        ...paidAccount,
      },
    }),
  );
  let submitted = 0;
  const url = "https://private.example/swap";
  await page.route("**/api/videos/motion", (route) =>
    route.fulfill({ json: { movementId: crypto.randomUUID(), url } }),
  );
  await page.route(url, (route) =>
    route.fulfill({
      status: 204,
      headers: {
        "access-control-allow-origin": "*",
        "access-control-allow-methods": "PUT",
        "access-control-allow-headers": "content-type",
      },
    }),
  );
  await page.route("**/api/videos", (route) => {
    if (route.request().method() === "POST") {
      submitted++;
      return route.fulfill({ status: 202, json: handle });
    }
    return route.fulfill({
      json: submitted
        ? [
            {
              id: handle.id,
              status: "failed",
              errorMessage: reason,
              settings: {
                studio: "motion-transfer",
                motionMode: "character-swap",
                prompt: "",
                quality: "720p",
                audio: true,
              },
            },
          ]
        : [],
    });
  });
  await page.goto("/motion-transfer");
  await expect(page.getByLabel("Account", { exact: true })).toBeVisible();
  await page.getByText("Character Swap", { exact: true }).click();
  await page
    .getByLabel("New character", { exact: true })
    .setInputFiles("public/media/bloom.webp");
  await expect(page.getByLabel("Remove New character")).toBeVisible();
  await page
    .getByLabel("Original video", { exact: true })
    .setInputFiles("public/media/sunset.mp4");
  await page.getByRole("button", { name: /Generate.*240 credits/ }).click();
  await expect(page.getByText(/Analyzing movement/)).toBeVisible();
  release();
  const alert = page.getByRole("alert").filter({ hasText: reason });
  await expect(alert).toBeVisible();
  await expect(page).toHaveURL(/motion-transfer/);
  await page.getByRole("radio", { name: "Character Swap" }).press("ArrowLeft");
  await expect(alert).toHaveCount(0);
  await page
    .getByRole("radio", { name: "Motion Transfer" })
    .press("ArrowRight");
  await expect(alert).toBeVisible();
  await page.reload();
  await expect(alert).toBeVisible();
  await page.getByLabel("Dismiss render error").click();
  await expect(alert).toHaveCount(0);
  await page.reload();
  await expect(page.getByLabel("Remove New character")).toBeVisible();
  await expect(page.getByLabel("Remove Original video")).toBeVisible();
  await expect(alert).toHaveCount(0);
  expect(submitted).toBe(1);
});
