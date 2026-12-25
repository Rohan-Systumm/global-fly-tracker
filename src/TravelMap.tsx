import L from "leaflet";
import { useEffect, useRef } from "react";
import type { GeoJsonObject } from "geojson";
import lakes from "./data/lakes.json";
import {
  countryShapes,
  findPlace,
  label,
  leads,
  places,
  stateShapes,
  type Kind,
  type Place,
} from "./places";
import type { Travels } from "./travels";

const START: L.LatLngBoundsExpression = [
  [25, -126],
  [54, -58],
];
const MARK: Record<Kind, string> = {
  airports:
    '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21 16v-2l-8-5V3.5a1.5 1.5 0 0 0-3 0V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5z"/></svg>',
  states: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9.5 19 3 12.5l2.6-2.6 3.9 3.9 8.9-8.9L21 7.5z"/></svg>',
  cities: "",
};

// Dot size matches .tm-dot in styles.css. It is the same before and after marking.
const DOT = 18;
const SPACING = 34; // closest two unvisited dots may sit, in pixels

/** Unvisited places with room for a dot at this zoom, so the map never turns into confetti. */
function thinOut(map: L.Map, kind: Kind, zoom: number): Place[] {
  if (kind === "states") return places.states;
  const grid = new Map<string, L.Point[]>();
  const first = new Set(leads[kind]);
  const fits = (place: Place) => {
    // Each state's own dot may sit closer, right up to touching, so small states keep theirs.
    const gap = first.has(place) ? DOT : SPACING;
    const at = map.project([place.lat, place.lng], zoom);
    const cx = Math.floor(at.x / SPACING);
    const cy = Math.floor(at.y / SPACING);
    for (let x = cx - 1; x <= cx + 1; x++) {
      for (let y = cy - 1; y <= cy + 1; y++) {
        if (grid.get(`${x},${y}`)?.some((other) => other.distanceTo(at) < gap)) return false;
      }
    }
    const key = `${cx},${cy}`;
    grid.set(key, [...(grid.get(key) ?? []), at]);
    return true;
  };
  // Airports are listed most important first, so from far out only the well-known ones show.
  const rest = kind === "airports" && zoom < 5.5 ? places.airports.slice(0, 300) : places[kind];
  return [...leads[kind].filter(fits), ...rest.filter((p) => !first.has(p) && fits(p))];
}

type Props = {
  travels: Travels;
  /** The kind of place a click records. */
  mode: Kind;
  /** False on the published map, which visitors can only look at. */
  editable: boolean;
  /** A new object each time, so the same place can be shown twice. */
  target: { place: Place } | null;
  onToggle: (place: Place) => void;
};

export default function TravelMap({ travels, mode, editable, target, onToggle }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const map = useRef<L.Map>(null);
  const states = useRef<L.GeoJSON>(null);
  const latest = useRef({ mode, editable, onToggle });
  latest.current = { mode, editable, onToggle };

  useEffect(() => {
    const m = L.map(box.current!, {
      minZoom: 2,
      maxZoom: 11,
      zoomSnap: 0.5,
      maxBounds: [
        [-65, -200],
        [85, 200],
      ],
      attributionControl: false,
      renderer: L.svg({ padding: 0.6 }), // draw past the edges so panning shows no gaps
    }).fitBounds(START);
    map.current = m;
    L.control
      .attribution({ prefix: false, position: "bottomright" })
      .addAttribution("Natural Earth, US Census Bureau, OurAirports, GeoNames")
      .addTo(m);

    const countries = L.geoJSON(countryShapes, { interactive: false, style: { className: "country" } }).addTo(m);
    states.current = L.geoJSON(stateShapes, {
      style: { className: "state" },
      onEachFeature: (shape, layer) => {
        const place = findPlace("states", String(shape.id))!;
        layer.bindTooltip(label(place), { sticky: true });
        layer.on("tooltipopen", () => {
          if (latest.current.mode !== "states") layer.closeTooltip();
        });
        layer.on("click", () => {
          const { mode, editable, onToggle } = latest.current;
          if (editable && mode === "states") onToggle(place);
        });
      },
    }).addTo(m);
    const lakeStyle = { interactive: false, style: { className: "lake" } };
    L.geoJSON(lakes as unknown as GeoJsonObject, lakeStyle).addTo(m).bringToBack();
    // Above Canada, whose outlines run across the lakes, and below the US, whose outlines follow the shore.
    states.current.eachLayer((layer) => {
      const path = layer as L.Path & { feature: GeoJSON.Feature };
      if (String(path.feature.id).startsWith("CA-")) path.bringToBack();
    });
    countries.bringToBack();

    const resize = new ResizeObserver(() => m.invalidateSize());
    resize.observe(box.current!);
    return () => {
      resize.disconnect();
      m.remove();
    };
  }, []);

  useEffect(() => {
    const visited = new Set(travels.states);
    states.current!.eachLayer((layer) => {
      const path = layer as L.Path & { feature: GeoJSON.Feature };
      path.getElement()?.classList.toggle("visited", visited.has(String(path.feature.id)));
    });
  }, [travels.states]);

  useEffect(() => {
    const m = map.current!;
    const layer = L.layerGroup().addTo(m);
    let candidates: { zoom: number; list: Place[] } | null = null;

    const dot = (place: Place, visited: boolean) => {
      const marker = L.marker([place.lat, place.lng], {
        icon: L.divIcon({
          className: `tm-dot ${place.kind} ${visited ? "visited" : ""}`,
          html: `<i>${visited ? MARK[place.kind] : ""}</i>`,
          iconSize: [26, 26], // the click area, a little larger than the dot
        }),
        keyboard: false, // the search box is the keyboard route, not hundreds of tab stops
        zIndexOffset: visited ? 10_000 : 0,
      });
      marker.bindTooltip(label(place), { direction: "top", offset: [0, -10] });
      if (editable) marker.on("click", () => latest.current.onToggle(place));
      marker.addTo(layer);
    };

    const draw = () => {
      layer.clearLayers();
      const visited = new Set(travels[mode]);
      const view = m.getBounds().pad(0.2);
      const show = (p: Place, marked: boolean) => {
        if (view.contains([p.lat, p.lng])) dot(p, marked);
      };
      if (editable) {
        const zoom = m.getZoom();
        if (candidates?.zoom !== zoom) candidates = { zoom, list: thinOut(m, mode, zoom) };
        for (const p of candidates.list) if (!visited.has(p.id)) show(p, false);
      }
      for (const id of visited) show(findPlace(mode, id)!, true);
    };

    draw();
    m.on("moveend", draw);
    return () => {
      m.off("moveend", draw);
      layer.remove();
    };
  }, [travels, mode, editable]);

  useEffect(() => {
    if (!target) return;
    const { place } = target;
    const animate = !matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (place.kind !== "states") {
      map.current!.flyTo([place.lat, place.lng], 7, { animate, duration: 1 });
      return;
    }
    states.current!.eachLayer((layer) => {
      const shape = layer as L.Polygon & { feature: GeoJSON.Feature };
      if (String(shape.feature.id) !== place.id) return;
      // Alaska's islands cross the date line, which would stretch its bounds around the world.
      const bounds = place.name === "Alaska" ? L.latLngBounds([52, -170], [71, -130]) : shape.getBounds();
      map.current!.flyToBounds(bounds, { animate, duration: 1, maxZoom: 6, padding: [40, 40] });
    });
  }, [target]);

  return <div ref={box} className="tm-map" data-mode={editable ? mode : undefined} role="region" aria-label="Map of places visited" />;
}
