import L from "leaflet";
import { useEffect, useRef } from "react";
import lakes from "./data/lakes.json";
import { countryShapes, findPlace, label, places, stateShapes, type Kind, type Place } from "./places";
import type { Travels } from "./travels";

const LOWER_48: L.LatLngBoundsExpression = [
  [24.5, -125],
  [49.5, -66.5],
];
const PLANE =
  '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21 16v-2l-8-5V3.5a1.5 1.5 0 0 0-3 0V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5z"/></svg>';

const SPACING = 34; // closest two unvisited dots may sit, in pixels

/** Unvisited places with room for a dot at this zoom, so the map never turns into confetti. */
function thinOut(map: L.Map, kind: Kind, zoom: number): Place[] {
  const grid = new Map<string, L.Point[]>();
  return places[kind].filter((place) => {
    const at = map.project([place.lat, place.lng], zoom);
    const cx = Math.floor(at.x / SPACING);
    const cy = Math.floor(at.y / SPACING);
    for (let x = cx - 1; x <= cx + 1; x++) {
      for (let y = cy - 1; y <= cy + 1; y++) {
        if (grid.get(`${x},${y}`)?.some((other) => other.distanceTo(at) < SPACING)) return false;
      }
    }
    const key = `${cx},${cy}`;
    grid.set(key, [...(grid.get(key) ?? []), at]);
    return true;
  });
}

type Props = {
  travels: Travels;
  /** The kind of place a click records. */
  mode: Kind;
  /** A new object each time, so the same place can be shown twice. */
  target: { place: Place } | null;
  onToggle: (place: Place) => void;
};

export default function TravelMap({ travels, mode, target, onToggle }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const map = useRef<L.Map>(null);
  const states = useRef<L.GeoJSON>(null);
  const latest = useRef({ mode, onToggle });
  latest.current = { mode, onToggle };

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
    }).fitBounds(LOWER_48);
    map.current = m;
    L.control
      .attribution({ prefix: false, position: "bottomright" })
      .addAttribution("Natural Earth, US Census Bureau, OurAirports, GeoNames")
      .addTo(m);

    L.geoJSON(countryShapes, { interactive: false, style: { className: "country" } }).addTo(m);
    L.polygon(lakes as [number, number][][], { interactive: false, className: "lake" }).addTo(m);
    states.current = L.geoJSON(stateShapes, {
      style: { className: "state" },
      onEachFeature: (shape, layer) => {
        const place = findPlace("states", String(shape.id))!;
        layer.bindTooltip(place.name, { sticky: true });
        layer.on("tooltipopen", () => {
          if (latest.current.mode !== "states") layer.closeTooltip();
        });
        layer.on("click", () => {
          if (latest.current.mode === "states") latest.current.onToggle(place);
        });
      },
    }).addTo(m);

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
      const active = place.kind === mode;
      const size = visited ? 26 : 24;
      const marker = L.marker([place.lat, place.lng], {
        icon: L.divIcon({
          className: `dot ${place.kind} ${visited ? "visited" : ""}`,
          html: visited && place.kind === "airports" ? `<i>${PLANE}</i>` : "<i></i>",
          iconSize: [size, size],
        }),
        interactive: active,
        keyboard: false, // the search box is the keyboard route, not hundreds of tab stops
        zIndexOffset: (visited ? 10_000 : 0) + (active ? 20_000 : 0),
      });
      if (active) {
        marker.bindTooltip(label(place), { direction: "top", offset: [0, -10] });
        marker.on("click", () => latest.current.onToggle(place));
      }
      marker.addTo(layer);
    };

    const draw = () => {
      layer.clearLayers();
      const view = m.getBounds().pad(0.2);
      const inView = (p: Place) => view.contains([p.lat, p.lng]);
      for (const kind of ["cities", "airports"] as const) {
        const visited = new Set(travels[kind]);
        if (kind === mode) {
          const zoom = m.getZoom();
          if (candidates?.zoom !== zoom) candidates = { zoom, list: thinOut(m, kind, zoom) };
          for (const p of candidates.list) if (!visited.has(p.id) && inView(p)) dot(p, false);
        }
        for (const id of visited) {
          const p = findPlace(kind, id);
          if (p && inView(p)) dot(p, true);
        }
      }
    };

    draw();
    m.on("moveend", draw);
    return () => {
      m.off("moveend", draw);
      layer.remove();
    };
  }, [travels.airports, travels.cities, mode]);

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

  return <div ref={box} className="map" data-mode={mode} role="region" aria-label="Map of places visited" />;
}
