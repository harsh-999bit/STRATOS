# Connected Applications — Phase 1A

Phase 1A provides a server-side data model and pure aggregation functions. The
workspace is a preview. Registration, application listing and live ingestion
are unavailable until Phase 1B establishes application access. There are no
connection API routes in this phase.

## Database setup

Set `DATABASE_URL` to the Neon PostgreSQL connection string in the server
environment or local `.env.local`. Run `corepack pnpm db:migrate` to apply
all migrations including `db/migrations/002_connected_applications.sql`. Each
migration is transactional and repeatable. SQL can also be applied using a PostgreSQL migration tool.
The migration requires the `btree_gist` extension. It validates existing
windows when adding constraints and fails atomically if they overlap or have
inconsistent duration counts. Resolve such data before retrying.

For an optional PostgreSQL integration check, set
`STRATOS_TEST_POSTGRES_URL` to a disposable database and run
`node --test tests/connections-postgres.test.cjs` with `psql` installed.
The check runs in a transaction that rolls back its temporary schema and data.

## Metric contract

`mapMetricWindow` accepts normalized, application-level OpenTelemetry HTTP
aggregates, not raw OTLP messages. Each interval uses UTC timestamps, stays
within one hour, and identifies its source. Counts are nonnegative integers.
Duration sums are in seconds and require an observation count. Unknown
measurements are null or omitted. Observed seconds describe actual coverage
within the interval and may be unknown.

`aggregateHourly` deduplicates exact retries using the application, source and
interval. Conflicting retries and overlapping windows for the same application
are rejected. Adjacent intervals and overlaps for different applications are
allowed. The database enforces this with an exclusion constraint. Known duration
counts cannot exceed known request counts. Rates use observed seconds, latency uses duration sum divided
by observation count, and error rate uses errors divided by requests. Missing
inputs and zero denominators produce unknown rates. Coverage is observed
seconds divided by 3,600. Sources must represent disjoint application-level
intervals; raw per-instance streams must be normalized before use.

## Phase 1B dependencies

Application registration and private data access need an approved identity and
access model. Live ingestion needs an approved authenticated collection and
credential lifecycle design before any endpoint is exposed. The internal
repository is not an ingestion endpoint. Once access is available, hourly
profiles can be mapped into the existing Workload Builder model and passed to
the existing recommendation and cost engines. Manual entry remains available.

CPU, memory, storage and network metrics are not yet mapped into this
HTTP-aggregate contract. Their units, observation windows and completeness
need a separate defined contract before they can populate workload fields.
