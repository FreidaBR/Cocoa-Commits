# Running the Christmas Commons pilot

[Back to the README](../README.md) · [Verification checklist](../VERIFICATION.md)

Use this guide when setting up a persistent instance, reviewing access or preparing for a deployment. The interactive showcase uses a separate temporary database.

## Set up organizers and reviewers

Register the reviewer through the app. A trusted operator with database access grants or removes reviewer privileges using the account’s **username**. Both commands use the same database setting as the server.

```powershell
npm run moderator -- reviewer_username
npm run moderator -- reviewer_username --remove
```

There is no first-user administrator or default password. Reviewers must be independent of the organization they approve. Select Host or Volunteer under **Edit profile** and submit evidence through Town Hall. Avoid government IDs. Reviewers check the source, record an outcome and review each submitted event. Approval of organizer evidence lasts 90 days. Resubmitting evidence pauses publication. Organizer review does not constitute a background check.

For the real map, use only publication-approved venue coordinates. A listing without coordinates uses its approximate locality center. Private and online gatherings never produce pins. Paw Noël does not publish case pins or volunteer movement. No automatic emergency response, private chat, real payment processing or SMS is provided.

## Deploy a single instance

Run one Node process on a trusted host, serve the application at the domain root and place an HTTPS reverse proxy in front. Install dependencies for the target OS so Sharp has its native binary. Build with development dependencies present. Deploy `dist/`, `server/`, `src/map/areas.ts`, `package.json`, `package-lock.json` and production dependencies. Keep the database outside the web root on a durable encrypted volume. Back up using SQLite-aware tooling and test recovery. The database itself has no application-level encryption. Protect the host, backups and local moderator command accordingly.

| Setting | Default and meaning |
| --- | --- |
| `COMMONS_DB` | `~/.christmas-commons/pilot.db`. Use the same absolute file path for the server and moderator CLI. |
| `HOST`, `PORT` | `127.0.0.1`, 4192 for production or 5192 for development. |
| `PUBLIC_ORIGIN` | Set to the exact HTTPS site origin without a trailing slash behind a proxy. Required for non-loopback binding. Enables secure cookies. |
| `OPENAI_API_KEY` | Optional server-only key for Pip’s consent-based AI gathering search. Store it as a secret; never use a `VITE_` prefix or commit it. |
| `OPENAI_MODEL` | Optional model ID for Pip’s AI search. Defaults to `gpt-6-luna`. |
| `DUPLICATE_KM`, `DUPLICATE_HOURS` | Default 2 km and 24 hours. Use finite positive numbers. |

### Vercel demo deployment

The root [`server.ts`](../server.ts) entry point runs the same Node API on Vercel. `vercel.json` selects the Node server preset, and `npm run vercel-build` builds the frontend then copies it into `public/` for Vercel's static delivery. Vercel supplies `PORT`; the entry point binds to `0.0.0.0` and stores SQLite at `/tmp/christmas-commons.sqlite` unless `COMMONS_DB` overrides it. The API derives the HTTPS origin from the forwarded request when `PUBLIC_ORIGIN` is unset.

Vercel's temporary filesystem is not a durable database. SQLite records can disappear when an instance restarts and can differ between instances. This configuration is for fictional demo activity only; do not collect real profiles, private addresses, reports, photos or other participant data. A public pilot needs a persistent database and a storage adapter designed for it.

Enforce request-size and per-client abuse limits at the reverse proxy. The built-in limiter sees the direct peer IP. Do not expose the Vite development server. Allow outbound access to the weather provider and browser access to the map provider. Check licensing, provider limits, moderation staffing, accessibility, privacy obligations, safety procedures and referral accuracy before real-world launch. Pilot authentication uses adult self-declaration and passwords with no email recovery. The service reads a per-user state projection and computes groups and duplicate candidates on demand. Larger installations need pagination, indexed geospatial queries and load testing before scaling beyond one instance.

The AWS architecture in the original proposal remains a future integration. This implementation uses a Node API, local accounts, SQLite, protected photo blobs, MapLibre, browser speech and in-app reminders. It provisions no Cognito, Lambda, DynamoDB, S3, Amazon Location, cloud speech, translation or messaging resources.

### Retention defaults

`server/retention.mjs` runs at startup and daily. The following pilot defaults should be reviewed by the operator.

| Records | Removal |
| --- | --- |
| Session, command receipts, unaccepted contacts | At session expiration, after 7 days, after 14 days respectively |
| Notifications, check-ins, event and associated attendance data | 30 days after creation for messages and check-ins, 30 days after the event for attendance |
| Closed animal cases and related pledges | 90 days after the last recorded update |
| Organizer evidence | 90 days after expiration, or after 90 days if never reviewed |
| Closed moderation reports, audit, Advent | 180 days from decision, 365 days, 400 days respectively |
| Unreferenced photos | Next cleanup pass |

Open cases and unresolved concerns remain available for review. Account deletion requires a password and removes the account, its sessions, owned records and media. Other participants’ records and time-limited audit references can remain. Operators must separately apply their retention rules to backups.

## Geography and sources

[MapLibre GL JS](https://maplibre.org/) uses the [OpenFreeMap Liberty style](https://openfreemap.org/quick_start/) and [OpenMapTiles](https://openmaptiles.org/) data from [OpenStreetMap contributors](https://www.openstreetmap.org/copyright). Keep attribution visible. The 374 locality points in `src/map/areas.ts` were derived from place tiles at zooms 11 and 12 and are available under [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). MG Road is an additional approximate camera shortcut. Buildings and heights vary by source coverage. When tiles fail, the city view offers an offline locality plot. The application still needs its API for records.

The [map directory](../src/map/mapDirectory.ts) lists public references separately from time-sensitive events and inventory. Reference links used in the app include [St. Mark’s Cathedral](https://saintmarks.in/our_church), [CUPA](https://cupabangalore.org/contact-cupa/) and [India’s emergency response system](https://www.mha.gov.in/emergency-response-support-system-erss). Recheck contact details and Christmas schedules with the organizations before use.

## Run the full test suite

```powershell
npm test
npm run build
npm run journey
npm run review
npm run mobile
npm run demo
```

The first command runs local API and policy tests. Browser checks use installed Google Chrome through Playwright. Journey, review and mobile tests start their own temporary production servers. The Advent walkthrough runs only on unlocked days.

For independent checks against an already running production server use a separate terminal. The live map test requires network access.

```powershell
$env:BASE_URL = 'http://127.0.0.1:4192/'
npm run check
node tests/offline.mjs
node tests/layouts.mjs
node tests/tablet.mjs
```

The default browser target without `BASE_URL` is the development server on 5192. Local test screenshots are written to the ignored `.test/` directory.

## Rebuild the film

After `npm ci`, install Google Chrome and FFmpeg with H.264 support. Put FFmpeg on PATH and run `npm run demo` from the project root. Allow access to the map tiles while recording. The command replaces `Christmas-Commons-demo.mp4` when encoding succeeds.

1. The [recording script](../tests/film/capture.mjs) builds on the showcase fixture. It records the app in Chrome using isolated accounts and an in-memory database. The host, dinner, animal reports, pledge and check-in are fictional. The directory and map tiles are real.
2. The [story scenes](../tests/film/scenes.js) animate the village models in Three.js. The [renderer](../tests/film/render.js) combines those scenes with the app recording, cursor cues and the [caption transcript](../tests/film/story.json).
3. FFmpeg adds chapters and the included soundtrack. The narration uses the `af_heart` voice from [Kokoro](https://huggingface.co/hexgrad/Kokoro-82M) over an original instrumental score. Rebuilding uses the local mix. No microphone, voice model or speech API is required.

Run `node tests/film/verify.mjs` with FFmpeg and FFprobe on PATH to check chapter times, caption pacing, the transcript, and full audio/video decoding.

To inspect an existing capture, run `node tests/film/make.mjs --proof` for two preview frames per scene. Run `node tests/film/make.mjs` to render again. Both commands read temporary frames from `.test/film/`. If the spoken script changes, update the audio mix, caption text and frame timings together.
