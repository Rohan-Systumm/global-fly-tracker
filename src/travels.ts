import { useCallback, useEffect, useState } from "react";
import { findPlace, KINDS, type Kind } from "./places";

/** Ids of the places visited, oldest first. */
export type Travels = Record<Kind, string[]>;

const KEY = "travels-v1";
const OLD_AIRPORTS_KEY = "visited-airports-v1"; // from the first version of this app

/** Reads saved data or a backup file. Throws if it isn't one. Drops ids the map doesn't know. */
export function parseTravels(text: string): Travels {
  const data: unknown = JSON.parse(text);
  if (typeof data !== "object" || data === null || !KINDS.some((k) => k in data)) {
    throw new Error("Not a travel map backup");
  }
  const read = (kind: Kind) => {
    const ids = (data as Partial<Record<Kind, unknown>>)[kind];
    if (!Array.isArray(ids)) return [];
    return [...new Set(ids.map(String))].filter((id) => findPlace(kind, id));
  };
  return { airports: read("airports"), states: read("states"), cities: read("cities") };
}

function load(): Travels {
  const empty: Travels = { airports: [], states: [], cities: [] };
  let saved: string | null = null;
  try {
    saved = localStorage.getItem(KEY);
    if (saved) return parseTravels(saved);
    const old = localStorage.getItem(OLD_AIRPORTS_KEY);
    return old ? parseTravels(`{"airports":${old}}`) : empty;
  } catch {
    // Keep a copy of anything unreadable, so the next save doesn't destroy it.
    try {
      if (saved) localStorage.setItem(`${KEY}-unreadable`, saved);
    } catch {
      // Storage is blocked. The save below reports it.
    }
    return empty;
  }
}

export function useTravels() {
  const [travels, setTravels] = useState(load);
  const [saveFailed, setSaveFailed] = useState(false);

  // Saving happens only on a change, never on load, so opening the page can't wipe anything.
  const update = useCallback((change: (current: Travels) => Travels) => {
    setTravels((current) => {
      const next = change(current);
      try {
        localStorage.setItem(KEY, JSON.stringify(next));
        setSaveFailed(false);
      } catch {
        setSaveFailed(true);
      }
      return next;
    });
  }, []);

  // Pick up changes made in another tab instead of overwriting them later.
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === KEY) setTravels(load());
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  return { travels, update, saveFailed };
}
