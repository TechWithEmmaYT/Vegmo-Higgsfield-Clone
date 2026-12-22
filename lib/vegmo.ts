import type { MotionMode } from "./references";
import { commercials, type AdTemplate } from "./video/ads";
export { models } from "./video/models";
import type { ModelChoice } from "./video/models";
import { Clapperboard, Video, ScanLine, Megaphone } from "lucide-react";

export const studios = {
  "create-video": {
    title: "Create Video",
    icon: Video,
    description: "From text or images",
    art: "orbit",
    heading: "Seedance 2.5",
    action: "Try Seedance 2.5",
  },
  "cinema-studio": {
    title: "Cinema Studio",
    icon: Clapperboard,
    description: "Direct every shot",
    art: "ronin",
    heading: "Cinema Studio",
    action: "Open Cinema Studio",
  },
  "ads-studio": {
    title: "Ads Studio",
    icon: Megaphone,
    description: "Product to video",
    art: "sneaker",
    heading: "Ads Studio",
    action: "Open Ads Studio",
  },
  "motion-transfer": {
    title: "Motion Transfer",
    icon: ScanLine,
    description: "Animate a subject",
    art: "dance",
    heading: "Motion Transfer",
    action: "Try Motion Transfer",
  },
};
export type Studio = keyof typeof studios;
export const modes = Object.keys(studios) as Studio[];
export const pages = [...modes, "my-creations"] as const;
export type Page = (typeof pages)[number] | "explore";
export const art = (id: string) => "/media/" + id + ".webp";
export type Example = {
  id: string;
  title: string;
  studio: Studio;
  prompt: string;
  category: string;
  seconds: number;
  template?: AdTemplate;
  video?: string;
};
export const examples: Example[] = [
  {
    id: "race",
    title: "Tokyo Drift",
    studio: "cinema-studio",
    category: "Action",
    seconds: 8,
    prompt:
      "Track a red sports car through Tokyo at blue hour. Keep the lens low and let the neon lights streak past the windows.",
  },
  {
    id: "bloom",
    title: "Petal Rush",
    studio: "create-video",
    category: "Fashion",
    seconds: 6,
    prompt:
      "Push in on a sunlit fashion portrait against a pale blue sky. A breeze carries white flower petals across her face.",
  },
  {
    id: "whale",
    title: "Above the Clouds",
    studio: "create-video",
    category: "Fantasy",
    seconds: 10,
    prompt:
      "A hiker looks up from a green hill as a huge whale drifts through rose-colored clouds. Slowly tilt the camera up.",
  },
  {
    id: "dance",
    title: "Air Time",
    studio: "motion-transfer",
    category: "Action",
    seconds: 4,
    prompt:
      "Match the timing of the dance reference, holding the airborne pose for a beat against an orange wall.",
  },
  {
    id: "perfume",
    title: "Liquid Gold",
    studio: "ads-studio",
    category: "Product",
    seconds: 6,
    template: "Luxury perfume",
    prompt: commercials["Luxury perfume"].prompt,
  },
  {
    id: "surf",
    title: "Inside the Wave",
    studio: "cinema-studio",
    category: "Action",
    seconds: 8,
    prompt:
      "Follow a surfer inside a translucent turquoise barrel. Spray hits the lens as sunlight breaks through the wave.",
  },
  {
    id: "train",
    title: "Last Train Home",
    studio: "create-video",
    category: "Animation",
    seconds: 8,
    prompt:
      "Hand-painted anime. A passenger watches the sunset from a train as reflections of a coastal town pass over the window.",
  },
  {
    id: "wolf",
    title: "Winter Eyes",
    studio: "cinema-studio",
    category: "Nature",
    seconds: 6,
    prompt:
      "Slowly approach an arctic wolf in a snowstorm. Keep the eyes sharp as snowflakes blow across the frame.",
  },
  {
    id: "sunset",
    title: "Cloud Study",
    studio: "create-video",
    category: "Nature",
    seconds: 8,
    prompt:
      "Lock off a wide landscape shot. Clouds race across a sunset, reflected on the surface of a still lake.",
    video: "/media/sunset.mp4",
  },
  {
    id: "orbit",
    title: "Orbital Dawn",
    studio: "create-video",
    category: "Sci-Fi",
    seconds: 8,
    prompt:
      "An astronaut gazes up as the sun rises over a blue planet. Slowly push in on the warm reflections in her visor.",
  },
  {
    id: "ronin",
    title: "Crimson Sun",
    studio: "cinema-studio",
    category: "Action",
    seconds: 8,
    prompt:
      "Low angle on a lone samurai under a straw hat. Black leaves whip across a red sky and the camera arcs around the sword.",
  },
  {
    id: "sneaker",
    title: "Ice Breaker",
    studio: "ads-studio",
    category: "Product",
    seconds: 6,
    template: "Sneaker reveal",
    prompt: commercials["Sneaker reveal"].prompt,
  },
];

export type Draft = {
  prompt: string;
  model: ModelChoice;
  seconds: number;
  ratio: string;
  quality: string;
  audio: boolean;
  settings: Record<string, string>;
  example?: string;
  template?: AdTemplate;
  motionMode?: MotionMode;
  lastSwapId?: string | null;
  adMode?: "creator" | "product";
  otherAd?: { template?: AdTemplate; prompt: string };
  product: string;
  audience: string;
};
export function newDraft(example?: Example): Draft {
  return {
    prompt: example?.prompt ?? "",
    model: example?.id === "orbit" ? "Seedance 2.5" : "Auto",
    seconds: example?.seconds ?? 8,
    ratio: "16:9",
    quality: "720p",
    audio: true,
    example: example?.id,
    template: example?.template,
    product: "",
    audience: "",
    settings: {
      Camera: "ARRI Alexa",
      Lens: "Anamorphic",
      "Focal length": "35mm",
      Aperture: "f/2.8",
      Movement: example?.id === "race" ? "Tracking" : "Dolly",
      Lighting: example?.id === "race" ? "Neon" : "Golden hour",
      "Film look": "Cinematic",
    },
  };
}
export { quote } from "./video/models";
