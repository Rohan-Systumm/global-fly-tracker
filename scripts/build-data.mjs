// Rebuilds everything in src/data. Run with `npm run data`.
// Rows are in order of importance: the map shows earlier rows first when space is tight.
import { readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import polylabel from "polylabel";
import { feature } from "topojson-client";

const require = createRequire(import.meta.url);
const json = (path) => JSON.parse(readFileSync(new URL(path, import.meta.url), "utf8"));
const ourAirports = (name) => json(`../node_modules/airports-json/data/${name}.json`);

const region = new Map(ourAirports("regions").map((r) => [r.code, r.name]));
const country = new Map(ourAirports("countries").map((c) => [c.code, c.name]));
country.set("GE", "Georgia (country)"); // not the state
const place = (cc, sub) =>
  cc === "US" || cc === "CA" ? (region.get(`${cc}-${sub}`) ?? country.get(cc)) : country.get(cc);
const round = (n) => Math.round(Number(n) * 1000) / 1000;

const major = json("./major-airports.json");
const airportRank = (a) => {
  const i = major.indexOf(a.iata_code);
  if (i >= 0) return i;
  return a.type === "large_airport" ? 1000 : 2000;
};
const airports = ourAirports("airports")
  .filter((a) => a.iata_code && a.scheduled_service === "yes" && /^(large|medium)_/.test(a.type))
  .sort((a, b) => airportRank(a) - airportRank(b))
  .map((a) => {
    const where = place(a.iso_country, a.iso_region.split("-")[1]);
    const area = [a.municipality, where].filter(Boolean).join(", ");
    return [a.iata_code, a.name, area, round(a.latitude_deg), round(a.longitude_deg)];
  });

// GeoNames numbers Canadian provinces instead of using their postal codes.
const province = {
  "01": "AB", "02": "BC", "03": "MB", "04": "NB", "05": "NL", "07": "NS",
  "08": "ON", "09": "PE", "10": "QC", "11": "SK", "12": "YT", "13": "NT", "14": "NU",
};
const boroughs = ["Brooklyn", "Queens", "Manhattan", "The Bronx", "Staten Island"];
const isBorough = (c) => c.country === "US" && c.adminCode === "NY" && boroughs.includes(c.name);
// Neighbourhoods that GeoNames lists as cities.
const notCities = ["Ironville", "West Gulfport", "South Portland Gardens", "East Concord", "Fallingbrook", "Weirton Heights"];
const isMajorCity = (c) => {
  if (c.featureCode === "PPLX") return false; // a neighbourhood, not a city
  if (isBorough(c)) return false;
  if (c.featureCode === "PPLC") return true;
  if (c.country === "US" && c.featureCode === "PPLA") return true;
  return c.population >= (c.country === "US" || c.country === "CA" ? 75_000 : 150_000);
};
const CITIES_PER_STATE = 6; // the biggest ones, however small, so no state is left empty
const isState = (c) => (c.country === "US" && c.adminCode !== "DC") || (c.country === "CA" && province[c.adminCode]);
const perState = new Map();
const cities = require("all-the-cities")
  .filter((c) => c.featureCode !== "PPLX" && c.population > 0 && !notCities.includes(c.name))
  .sort((a, b) => b.population - a.population)
  .filter((c) => {
    const state = `${c.country}-${c.adminCode}`;
    const have = perState.get(state) ?? 0;
    const keep = isMajorCity(c) || (isState(c) && !isBorough(c) && have < CITIES_PER_STATE);
    if (keep) perState.set(state, have + 1);
    return keep;
  })
  .map((c) => {
    const sub = c.country === "CA" ? province[c.adminCode] : c.adminCode;
    const [lng, lat] = c.loc.coordinates;
    return [String(c.cityId), c.name, place(c.country, sub) ?? c.country, round(lat), round(lng)];
  });

for (const [name, rows] of Object.entries({ airports, cities })) {
  const ids = new Set(rows.map((r) => r[0]));
  if (ids.size !== rows.length) throw new Error(`${name}: duplicate ids`);
  const body = rows.map((r) => JSON.stringify(r)).join(",\n");
  writeFileSync(new URL(`../src/data/${name}.json`, import.meta.url), `[\n${body}\n]\n`);
  console.log(name, rows.length);
}

// Canada and the lakes, from Natural Earth. The US comes straight from the us-atlas package.
const northAmerica = json("../node_modules/sane-topojson/dist/north-america_50m.json");
const roundAll = (c) => (Array.isArray(c) ? c.map(roundAll) : round(c));
const shapes = (topology, object, keep, properties) => ({
  type: "FeatureCollection",
  features: feature(topology, topology.objects[object])
    .features.filter(keep)
    .map((f) => ({
      type: "Feature",
      id: properties(f).id,
      properties: { name: properties(f).name },
      geometry: { type: f.geometry.type, coordinates: roundAll(f.geometry.coordinates) },
    })),
});
const canada = shapes(northAmerica, "subunits", (f) => f.properties.gu === "CAN", (f) => ({
  id: `CA-${f.id}`,
  name: region.get(`CA-${f.id}`),
}));
const lakes = shapes(northAmerica, "lakes", (f) => f.geometry, () => ({}));

// The most central point of each state's largest piece, so its dot never sits on a border or in water.
const usAtlas = json("../node_modules/us-atlas/states-10m.json");
const mercator = ([lng, lat]) => [lng, (Math.log(Math.tan(Math.PI / 4 + (lat * Math.PI) / 360)) * 180) / Math.PI];
const unproject = ([x, y]) => [round((Math.atan(Math.exp((y * Math.PI) / 180)) * 360) / Math.PI - 90), round(x)];
const area = ([ring]) =>
  Math.abs(ring.reduce((sum, [x, y], i) => sum + x * ring.at(i - 1)[1] - ring.at(i - 1)[0] * y, 0));
const centers = Object.fromEntries(
  [...feature(usAtlas, usAtlas.objects.states).features, ...canada.features].map((f) => {
    const { type, coordinates } = f.geometry;
    const pieces = (type === "Polygon" ? [coordinates] : coordinates).map((p) => p.map((r) => r.map(mercator)));
    const largest = pieces.reduce((a, b) => (area(b) > area(a) ? b : a));
    return [f.id, unproject(polylabel(largest, 0.01))];
  }),
);

for (const [name, data] of Object.entries({ canada, lakes, centers })) {
  writeFileSync(new URL(`../src/data/${name}.json`, import.meta.url), `${JSON.stringify(data)}\n`);
}
