# OctoFit Tracker architecture

OctoFit Tracker is a three-tier application for a school fitness program. The starter code includes API contracts and intentionally incomplete implementation points so you can use GitHub Copilot agent mode in a test-driven loop.

![Three-tier OctoFit architecture](../.github/images/octofit-architecture.svg)

## Tier boundaries

- **Presentation tier**: React 19, Vite, React Router, Bootstrap, and a shared API client in `octofit-tracker/frontend/src`.
- **Logic tier**: Express and TypeScript routes/services in `octofit-tracker/backend/src` expose `/api/*` behavior on port `8000`.
- **Data tier**: Mongoose models and seed data in `octofit-tracker/backend/src/models` and `src/scripts/seed.ts` persist to MongoDB on port `27017`.

## Ports and environment rules

- MongoDB: `27017`
- Express API: `8000`
- Vite frontend: `5173`
- The browser calls relative `/api` paths. Vite proxies them to `http://localhost:8000`, so the unauthenticated API port stays private in Codespaces. `VITE_API_BASE_URL` can override the base URL.

## API contract

| Capability | Method and path | Expected behavior |
| --- | --- | --- |
| Activity tracking | `GET /api/activities`, `POST /api/activities` | List and create valid activity records. POST accepts `userId`, `teamId`, `type`, and `minutes`; `userId` and `teamId` must be well-formed IDs for an existing user and team; otherwise respond with a deliberate 4xx (never a 500 from a cast error). A created activity stores the submitted `user`, `team`, `type`, and `minutes` plus computed `points` and `occurredAt`. |
| Teams | `GET /api/teams`, `POST /api/teams` | List and create teams with members. Created and listed teams keep the submitted `name` and `mascot`. Reject a team without a name with `400`. |
| Leaderboard | `GET /api/leaderboard` | Return teams ordered by the sum of their activity points, highest first. Each entry has `teamName`, `totalPoints`, and a 1-based `rank`. |
| Workout suggestions | `GET /api/workouts/suggestions/:userEmail` | Recommend workouts from recent activity patterns for the matching seeded user's email address. The first suggestion's `focus` matches that user's goal or recent activity, with a `reason` explaining why. An email with no matching user returns a deliberate 4xx (for example, `404`). |

## Implementation decisions

Record your plan here before editing code.

- Presentation tier decision: Keep each route component responsible for its own request and rendering states, using the shared API client and relative `/api` paths. Every view will expose accessible loading, error, empty, and populated states; keep persistence and business rules out of the browser.
- Logic tier decision: Keep Express route handlers thin and delegate validation, persistence, and business rules to `octofitService`. Return the documented JSON response shapes, and turn invalid input, malformed IDs, missing references, and unknown users into deliberate 4xx responses rather than Mongoose cast errors or 500s.
- Data tier decision: Make user name, email, and fitness goal required; make team name and mascot required and default members to an empty array; require activity user/team references, type, minutes, points, and occurrence date; and require workout title, focus, minutes, and difficulty. Keep references as Mongoose ObjectIds and make seed operations repeatable without deleting or overwriting unrelated records.
- Activity tracking approach: Accept `userId`, `teamId`, `type`, and positive finite `minutes`; validate both IDs and confirm both records exist before creating an activity. Store the IDs as `user` and `team`, award one point per minute, and set `occurredAt` on the server when the activity is created.
- Team management approach: Require a non-empty name and mascot, default omitted members to an empty list, and validate supplied member IDs before creating the team. List teams with their member IDs so clients can display membership without moving data access into the presentation tier.
- Leaderboard approach: Sum activity points by team, return each team's name and total, sort totals descending, and assign ranks starting at 1. Include teams with no recorded activity at zero points so the result represents all teams.
- Workout suggestions approach: Find the user by email; return a 4xx response if no user matches. Prefer a workout matching the user's fitness goal, fall back to their recent activity pattern when needed, and include a short reason tying the suggestion to that goal or activity.

## Test plan

Record the commands you run and what each failure means.

Run checks in dependency order: data contracts, API contracts, then presentation contracts; finish with both builds.

- Data tier: `npm run test:data --prefix octofit-tracker/backend` checks required model fields, defaults, references, and representative idempotent seed behavior. A failure points to schema constraints or seed creation/retention/linking.
- Logic tier: `npm run test:api --prefix octofit-tracker/backend` checks activity and team validation/creation/listing, leaderboard aggregation and ordering, and user-specific workout suggestions. A failure points to request validation, service logic, persistence, or response shape/status.
- Presentation tier: `npm test --prefix octofit-tracker/frontend` checks API-backed rendering, the workout request for the seeded user, and accessible loading, empty, and error states for each route. A failure points to client integration, view state handling, or accessible output.
- Backend build: `npm run build --prefix octofit-tracker/backend` type-checks the API and data tiers; a failure indicates a TypeScript or backend interface mismatch.
- Frontend build: `npm run build --prefix octofit-tracker/frontend` type-checks and bundles the presentation tier; a failure indicates a TypeScript, module integration, or Vite build issue.
