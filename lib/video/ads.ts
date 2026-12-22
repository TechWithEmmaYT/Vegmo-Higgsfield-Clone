import type { Draft } from "../vegmo";

export const commercials = {
  "Luxury perfume": {
    image: "perfume",
    prompt:
      "Glide past the glass in warm, dappled light. Slowly reveal the label.",
  },
  "Sneaker reveal": {
    image: "sneaker",
    prompt: "Orbit the suspended shoe as a wave breaks around the sole.",
  },
  Skincare: {
    image: "serum",
    prompt:
      "Follow a droplet in soft window light, then focus on the packaging.",
  },
  "Food commercial": {
    image: "food",
    prompt:
      "Push in through rising steam to reveal the texture in warm side light.",
  },
  "Tech launch": {
    image: "tech",
    prompt:
      "Sweep a narrow rim light across the silhouette as the product rotates.",
  },
};

export const creatorAds = {
  "Woman holding product": {
    image: "creator-woman",
    prompt:
      "An adult woman films a casual review on her phone’s front camera in a bedroom with photos and warm fairy lights. She smiles at the lens and holds the product closer to the phone than her face. Keep the label facing forward and her fingers clear of it. Use natural daylight and subtle handheld movement.",
  },
  "Man holding product": {
    image: "creator-man",
    prompt:
      "An adult man films at eye level in natural morning light. He lifts the product into view, points out one detail and holds it steady with the front facing the lens.",
  },
  "Product unboxing": {
    image: "creator-unboxing",
    prompt:
      "Film from above a sunlit wooden desk. Two hands part the tissue paper and lift the product from its open box. Pause with the product facing the camera.",
  },
  "Product demonstration": {
    image: "creator-demo",
    prompt:
      "Start close on the product in a real home setting. Show one natural use in a single, clear hand movement. Let the camera settle on the product for the last beat.",
  },
  "Talking to camera": {
    image: "creator-talk",
    prompt:
      "An adult creator addresses the phone camera at eye level in a bright apartment. Use natural eye contact, a small conversational gesture and a relaxed smile as they hold up the product.",
  },
  "Get ready with me": {
    image: "creator-routine",
    prompt:
      "Follow an adult creator getting ready at a dressing mirror in warm morning light. They pick up the product, work it into their routine and show the front to the camera.",
  },
};

export const productRoles = ["Product 1", "Product 2", "Product 3"] as const;
export const adTemplates = { ...commercials, ...creatorAds };
export type AdTemplate = keyof typeof adTemplates;
export const adStyles = [
  "Editorial",
  "Lifestyle",
  "Minimal",
  "High energy",
  "Luxury",
] as const;
export const voiceStyles = [
  "Natural",
  "Warm",
  "Energetic",
  "Calm",
  "Confident",
] as const;
export const isCreatorAd = (template?: string) =>
  !!template && Object.hasOwn(creatorAds, template);

export function adCategory(draft: Draft): "creator" | "product" {
  if (draft.template)
    return isCreatorAd(draft.template) ? "creator" : "product";
  return draft.adMode ?? "creator";
}

export function adBrief(draft: Draft) {
  return {
    template: draft.template,
    product: draft.product,
    audience: draft.audience,
    style: draft.settings.Style || "Editorial",
    creator:
      adCategory(draft) === "creator"
        ? {
            appearance: draft.settings.Appearance || "",
            ...(draft.audio && {
              voice: draft.settings.Voice || "Natural",
              language: draft.settings.Language || "",
              script: draft.settings.Script || "",
            }),
          }
        : undefined,
  };
}
