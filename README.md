# The Christmas Commons — A Christmas for Everyone

**No person alone. No paw forgotten.**

This frontend helps people explore ways to spend Christmas together in Bengaluru and care for street animals. The village is a fictional navigation space. The city map uses live geographic data. All eight feature interfaces are demonstrations.

## Run locally

Use Node.js 22 and npm. Install the pinned dependency tree with `npm ci`. Run `npm run dev` and open the URL printed by Vite, normally [localhost:5184](http://localhost:5184). There is no environment file, account, API key or AWS setup.

| Command | Result |
| --- | --- |
| `npm run dev` | Vite development server |
| `npm run build` | Strict TypeScript checks followed by a production build in `dist/` |
| `npm run preview -- --port 4190` | Serve the compiled assets locally after building |
| `npm run check` | Playwright desktop, touch emulation, navigation and live map checks against a running local server |

Modern browsers with WebGL 2 support can show the 3D scenes. Fonts and all village artwork are local. Only the city map requires an internet connection. No generated illustration, pre-rendered background, external 3D model or remote audio asset is used. Pixel geometry, the sky and music-box notes are constructed in code.

## A two-minute walkthrough

1. Open `#home`. The speaker control starts optional synthesized music. Choose **Enter the Village** to travel up the street to the square.
2. Drag to orbit, use the wheel to zoom and right-drag to pan. On touchscreens drag with one finger or pinch and pan with two. The camera controls also offer zoom, reset and golden-hour lighting.
3. Choose **Outfit** for a coat colour. Use WASD or tap an open path near the tree to move with a dog companion. Walking is cosmetic. Select a building or its sign to enter directly.
4. Inspect a sample dinner and preview an invitation, then visit Paw Noël for volunteer and care-kit examples. Drag a room scene or use its arrows to look around. Advent doors reveal sample prompts. Arcade cabinets can be selected but games are unavailable.
5. Open **Bengaluru map**, search for a locality and press Enter or select a result. Try MG Road, then choose **3D**. Use **Reset** for the full urban view and **Center** to move back to Bengaluru at the current zoom. **Layers** controls five demonstration overlays.
6. Use the menu from any page for direct links. Tab, Enter and Escape work for navigation and dialogs. **Use lightweight mode** bypasses the Three.js scenes. The standalone `#directory` route also skips the village. Reduced-motion preferences suppress scene and page animations. The geographical renderer still needs WebGL and will display an error if unavailable.

## Source structure

| Path | Responsibility |
| --- | --- |
| `src/main.tsx` | Application shell, hash navigation, lazy renderer boundaries and session-only controls |
| `src/ui/` | Guide, preview dialog and synthesized audio |
| `src/layouts/` | Landing composition, room shell, responsive layout and theme variables |
| `src/assets/Pixel.tsx`, `public/commons.svg` | Code-drawn pixel motifs and favicon |
| `src/village/blocks.ts`, `viewport.ts` | Instanced geometry batches, shared renderer lifecycle, shadows and snowfall |
| `src/village/land.ts`, `buildings.ts`, `details.ts`, `actors.ts`, `sky.ts` | Fictional world layout, architecture, props, characters and procedural horizon |
| `src/village/Village.tsx` | Camera transitions, touch controls, building hit targets and player navigation |
| `src/village/RoomScene.tsx`, `interiors.ts` | Interior controls and scene construction by feature ID |
| `src/map/` | MapLibre city view, local search index and marker-layer rendering |
| `src/data/` | Route registry and demonstration marker metadata |
| `src/features/<id>/` | One self-contained UI module and sample dataset per feature |
| `src/api/contracts.ts` | Type-only boundary for future data sources |
| `tests/` | Browser journeys and screenshot capture scripts |

The Three.js renderer reuses box geometry in batches for solid, lit and twinkling surfaces. Renderer resolution is capped. Shadows update less often than camera movement. Switching routes disposes geometry, materials, shadows, frame loops and controls. The map and scene engines are separate lazy imports. The interactive landing page requests Three.js immediately, while a direct feature or city link bypasses the village.

## Feature ownership

Keep each module's default React export in its own directory. Replace the adjacent `data.ts` with a typed data adapter when its service is ready. Reading or changing a selection only affects local UI state. Reopening a page resets its previews. No sample submission writes to storage, asks for microphone or location access, sends an invitation or notifies a person.

| Route | Environment | Integration point |
| --- | --- | --- |
| `#table` | Christmas Dining Hall | Celebration list, preferences, suggested groups and invitation review |
| `#church` | Village Church | Confirmed parish sources, schedules and public location discovery |
| `#paws` | Animal Cottage | Coarse animal reports, task coordination, public feeding stations and care kits |
| `#cafe` | Cozy Café | Opt-in check-ins, celebration buddies and quiet activities |
| `#arcade` | Christmas Toy Shop | Selected cabinet and preview metadata. The parent shares selection with the 3D camera |
| `#advent` | Santa’s Workshop | Personal tree, 24 doors, challenge content and private reflection drafts |
| `#voice` | Elf’s Cottage | Language selector, sample transcript and voice interface with no microphone capture |
| `#safety` | Town Hall | Host review, invitation controls, opt-in check-ins and reporting |

For a new destination, add its unique ID to `src/data/places.ts`, supply the corresponding directory and component in `src/layouts/Room.tsx`, and define the exterior, hit area, sign height and interior. Existing feature teams can change their own views without touching navigation.

### Future service boundary

Use the types in `src/api/contracts.ts` as a starting point for public records and cancellable reads. A future adapter could use a teammate's authenticated HTTP client or an AWS-backed endpoint. Keep credentials, verification decisions, private addresses, restricted photos, task assignment and capacity checks outside the browser. No backend, database, recommendation logic, authentication, deployment credentials, speech processing or payment integration is included.

### Geography and attribution

[MapLibre GL JS](https://maplibre.org/) loads the [OpenFreeMap Liberty style](https://openfreemap.org/quick_start/) and live [OpenMapTiles](https://openmaptiles.org/) vector data derived from [OpenStreetMap contributors](https://www.openstreetmap.org/copyright). Preserve the map attribution control. The initial extent covers longitude 77.38–77.82 and latitude 12.80–13.16. The map can pan beyond that extent.

- The map uses provider geometry for roads, lakes, parks, landmarks and buildings. The provider's building layer supplies heights at detailed zoom levels. Coverage and height accuracy vary. No missing buildings or streets are synthesized.
- `src/map/areas.ts` contains 374 local place-label points extracted from OpenFreeMap’s OpenStreetMap-derived place tiles at zooms 11 and 12. That derived search dataset is available under [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/) with attribution to OpenStreetMap contributors. Coordinates are ordered longitude, latitude. MG Road is an additional approximate camera shortcut. Search covers indexed places, not individual addresses or every road.
- `src/data/markers.ts` defines five demo categories. Pins are illustrative and anchored to locality labels only. They disappear at street-level zoom to avoid suggesting precise locations. Selecting a pin explains the example. No actual church service, shelter, feeding station or celebration is claimed.
- `src/map/mapLayers.ts` registers separate GeoJSON sources and symbol layers for the demo categories. Replace or remove the demo sources before adding verified location feeds. Use explicit provenance, confirmation dates and publication permissions for each public point. Do not publish private addresses or sensitive animal locations.
- The MapLibre worker is imported as a Vite asset URL. Preserve the standalone `.mjs` file and its JavaScript MIME type. If the style or tiles fail, check connectivity and the browser console. While waiting, the site shows a loading indicator. After a timeout it shows an offline plot of cached place labels and offers a retry. The village remains available independently.

## Browser checks

Install Google Chrome for the included Playwright scripts and start the local site in another terminal. The scripts use headless Chrome with software WebGL enabled for testing. They write screenshots to the ignored `.test/` directory. To test a production preview with PowerShell, run these commands in the test terminal.

```powershell
$env:BASE_URL = 'http://127.0.0.1:4190/'
npm run check
node tests/layouts.mjs
node tests/tablet.mjs
node tests/offline.mjs
```

The main suite covers desktop and phone journeys to every room, guide navigation, coat controls, invitations, all 24 door controls, a sample reveal, camera interaction, building picking, returning home, lightweight mode and city search. It checks successful live vector-tile requests. Inspect the map screenshots for geometry, legible labels, demo pin placement and building extrusions. Additional layout scripts cover narrow phones, tablet portrait and short landscape screens. Device emulation does not replace testing WebGL performance and touch behaviour on physical Android and iOS devices.

## Vercel

Use the project directory as the root, select the Vite preset, install with `npm ci`, build with `npm run build` and publish `dist`. Routes use hash fragments so no server-side route rewrites are necessary. Serve the site at the domain root. Keep requests to `https://tiles.openfreemap.org` available for styles, sprites, glyphs and tiles if adding a content security policy. Test the production preview and map before a demo. This repository does not provision hosting or external services.
