# CourtConnect demo deployment

This runbook prepares the [PA3 deployment topology](../design/architecture/architecture-design.md#deployment-diagram) on a Linux host with Docker Engine and Compose. Nginx serves React and forwards the same-origin API to Express. PostgreSQL 16 is on the Compose network and persists in a named volume. The web port binds to the host loopback interface for an HTTPS reverse proxy configured on the host.

## Prepare a foundation candidate

1. Check out the commit selected for the demo. Copy `deploy/demo.env.example` to `deploy/.env.demo`; set `POSTGRES_PASSWORD` to a generated hex password and use the same value in the private `DATABASE_URL`. The application connects to the service name `database`.
2. From the repository root, run:

   ```sh
   docker compose --env-file deploy/.env.demo -f deploy/compose.yml config --quiet
   docker compose --env-file deploy/.env.demo -f deploy/compose.yml up --build --wait
   curl --fail http://127.0.0.1:8080/api/v1/health
   ```

3. Open `http://127.0.0.1:8080/` on the host and check the foundation health screen. Connect the allocated public HTTPS hostname to the loopback web port through the host's reverse proxy. Confirm the same URL serves the web build and `/api/v1/health`.
4. After #64 is integrated, apply the team's production migration command and the demo seed documented in `src/api/db/README.md`. Verify the hold-release worker is running after #67. Use synthetic player and owner accounts and record their delivery method in the PA5 handoff.

## Promote the integrated release

- Select the exact commit accepted in [#72](https://github.com/buikhoa130406/se-project-t04/issues/72) and record its CI and regression artifacts.
- Rebuild and start from that commit. On the public HTTPS URL, replay player booking and owner schedule smoke cases against the demo seed. Confirm both roles sign in and changes are visible in the shared schedule.
- Update [release notes](PA5-RELEASE-NOTES.md) and [smoke evidence](../test/execution/pa5/release-smoke.md) with the tag, commit, URL and time of verification. Record the same release in `pa/PA5/README.md`.
- For rollback, identify the last verified release, confirm database compatibility with the target version and redeploy that build. Keep the database volume when replacing containers.
