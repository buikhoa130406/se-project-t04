# CourtConnect demo deployment

This runbook prepares the [PA3 deployment topology](../design/architecture/architecture-design.md#deployment-diagram) on a Linux host with Docker Engine and Compose. Nginx serves React and forwards the same-origin API to Express. PostgreSQL 16 is on the Compose network and persists in a named volume. The web port binds to the host loopback interface for an Caddy, which handles public HTTPS on the host.

## Prepare a foundation candidate

1. Check out the candidate. On a new host only, copy `deploy/demo.env.example` to `deploy/.env.demo` with permissions 600. Replace both password placeholders with the same generated hex password. The API connects to the service named `database`. On an existing VM keep the original file and database password so the existing volume stays accessible.

   From the checkout root on Ubuntu, run this once before the first Compose command with this version. This adds an independent signing key to an older file or fills the empty example field. An existing nonempty key is preserved. The generated value contains 32 random bytes encoded as 64 hex characters. The API checks for at least 32 bytes after trimming.

   ```sh
   (
     set -eu
     umask 077
     file=deploy/.env.demo
     test -f "$file"
     chmod 600 "$file"
     if ! grep -Eq '^[[:space:]]*JWT_SECRET[[:space:]]*=[[:space:]]*[^[:space:]]' "$file"; then
       key=$(openssl rand -hex 32)
       test "${#key}" -eq 64
       sed -i '/^[[:space:]]*JWT_SECRET[[:space:]]*=/d' "$file"
       printf '\nJWT_SECRET=%s\n' "$key" >> "$file"
     fi
   )
   ```

   Keep the file private and reuse it on restarts and rebuilds. Changing the key invalidates existing sessions. Do not commit or share secrets, shell traces, or expanded Compose output. Leave JWT_SECRET unset in the calling shell so the private file supplies it. Compose rejects a missing or empty value. An existing short key must be replaced before starting the authenticated API.

2. From the repository root, run these commands. The verified foundation checkout uses the Compose project name `courtconnect-smoke`. Use the same name when restarting that checkout so Compose reuses its volume.

   ```sh
   sudo docker compose -p courtconnect-smoke --env-file deploy/.env.demo -f deploy/compose.yml config --quiet
   sudo docker compose -p courtconnect-smoke --env-file deploy/.env.demo -f deploy/compose.yml up --build --wait
   curl --fail http://127.0.0.1:8080/api/v1/health
   ```

3. Open `http://127.0.0.1:8080/` on the host and check the foundation page.

## Configure public HTTPS on Azure

1. On the VM's Public IP resource, set the DNS label to `courtconnect-t04` and verify that the full hostname resolves to the Public IP. In the VM's network security group, allow inbound TCP `80,443` for the web. Keep SSH restricted to the operator's IP. Compose binds the app to loopback at port `8080`.
2. Install `caddy` on Ubuntu and set `/etc/caddy/Caddyfile` to:

   ```caddyfile
   courtconnect-t04.malaysiawest.cloudapp.azure.com {
       reverse_proxy 127.0.0.1:8080
   }
   ```

3. Validate the configuration, enable Caddy at boot and reload it. Caddy manages TLS and redirects HTTP to HTTPS.

   ```sh
   sudo caddy validate --config /etc/caddy/Caddyfile
   sudo systemctl enable --now caddy
   sudo systemctl reload caddy
   ```

4. Check the public [web page](https://courtconnect-t04.malaysiawest.cloudapp.azure.com/) and [API readiness](https://courtconnect-t04.malaysiawest.cloudapp.azure.com/api/v1/health) from outside the VM. Expect HTTP 200 for both, `{"status":"ok","database":"ready"}` for the API, and HTTP 308 from the plain HTTP URL to the HTTPS URL. Record the observed result in [smoke evidence](../test/execution/pa5/release-smoke.md).

## Verify after restarting the VM

1. In Azure Portal, start the VM and wait for **Running**. Retry the public web and API readiness URLs.
2. If either check fails, SSH into the VM and run the following from the foundation checkout.

   ```sh
   systemctl is-active docker caddy
   sudo docker compose -p courtconnect-smoke --env-file deploy/.env.demo -f deploy/compose.yml ps
   curl --fail http://127.0.0.1:8080/api/v1/health
   ```

3. Start any inactive service and use the same Compose project to restart stopped containers. If the loopback probe succeeds but public HTTPS fails, check Caddy's journal and the Azure web rule.

   ```sh
   sudo systemctl start docker caddy
   sudo docker compose -p courtconnect-smoke --env-file deploy/.env.demo -f deploy/compose.yml up -d --wait
   sudo journalctl -u caddy -n 40 --no-pager
   ```

## Promote the integrated release

Use the same Compose project name and volume as the existing demo when promoting it. Prepare the private environment file above. Run migration before starting the new API and hold-release worker.

```sh
sudo docker compose -p courtconnect-smoke --env-file deploy/.env.demo -f deploy/compose.yml config --quiet
sudo docker compose -p courtconnect-smoke --env-file deploy/.env.demo -f deploy/compose.yml up -d --wait database
sudo docker compose -p courtconnect-smoke --env-file deploy/.env.demo -f deploy/compose.yml build api web
sudo docker compose -p courtconnect-smoke --env-file deploy/.env.demo -f deploy/compose.yml run --rm --no-deps api npm run db:migrate -w @courtconnect/api
```

For a fresh disposable demo database only, run `npm run db:seed -w @courtconnect/api` with the same Compose `run --rm --no-deps api` prefix. The seed clears existing rows. Keep existing data by skipping the seed on an upgrade. See [database instructions](../../src/api/db/README.md).

Start the full stack with `up -d --wait` using the same Compose options and verify the job that releases expired holds. Use synthetic accounts and record how reviewers obtain access.

- Select the exact commit accepted in [#72](https://github.com/buikhoa130406/se-project-t04/issues/72) and record its CI and regression artifacts.
- Rebuild and start from that commit. On the public HTTPS URL, replay player booking and owner schedule smoke cases against the demo seed. Confirm both roles sign in and changes are visible in the shared schedule.
- Update [release notes](PA5-RELEASE-NOTES.md) and [smoke evidence](../test/execution/pa5/release-smoke.md) with the tag, commit, URL and time of verification. Record the same release in `pa/PA5/README.md`.
- For rollback, identify the last verified release, confirm database compatibility with the target version and redeploy that build. Keep the database volume when replacing containers.
