# Scenario persistence

Create a Neon project on the Free plan and copy its PostgreSQL connection string from the Connect dialog. The application uses the Neon HTTP driver. The Free plan does not require a credit card. See [Neon plans](https://neon.com/docs/introduction/plans) for current limits.

Set `DATABASE_URL` in `.env.local` for local development and in your hosting provider's server-side environment for deployment. Keep the connection string out of source control. The application does not need a public environment variable.

Run `pnpm scenarios:migrate` once against each database before serving requests. The script reads `.env.local` and `.env` if present, and applies `db/migrations/001_scenarios.sql` in a transaction. The migration is idempotent. Run it again safely after an interrupted initialization.

Save from Scenarios, Costs, or Simulator while a workload is active. Costs saved from the Costs workspace retain its current assumptions. Other save forms allow entering assumptions explicitly. Unknown charges remain incomplete, and the optional simulation uses the selected VM profile.

Shared links are public. The scenario library and its delete endpoint are also available to anyone who can access the application, as this milestone has no accounts or ownership model. Deploy only where that shared editing model is acceptable.

Run the isolated mock-backed tests with `node --test tests/scenarios.test.cjs`. These tests do not connect to Neon. Verify a live connection by migrating, saving a scenario, opening its URL in a new browser session, comparing two snapshots and deleting one.
