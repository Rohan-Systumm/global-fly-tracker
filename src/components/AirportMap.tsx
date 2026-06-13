import { useEffect, useMemo, useState } from "react";
import {
  MapContainer,
  TileLayer,
  Marker,
  Popup,
  Polyline,
  Polygon,
  useMap,
} from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { AIRPORTS, type Airport } from "@/data/airports";

const STORAGE_KEY = "visited-airports-v1";
const HOME_KEY = "home-airport-v1";

// Approx polygon of the full territory of Jammu & Kashmir + Ladakh as claimed by India
// (includes PoK and Aksai Chin). Used to mask the disputed dashed borders that are
// baked into the raster basemap tiles, and to redraw India's border solidly around it.
const KASHMIR_CLAIM: [number, number][] = [
  [37.08, 74.5],
  [37.05, 76.6],
  [36.2, 77.8],
  [35.6, 80.3],
  [34.3, 79.5],
  [33.2, 78.8],
  [32.3, 78.5],
  [32.5, 75.6],
  [33.4, 74.0],
  [34.65, 73.5],
  [35.8, 73.7],
  [36.85, 74.05],
];

function makeIcon(visited: boolean, isHome: boolean) {
  const color = isHome ? "#2563eb" : visited ? "#16a34a" : "#ef4444";
  const ring = isHome ? "#bfdbfe" : visited ? "#bbf7d0" : "#fecaca";
  const inner = isHome
    ? '<text x="11" y="14" text-anchor="middle" font-size="10" font-weight="800" fill="#2563eb" font-family="system-ui">H</text>'
    : '<circle cx="11" cy="10.5" r="4" fill="#fff"/>';
  const html = `
    <div style="position:relative;display:flex;align-items:center;justify-content:center;">
      <div style="width:${isHome ? 34 : 28}px;height:${isHome ? 34 : 28}px;border-radius:50%;background:${ring};opacity:.55;position:absolute;"></div>
      <svg width="${isHome ? 26 : 22}" height="${isHome ? 36 : 30}" viewBox="0 0 22 30" xmlns="http://www.w3.org/2000/svg" style="filter:drop-shadow(0 2px 3px rgba(0,0,0,.35));">
        <path d="M11 0C5 0 0 4.6 0 10.3 0 18 11 30 11 30s11-12 11-19.7C22 4.6 17 0 11 0z" fill="${color}"/>
        ${inner}
      </svg>
    </div>`;
  return L.divIcon({
    html,
    className: "airport-pin",
    iconSize: [22, 30],
    iconAnchor: [11, 30],
    popupAnchor: [0, -28],
  });
}

function FlyTo({ target }: { target: Airport | null }) {
  const map = useMap();
  useEffect(() => {
    if (target) map.flyTo([target.lat, target.lng], 6, { duration: 1.2 });
  }, [target, map]);
  return null;
}

export default function AirportMap() {
  const [visited, setVisited] = useState<Set<string>>(new Set());
  const [home, setHome] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [flyTarget, setFlyTarget] = useState<Airport | null>(null);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) setVisited(new Set(JSON.parse(raw)));
      const h = localStorage.getItem(HOME_KEY);
      if (h) setHome(h);
    } catch {}
  }, []);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify([...visited]));
  }, [visited]);

  useEffect(() => {
    if (home) localStorage.setItem(HOME_KEY, home);
    else localStorage.removeItem(HOME_KEY);
  }, [home]);

  const toggle = (iata: string) =>
    setVisited((prev) => {
      const n = new Set(prev);
      n.has(iata) ? n.delete(iata) : n.add(iata);
      return n;
    });

  const setAsHome = (iata: string) => {
    setHome(iata);
    setVisited((prev) => new Set(prev).add(iata));
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return [];
    return AIRPORTS.filter(
      (a) =>
        a.iata.toLowerCase().includes(q) ||
        a.city.toLowerCase().includes(q) ||
        a.country.toLowerCase().includes(q) ||
        a.name.toLowerCase().includes(q),
    ).slice(0, 8);
  }, [search]);

  const visitedIcon = useMemo(() => makeIcon(true, false), []);
  const unvisitedIcon = useMemo(() => makeIcon(false, false), []);
  const homeIcon = useMemo(() => makeIcon(true, true), []);

  const homeAirport = useMemo(
    () => (home ? AIRPORTS.find((a) => a.iata === home) ?? null : null),
    [home],
  );

  const routes = useMemo(() => {
    if (!homeAirport) return [];
    return AIRPORTS.filter(
      (a) => visited.has(a.iata) && a.iata !== homeAirport.iata,
    ).map((a) => ({
      iata: a.iata,
      positions: [
        [homeAirport.lat, homeAirport.lng],
        [a.lat, a.lng],
      ] as [number, number][],
    }));
  }, [homeAirport, visited]);

  return (
    <div className="relative h-screen w-screen">
      <MapContainer
        center={[20, 0]}
        zoom={2}
        minZoom={2}
        worldCopyJump
        scrollWheelZoom
        className="h-full w-full"
        style={{ background: "#aadaff" }}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png"
        />

        {/* Mask disputed dashed borders inside the Kashmir region (baked into raster
            tiles) by filling it with the basemap land color, then redraw India's
            border solidly around the full claimed territory. */}
        <Polygon
          positions={KASHMIR_CLAIM}
          pathOptions={{
            fillColor: "#f4f1ea",
            fillOpacity: 1,
            color: "#f4f1ea",
            weight: 0,
          }}
        />
        <Polygon
          positions={KASHMIR_CLAIM}
          pathOptions={{
            fill: false,
            color: "#7a7368",
            weight: 0.8,
            opacity: 0.9,
          }}
        />

        <FlyTo target={flyTarget} />

        {routes.map((r) => (
          <Polyline
            key={r.iata}
            positions={r.positions}
            pathOptions={{
              color: "#2563eb",
              weight: 2,
              opacity: 0.85,
              dashArray: "2 8",
              lineCap: "round",
            }}
          />
        ))}

        {AIRPORTS.map((a) => {
          const isVisited = visited.has(a.iata);
          const isHome = home === a.iata;
          return (
            <Marker
              key={a.iata}
              position={[a.lat, a.lng]}
              icon={isHome ? homeIcon : isVisited ? visitedIcon : unvisitedIcon}
            >
              <Popup>
                <div className="min-w-[210px]">
                  <div className="text-xs font-mono text-muted-foreground">{a.iata}</div>
                  <div className="font-semibold text-sm leading-tight">{a.name}</div>
                  <div className="text-xs text-muted-foreground mt-1">
                    {a.city}, {a.country}
                  </div>
                  {isHome && (
                    <div className="mt-2 inline-block rounded bg-blue-100 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-blue-700">
                      Home airport
                    </div>
                  )}
                  <button
                    onClick={() => toggle(a.iata)}
                    disabled={isHome}
                    className={`mt-3 w-full rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                      isHome
                        ? "bg-slate-100 text-slate-400 cursor-not-allowed"
                        : isVisited
                          ? "bg-green-600 text-white hover:bg-green-700"
                          : "bg-primary text-primary-foreground hover:opacity-90"
                    }`}
                  >
                    {isHome
                      ? "Home is always visited"
                      : isVisited
                        ? "✓ Visited — remove"
                        : "Mark as visited"}
                  </button>
                  {isHome ? (
                    <button
                      onClick={() => setHome(null)}
                      className="mt-2 w-full rounded-md border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                    >
                      Unset as home
                    </button>
                  ) : (
                    <button
                      onClick={() => setAsHome(a.iata)}
                      className="mt-2 w-full rounded-md border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-medium text-blue-700 hover:bg-blue-100"
                    >
                      🏠 Set as home airport
                    </button>
                  )}
                </div>
              </Popup>
            </Marker>
          );
        })}
      </MapContainer>

      {/* Overlay UI */}
      <div className="pointer-events-none absolute inset-0 z-[400]">
        <div className="pointer-events-auto absolute left-4 top-4 w-[340px] max-w-[calc(100vw-2rem)] rounded-xl bg-white/95 p-4 shadow-lg backdrop-blur">
          <h1 className="text-lg font-bold text-slate-900">✈️ Airport Passport</h1>
          <p className="text-xs text-slate-600 mt-0.5">
            Set a home airport, then mark airports you've visited to draw your flight map.
          </p>

          {homeAirport ? (
            <div className="mt-3 flex items-center justify-between rounded-md border border-blue-200 bg-blue-50 px-3 py-2">
              <div className="text-xs">
                <div className="text-[10px] font-semibold uppercase tracking-wide text-blue-700">
                  Home
                </div>
                <div className="font-medium text-slate-900">
                  <span className="font-mono">{homeAirport.iata}</span> · {homeAirport.city}
                </div>
              </div>
              <button
                onClick={() => setFlyTarget(homeAirport)}
                className="rounded-md bg-white px-2 py-1 text-[11px] font-medium text-blue-700 ring-1 ring-blue-200 hover:bg-blue-100"
              >
                Show
              </button>
            </div>
          ) : (
            <div className="mt-3 rounded-md border border-dashed border-slate-300 bg-slate-50 px-3 py-2 text-xs text-slate-600">
              No home airport yet — click any pin and choose <strong>Set as home</strong>.
            </div>
          )}

          <div className="mt-3 flex items-center gap-3 text-xs">
            <div className="flex items-center gap-1.5">
              <span className="inline-block h-3 w-3 rounded-full bg-green-600" />
              <span className="text-slate-700">
                Visited <strong>{visited.size}</strong>
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="inline-block h-3 w-3 rounded-full bg-red-500" />
              <span className="text-slate-700">
                {AIRPORTS.length - visited.size} to go
              </span>
            </div>
          </div>
          <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-slate-200">
            <div
              className="h-full bg-green-600 transition-all"
              style={{ width: `${(visited.size / AIRPORTS.length) * 100}%` }}
            />
          </div>

          <div className="mt-3 relative">
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search airport, city, country…"
              className="w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-slate-400"
            />
            {filtered.length > 0 && (
              <ul className="absolute left-0 right-0 top-full mt-1 max-h-72 overflow-auto rounded-md border border-slate-200 bg-white shadow-lg">
                {filtered.map((a) => (
                  <li key={a.iata}>
                    <button
                      onClick={() => {
                        setFlyTarget(a);
                        setSearch("");
                      }}
                      className="flex w-full items-center justify-between gap-2 px-3 py-2 text-left text-sm hover:bg-slate-100"
                    >
                      <span>
                        <span className="font-mono text-xs text-slate-500">{a.iata}</span>{" "}
                        <span className="font-medium text-slate-900">{a.city}</span>
                        <span className="text-slate-500"> · {a.country}</span>
                      </span>
                      {home === a.iata ? (
                        <span className="text-blue-600">🏠</span>
                      ) : (
                        visited.has(a.iata) && <span className="text-green-600">✓</span>
                      )}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {(visited.size > 0 || home) && (
            <div className="mt-3 flex gap-3 text-xs">
              {visited.size > 0 && (
                <button
                  onClick={() => {
                    if (confirm("Reset all visited airports?")) {
                      setVisited(home ? new Set([home]) : new Set());
                    }
                  }}
                  className="text-slate-500 hover:text-red-600"
                >
                  Reset visited
                </button>
              )}
              {home && (
                <button
                  onClick={() => setHome(null)}
                  className="text-slate-500 hover:text-red-600"
                >
                  Clear home
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
