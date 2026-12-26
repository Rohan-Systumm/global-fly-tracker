import { createRoot } from "react-dom/client";
import "leaflet/dist/leaflet.css";
import "./styles.css";
import App from "./App";
import { parseTravels, type Travels } from "./travels";

// On its own, the app is one editable map. Inside a website, data-travels names the file with the
// owner's map, and the address picks what to show:
//   maps.html         the owner's map, to look at
//   maps.html#yours   the visitor's own map, kept in their browser
//   maps.html#edit    the owner's map with editing on, to make the next published file
const box = document.getElementById("travel-map")!;
const { travels: source, owner = "the owner" } = box.dataset;

async function start() {
  const root = createRoot(box);
  if (!source) return root.render(<App view="own" published={null} />);

  let published: Travels | null = null;
  const render = async () => {
    const view = { "#yours": "own", "#edit": "edit" }[location.hash] as "own" | "edit" | undefined;
    try {
      if (view !== "own" && !published) {
        const response = await fetch(source, { cache: "no-cache" });
        if (!response.ok) throw new Error(`${response.status} for ${source}`);
        published = parseTravels(await response.text());
      }
      root.render(
        <App
          key={view ?? "look"}
          view={view ?? "look"}
          published={view === "own" ? null : published}
          owner={owner}
        />,
      );
    } catch (error) {
      console.error(error);
      root.render(<p>The map didn't load. Check your connection and refresh the page.</p>);
    }
  };
  window.addEventListener("hashchange", () => void render());
  await render();
}

void start();
