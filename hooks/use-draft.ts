import { useState, useEffect, useRef } from "react";
import { set, del, setMany } from "idb-keyval";
import { draftKey, readDraft } from "@/lib/draft-key";
import { newDraft, type Draft, type Example, type Studio } from "@/lib/vegmo";
import {
  inspectFile,
  roles,
  type Role,
  type References,
} from "@/lib/references";

export function useDraft(
  studio: Studio,
  example?: Example,
  copy?: string,
  owner?: string,
) {
  const id = copy || example?.id || "draft";
  const key = draftKey(studio, id, owner);
  const [draft, update] = useState(() => newDraft(example));
  const [files, replace] = useState<References>({});
  const [sourceSeconds, setSourceSeconds] = useState<number>();
  const [ready, loaded] = useState(false);
  const [warning, warn] = useState("");
  const current = useRef(draft);
  function storageError() {
    warn(
      "Browser storage is unavailable. Keep this tab open to avoid losing your draft.",
    );
  }
  useEffect(() => {
    let active = true;
    readDraft(studio, id, owner)
      .then(async ([saved, ...assets]) => {
        if (!active) return;
        if (saved && !(saved instanceof File)) {
          current.current = saved;
          update(saved);
        }
        const restored: References = {};
        roles[studio].forEach((role, index) => {
          const asset = assets[index];
          if (asset instanceof File) restored[role] = asset;
        });
        const movement = restored["Movement video"];
        if (movement) {
          const seconds = await inspectFile(movement, true).catch(
            () => undefined,
          );
          if (!active) return;
          if (!seconds) {
            delete restored["Movement video"];
            warn(
              "Could not restore the original video. Please attach it again.",
            );
          }
          setSourceSeconds(seconds);
        }
        replace(restored);
      })
      .catch(storageError)
      .finally(() => {
        if (active) loaded(true);
      });
    return () => {
      active = false;
    };
  }, [studio, id, owner]);
  function edit(change: Partial<Draft>) {
    current.current = { ...current.current, ...change };
    update(current.current);
    set(key, current.current).catch(storageError);
  }
  function attach(role: Role, file?: File, duration?: number) {
    if (studio === "motion-transfer") edit({ lastSwapId: null });
    if (role === "Movement video") setSourceSeconds(duration);
    replace((previous) => {
      const next = { ...previous };
      if (file) next[role] = file;
      else delete next[role];
      return next;
    });
    const write = file ? set(key + role, file) : del(key + role);
    write.catch(storageError);
  }

  async function save() {
    try {
      const entries: [string, Draft | File][] = [[key, draft]];
      for (const [role, asset] of Object.entries(files))
        entries.push([key + role, asset]);
      await setMany(entries);
      return true;
    } catch {
      storageError();
      return false;
    }
  }

  return { draft, edit, files, attach, sourceSeconds, save, ready, warning };
}
