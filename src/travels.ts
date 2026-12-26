import { useCallback, useEffect, useState } from "react";
import { findPlace, KINDS, type Kind } from "./places";
import { extract, isPng } from "./pngData";

/** Ids of the places visited, oldest first. */
export type Travels = Record<Kind, string[]>;

const KEY = "travels-v1";
const DRAFT_KEY = "travels-draft-v1"; // edits to a published map, with the version they started from
const OLD_AIRPORTS_KEY = "visited-airports-v1"; // from the first version of this app
export const NONE: Travels = { airports: [], states: [], cities: [] };

const byKind = (fn: (kind: Kind) => string[]): Travels => ({
  airports: fn("airports"),
  states: fn("states"),
  cities: fn("cities"),
});

function clean(data: unknown): Travels {
  if (typeof data !== "object" || data === null || !KINDS.some((k) => k in data)) {
    throw new Error("Not a travel map file");
  }
  return byKind((kind) => {
    const ids = (data as Partial<Record<Kind, unknown>>)[kind];
    if (!Array.isArray(ids)) return [];
    return [...new Set(ids.map(String))].filter((id) => findPlace(kind, id));
  });
}

/** Reads saved data. Throws if it isn't a map. Drops ids the map doesn't know. */
export const parseTravels = (text: string) => clean(JSON.parse(text));

/** Reads a saved picture or a travels.json file. Throws if it holds no map. */
export async function readFile(file: File): Promise<Travels> {
  const bytes = new Uint8Array(await file.arrayBuffer());
  const text = isPng(bytes) ? extract(bytes) : new TextDecoder().decode(bytes);
  return parseTravels(text ?? "");
}

export const merge = (a: Travels, b: Travels) =>
  byKind((kind) => [...new Set([...a[kind], ...b[kind]])]);

/** Repeats the edits made since `base` on top of a newer published map. */
const rebase = (draft: Travels, base: Travels, published: Travels) =>
  byKind((kind) => {
    const kept = published[kind].filter(
      (id) => draft[kind].includes(id) || !base[kind].includes(id),
    );
    const added = draft[kind].filter((id) => !base[kind].includes(id));
    return [...new Set([...kept, ...added])];
  });

function load(published: Travels | null): Travels {
  const key = published ? DRAFT_KEY : KEY;
  let saved: string | null = null;
  try {
    saved = localStorage.getItem(key);
    if (published) {
      if (!saved) return published;
      const { base, draft } = JSON.parse(saved) as { base: unknown; draft: unknown };
      return rebase(clean(draft), clean(base), published);
    }
    if (saved) return parseTravels(saved);
    const old = localStorage.getItem(OLD_AIRPORTS_KEY);
    return old ? parseTravels(`{"airports":${old}}`) : NONE;
  } catch {
    // Keep a copy of anything unreadable, so the next save doesn't destroy it.
    try {
      if (saved) localStorage.setItem(`${key}-unreadable`, saved);
    } catch {
      // Storage is blocked. The save below reports it.
    }
    return published ?? NONE;
  }
}

/** `published` is the owner's map that everyone sees, or null for a map that belongs to this browser. */
export function useTravels(published: Travels | null, editable: boolean) {
  const [travels, setTravels] = useState(() => (published && !editable ? published : load(published)));
  const [saveFailed, setSaveFailed] = useState(false);

  // Saving happens only on a change, never on load, so opening the page can't wipe anything.
  const update = useCallback(
    (change: (current: Travels) => Travels) => {
      setTravels((current) => {
        const next = change(current);
        try {
          if (published) {
            localStorage.setItem(DRAFT_KEY, JSON.stringify({ base: published, draft: next }));
          } else {
            localStorage.setItem(KEY, JSON.stringify(next));
          }
          setSaveFailed(false);
        } catch {
          setSaveFailed(true);
        }
        return next;
      });
    },
    [published],
  );

  // Pick up changes made in another tab instead of overwriting them later.
  useEffect(() => {
    if (!editable) return;
    const onStorage = (e: StorageEvent) => {
      if (e.key === (published ? DRAFT_KEY : KEY)) setTravels(load(published));
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, [published, editable]);

  return { travels, update, saveFailed };
}
