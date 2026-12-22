import { stripeClient } from "@better-auth/stripe/client";
import { createAuthClient } from "better-auth/react";
import { draftKey } from "./draft-key";
import { examples, modes } from "./vegmo";

export const authClient = createAuthClient({
  plugins: [stripeClient({ subscription: true })],
});

export function prepareAuthRedirect() {
  const url = new URL(window.location.href);

  // Only the draft open at sign-in should move into the user's library.
  const studio = modes.find((id) => url.pathname === "/" + id);
  if (studio) {
    const example = examples.find(
      (item) =>
        item.studio === studio && item.id === url.searchParams.get("example"),
    );
    const copy = url.searchParams.get("copy")?.match(/^[a-f0-9-]{36}$/i)?.[0];
    sessionStorage.setItem(
      "vegmo-claim",
      draftKey(studio, copy ?? example?.id ?? "draft"),
    );
  } else {
    sessionStorage.removeItem("vegmo-claim");
  }
  return url.href;
}
