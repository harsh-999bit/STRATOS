# STRATOS

Cloud infrastructure intelligence for workload planning, cost comparison, and elasticity simulation.

## Project overview

| Field | Details |
| --- | --- |
| Project | STRATOS |
| Student name | [ACTION REQUIRED: Confirm student name] |
| Roll number | 2500320100520 |
| Problem | 2 — CloudWise |

STRATOS lets users define a workload, compare service and deployment models, estimate five cost options, and simulate 24-hour scaling. Saved scenarios capture the inputs and calculated results for later comparison.

## CloudWise system parameters

The implemented rate card is centralized in [lib/costs/rate-card.ts](lib/costs/rate-card.ts). All monetary rates below are in INR.

| Parameter | Implemented value |
| --- | --- |
| Small IaaS VM | 100 RPS, ₹4/hour |
| Medium IaaS VM | 200 RPS, ₹8/hour |
| Large IaaS VM | 400 RPS, ₹16/hour |
| Reserved IaaS | 40% discount on compute |
| PaaS | 150 RPS per instance, ₹6/hour |
| SaaS | ₹150 per billable user/month |
| On-premise | ₹240,000 purchase, 36-month amortization, ₹3,000/month upkeep, 400 RPS per server |
| Storage | ₹2/GB-month |
| Outbound transfer | ₹5/GB |
| Billing month | 720 hours |

[lib/costs/calculation.ts](lib/costs/calculation.ts) sizes provisioned instances from peak hourly RPS using ceiling, calculates monthly charges and keeps unknown charges incomplete. SaaS requires an explicit billable-user count; it represents a software subscription. Storage and transfer applicability for SaaS and on-premise can be supplied as explicit assumptions.

[lib/simulator/simulation.ts](lib/simulator/simulation.ts) compares fixed peak provisioning with elastic provisioning over 24 hours. The selected VM profile stays fixed, with Medium as the default. [lib/simulator/scaling.ts](lib/simulator/scaling.ts) uses a 70% target utilization, at least one instance, and next-hour scaling decisions. Breaches use physical active capacity. Simulation costs cover compute only.

[lib/recommendations/](lib/recommendations/) contains deterministic scoring, compatibility rules and explanations for IaaS, PaaS, SaaS, Public, Private, Hybrid and Community Cloud. Scores are model-level heuristics. Provider-specific capacity, placement, product fit and affordability require separate verification.

[ACTION REQUIRED: Confirm the implemented rate card against the official Problem 2 parameter sheet and attach its reference if required.]

## Technical architecture

```mermaid
flowchart TD
  UI["Next.js / React workspaces"] --> Local["Browser workload repository (localStorage)"]
  Local --> Engines["Shared TypeScript recommendation, cost and simulation engines"]
  UI --> API["Next.js route handlers"]
  API --> Engines
  API --> DB["Neon PostgreSQL scenario snapshots (JSONB)"]
  Share["Shared scenario page"] --> DB
  Health["Health routes"] --> Metadata["Deployment commit metadata"]
```

| Layer | Implementation |
| --- | --- |
| Frontend | Next.js App Router, React, TypeScript, Tailwind CSS and GSAP landing-page animations |
| Backend | Next.js route handlers and reusable TypeScript calculation modules |
| Workload storage | Browser localStorage through [lib/workload/repository.ts](lib/workload/repository.ts); workloads are local to that browser |
| Database | Neon PostgreSQL via the serverless driver; scenario summaries and snapshots are stored in JSONB using [migration 001](db/migrations/001_scenarios.sql) |
| Connected metrics | [lib/connections/](lib/connections/) includes metric mapping, aggregation and review of local normalized JSON exports. Live ingestion is not enabled |
| Deployment | [ACTION REQUIRED: Confirm hosting provider, deployment URL and deployed revision] |

The scenario snapshot flow reuses the engines in [lib/scenarios/snapshot.ts](lib/scenarios/snapshot.ts). The health routes read deployment metadata through [lib/health.ts](lib/health.ts).

## Infrastructure cost and free tiers

The repository does not establish the deployed account plans, billing history, or whether a payment card was used. **Zero cost is unverified.**

| Service | Published plan evidence | Actual project status |
| --- | --- | --- |
| Vercel | [Hobby plan](https://vercel.com/docs/plans/hobby) and [terms](https://vercel.com/legal/terms) describe a free, limited personal/non-commercial plan | [ACTION REQUIRED: Confirm actual plan, eligibility, usage and billing] |
| Neon | [Neon plans](https://neon.com/docs/introduction/plans) lists a Free plan with usage allowances | [ACTION REQUIRED: Confirm actual plan, usage and billing] |

These are available plan references, not evidence that STRATOS uses them. Additional services and usage limits may affect costs.

**Payment card and paid-plan declaration** — [ACTION REQUIRED: Confirm whether any payment card, paid plan or charge was involved and attach appropriate billing evidence.]

## Scaling assessment for 800 users

This is an architecture assessment. No 800-user load test is claimed.

- **Traffic:** 800 registered users does not determine RPS. Measure concurrent sessions, requests per session, burst shape and latency before sizing.
- **Client work:** Workload editing and the 24-hour simulation run in the browser. Calculation loops operate on a fixed 24-hour profile.
- **Likely bottleneck:** Concurrent scenario saves, lists and comparisons involve database round trips and snapshot serialization. Neon compute and connection/request limits, serverless execution time, and cold starts can affect latency.
- **Elasticity:** Next.js route handlers can run on a serverless platform, subject to that platform’s concurrency and usage limits. The simulator models next-hour instance changes at a 70% utilization target; it does not provision infrastructure.
- **Validation:** Measure p95 latency, error rate, function concurrency and database usage under representative bursts before claiming capacity for 800 simultaneous users.

## Local setup

Requirements are Node.js compatible with Next.js 16 and pnpm. The project specifies pnpm in [package.json](package.json).

```bash
pnpm install
pnpm dev
```

Open `http://localhost:3000`. The application workspace is at `/app`.

### Environment variables

| Variable | Purpose |
| --- | --- |
| `DATABASE_URL` | Server-side Neon PostgreSQL connection string for scenario persistence and connection storage |
| `VERCEL_GIT_COMMIT_SHA` | Deployment commit supplied by Vercel when system environment variables are available |
| `GIT_COMMIT_SHA` | Optional full deployed Git SHA for other hosting environments |

Keep connection strings in the server environment and out of Git. Existing Clerk integration is present in the root layout; its deployment configuration and account requirements must be confirmed for the target environment. [ACTION REQUIRED: Verify runtime configuration before the demo.]

For a fresh scenario database, follow [docs/scenarios.md](docs/scenarios.md) for migration 001. The repository also includes a separate connection-schema migration described in [docs/connections.md](docs/connections.md). Apply only migrations appropriate to the configured database after reviewing the existing schema.

### API reference

| Method and path | Description |
| --- | --- |
| `GET /health` | CloudWise metadata: roll number, problem number and deployed commit SHA |
| `GET /api/health` | Same metadata response |
| `POST /api/estimate` | Validate a workload and return five monthly cost options |
| `GET /api/scenarios` | List saved scenario summaries, newest first |
| `POST /api/scenarios` | Save a scenario snapshot from `name`, `workload`, `costSettings` and `vmProfile` |
| `GET /api/scenarios/[id]` | Retrieve a saved scenario |
| `DELETE /api/scenarios/[id]` | Delete a saved scenario |
| `GET /api/scenarios/compare?left=ID&right=ID` | Retrieve two distinct scenarios for comparison |

Health response shape

```json
{
  "roll_no": "2500320100520",
  "problem": 2,
  "commit": null
}
```

`commit` is the deployed full SHA when supplied by the platform. It is `null` when no valid SHA is configured. See [Vercel system environment variables](https://vercel.com/docs/environment-variables/system-environment-variables).

The estimation endpoint accepts a workload directly or a wrapper containing `workload` and optional `costSettings`. [docs/estimate-api.md](docs/estimate-api.md) provides a complete JSON request and pricing assumptions. Responses contain `options`, `currency` and `period`. Unknown charges and totals are `null`. Invalid JSON returns 400, oversized bodies 413, invalid inputs 422 and unexpected calculation failures 500.

Scenario saves recompute results using the existing engines. `vmProfile` may be `Small`, `Medium`, `Large` or `null` to omit simulation. See [docs/scenarios.md](docs/scenarios.md) for persistence behavior. Scenario errors include invalid input, missing records and unavailable storage. The share page is `/scenario/[id]`.

### Verification

```bash
node --test tests/estimate-api.test.cjs tests/scenarios.test.cjs tests/simulator.test.cjs tests/connections.test.cjs
pnpm exec tsc --noEmit
pnpm exec next build --webpack
```

The scenario tests use an isolated database adapter. Live Neon round-trip verification requires a configured database.

## Submission links

| Link | URL |
| --- | --- |
| Live demo | [ACTION REQUIRED: Add verified deployment URL] |
| Health endpoint | [ACTION REQUIRED: Add deployed /health URL and verify its commit SHA] |
| GitHub repository | [STRATOS repository](https://github.com/harsh-999bit/STRATOS) — configured Git origin |
| Demo video | [ACTION REQUIRED: Add accessible demo video URL] |

## Individual work and AI disclosure

**Individual-work declaration** — [ACTION REQUIRED: Student must confirm the accurate declaration of authorship and any collaborators.]

**AI tools disclosure** — OpenAI Codex assisted with code review and README preparation in this session. [ACTION REQUIRED: Confirm the complete list of AI tools and their use across the project.]
