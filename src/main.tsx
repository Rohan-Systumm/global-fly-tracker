import { createRoot } from "react-dom/client";
import "leaflet/dist/leaflet.css";
import "./styles.css";
import App from "./App";
import { parseTravels } from "./travels";

// On its own, the app is always editable. Inside the portfolio, data-travels names the published
// file: visitors only look at it, and adding #edit to the address turns editing on.
const box = document.getElementById("travel-map")!;
const source = box.dataset.travels;

async function start() {
  if (!source) return createRoot(box).render(<App published={null} editable />);
  window.addEventListener("hashchange", () => location.reload());
  try {
    const response = await fetch(source, { cache: "no-cache" });
    if (!response.ok) throw new Error(`${response.status} for ${source}`);
    const published = parseTravels(await response.text());
    createRoot(box).render(<App published={published} editable={location.hash === "#edit"} />);
  } catch (error) {
    console.error(error);
    box.textContent = "The map didn't load. Check your connection and refresh the page.";
  }
}

void start();
