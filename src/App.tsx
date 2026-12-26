import { useMemo, useRef, useState } from "react";
import {
  countProvinces,
  countStates,
  findPlace,
  KINDS,
  label,
  search,
  type Kind,
  type Place,
} from "./places";
import { drawPicture } from "./picture";
import TravelMap from "./TravelMap";
import { merge, NONE, readFile, useTravels, type Travels } from "./travels";

const TITLE: Record<Kind, string> = { airports: "Airports", states: "States", cities: "Cities" };
const ONE: Record<Kind, string> = { airports: "Airport", states: "State", cities: "City" };
const tagFor = (p: Place) => (p.kind === "states" && p.area ? "Province" : ONE[p.kind]);
const HINT: Record<Kind, string> = {
  airports: "Click an airport on the map to add it. Zoom in to see smaller ones.",
  states: "Click a state or province on the map to add it.",
  cities: "Click a city on the map to add it. Zoom in to see smaller ones.",
};

type Props = {
  /** look: the owner's map, for visitors. edit: the same, being edited. own: this browser's map. */
  view: "look" | "edit" | "own";
  published: Travels | null;
  /** Whose website the map is on, if it is on one. */
  owner?: string;
};

function save(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

export default function App({ view, published, owner }: Props) {
  const editable = view !== "look";
  const title = owner && view === "own" ? "Your map" : "Where I've been";
  const { travels, update, saveFailed } = useTravels(published, editable);
  const [mode, setMode] = useState<Kind>("airports");
  const [query, setQuery] = useState("");
  const [target, setTarget] = useState<{ place: Place } | null>(null);
  const [message, setMessage] = useState<{ text: string; undo?: () => void } | null>(null);
  const [drawing, setDrawing] = useState(false);
  const file = useRef<HTMLInputElement>(null);
  const box = useRef<HTMLDivElement>(null);

  const results = useMemo(() => search(query), [query]);
  const visited = travels[mode].map((id) => findPlace(mode, id)!).reverse();
  const has = (p: Place) => travels[p.kind].includes(p.id);
  const stateCount = countStates(travels.states);
  const provinceCount = countProvinces(travels.states);
  const count = (kind: Kind) =>
    kind === "states" ? stateCount + provinceCount : travels[kind].length;
  const total = KINDS.reduce((sum, kind) => sum + travels[kind].length, 0);

  const mark = (place: Place, adding: boolean) => {
    update((now) => {
      const others = now[place.kind].filter((id) => id !== place.id);
      return { ...now, [place.kind]: adding ? [...others, place.id] : others };
    });
    setMessage({ text: `${adding ? "Added" : "Removed"} ${label(place)}`, undo: () => mark(place, !adding) });
  };

  const toggle = (place: Place) => mark(place, !has(place));

  const show = (place: Place) => {
    setMode(place.kind);
    setTarget({ place });
  };

  const savePicture = async () => {
    setDrawing(true);
    try {
      save(await drawPicture(travels, box.current!), "travel-map.png");
      setMessage({ text: "Saved travel-map.png. Load it here any time to carry on." });
    } catch (error) {
      console.error(error);
      setMessage({ text: "The picture couldn't be made. Your places are still on the map." });
    }
    setDrawing(false);
  };

  const saveFile = () =>
    save(new Blob([JSON.stringify(travels, null, 2)], { type: "application/json" }), "travels.json");

  const loadFile = async (chosen: File) => {
    try {
      const loaded = await readFile(chosen);
      update((now) => merge(now, loaded));
      setMessage({ text: "Map loaded. Places you'd already marked were kept." });
    } catch {
      setMessage({
        text: "That file has no saved map in it. Use the original PNG, because apps that resend pictures often strip the map out.",
      });
    }
  };

  const clear = () => {
    const before = travels;
    update(() => NONE);
    setMessage({
      text: "Map cleared",
      undo: () => {
        update((now) => merge(before, now));
        setMessage({ text: "Your places are back" });
      },
    });
  };

  return (
    <div className="tm" ref={box}>
      <section className="tm-panel">
        <h1>{title}</h1>

        <div className="tm-tabs" role="group" aria-label="Kind of place">
          {KINDS.map((kind) => (
            <button key={kind} aria-pressed={mode === kind} onClick={() => setMode(kind)}>
              <strong>{count(kind)}</strong>
              {TITLE[kind]}
            </button>
          ))}
        </div>

        {editable && (
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by name or airport code"
            aria-label="Search airports, states, provinces and cities"
          />
        )}

        <div className="tm-list">
          {query.trim() ? (
            results.length ? (
              <ul>
                {results.map((p) => (
                  <Row key={p.kind + p.id} place={p} tag={tagFor(p)} onShow={show}>
                    <button
                      className={has(p) ? "" : "tm-add"}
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
              {editable && <p>{HINT[mode]}</p>}
              {!editable && visited.length === 0 && <p>Nothing marked here yet.</p>}
              {mode === "states" && travels.states.length > 0 && (
                <p>
                  {stateCount} of 50 states, {provinceCount} of 10 provinces.
                </p>
              )}
              <ul>
                {visited.map((p) => (
                  <Row key={p.id} place={p} onShow={show}>
                    {editable && (
                      <button aria-label={`Remove ${label(p)}`} onClick={() => toggle(p)}>
                        Remove
                      </button>
                    )}
                  </Row>
                ))}
              </ul>
            </>
          )}
        </div>

        {view === "look" && (
          <div className="tm-save">
            <p>Been places too? Mark them on a map of your own.</p>
            <a className="tm-main" href="#yours">
              Add yours
            </a>
          </div>
        )}
        {editable && (
          <div className="tm-save">
            {saveFailed ? (
              <p role="alert">
                This browser isn't keeping your places. Save a PNG before you close the page.
              </p>
            ) : (
              <p>
                {view === "edit"
                  ? "Only you see these edits until you publish travels.json."
                  : "Kept in this browser. Nobody else can see it."}
              </p>
            )}
            {view === "edit" && (
              <button className="tm-main" onClick={saveFile}>
                Download travels.json
              </button>
            )}
            <button
              className={view === "own" ? "tm-main" : ""}
              onClick={() => void savePicture()}
              disabled={total === 0 || drawing}
            >
              Save as PNG
            </button>
            <button onClick={() => file.current!.click()}>Load saved map</button>
            <button onClick={clear} disabled={total === 0}>
              Clear
            </button>
            {owner && <a href="#">Back to {owner}'s map</a>}
            <input
              ref={file}
              type="file"
              accept=".png,.json,image/png,application/json"
              hidden
              onChange={(e) => {
                const chosen = e.target.files?.[0];
                e.target.value = ""; // so the same file can be picked again
                if (chosen) void loadFile(chosen);
              }}
            />
          </div>
        )}
      </section>

      <div className="tm-stage">
        <TravelMap travels={travels} mode={mode} editable={editable} target={target} onToggle={toggle} />
        <div className="tm-message" role="status">
          {message && (
            <p>
              {message.text}
              {message.undo && <button onClick={message.undo}>Undo</button>}
            </p>
          )}
        </div>
      </div>
    </div>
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
      <button className="tm-where" onClick={() => onShow(place)}>
        <b>{place.kind === "airports" ? `${place.id} ${place.name}` : place.name}</b>
        {detail && <span>{detail}</span>}
      </button>
      {children}
    </li>
  );
}
