import type { Studio } from "./vegmo";
export const routes = {
  home: "/",
  creations: "/my-creations",
  pricing: "/pricing",
  studio: (studio: Studio, example?: string) =>
    "/" + studio + (example ? "?example=" + encodeURIComponent(example) : ""),
};
