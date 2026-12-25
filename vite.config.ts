import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  base: "./", // works from any folder, e.g. a page inside the personal site
  plugins: [react()],
  build: { chunkSizeWarningLimit: 2000 }, // the map outlines and place lists are the bulk
});
