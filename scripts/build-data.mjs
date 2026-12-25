// Rebuilds src/data/airports.json and src/data/cities.json. Run with `npm run data`.
// Rows are in order of importance: the map shows earlier rows first when space is tight.
import { readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const json = (path) => JSON.parse(readFileSync(new URL(path, import.meta.url), "utf8"));
const ourAirports = (name) => json(`../node_modules/airports-json/data/${name}.json`);

const region = new Map(ourAirports("regions").map((r) => [r.code, r.name]));
const country = new Map(ourAirports("countries").map((c) => [c.code, c.name]));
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
const isMajorCity = (c) => {
  if (c.featureCode === "PPLX") return false; // a neighbourhood, not a city
  if (c.country === "US" && c.adminCode === "NY" && boroughs.includes(c.name)) return false;
  if (c.featureCode === "PPLC") return true;
  if (c.country === "US" && c.featureCode === "PPLA") return true;
  return c.population >= (c.country === "US" || c.country === "CA" ? 75_000 : 150_000);
};
const cities = require("all-the-cities")
  .filter(isMajorCity)
  .sort((a, b) => b.population - a.population)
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
