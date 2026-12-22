import { useEffect, useState } from "react";
import { get, set } from "idb-keyval";

export function useBookmarks() {
  const [saved, update] = useState<string[]>([]);
  const [error, warn] = useState("");
  useEffect(() => {
    let active = true;
    get<string[]>("bookmarks")
      .then((ids) => {
        if (active && ids) update(ids);
      })
      .catch(() => warn("Saved examples are unavailable in this browser."));
    return () => {
      active = false;
    };
  }, []);
  function toggle(id: string) {
    const next = saved.includes(id)
      ? saved.filter((key) => key !== id)
      : [...saved, id];
    update(next);
    set("bookmarks", next).catch(() =>
      warn("Bookmarks will only last until you leave this page."),
    );
  }
  return { saved, toggle, error };
}
