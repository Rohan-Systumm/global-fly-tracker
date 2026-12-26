import type { FeatureCollection, MultiPolygon, Polygon, Position } from "geojson";
import { feature } from "topojson-client";
import type { GeometryCollection, Topology } from "topojson-specification";
import usAtlas from "us-atlas/states-10m.json";
import worldAtlas from "world-atlas/countries-50m.json";
import airportRows from "./data/airports.json";
import canada from "./data/canada.json";
import centers from "./data/centers.json";
import cityRows from "./data/cities.json";
import india from "./data/india.json";
import southAsia from "./data/south-asia.json";

export type Kind = "airports" | "states" | "cities";
export const KINDS: Kind[] = ["airports", "states", "cities"];

export type Place = {
  kind: Kind;
  id: string;
  name: string;
  /** City and state for an airport, state or country for a city, "Canada" or "India" for their states. */
  area: string;
  lat: number;
  lng: number;
};

type Shapes = FeatureCollection<Polygon | MultiPolygon, { name: string }>;

/** Outlines that cross the date line carry on past 180 instead of jumping back across the map. */
function unwrap(ring: Position[]): Position[] {
  const crosses = ring.some(([lng], i) => i > 0 && Math.abs(lng - ring[i - 1][0]) > 180);
  return crosses ? ring.map(([lng, lat]) => [lng < 0 ? lng + 360 : lng, lat]) : ring;
}

function shapes(atlas: unknown, object: string): Shapes {
  const topology = atlas as Topology<Record<string, GeometryCollection<{ name: string }>>>;
  const all = feature(topology, topology.objects[object]) as Shapes;
  for (const { geometry } of all.features) {
    if (geometry.type === "Polygon") geometry.coordinates = geometry.coordinates.map(unwrap);
    else geometry.coordinates = geometry.coordinates.map((piece) => piece.map(unwrap));
  }
  return all;
}

const DC = "11";
const all = shapes(usAtlas, "states");
const canadian = (canada as unknown as Shapes).features;
const TERRITORIES = ["CA-YT", "CA-NT", "CA-NU"];
const isProvince = (id: string) => id.startsWith("CA-");
const UNION_TERRITORIES = ["AN", "CH", "DH", "DL", "JK", "LA", "LD", "PY"].map((code) => `IN-${code}`);
const isIndian = (id: string) => id.startsWith("IN-");
/** The 50 states, D.C., Canada's 10 provinces and India's 36 states and union territories. US ids above 56 are territories. */
export const stateShapes: Shapes = {
  ...all,
  features: [
    ...all.features.filter((f) => Number(f.id) <= 56),
    ...canadian.filter((f) => !TERRITORIES.includes(String(f.id))),
    ...(india as unknown as Shapes).features,
  ],
};

const world = shapes(worldAtlas, "countries");
/** India's neighbours, without Kashmir. India itself is drawn state by state. See scripts/build-data.mjs. */
const redrawn = (southAsia as unknown as Shapes).features;
const replaced = ["840", "124", "356", "010", ...redrawn.map((f) => String(f.id))];
/** Land that can't be marked: the northern territories and every country but the US, Canada and India. */
export const countryShapes: Shapes = {
  ...world,
  features: [
    ...world.features.filter(
      (f) => !replaced.includes(String(f.id)) && f.properties.name !== "Siachen Glacier",
    ),
    ...redrawn,
    ...canadian.filter((f) => TERRITORIES.includes(String(f.id))),
  ],
};

const points = (kind: Kind, rows: unknown) =>
  (rows as [string, string, string, number, number][]).map(
    ([id, name, area, lat, lng]): Place => ({ kind, id, name, area, lat, lng }),
  );

/** Airports and cities are listed most important first. */
export const places: Record<Kind, Place[]> = {
  airports: points("airports", airportRows),
  cities: points("cities", cityRows),
  states: stateShapes.features
    .map((f): Place => {
      const id = String(f.id);
      const [lat, lng] = (centers as unknown as Record<string, [number, number]>)[id];
      const area = isProvince(id) ? "Canada" : isIndian(id) ? "India" : "";
      return { kind: "states", id, name: f.properties.name, area, lat, lng };
    })
    .sort((a, b) => a.name.localeCompare(b.name)),
};

const index = Object.fromEntries(
  KINDS.map((kind) => [kind, new Map(places[kind].map((p) => [p.id, p]))]),
) as Record<Kind, Map<string, Place>>;

export const findPlace = (kind: Kind, id: string) => index[kind].get(id);

/** D.C. can be marked, but it isn't one of the 50. */
export const countStates = (ids: string[]) => ids.filter((id) => id !== DC).length;

/** "US states: 15 of 50. Provinces: 2 of 10." Leaves out countries with nothing marked. */
export function tally(ids: string[]) {
  const territories = ids.filter((id) => UNION_TERRITORIES.includes(id)).length;
  const groups: [string, number, number][] = [
    ["US states", ids.filter((id) => id !== DC && !isProvince(id) && !isIndian(id)).length, 50],
    ["Provinces", ids.filter(isProvince).length, 10],
    ["Indian states", ids.filter(isIndian).length - territories, 28],
    ["Union territories", territories, 8],
  ];
  return groups
    .filter(([, count]) => count > 0)
    .map(([name, count, all]) => `${name}: ${count} of ${all}`)
    .join(". ");
}

const KIND_NAME: Record<Kind, string> = { airports: "Airport", states: "State", cities: "City" };
export const kindName = (p: Place) =>
  p.kind !== "states"
    ? KIND_NAME[p.kind]
    : isProvince(p.id)
      ? "Province"
      : UNION_TERRITORIES.includes(p.id)
        ? "Union territory"
        : "State";

const firstOf = (kind: Kind) => {
  const waiting = new Set(places.states.map((s) => s.name));
  return places[kind].filter((p) => waiting.delete(p.area.split(", ").at(-1)!));
};
/** The main airport and biggest city of each state and province. They get a dot before anything else. */
export const leads = { airports: firstOf("airports"), cities: firstOf("cities") };

export const label = (p: Place) =>
  p.kind === "airports" ? `${p.id}, ${p.name}` : p.area ? `${p.name}, ${p.area}` : p.name;

const plain = (s: string) =>
  s
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase();

const haystack = KINDS.flatMap((kind) =>
  places[kind].map((place) => ({
    place,
    code: kind === "airports" ? place.id.toLowerCase() : "",
    name: plain(place.name),
    area: plain(place.area),
  })),
);

export function search(query: string, limit = 12): Place[] {
  const q = plain(query.trim());
  if (!q) return [];
  const hits: { place: Place; score: number }[] = [];
  for (const { place, code, name, area } of haystack) {
    let score = -1;
    if (code === q || name === q) score = 0;
    else if (name.startsWith(q) || area.startsWith(q)) score = 1;
    else if (q.length > 1 && `${name}, ${area}`.includes(q)) score = 2;
    if (score >= 0) hits.push({ place, score });
  }
  return hits
    .sort((a, b) => a.score - b.score)
    .slice(0, limit)
    .map((h) => h.place);
}
