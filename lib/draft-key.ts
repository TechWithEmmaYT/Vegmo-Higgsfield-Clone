import { delMany, getMany, keys, setMany } from "idb-keyval";
import { roles } from "./references";
import type { Studio, Draft } from "./vegmo";

export function draftKey(studio: Studio, id: string, owner?: string) {
  const scope = owner ? "vegmo-user:" + owner : "vegmo-v1";
  return [scope, studio, id].join(":");
}

export async function clearLocalDrafts(owner: string) {
  if (!owner) return;
  const ids = await keys();
  await delMany(
    ids.filter(
      (key) =>
        typeof key === "string" && key.startsWith("vegmo-user:" + owner + ":"),
    ),
  );
}

export async function readDraft(studio: Studio, id: string, owner?: string) {
  const key = draftKey(studio, id, owner);
  const suffixes = ["", ...roles[studio]];
  const source = draftKey(studio, id);
  const incoming = owner && sessionStorage.getItem("vegmo-claim") === source;
  if (incoming) {
    const guestKeys = suffixes.map((suffix) => source + suffix);
    const guest = await getMany<Draft | File>(guestKeys);
    if (guest.some(Boolean)) {
      const entries: [string, Draft | File | undefined][] = guest.map(
        (value, i) => [key + suffixes[i], value],
      );
      await setMany(entries);
      await delMany(guestKeys);
      sessionStorage.removeItem("vegmo-claim");
      return guest;
    }
    sessionStorage.removeItem("vegmo-claim");
  }
  return getMany<Draft | File>(suffixes.map((suffix) => key + suffix));
}
