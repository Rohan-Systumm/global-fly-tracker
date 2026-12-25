import type { FeatureCollection, MultiPolygon, Polygon } from "geojson";
import { feature } from "topojson-client";
import type { GeometryCollection, Topology } from "topojson-specification";
import usAtlas from "us-atlas/states-10m.json";
import worldAtlas from "world-atlas/countries-50m.json";
import airportRows from "./data/airports.json";
import cityRows from "./data/cities.json";

export type Kind = "airports" | "states" | "cities";
export const KINDS: Kind[] = ["airports", "states", "cities"];

export type Place = {
  kind: Kind;
  id: string;
  name: string;
  /** City and state for an airport, state or country for a city. */
  area: string;
  lat: number;
  lng: number;
};

type Shapes = FeatureCollection<Polygon | MultiPolygon, { name: string }>;

function shapes(atlas: unknown, object: string): Shapes {
  const topology = atlas as Topology<Record<string, GeometryCollection<{ name: string }>>>;
  return feature(topology, topology.objects[object]) as Shapes;
}

const DC = "11";
const all = shapes(usAtlas, "states");
/** The 50 states and Washington, D.C. Ids above 56 are territories. */
export const stateShapes: Shapes = {
  ...all,
  features: all.features.filter((f) => Number(f.id) <= 56),
};

const world = shapes(worldAtlas, "countries");
/** Every country but the US, which is drawn from the state shapes instead. */
export const countryShapes: Shapes = {
  ...world,
  features: world.features.filter((f) => f.id !== "840" && f.id !== "010"),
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
      return { kind: "states", id, name: f.properties.name, area: "", lat: 0, lng: 0 };
    })
    .sort((a, b) => a.name.localeCompare(b.name)),
};

const index = Object.fromEntries(
  KINDS.map((kind) => [kind, new Map(places[kind].map((p) => [p.id, p]))]),
) as Record<Kind, Map<string, Place>>;

export const findPlace = (kind: Kind, id: string) => index[kind].get(id);

/** D.C. can be marked, but it isn't one of the 50. */
export const countStates = (ids: string[]) => ids.filter((id) => id !== DC).length;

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
