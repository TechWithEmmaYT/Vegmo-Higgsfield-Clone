import { test, expect } from "@playwright/test";
import { readFile } from "node:fs/promises";
import { adDirectionInput } from "../lib/video/ad-direction";
import {
  adBrief,
  adTemplates,
  isCreatorAd,
  type AdTemplate,
} from "../lib/video/ads";
import { videoInputSchema } from "../lib/video/input";
import { newDraft, type Draft } from "../lib/vegmo";

const urls = [1, 2, 3].map(
  (i) => "https://example.invalid/product-" + i + ".jpg",
);

function parseBrief(overrides: Partial<Draft>) {
  const draft = {
    ...newDraft(),
    product: "VELUNE perfume",
    audience: "Perfume lovers",
    ...overrides,
  };
  const photo = new File(["product"], "product.jpg", { type: "image/jpeg" });
  return videoInputSchema.parse({
    requestId: crypto.randomUUID(),
    studio: "ads-studio",
    ad: JSON.stringify(adBrief(draft)),
    model: draft.model,
    ratio: draft.ratio,
    quality: draft.quality,
    seconds: String(draft.seconds),
    audio: String(draft.audio),
    prompt: draft.prompt,
    "Product 1": photo,
    "Product 2": photo,
    "Product 3": photo,
  });
}

test("every template adds exactly its own style image after three distinct product references", async () => {
  const templates = Object.keys(adTemplates) as AdTemplate[];
  expect(templates).toHaveLength(11);
  for (const template of templates) {
    const settings = parseBrief({
      template,
      prompt: adTemplates[template].prompt,
    });
    const { messages, instructions } = await adDirectionInput(settings, urls);
    const content = messages[0].content;
    const files = content.filter((p) => p.type === "file");
    expect(files).toHaveLength(4);
    expect(files.slice(0, 3).map((p) => String(p.data))).toEqual(urls);
    const expected = await readFile(
      "public/media/" + adTemplates[template].image + ".webp",
    );
    expect(expected.toString("ascii", 8, 12)).toBe("WEBP");
    expect(files[3].mediaType).toBe("image/webp");
    expect(expected.equals(files[3].data as Buffer)).toBe(true);
    expect(content.at(-2)).toMatchObject({
      type: "text",
      text: expect.stringContaining("style only"),
    });
    expect(instructions).toContain(
      isCreatorAd(template) ? "authentic phone footage" : "No people",
    );
  }
});

test("no template needs no style image and distinguishes a new presenter from product only", async () => {
  for (const adMode of ["creator", "product"] as const) {
    const settings = parseBrief({ adMode, prompt: "" });
    const { messages, instructions } = await adDirectionInput(settings, urls);
    expect(messages[0].content.filter((p) => p.type === "file")).toHaveLength(
      3,
    );
    expect(instructions).toContain(
      adMode === "creator" ? "original adult presenter" : "No people",
    );
  }
});

test("choosing, clearing and switching ads preserves the creator and product drafts", async ({
  page,
}) => {
  await page.route("**/api/**", (route) =>
    route.fulfill({ status: 401, json: {} }),
  );
  await page.goto("/ads-studio");
  const presenter = page.getByLabel("Presenter appearance");
  const productTab = page.getByRole("tab", { name: "Product commercials" });
  const creatorTab = page.getByRole("tab", { name: "UGC & Creator Ads" });
  const card = page.getByRole("button", { name: "Woman holding product" });
  const direction = page.getByLabel("Creative direction");
  await expect(presenter).toBeVisible();
  await expect(page.getByLabel("Product 3", { exact: true })).toHaveCount(1);
  await card.click();
  await expect(direction).toHaveValue(/front camera/);
  await card.click();
  await expect(card).toHaveAttribute("aria-pressed", "false");
  await expect(direction).toHaveValue("");
  await direction.fill("A creator by the window");
  await productTab.click();
  await expect(presenter).toHaveCount(0);
  await expect(direction).toHaveValue("");
  await direction.fill("Warm backlight");
  await page.reload();
  await expect(productTab).toHaveAttribute("aria-selected", "true");
  await expect(direction).toHaveValue("Warm backlight");
  await creatorTab.click();
  await expect(direction).toHaveValue("A creator by the window");
  await expect(presenter).toBeVisible();
  await page.getByLabel("Product description").fill("VELUNE perfume");
  await page
    .getByLabel("Product 1", { exact: true })
    .setInputFiles("public/media/perfume.webp");
  await direction.fill("");
  await page.getByRole("button", { name: /Generate/ }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
});

test("Gemini receives visual details without the verbatim script", async () => {
  const settings = parseBrief({
    adMode: "creator",
    audio: true,
    settings: {
      Appearance: "Short curls",
      Script: "A line for the video model only.",
    },
  });
  const { messages } = await adDirectionInput(settings, urls.slice(0, 1));
  const brief = messages[0].content[0];
  expect(brief).toMatchObject({
    type: "text",
    text: expect.stringContaining("Short curls"),
  });
  expect(JSON.stringify(brief)).not.toContain(
    "A line for the video model only.",
  );
});
