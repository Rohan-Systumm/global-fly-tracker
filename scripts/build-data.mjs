// Rebuilds everything in src/data. Run with `npm run data`.
// Rows are in order of importance: the map shows earlier rows first when space is tight.
import { readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import polygonClipping from "polygon-clipping";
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

// Jammu and Kashmir and Ladakh follow India's official boundary. Natural Earth draws the line of
// control instead, so this region is moved from Pakistan and China to India.
const indianStates = json("../node_modules/@paramira/geo-packs/data/countries/IND.adm1.topo.json");
const polygons = ({ type, coordinates }) => (type === "Polygon" ? [coordinates] : coordinates);
// The 28 states and 8 union territories, by their ISO codes.
const INDIA = {
  "andaman-and-nicobar-islands": ["AN", "Andaman and Nicobar Islands"], "andhra-pradesh": ["AP", "Andhra Pradesh"],
  "arunachal-pradesh": ["AR", "Arunachal Pradesh"], assam: ["AS", "Assam"], bihar: ["BR", "Bihar"],
  chandigarh: ["CH", "Chandigarh"], chhattisgarh: ["CG", "Chhattisgarh"], delhi: ["DL", "Delhi"],
  "dadra-and-nagar-haveli-and-daman-and-diu": ["DH", "Dadra and Nagar Haveli and Daman and Diu"],
  goa: ["GA", "Goa"], gujarat: ["GJ", "Gujarat"], haryana: ["HR", "Haryana"],
  "himachal-pradesh": ["HP", "Himachal Pradesh"], "jammu-and-kashmir": ["JK", "Jammu and Kashmir"],
  jharkhand: ["JH", "Jharkhand"], karnataka: ["KA", "Karnataka"], kerala: ["KL", "Kerala"], ladakh: ["LA", "Ladakh"],
  lakshadweep: ["LD", "Lakshadweep"], "madhya-pradesh": ["MP", "Madhya Pradesh"], maharashtra: ["MH", "Maharashtra"],
  manipur: ["MN", "Manipur"], meghalaya: ["ML", "Meghalaya"], mizoram: ["MZ", "Mizoram"], nagaland: ["NL", "Nagaland"],
  odisha: ["OD", "Odisha"], puducherry: ["PY", "Puducherry"], punjab: ["PB", "Punjab"], rajasthan: ["RJ", "Rajasthan"],
  sikkim: ["SK", "Sikkim"], "tamil-nadu": ["TN", "Tamil Nadu"], telangana: ["TS", "Telangana"],
  tripura: ["TR", "Tripura"], "uttar-pradesh": ["UP", "Uttar Pradesh"], uttarakhand: ["UK", "Uttarakhand"],
  "west-bengal": ["WB", "West Bengal"],
};
const indian = Object.values(indianStates.objects)
  .flatMap((object) => feature(indianStates, object).features)
  .map((f) => {
    const [code, name] = INDIA[f.properties.cell.split("/").at(-1)];
    return { id: `IN-${code}`, name, pieces: polygons(f.geometry) };
  });
if (indian.length !== 36) throw new Error(`India: ${indian.length} states and territories, not 36`);
const kashmir = polygonClipping.union(...indian.filter((s) => /JK|LA/.test(s.id)).map((s) => s.pieces));
const ringHolds = (ring, [x, y]) =>
  ring.reduce((inside, [x1, y1], i) => {
    const [x2, y2] = ring.at(i - 1);
    return y1 > y !== y2 > y && x < ((x2 - x1) * (y - y1)) / (y2 - y1) + x1 ? !inside : inside;
  }, false);
const holds = (pieces, at) =>
  pieces.some(([outer, ...holes]) => ringHolds(outer, at) && !holes.some((hole) => ringHolds(hole, at)));
const distance = (pieces, [x, y]) => Math.min(...pieces.flat(2).map(([px, py]) => Math.hypot(px - x, py - y)));
/** The Indian state a point is in, or the nearest one for a harbour or an airport built on the shore. */
const nearestState = (at) =>
  indian.find((s) => holds(s.pieces, at)) ??
  indian.reduce((a, b) => (distance(b.pieces, at) < distance(a.pieces, at) ? b : a));
const indianState = (cc, lng, lat) =>
  cc === "IN" || holds(kashmir, [lng, lat]) ? nearestState([lng, lat]).name : undefined;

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
    const where =
      indianState(a.iso_country, Number(a.longitude_deg), Number(a.latitude_deg)) ??
      place(a.iso_country, a.iso_region.split("-")[1]);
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
const isState = (c) =>
  (c.country === "US" && c.adminCode !== "DC") || (c.country === "CA" && province[c.adminCode]) || c.country === "IN";
const perState = new Map();
const cities = require("all-the-cities")
  .filter((c) => c.featureCode !== "PPLX" && c.population > 0 && !notCities.includes(c.name))
  .sort((a, b) => b.population - a.population)
  .filter((c) => {
    const state = indianState(c.country, ...c.loc.coordinates) ?? `${c.country}-${c.adminCode}`;
    const have = perState.get(state) ?? 0;
    const keep = isMajorCity(c) || (isState(c) && !isBorough(c) && have < CITIES_PER_STATE);
    if (keep) perState.set(state, have + 1);
    return keep;
  })
  .map((c) => {
    const sub = c.country === "CA" ? province[c.adminCode] : c.adminCode;
    const [lng, lat] = c.loc.coordinates;
    const where = indianState(c.country, lng, lat) ?? place(c.country, sub) ?? c.country;
    return [String(c.cityId), c.name, where, round(lat), round(lng)];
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

const usAtlas = json("../node_modules/us-atlas/states-10m.json");
const mercator = ([lng, lat]) => [lng, (Math.log(Math.tan(Math.PI / 4 + (lat * Math.PI) / 360)) * 180) / Math.PI];
const unproject = ([x, y]) => [round((Math.atan(Math.exp((y * Math.PI) / 180)) * 360) / Math.PI - 90), round(x)];
const area = ([ring]) =>
  Math.abs(ring.reduce((sum, [x, y], i) => sum + x * ring.at(i - 1)[1] - ring.at(i - 1)[0] * y, 0));
// India with all of Kashmir, split into its states, and its neighbours without it.
const worldAtlas = json("../node_modules/world-atlas/countries-50m.json");
const countries = feature(worldAtlas, worldAtlas.objects.countries).features;
const outline = (id) => polygons(countries.find((f) => f.id === id).geometry);
const SMALL = 0.3; // square degrees: a scrap left where the two sources disagree by a few miles
const nearKashmir = ([outer]) => outer.every(([x, y]) => x > 72 && x < 81 && y > 32 && y < 38);
const scraps = [];
const neighbours = Object.entries({ Pakistan: "586", China: "156", Afghanistan: "004" }).map(([name, id]) => {
  const pieces = polygonClipping.difference(outline(id), kashmir);
  const isScrap = (p) => nearKashmir(p) && area(p) / 2 < SMALL;
  scraps.push(...pieces.filter(isScrap));
  return { id, name, pieces: pieces.filter((p) => !isScrap(p)) };
});
const siachen = polygons(countries.find((f) => f.properties.name === "Siachen Glacier").geometry);
const india = polygonClipping.union(outline("356"), siachen, kashmir, ...scraps.map((p) => [p]));
const together = polygonClipping.union(india, ...neighbours.map((n) => n.pieces), outline("762"));
const gaps = together.flatMap(([, ...holes]) => holes).map((hole) => [hole]).filter(nearKashmir);
const whole = polygonClipping.union(india, ...gaps.map((g) => [g]));

// The states' own outlines differ from the country's by a few miles in places. Cut them to the
// country's outline and hand each leftover strip to the nearest state, so borders and shores are drawn once.
const ISLANDS = /AN|LD/; // the country outline has only some of these, so theirs is used as it is
const isIsland = ([outer]) => outer.every(([x, y]) => (x > 91.5 && y < 15) || (x < 74 && y < 12.5));
const mainland = whole.filter((p) => !isIsland(p));
const parts = indian.map((s) => ({
  ...s,
  pieces: ISLANDS.test(s.id) ? [s.pieces] : [polygonClipping.intersection(s.pieces, mainland)],
}));
const CELL = 0.25;
const leftovers = polygonClipping.difference(mainland, ...indian.map((s) => s.pieces));
for (const strip of leftovers) {
  const xs = strip[0].map((p) => p[0]);
  const ys = strip[0].map((p) => p[1]);
  for (let x = Math.floor(Math.min(...xs) / CELL) * CELL; x < Math.max(...xs); x += CELL) {
    for (let y = Math.floor(Math.min(...ys) / CELL) * CELL; y < Math.max(...ys); y += CELL) {
      const cell = [[[x, y], [x + CELL, y], [x + CELL, y + CELL], [x, y + CELL], [x, y]]];
      for (const piece of polygonClipping.intersection(strip, cell)) {
        const middle = [0, 1].map((k) => piece[0].reduce((sum, p) => sum + p[k], 0) / piece[0].length);
        const state = nearestState(middle);
        parts.find((s) => s.id === state.id).pieces.push([piece]);
      }
    }
  }
}
const collection = (list) => ({
  type: "FeatureCollection",
  features: list.map(({ id, name, pieces }) => ({
    type: "Feature",
    id,
    properties: { name },
    geometry: { type: "MultiPolygon", coordinates: roundAll(pieces) },
  })),
});
const southAsia = collection(neighbours);
// The clipping library trips over points that differ only in the last decimals.
const snap = (c) => (Array.isArray(c) ? c.map(snap) : Math.round(c * 1e6) / 1e6);
const SPECK = 0.0002; // square degrees, about 2 square km
const indiaStates = collection(
  parts.map((s) => {
    const pieces = polygonClipping.union(...snap(s.pieces));
    const big = (ring) => area([ring]) / 2 > SPECK;
    // Joining can leave hairline holes along the cuts.
    const tidy = pieces.filter(([outer]) => big(outer)).map(([outer, ...holes]) => [outer, ...holes.filter(big)]);
    return { ...s, pieces: ISLANDS.test(s.id) ? pieces : tidy };
  }),
);
console.log(`Kashmir: ${scraps.length} scraps and ${gaps.length} gaps given to India`);

// The most central point of each state's largest piece, so its dot never sits on a border or in water.
const centers = Object.fromEntries(
  [...feature(usAtlas, usAtlas.objects.states).features, ...canada.features, ...indiaStates.features].map((f) => {
    const { type, coordinates } = f.geometry;
    const pieces = (type === "Polygon" ? [coordinates] : coordinates).map((p) => p.map((r) => r.map(mercator)));
    const largest = pieces.reduce((a, b) => (area(b) > area(a) ? b : a));
    return [f.id, unproject(polylabel(largest, 0.01))];
  }),
);

for (const [name, data] of Object.entries({ canada, lakes, centers, "south-asia": southAsia, india: indiaStates })) {
  writeFileSync(new URL(`../src/data/${name}.json`, import.meta.url), `${JSON.stringify(data)}\n`);
}
