# The Christmas Commons

**No person alone. No paw forgotten.**

The Christmas Commons is a community pilot for adults in Bengaluru. Walk through a winter village to find a seat at a Christmas dinner, meet a celebration buddy, or help a volunteer get food and shelter to a street animal.

[Watch One Extra Plate · 2 min 54 sec](Christmas-Commons-demo.mp4) · [Run the showcase](#run-the-showcase) · [Explore the rooms](#explore-the-rooms) · [See the test results](VERIFICATION.md)

[![The interactive 3D village with eight buildings around a decorated Christmas tree](docs/village.jpg)](Christmas-Commons-demo.mp4)

**One Extra Plate** follows Asha through her first Christmas away from home. Three streets away, a kitchen has five empty seats. How do they find each other? The film starts with their story, then follows a seat request and an animal-care report through the working app. The demonstration starts at **0:39**. The film uses fictional accounts and includes narration, captions and a [transcript with chapter times](docs/one-extra-plate.md).

The village is built in code with Three.js. The Bengaluru map opens with 32 public places across five layers, plus any eligible public listings. Search by name or locality, click a numbered group to see nearby places, or open **Layers** to browse the list. Each directory entry links to a source. Check the latest programme, opening hours or stock with the organisation before visiting. Private venues and animal reports stay off the map.

## Run the showcase

Use **Node.js 22.18 or later on the 22.x line** and npm. No cloud account or API keys are needed for the local showcase.

```sh
git clone https://github.com/FreidaBR/Cocoa-Commits.git
cd Cocoa-Commits
npm ci
npm run build
npm run showcase
```

Open the **URL printed in the terminal**. The showcase chooses a free port and prints fresh passwords for four demo accounts. It runs in memory and discards its data when you stop it with Ctrl+C.

### Try a dinner invitation

1. Register a new participant. Choose **Jayanagar**, **English**, **Cooking**, **Vegetarian**, **Evening** and a ₹100 budget. Enable buddy groups.
2. Enter the **Christmas Dining Hall**, open **Demo · Welcome dinner** and request a seat. The private address stays hidden while the request is pending.
3. In another browser profile, sign in as `organizer`. Go to **Town Hall → Controlled invitations**, expand the dinner and approve the request.
4. Return to the participant window. Open the invitation in **Town Hall** to see arrival instructions. In the **Cozy Café**, select **I’d like company → Meet a celebration buddy → Join group**. Mira, the demo guest, has already opted in.

### Try an animal care request

In **Animal Cottage → Report an animal**, choose **Jayanagar**, **Needs food**, **Deliver supplies** and **2** units of food. Use the terminal credentials to follow the case through the care team.

| Sign in as | What to do in Animal Cottage |
| --- | --- |
| `reviewer` | Open **Volunteer**, expand the report, enter review notes and select **Review need**. |
| `volunteer` | Open the reviewed case and select **Claim task**. |
| `guest` | Open **Donate a kit** and pledge one unit of food. |
| `volunteer` | Confirm delivery, update the case to **IN PROGRESS**, then record a reason and mark it **RESOLVED**. |

> [!TIP]
> Tabs in the same browser profile share a login, even across local ports. Use separate profiles or sign out between roles. Refocus a window to refresh activity immediately.

## Explore the rooms

Click a building, tap a path to walk, or move with **WASD**. The **Village guide** opens every room directly. Choose **Use lightweight mode** to skip the 3D scenes.

| Building | What you can do |
| --- | --- |
| Christmas Dining Hall | Compare gatherings by time, language, distance, diet, budget and accessibility. Request a seat or join a waitlist. |
| Village Church | Find services, check organizer sources and confirmation dates, save a listing or open directions. |
| Animal Cottage | Report a need, check nearby supplies, coordinate volunteers and track an in-kind pledge. |
| Cozy Café | Choose a quieter or online gathering, opt into a buddy group or try a conversation starter. |
| Christmas Toy Shop | Play Snowball Challenge, Gift Match or Christmas Trivia. Join a Secret Santa draw with an approved group. |
| Santa’s Workshop | Open Advent doors from December 1–24, save private reflections and decorate a personal tree. |
| Elf’s Cottage | Ask Pip by text or voice in English, Hindi or Kannada. Try “Find a free dinner.” |
| Town Hall | Submit organizer evidence, approve invitations, check in with a trusted contact or report a concern. |

## Develop and test

After `npm ci`, choose the mode that fits your task.

| Command | Opens | Data |
| --- | --- | --- |
| `npm run dev` | [Development server](http://127.0.0.1:5192/) with Vite | Persistent SQLite |
| `npm run build` then `npm start` | [Production build](http://127.0.0.1:4192/) with the Node API | Persistent SQLite |
| `npm run showcase` after building | Temporary URL printed in the terminal | Labelled demo records |

Development and production share `~/.christmas-commons/pilot.db` by default. Set `COMMONS_DB` to select another database. New databases have no demo events or default administrator. Follow the [reviewer setup guide](docs/operations.md#set-up-organizers-and-reviewers) to publish your first gathering.

```sh
npm test             # API, privacy, capacity and case coordination
npm run build        # TypeScript checks and production bundle
npm run journey      # Participant, host and volunteer walkthrough
npm run review       # Organizer approval and meeting privacy
npm run mobile       # Touch controls, games and speech fallback
```

The browser tests use Playwright with installed Google Chrome and isolated databases. To rebuild the [narrated film](docs/operations.md#rebuild-the-film), install FFmpeg and run `npm run demo`.

## How it works

React and TypeScript render the rooms. A same-origin Node API checks permissions and stores accounts, events, reports and private attachments in SQLite. Transactions protect the last seat at a dinner and the primary assignment on an animal case. Serve the app with its Node process so these features remain available.

MapLibre loads [OpenFreeMap](https://openfreemap.org/) tiles from [OpenStreetMap contributors](https://www.openstreetmap.org/copyright). [Open-Meteo](https://open-meteo.com/) supplies Bengaluru weather for animal triage. Locality search remains available if tiles fail. Pip’s speech support depends on the browser and installed voices. Text commands remain available.

**Pilot limits.** Organizer review checks submitted evidence. It cannot guarantee personal safety. Check-ins and animal reports do not dispatch emergency services. Care kits use in-kind pledges, and the app collects no payments.

## Project guides

- [Architecture and data flow](docs/architecture.md) covers the API, permissions, matching and triage.
- [Operations guide](docs/operations.md) covers moderator access, deployment, data retention, attribution and the full test suite.
- [Verification checklist](VERIFICATION.md) records tested behavior, device checks and remaining launch work.
- [Implementation plan](IMPLEMENTATION.md) traces the build back to the project proposal.
