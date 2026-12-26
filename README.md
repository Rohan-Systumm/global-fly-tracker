# Where I've been

A click-to-mark travel map for the airports, US states, Canadian provinces and cities you've been to.
Save it as a picture, and load that same picture later to carry on.

**[See mine and make your own](https://rohan-systumm.github.io/portfolio/maps.html)**

![A saved map: North America, Europe and Asia with visited states shaded, and lists of airports, states and cities below](docs/example.png)

## What it does

- **Three kinds of places:** about 3,200 airports with scheduled flights, the 50 states, D.C. and the
  10 provinces, and about 3,400 cities worldwide. Pick a tab, then click the map.
- **Search** by name or airport code.
- **Save as PNG:** a picture of your map with a list of every place on it. Your marked places are stored
  inside the file, so **Load saved map** can bring it back on any device. Keep the original file, because
  apps that resend pictures often strip that part out.
- **Private:** your places stay in your browser. There is no account, server or tracking.
- Light and dark, on computers and phones.

## Run it

You need [Node.js](https://nodejs.org) 22.12 or newer.

```
git clone https://github.com/Rohan-Systumm/global-fly-tracker.git
cd global-fly-tracker
npm install
npm run dev
```

`npm run build` makes a static site in `dist/` that any web host can serve.

## Put it on your own website

1. Set `PORTFOLIO` in `vite.config.ts` to a folder in your site, then run `npm run portfolio`. It
   **replaces everything in that folder** with `map.js` and `map.css`.
2. Add the map to a page and give it a height:

   ```html
   <link rel="stylesheet" href="map-app/map.css">
   <div id="travel-map" style="height: 90vh" data-travels="travels.json" data-owner="Sam"></div>
   <script type="module" src="map-app/map.js"></script>
   ```

3. Define the colors and fonts from `src/standalone.css` in your site's own CSS.
4. Change `TAGLINE` and `LINK` at the top of `src/picture.ts`. They are printed on every saved PNG.
5. Open the page with `#edit` on the end of its address, mark your places, press
   **Download travels.json**, and put that file next to the page.

| Address | What it shows |
|---|---|
| `maps.html` | Your map, to look at |
| `maps.html#yours` | The visitor's own map, kept in their browser |
| `maps.html#edit` | Your map with editing on. Changes stay in that browser until you publish the file, so visitors can't alter your map. |

## Where things are

| What | Where |
|---|---|
| Side panel and buttons | `src/App.tsx` |
| Map drawing and clicks | `src/TravelMap.tsx` |
| The saved picture | `src/picture.ts`, `src/pngData.ts` |
| Saving and loading | `src/travels.ts` |
| Colors and fonts | `src/standalone.css` |
| Which places are on the map | `scripts/build-data.mjs`, then `npm run data` |

Built with React, Leaflet, TypeScript and Vite.

## Borders

The map follows India's official boundary, so all of Jammu and Kashmir and Ladakh is drawn as part of
India. Parts of the region are administered by Pakistan and China, and the three countries dispute it.
Other borders are as Natural Earth draws them.

## Credits

Outlines from [Natural Earth](https://www.naturalearthdata.com) and the US Census Bureau. Jammu and Kashmir
and Ladakh from [DataMeet](https://datameet.org) and the Election Commission of India (CC BY 2.5 India),
through geoBoundaries, merged into India's outline for this map. Airports from
[OurAirports](https://ourairports.com/data/), cities from [GeoNames](https://www.geonames.org) (CC BY 4.0).
Fonts are Abril Fatface and Outfit, both under the SIL Open Font License.

## License

The code is under the [MIT License](LICENSE). The map data and fonts keep the licenses listed above.
