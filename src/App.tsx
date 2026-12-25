import { useMemo, useRef, useState } from "react";
import { countStates, findPlace, KINDS, label, places, search, type Kind, type Place } from "./places";
import TravelMap from "./TravelMap";
import { parseTravels, useTravels } from "./travels";

const TITLE: Record<Kind, string> = { airports: "Airports", states: "States", cities: "Cities" };
const ONE: Record<Kind, string> = { airports: "Airport", states: "State", cities: "City" };
const HINT: Record<Kind, string> = {
  airports: "Click an airport on the map to add it. Zoom in to see smaller ones.",
  states: "Click a state on the map to add it.",
  cities: "Click a city on the map to add it. Zoom in to see smaller ones.",
};

export default function App() {
  const { travels, update, saveFailed } = useTravels();
  const [mode, setMode] = useState<Kind>("airports");
  const [query, setQuery] = useState("");
  const [target, setTarget] = useState<{ place: Place } | null>(null);
  const [message, setMessage] = useState<{ text: string; undo?: Place } | null>(null);
  const file = useRef<HTMLInputElement>(null);

  const results = useMemo(() => search(query), [query]);
  const visited = travels[mode].map((id) => findPlace(mode, id)!).reverse();
  const has = (p: Place) => travels[p.kind].includes(p.id);
  const count = (kind: Kind) =>
    kind === "states" ? countStates(travels.states) : travels[kind].length;
  const total = KINDS.reduce((sum, kind) => sum + travels[kind].length, 0);

  const toggle = (place: Place) => {
    const adding = !has(place);
    update((now) => {
      const others = now[place.kind].filter((id) => id !== place.id);
      return { ...now, [place.kind]: adding ? [...others, place.id] : others };
    });
    setMessage({ text: `${adding ? "Added" : "Removed"} ${label(place)}`, undo: place });
  };

  const show = (place: Place) => {
    setMode(place.kind);
    setTarget({ place });
  };

  const download = () => {
    const url = URL.createObjectURL(
      new Blob([JSON.stringify(travels, null, 2)], { type: "application/json" }),
    );
    const link = document.createElement("a");
    link.href = url;
    link.download = "travels.json";
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const restore = async (backup: File) => {
    try {
      const saved = parseTravels(await backup.text());
      const merge = (kind: Kind, now: string[]) => [...new Set([...now, ...saved[kind]])];
      update((now) => ({
        airports: merge("airports", now.airports),
        states: merge("states", now.states),
        cities: merge("cities", now.cities),
      }));
      setMessage({ text: "Backup restored. Places already on the map were kept." });
    } catch {
      setMessage({ text: "That file isn't a backup from this map. Nothing was changed." });
    }
  };

  return (
    <main className="app">
      <section className="panel">
        <h1>Where I've been</h1>

        <div className="tabs" role="group" aria-label="What to add">
          {KINDS.map((kind) => (
            <button key={kind} aria-pressed={mode === kind} onClick={() => setMode(kind)}>
              <strong>{count(kind)}</strong>
              {TITLE[kind]}
            </button>
          ))}
        </div>

        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search by name or airport code"
          aria-label="Search airports, states and cities"
        />

        <div className="list">
          {query.trim() ? (
            results.length ? (
              <ul>
                {results.map((p) => (
                  <Row key={p.kind + p.id} place={p} tag={ONE[p.kind]} onShow={show}>
                    <button
                      className={has(p) ? "" : "add"}
                      aria-label={`${has(p) ? "Remove" : "Add"} ${label(p)}`}
                      onClick={() => {
                        if (!has(p)) show(p);
                        toggle(p);
                      }}
                    >
                      {has(p) ? "Remove" : "Add"}
                    </button>
                  </Row>
                ))}
              </ul>
            ) : (
              <p>Nothing matches "{query.trim()}". Try the nearest bigger city or the airport code.</p>
            )
          ) : (
            <>
              <p>{HINT[mode]}</p>
              {mode === "states" && travels.states.length > 0 && (
                <p>{places.states.length - 1 - count("states")} of 50 to go.</p>
              )}
              <ul>
                {visited.map((p) => (
                  <Row key={p.id} place={p} onShow={show}>
                    <button aria-label={`Remove ${label(p)}`} onClick={() => toggle(p)}>
                      Remove
                    </button>
                  </Row>
                ))}
              </ul>
            </>
          )}
        </div>

        <footer>
          {saveFailed ? (
            <p role="alert">
              This browser isn't letting the map save. Download a backup before you close the page.
            </p>
          ) : (
            <p>Saved in this browser only.</p>
          )}
          <button onClick={download} disabled={total === 0}>
            Download backup
          </button>
          <button onClick={() => file.current!.click()}>Restore</button>
          <input
            ref={file}
            type="file"
            accept=".json,application/json"
            hidden
            onChange={(e) => {
              const backup = e.target.files?.[0];
              e.target.value = ""; // so the same file can be picked again
              if (backup) void restore(backup);
            }}
          />
        </footer>
      </section>

      <div className="stage">
        <TravelMap travels={travels} mode={mode} target={target} onToggle={toggle} />
        <div className="message" role="status">
          {message && (
            <p>
              {message.text}
              {message.undo && <button onClick={() => toggle(message.undo!)}>Undo</button>}
            </p>
          )}
        </div>
      </div>
    </main>
  );
}

function Row(props: {
  place: Place;
  tag?: string;
  onShow: (place: Place) => void;
  children: React.ReactNode;
}) {
  const { place, tag, onShow, children } = props;
  const detail = [tag, place.area].filter(Boolean).join(" in ");
  return (
    <li>
      <button className="where" onClick={() => onShow(place)}>
        <b>{place.kind === "airports" ? `${place.id} ${place.name}` : place.name}</b>
        {detail && <span>{detail}</span>}
      </button>
      {children}
    </li>
  );
}
