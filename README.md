# Where I've been

A map of the airports, US states and major cities I've been to. Pick a tab, then click the map.

```
npm install
npm run dev
```

`npm run build` makes a static site in `dist/` that can be hosted anywhere.

Places are saved in the browser you use. **Download backup** saves them to a file, and **Restore** adds
them back in another browser.

| What | Where |
|---|---|
| Map drawing and clicks | `src/TravelMap.tsx` |
| Side panel | `src/App.tsx` |
| Saving | `src/travels.ts` |
| Colors | top of `src/styles.css` |
| Which airports and cities are on the map | `scripts/build-data.mjs`, then `npm run data` |

Map data: Natural Earth, US Census Bureau, OurAirports, GeoNames (CC BY 4.0).
Fonts: Abril Fatface and Outfit, SIL Open Font License.
