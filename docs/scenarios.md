# Scenario persistence

Create a Neon project on the Free plan and copy its PostgreSQL connection string from the Connect dialog. The application uses the Neon HTTP driver. The Free plan does not require a credit card. See [Neon plans](https://neon.com/docs/introduction/plans) for current limits.

Set `DATABASE_URL` in `.env.local` for local development and in your hosting provider's server-side environment for deployment. Keep the connection string out of source control. The application does not need a public environment variable.

Run `corepack pnpm db:migrate` before serving requests. The script reads `.env.local` and `.env` and applies migrations 001 through 003 in order. Each migration is transactional and idempotent. Rerun it after an interrupted initialization.

Save from Scenarios, Costs, or Simulator while a workload is active. Costs saved from the Costs workspace retain its current assumptions. Other save forms allow entering assumptions explicitly. Unknown charges remain incomplete, and the optional simulation uses the selected VM profile.

Unowned scenarios and their links are available to anyone with application access, including deletion. Owned scenarios are visible only if explicitly public and cannot be deleted anonymously. Restrict application access to trusted users.

Run the isolated mock-backed tests with `node --test tests/scenarios.test.cjs`. These tests do not connect to Neon. Verify a live connection by migrating, saving a scenario, opening its URL in a new browser session, comparing two snapshots and deleting one.
