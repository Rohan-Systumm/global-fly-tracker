import type { MultiPolygon, Polygon, Position } from "geojson";
import lakes from "./data/lakes.json";
import { CHECK_PATH, PLANE_PATH } from "./marks";
import { countryShapes, findPlace, stateShapes, tally, type Kind } from "./places";
import { embed } from "./pngData";
import type { Travels } from "./travels";

// Printed on every saved picture. Change these if you put the map on your own site.
const TAGLINE = "For those who love to travel -Rohan";
const LINK = "https://rohan-systumm.github.io/portfolio/maps.html#yours";

const WIDTH = 2000;
const MAP_TOP = 220;
const MAP_HEIGHT = 1150;
const MARGIN = 80;
const COLUMNS = 4;
const ROW = 42;
const MAX_PIXELS = 16_000_000; // Safari on iPhone can't draw a canvas larger than about this
const DISPLAY = '"Abril Fatface", serif';
const TEXT = "Outfit, sans-serif";

const mercator = (lat: number) =>
  (Math.log(Math.tan(Math.PI / 4 + (lat * Math.PI) / 360)) * 180) / Math.PI;

/** North America, stretched to take in every marked place. */
function frame(travels: Travels) {
  const box = { west: -126, east: -58, south: mercator(24), north: mercator(54) };
  const include = (lat: number, lng: number, room: number) => {
    box.west = Math.min(box.west, lng - room);
    box.east = Math.max(box.east, lng + room);
    box.south = Math.min(box.south, mercator(lat) - room);
    box.north = Math.max(box.north, mercator(lat) + room);
  };
  for (const kind of ["airports", "states", "cities"] as const) {
    for (const id of travels[kind]) {
      const place = findPlace(kind, id)!;
      include(place.lat, place.lng, 10);
      if (kind !== "states") continue;
      const shape = stateShapes.features.find((f) => String(f.id) === id)!.geometry;
      const rings = (shape.type === "Polygon" ? [shape.coordinates] : shape.coordinates).flat();
      // Alaska's last islands are past the date line, on the far side of the map.
      for (const [lng, lat] of rings.flat()) if (lng < 0 || place.lng > 0) include(lat, lng, 2);
    }
  }
  const scale = Math.min(WIDTH / (box.east - box.west), MAP_HEIGHT / (box.north - box.south));
  const midX = (box.west + box.east) / 2;
  const midY = (box.south + box.north) / 2;
  return {
    radius: scale > 14 ? 14 : 10, // smaller dots when the map covers much of the world
    project: ([lng, lat]: Position): [number, number] => [
      WIDTH / 2 + (lng - midX) * scale,
      MAP_TOP + MAP_HEIGHT / 2 - (mercator(lat) - midY) * scale,
    ],
  };
}

/** The page's current colors, light or dark, in a form a canvas understands. */
function readColors(host: Element) {
  const probe = host.appendChild(document.createElement("i"));
  const read = (name: string) => {
    probe.style.color = `var(--${name})`;
    return getComputedStyle(probe).color;
  };
  const colors = {
    ink: read("ink"),
    soft: read("ink-soft"),
    paper: read("paper"),
    water: read("water"),
    land: read("land"),
    border: read("border"),
    road: read("road"),
    visited: read("visited"),
  };
  probe.remove();
  return colors;
}

const rowsFor = (travels: Travels, kind: Kind) =>
  travels[kind]
    .map((id) => findPlace(kind, id)!)
    .map((p) =>
      kind === "airports"
        ? { lead: p.id, rest: (p.area || p.name).replace("District of Columbia", "D.C.") }
        : { lead: p.name, rest: p.area },
    )
    .sort((a, b) => a.lead.localeCompare(b.lead));

/** Draws the map with a list of every marked place. The result can be loaded back into the app. */
export async function drawPicture(travels: Travels, host: Element): Promise<Blob> {
  const fonts = [`400 96px ${DISPLAY}`, `400 28px ${TEXT}`, `700 28px ${TEXT}`];
  await Promise.all(fonts.map((font) => document.fonts.load(font)));

  const lists = [
    { kind: "airports" as const, name: `Airports: ${travels.airports.length}` },
    { kind: "states" as const, name: tally(travels.states) || "States" },
    { kind: "cities" as const, name: `Cities: ${travels.cities.length}` },
  ]
    .map((list) => ({ ...list, rows: rowsFor(travels, list.kind) }))
    .filter((list) => list.rows.length > 0);
  const listHeight = (count: number) => 110 + Math.ceil(count / COLUMNS) * ROW;
  const height =
    MAP_TOP + MAP_HEIGHT + 180 + lists.reduce((sum, list) => sum + listHeight(list.rows.length), 0);

  const canvas = document.createElement("canvas");
  const shrink = Math.min(1, Math.sqrt(MAX_PIXELS / (WIDTH * height)));
  canvas.width = Math.floor(WIDTH * shrink);
  canvas.height = Math.floor(height * shrink);
  const c = canvas.getContext("2d");
  if (!c) throw new Error("No canvas");
  c.scale(shrink, shrink);
  const color = readColors(host);
  c.fillStyle = color.paper;
  c.fillRect(0, 0, WIDTH, height);
  c.fillStyle = color.ink;
  c.font = `400 104px ${DISPLAY}`;
  const title = "Where I've been";
  c.fillText(title, MARGIN, 145);
  const titleEnd = MARGIN + c.measureText(title).width;
  c.fillStyle = color.soft;
  c.font = `400 44px ${TEXT}`;
  // The day it was saved, in the order the visitor's own country writes it
  const today = new Date().toLocaleDateString(undefined, { year: "numeric", month: "2-digit", day: "2-digit" });
  c.fillText(today, titleEnd + 32, 145);
  c.fillStyle = color.ink;
  c.textAlign = "right";
  c.font = `400 36px ${TEXT}`;
  c.fillText(TAGLINE, WIDTH - MARGIN, 145);
  c.textAlign = "left";

  // Map
  const { project, radius } = frame(travels);
  const land = (geometry: Polygon | MultiPolygon, fill: string, stroke: string) => {
    c.beginPath();
    const pieces = geometry.type === "Polygon" ? [geometry.coordinates] : geometry.coordinates;
    for (const ring of pieces.flat()) {
      ring.forEach((point, i) => {
        const [x, y] = project(point);
        if (i) c.lineTo(x, y);
        else c.moveTo(x, y);
      });
      c.closePath();
    }
    c.fillStyle = fill;
    c.strokeStyle = stroke;
    c.fill("evenodd");
    c.stroke();
  };
  c.save();
  c.beginPath();
  c.rect(0, MAP_TOP, WIDTH, MAP_HEIGHT);
  c.clip();
  c.fillStyle = color.water;
  c.fillRect(0, MAP_TOP, WIDTH, MAP_HEIGHT);
  c.lineWidth = 1.5;
  c.lineJoin = "round";
  const marked = new Set(travels.states);
  const drawStates = (canadian: boolean) => {
    for (const f of stateShapes.features) {
      if (String(f.id).startsWith("CA-") !== canadian) continue;
      const on = marked.has(String(f.id));
      land(f.geometry, on ? color.visited : color.land, on ? color.paper : color.border);
    }
  };
  for (const f of countryShapes.features) land(f.geometry, color.land, color.border);
  drawStates(true);
  for (const f of lakes.features) land(f.geometry as Polygon | MultiPolygon, color.water, color.border);
  drawStates(false);

  const mark = (kind: Kind, x: number, y: number, r = 14) => {
    c.beginPath();
    c.arc(x, y, r, 0, 7);
    c.fillStyle = color.road;
    c.strokeStyle = color.ink;
    c.lineWidth = r / 5;
    c.fill();
    c.stroke();
    c.fillStyle = color.paper;
    if (kind === "cities") {
      c.beginPath();
      c.arc(x, y, r * 0.36, 0, 7);
      c.fill();
      return;
    }
    c.save();
    c.translate(x - r * 0.7, y - r * 0.7);
    c.scale((r * 1.4) / 24, (r * 1.4) / 24);
    c.fill(new Path2D(kind === "airports" ? PLANE_PATH : CHECK_PATH));
    c.restore();
  };
  // A marked state too small to see its color gets a check mark, like on the live map.
  const looksTiny = (geometry: Polygon | MultiPolygon) => {
    const pieces = geometry.type === "Polygon" ? [geometry.coordinates] : geometry.coordinates;
    return pieces.every(([outer]) => {
      const xs = outer.map((point) => project(point)[0]);
      return Math.max(...xs) - Math.min(...xs) < radius * 1.5;
    });
  };
  for (const f of stateShapes.features) {
    if (!marked.has(String(f.id)) || !looksTiny(f.geometry)) continue;
    const place = findPlace("states", String(f.id))!;
    mark("states", ...project([place.lng, place.lat]), radius);
  }
  for (const kind of ["cities", "airports"] as const) {
    for (const id of travels[kind]) {
      const place = findPlace(kind, id)!;
      mark(kind, ...project([place.lng, place.lat]), radius);
    }
  }
  c.restore();
  c.fillStyle = color.ink;
  c.fillRect(0, MAP_TOP - 4, WIDTH, 4);
  c.fillRect(0, MAP_TOP + MAP_HEIGHT, WIDTH, 4);

  // Lists, read down each column
  const columnWidth = (WIDTH - 2 * MARGIN) / COLUMNS;
  const write = (text: string, x: number, y: number, room: number) => {
    let short = text;
    while (short && c.measureText(short).width > room) {
      short = text.slice(0, short.replace(/…$/, "").length - 1).trimEnd() + "…";
      if (short === "…") return 0;
    }
    c.fillText(short, x, y);
    return c.measureText(short).width;
  };
  let top = MAP_TOP + MAP_HEIGHT + 20;
  for (const { kind, name, rows } of lists) {
    mark(kind, MARGIN + 16, top + 51);
    c.fillStyle = color.ink;
    c.font = `400 44px ${DISPLAY}`;
    c.fillText(name, MARGIN + 48, top + 66);
    const perColumn = Math.ceil(rows.length / COLUMNS);
    rows.forEach(({ lead, rest }, i) => {
      const x = MARGIN + Math.floor(i / perColumn) * columnWidth;
      const y = top + 122 + (i % perColumn) * ROW;
      const room = columnWidth - 30;
      c.fillStyle = color.ink;
      c.font = `700 28px ${TEXT}`;
      const wide = c.measureText(lead).width;
      if (wide > room) c.font = `700 ${Math.floor((28 * room) / wide)}px ${TEXT}`; // the longest state name
      const used = write(lead, x, y, room) + 12;
      c.fillStyle = color.soft;
      c.font = `400 28px ${TEXT}`;
      const fits = kind !== "states" || c.measureText(rest).width <= room - used;
      if (rest && fits) write(rest, x + used, y, room - used);
    });
    top += listHeight(rows.length);
  }
  c.fillStyle = color.ink;
  c.font = `400 36px ${DISPLAY}`;
  c.fillText("and counting", MARGIN, top + 50);
  c.fillStyle = color.soft;
  c.font = `400 22px ${TEXT}`;
  c.fillText("Map data: Natural Earth, US Census Bureau, DataMeet, OurAirports, GeoNames", MARGIN, height - 32);
  c.textAlign = "right";
  c.fillStyle = color.ink;
  c.font = `700 26px ${TEXT}`;
  c.fillText(LINK, WIDTH - MARGIN, height - 32);

  const png = await new Promise<Blob | null>((done) => canvas.toBlob(done, "image/png"));
  if (!png) throw new Error("The picture couldn't be made");
  return embed(new Uint8Array(await png.arrayBuffer()), JSON.stringify(travels));
}
