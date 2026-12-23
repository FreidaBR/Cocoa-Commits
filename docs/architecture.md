# Architecture and data flow

[Back to the README](../README.md) · [Operations and retention](operations.md)

## What happens when a host approves a seat?

```mermaid
sequenceDiagram
    participant H as Host
    participant API as Node API
    participant DB as SQLite
    participant G as Guest
    H->>API: Approve a pending request
    API->>DB: Begin immediate transaction
    API->>DB: Check organizer, event, guest and remaining seats
    alt A seat is available
        API->>DB: Save approval and queue any enabled notifications
        API->>DB: Commit
        API-->>H: Approval saved
        G->>API: Refresh account state
        API-->>G: Approved invitation and arrival details
    else Another approval took the last seat
        API->>DB: Roll back
        API-->>H: Conflict, refresh availability
    end
```

The API checks capacity inside the same transaction that records approval. Two requests can arrive together, but only one can reserve the last seat. The same principle protects the primary volunteer assignment on an animal case.

## Where to look in the code

| Component | Responsibility |
| --- | --- |
| [App shell](../src/main.tsx) and [rooms](../src/features/) | Hash navigation, session controls, music, avatar and lightweight mode |
| [Village](../src/village/) and [city map](../src/map/) | Three.js buildings and interiors, MapLibre geography and approved public pins |
| [Client state](../src/api/Commons.tsx) and [response types](../src/api/contracts.ts) | Read authorized data, serialize writes, show feedback and refresh active views |
| [HTTP server](../server/start.mjs) and [API](../server/api.mjs) | Serve the built application, manage sessions, authorize media and dispatch commands |
| [Events](../server/events.mjs) | Review listings, rank gatherings, form opt-in groups and manage bookings |
| [Animal care](../server/animals.mjs) | Score cases, suggest duplicates, assign volunteers and track stock and pledges |
| [Community](../server/community.mjs) | Profiles, verification, contacts, check-ins, reports, blocks, gift exchanges, games and Advent |
| [Storage](../server/store.mjs) and [retention](../server/retention.mjs) | Schema, indexes, transactions, audit records, notifications and scheduled cleanup |

## API and privacy

- `GET /api/state` returns the records and fields that a guest or signed-in member may see. The client refreshes after commands, on navigation and window focus, and every 18 seconds while visible.
- `GET /api/photos/:id` rechecks access for each request. API responses use `Cache-Control: no-store`. Sharp accepts JPEG, PNG and WebP files up to 3 MiB and 18 megapixels, strips metadata and resizes images to fit within 1280 × 1280 pixels. SQLite stores the resulting JPEG bytes outside the public directory.
- `POST /api/<command>` accepts JSON with `X-Commons: 1`. The server checks the request origin when supplied and validates input with Zod. Signed-in domain commands include a UUID nonce. To retry the same command after an uncertain response, reuse its nonce. Receipts protect against replay for seven days. Registration, login, logout and deletion follow separate paths.
- Passwords use salted scrypt hashes. The server stores session token hashes and sets 12-hour HttpOnly, SameSite cookies. A configured HTTPS origin enables secure cookies. See [deployment settings](operations.md#deploy-a-single-instance) for proxy and storage requirements.

## How a dinner becomes a recommendation

The server checks publication, organizer verification, date, capacity, eligibility, blocks, diet, accessibility and budget before recommending a gathering. Guests can also browse manually and join a waitlist when the organizer enables it.

| Factor | Time | Interests | Distance | Diet | Price | Language |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Maximum points | 25 | 20 | 15 | 15 | 15 | 10 |

Distances are straight-line estimates between locality centers. Online events omit distance and rescale the remaining score to 100. The grouping algorithm places consenting guests in the first compatible group with room. It checks availability, shared interests, language and blocks against existing members.

## How an animal report becomes a task

The case score gives up to 40 points for observed urgency, 25 for weather exposure, 20 for waiting time and 15 for unmet need. Serious observations trigger referral guidance regardless of score. A reviewer can override the score and record a reason.

[Weather data](../server/weather.mjs) comes from [Open-Meteo](https://open-meteo.com/) for central Bengaluru. The server caches successful reads for 15 minutes. Missing or stale observations contribute no weather points and the app flags the uncertainty. A single city reading can differ from conditions at the reported locality.

The server flags similar reports within a configurable time and distance window. A reviewer decides whether to merge them. Conflicting assignments or outstanding pledges must be handled first. Nearby stock is partner-reported. Welfare partners should validate the weights and referral procedure before public use.

## Voice and language support

[Pip](../src/features/voice/) maps English, Hindi and Kannada phrases to navigation and search actions. Responses use translated templates and the records available to the current session. Event names stay as submitted. Booking, sharing and reporting still require confirmation in the relevant room.

Speech recognition and read-aloud are optional browser features. The browser may send speech to its provider. The Commons stores no audio. Text commands and regular navigation remain available when a microphone or voice pack is unavailable.

## Optional AI-assisted gathering search

Pip’s AI mode is shown only when the Node server has `OPENAI_API_KEY` configured. A user must turn it on before submitting a question. The browser sends the question and selected interface language to the same-origin API; the Commons does not write the question to SQLite or send profile, event, or animal-case data to the model.

The server calls the OpenAI Responses API with structured output and `store: false`. It validates the returned plan with Zod. The plan contains only a gathering intent and filters such as area, budget, language, diet, time and accessibility. The client applies those filters to the published gathering records already visible in its state and shows why each result matched. No model-generated event details are displayed, and the model cannot approve a host, reserve a seat, or make safety or animal-care decisions. AI requests are rate-limited to 12 per minute per client IP.

Set `OPENAI_MODEL` to override the default `gpt-6-luna`. If the key is absent, regular rule-based Pip remains available and the AI control is disabled.
