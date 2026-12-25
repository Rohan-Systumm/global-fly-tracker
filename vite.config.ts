import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

// `npm run portfolio` builds only the map, with fixed file names, into the portfolio next door.
const PORTFOLIO = "../../rohan-personal-site/src/map-app";

export default defineConfig(({ mode }) => ({
  base: "./", // works from any folder
  plugins: [react()],
  publicDir: mode === "portfolio" ? false : "public",
  build: {
    chunkSizeWarningLimit: 2500, // the map outlines and place lists are the bulk
    ...(mode === "portfolio" && {
      outDir: PORTFOLIO,
      emptyOutDir: true,
      assetsInlineLimit: 100_000, // Leaflet's few small images go inside the CSS
      rolldownOptions: {
        input: "src/main.tsx",
        output: { entryFileNames: "map.js", assetFileNames: "map[extname]" },
      },
    }),
  },
}));
