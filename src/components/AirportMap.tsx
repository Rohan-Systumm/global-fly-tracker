import { useEffect, useMemo, useState } from "react";
import { MapContainer, TileLayer, Marker, Popup, useMap } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { AIRPORTS, type Airport } from "@/data/airports";

const STORAGE_KEY = "visited-airports-v1";

function makeIcon(visited: boolean) {
  const color = visited ? "#16a34a" : "#ef4444";
  const ring = visited ? "#bbf7d0" : "#fecaca";
  const html = `
    <div style="position:relative;display:flex;align-items:center;justify-content:center;">
      <div style="width:28px;height:28px;border-radius:50%;background:${ring};opacity:.55;position:absolute;"></div>
      <svg width="22" height="30" viewBox="0 0 22 30" xmlns="http://www.w3.org/2000/svg" style="filter:drop-shadow(0 2px 3px rgba(0,0,0,.35));">
        <path d="M11 0C5 0 0 4.6 0 10.3 0 18 11 30 11 30s11-12 11-19.7C22 4.6 17 0 11 0z" fill="${color}"/>
        <circle cx="11" cy="10.5" r="4" fill="#fff"/>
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
  const [search, setSearch] = useState("");
  const [flyTarget, setFlyTarget] = useState<Airport | null>(null);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) setVisited(new Set(JSON.parse(raw)));
    } catch {}
  }, []);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify([...visited]));
  }, [visited]);

  const toggle = (iata: string) =>
    setVisited((prev) => {
      const n = new Set(prev);
      n.has(iata) ? n.delete(iata) : n.add(iata);
      return n;
    });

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

  const visitedIcon = useMemo(() => makeIcon(true), []);
  const unvisitedIcon = useMemo(() => makeIcon(false), []);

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
        <FlyTo target={flyTarget} />
        {AIRPORTS.map((a) => {
          const isVisited = visited.has(a.iata);
          return (
            <Marker
              key={a.iata}
              position={[a.lat, a.lng]}
              icon={isVisited ? visitedIcon : unvisitedIcon}
            >
              <Popup>
                <div className="min-w-[200px]">
                  <div className="text-xs font-mono text-muted-foreground">{a.iata}</div>
                  <div className="font-semibold text-sm leading-tight">{a.name}</div>
                  <div className="text-xs text-muted-foreground mt-1">
                    {a.city}, {a.country}
                  </div>
                  <button
                    onClick={() => toggle(a.iata)}
                    className={`mt-3 w-full rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                      isVisited
                        ? "bg-green-600 text-white hover:bg-green-700"
                        : "bg-primary text-primary-foreground hover:opacity-90"
                    }`}
                  >
                    {isVisited ? "✓ Visited — remove" : "Mark as visited"}
                  </button>
                </div>
              </Popup>
            </Marker>
          );
        })}
      </MapContainer>

      {/* Overlay UI */}
      <div className="pointer-events-none absolute inset-0 z-[400]">
        <div className="pointer-events-auto absolute left-4 top-4 w-[320px] max-w-[calc(100vw-2rem)] rounded-xl bg-white/95 p-4 shadow-lg backdrop-blur">
          <h1 className="text-lg font-bold text-slate-900">✈️ Airport Passport</h1>
          <p className="text-xs text-slate-600 mt-0.5">
            Click a pin to mark airports you've visited.
          </p>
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
                      {visited.has(a.iata) && <span className="text-green-600">✓</span>}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {visited.size > 0 && (
            <button
              onClick={() => {
                if (confirm("Reset all visited airports?")) setVisited(new Set());
              }}
              className="mt-3 text-xs text-slate-500 hover:text-red-600"
            >
              Reset all
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
