# Host and verify Kanban Admin

[Start here](../README.md) · [Operator registration](configuration.md#operator-registration) · [Upgrade and rollback](../COMPATIBILITY.md)

Keep Admin on its own origin. The workspace site, identity provider and API run separately. A remote installation needs HTTPS and a platform identity gate in addition to API authorization. If you cannot provide both, leave this optional site offline.

## Local container

Use the [Development registration](configuration.md) and Docker Compose. Copy [community/operator.example.js](../community/operator.example.js) to the ignored `community/operator.local` and replace all placeholders. Stop Vite on port 5176, then run from the repository root.

```sh
docker compose up --build -d
docker compose ps
```

Open `http://localhost:5176/users` on the Docker host. [Compose](../compose.yaml) binds `127.0.0.1:5176` to an unprivileged Nginx server on port 8080. The config file must exist before startup. It mounts read-only at `/env-config.js`. Recreate the container after replacing that file. Run `docker compose down` to stop the example.

The image contains a static client and has no platform gate or API proxy. Keep it on loopback. The Docker build excludes local operator settings. Supply the complete runtime object using the mount.

Run `node community/check-site.ts` against the local container to verify deep links and confirm that API and platform authentication paths return an uncached 404. The example access log omits query strings and referrers.

### Add Admin to the API example

The API checkout also offers an optional `admin` profile. Use it in place of the standalone container above. Its `BOARDS_ADMIN_DIR` setting defaults to `../kanban-tasker-admin-web` relative to the API checkout. Set it to the absolute Admin checkout path for a different layout. The profile uses the same `community/operator.local`, port and registration. Finish provisioning the API sandbox and operator policy first, then run from the API checkout.

```sh
docker compose --profile admin up --build -d
```

To add just the Admin site to a running default stack, use `docker compose --profile admin up --build -d admin`. To stop only that service, use `docker compose --profile admin stop admin`. Keep the API's database volumes and private sandbox settings together.

## Ordinary static build and App Service

1. Install the pinned dependencies and run `corepack yarn build`. Serve `dist/` at the root. The [Vite build](../vite.config.ts) includes [LICENSE.txt](../LICENSE.txt), [THIRD_PARTY_LICENSES.txt](../THIRD_PARTY_LICENSES.txt) and [THIRD_PARTY_NOTICES.md](../THIRD_PARTY_NOTICES.md) beside `index.html`. Keep these files together for manual hosting. The container and the Static Web Apps package also include them.
2. Provide [public settings](configuration.md#public-settings) at build time or replace the deployed `/env-config.js` with your complete object. Keep HTML, settings and `/build-info.json` fresh. Serve real JavaScript, CSS and JSON files with appropriate content types. Return 404 for missing assets.
3. Route client navigation such as `/users` and `/announcements/new` to `index.html` behind the gate. Reserve `/api/` and `/.auth/` for their own handlers. The [local Nginx example](../community/site.conf) illustrates static file handling.
4. For App Service use `authMode: 'app-service'` and the matching `Staging` or `Production` environment. Require Entra authentication before serving the site. Restrict operator access, enable the platform token store and request the API's delegated scope. Configure the identity provider callback for the platform.
5. Confirm that [the App Service adapter](../src/auth/AppServiceAuth.ts) can use `/.auth/me`, `/.auth/refresh`, `/.auth/login/aad` and `/.auth/logout` directly. The token must target your API. Keep these responses out of caches and logs.

## Azure Static Web Apps

1. Enable Entra sign-in and assign the custom `kanban_operator` site role only to approved operators through [role management](https://learn.microsoft.com/en-us/azure/static-web-apps/authentication-authorization). Set up the [API role, scope, tenant and operator IDs](configuration.md#operator-registration) separately.
2. Register the exact HTTPS site origin plus `/auth-redirect.html` as a SPA redirect, the site origin for sign-out and that same origin in API CORS.
3. Use a clean checkout and shell without `KANBAN_SETTINGS_FILE` or other Vite overrides. The [settings reader](../community/publicSettings.ts) runs for the separate `static-web-apps` build mode. Copy [community/swa.example.json](../community/swa.example.json) to the ignored `community/swa.local`. Supply exactly five fields. `environment` is `Staging` or `Production`, `apiBaseUrl` is the HTTPS API origin, `tenantId` and `clientId` are the directory and SPA UUIDs, and `apiScope` is `api://YOUR-API-APPLICATION-ID/access_as_user`. The [packager](../community/package-swa.ts) supplies `authMode` and writes the complete runtime object.
4. With Node 24.16+ in the Node 24 series and Chromium installed, run `corepack yarn test:swa` and then `corepack yarn build:swa`. Publish **the contents of `artifacts/static-web-apps/` together** as prebuilt files. Keep the package, including `staticwebapp.config.json`, for rollback.

Only `/auth-redirect.html`, `/auth/redirect-bridge.js` and `/signed-out.html` are anonymous site files. The other files, `admin-assets/` and deep links require the site role. A 401 redirects to platform sign-in. Keep explicit gated rewrites for new sections. A global navigation fallback bypasses [route rules](https://learn.microsoft.com/en-us/azure/static-web-apps/configuration).

## Verify the installation

Use a disposable site and API with fictional records. Test each identity in a fresh browser profile.

| Scenario                                | Expected behavior                                                                                                                                                                                                          |
| --------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Anonymous visitor to a hosted deep link | The host requires sign-in before serving the app. A signed-in user missing the required site role remains denied.                                                                                                          |
| Site access without API permission      | A regular workspace member cannot open protected records. Check the denial of `/api/v1/admin/context` separately from the host gate.                                                                                       |
| Assigned operator                       | Users and the direct account URL survive reload. Inspect the plan panel and workspace limits with Billing enabled. With Billing off verify both the panel and the billing request are absent.                              |
| Operator write on a test installation   | Create a fictional future announcement. Verify the audience in preview and confirmation, reopen, edit and archive it. Check the saved audience after each change.                                                          |
| Revocation                              | Apply the API allowlist change below while keeping the host role. The next denied protected read removes the view. Reload must remain denied. Remove the site assignment too. Verify sign-out and denial on a fresh visit. |

For the revocation check, leave the test operator signed in. Remove only that user's object ID from the API's `Authentication__AdminAccess__OperatorObjectIds` configuration. Restart the test API on every replica so each loads the changed list. Navigate to a fresh detail route and confirm the API denies the request. Removing only a directory role can leave a previously issued token carrying the old claim until it expires.

Rehearse with the previous and current UI against the target API. Retain older hashed assets for open tabs. For a failed upgrade restrict access, restore the previous compatible bundle, settings and host rules together, keep current revocations and repeat the checks. Follow [the full rollback procedure](../COMPATIBILITY.md) before reopening.

## Troubleshooting

| Symptom                                          | Check first                                                                                                                                                        |
| ------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Blank page or configuration error                | Inspect the status and type of `/env-config.js`. Check all six fields, exact environment casing and both origins. Restart Vite or replace the deployed object.     |
| Redirect loop or expired session                 | Verify the exact callback for the chosen mode, reserved platform routes, consent and API audience. After a 401 use a fresh sign-in.                                |
| Site opens but API returns 403                   | Check operator tenant, user object ID, API role and delegated permission. Keep the access policy in place.                                                         |
| Cannot reach API                                 | Check the explicit origin, certificate, CORS and preflight. The client times out after 20 seconds. A missing collection endpoint can indicate an incompatible API. |
| Conflict or timeout after saving                 | Preserve the draft. Check the server record before repeating a write. For a 429 wait before retrying.                                                              |
| Reload returns a 404 or JavaScript receives HTML | Check the route rewrite and static file ordering. For SWA verify the complete package is in use.                                                                   |

When [requesting help](../SUPPORT.md), share a sanitized status, mode and reproduction. Omit account records, callback URLs with query data, tokens and raw traces.
