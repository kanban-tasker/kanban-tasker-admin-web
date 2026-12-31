# Configure an operator site

[Start here](../README.md) · [Hosting](hosting.md) · [Architecture](architecture.md) · [Development checks](development.md)

Admin has its own web origin, sign-in settings and authorization policy. These remain separate from the workspace client's OIDC or direct provider settings. Leave Admin out of the installation if you have no operator registration.

## Check sign-in support

| Installation                                                 | Operator sign-in                                                                                                                                                                                                         |
| ------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `SelfHosted` or `SelfHostedWithBilling` in local development | Choose `entra` and register a separate operator SPA. Either workspace profile can use OIDC or direct Microsoft, Google or Apple sign-in. Only a Microsoft Entra operator with the required API access can use this site. |
| Hosted Staging or Production, including managed sites        | Use HTTPS and a supported [platform gate](hosting.md) with `app-service` or `static-web-apps`. Complete the operator registration and API policy too. A standalone static server cannot provide that gate.               |
| Browser tests                                                | `local-dev` uses a fictional identity on loopback with the Vite dev server. It cannot authorize a hosted build.                                                                                                          |

Billing changes which plan details the API may return. Billing administrator roles grant no access to this site.

## Set up a checkout once

1. For `SelfHosted` or `SelfHostedWithBilling`, configure a separate [operator registration](#operator-registration), operator role, API authorization policy and CORS. Billing is optional. A managed installation needs the operator's approved registration for each environment. Workspace sign-in alone never grants Admin access.
2. From this checkout, use Node 24.16+ in the Node 24 series and run `corepack yarn install --immutable`. Run `git check-ignore .env.local` and check that it prints the filename. Review existing overrides before replacing them.
3. Choose one source of public fields. For one local registration, use the [individual Vite values](#operator-registration). For several environments or an operator-provided profile, use the [external file](#reuse-settings-across-checkouts). Keep the profile separate from the workspace client's settings.
4. Start the matching API and use `corepack yarn dev` in your terminal or IDE. Open [Users](http://localhost:5176/users) with a disposable operator, reload and check that the expected API handles the context request. Repeat with a regular account in a separate browser profile. Confirm access is denied and no protected records appear.

**Before contributing, including from a fork**, review `git status --short` and `git diff --cached`. Never submit deployment JSON, local paths, tenant registrations, operator identities, cookies, credentials, traces or compiled bundles. Keep `.env.local`, `community/operator.local` and `community/swa.local` ignored. Leave the tracked examples and runtime placeholder free of installation values. Run unreviewed changes in a clean checkout without private profiles or an operator session.

## Reuse settings across checkouts

1. Create a private settings repository or clone the operator's reviewed revision beside the source checkout. Keep it outside the web root and all container build contexts. A local directory also works. Vite reads the file from disk and needs no repository credentials.
2. Give Admin its own file, such as `site-settings/admin.json`. Use a separate file and SPA registration for the workspace site. Review the API origin, environment and operator identity settings in each section.
3. Put only this line in the Admin checkout's ignored `.env.local`. Substitute an absolute path and use forward slashes on Windows. Keep the pointer out of `VITE_*` fields.

```dotenv
KANBAN_SETTINGS_FILE=/home/developer/site-settings/admin.json
```

For local Entra development, the external file can start with this profile. Replace the example registration values as described below.

```json
{
  "development": {
    "VITE_AUTH_MODE": "entra",
    "VITE_ENVIRONMENT": "Development",
    "VITE_API_BASE_URL": "http://127.0.0.1:51470",
    "VITE_TENANT_ID": "YOUR_DIRECTORY_UUID",
    "VITE_CLIENT_ID": "YOUR_OPERATOR_SPA_UUID",
    "VITE_API_SCOPE": "api://YOUR_API_APPLICATION_UUID/access_as_user"
  }
}
```

For local development, the `development` section is sufficient. A separate Staging site is optional. Add a complete six-field section for each hosted mode you use. Set the exact environment label shown below, the HTTPS API origin and the registration for that site. Select `app-service` or `static-web-apps` to match the host. Run the ordinary package command without a preparation script.

| Command                              | JSON section  | `VITE_ENVIRONMENT` |
| ------------------------------------ | ------------- | ------------------ |
| `corepack yarn dev`                  | `development` | `Development`      |
| `corepack yarn build --mode staging` | `staging`     | `Staging`          |
| `corepack yarn build`                | `production`  | `Production`       |

On another workstation, check out the settings revision and recreate this one pointer. After updating the settings repository, restart Vite or rebuild. To switch back to individual fields, remove the pointer from the shell and local dotenv files.

The shell takes priority over dotenv files when selecting the pointer. The selected section replaces all browser build inputs, including values from the shell. The [loader](../community/publicSettings.ts) rejects missing or empty sections, unknown fields, non-string values and conflicting environment names. The client validates the registration and origins at startup. A complete [runtime object](#public-settings) overrides the entire build configuration. Restart Vite after edits. Without a pointer the documented individual Vite settings apply.

Each build replaces `dist/`. A hosted bundle can contact that environment and requires HTTPS. Complete [host setup](hosting.md) separately, including the operator gate and callback files. The explicit `dev:local-auth` command bypasses the pointer for a loopback fixture. A nonempty `CI` or `GITHUB_ACTIONS` process variable blocks the local pointer when selected. Use a clean checkout without it for browser tests and the separate [Static Web Apps packager](hosting.md#azure-static-web-apps).

## Operator registration

Use a disposable tenant and test accounts while developing. These are the responsibilities of each component.

| Component                              | Configure                                                                                                                                                                                                                                                                                 |
| -------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| API application registration           | Expose a delegated `access_as_user` scope and define the `Kanban.Admin` role. Assign the role to the intended operators for the API.                                                                                                                                                      |
| Operator single-page application (SPA) | Use a distinct client ID. Grant and consent to the delegated API permission. For local Entra sign-in register `http://localhost:5176` as a SPA redirect. For hosted modes follow [the host-specific steps](hosting.md).                                                                   |
| API process                            | Configure its `AzureAd` settings for token validation, including the correct API audience. Set `Authentication__AdminAccess__TenantId` and add each allowed **user object ID** as `Authentication__AdminAccess__OperatorObjectIds__0`, `__1` and so on. Use IDs from the operator tenant. |
| API CORS policy                        | Add the exact operator web origin, including the port, at an unused `Cors__AllowedOrigins__N` index. Retain the workspace origin. A redirect URI with a path is different from a CORS origin.                                                                                             |
| Operator browser                       | Request the API's full delegated scope. The API verifies the tenant, user object ID, role and scope. The SPA client ID, API application ID and operator object ID identify three different things.                                                                                        |

On the API, check `AzureAd__Instance`, `AzureAd__TenantId` and `AzureAd__ClientId` for the API registration, and `AzureAd__Audience` when explicitly set. The API can omit its Microsoft bearer handler if the API client ID is absent on an independent installation. Configuring an operator registration alone leaves the workspace sign-in mode unchanged.

For a checkout without a profile pointer, copy [the Vite example](../.env.example) to `.env.local` in the repository root and replace the placeholders with your own registration values.

```dotenv
VITE_AUTH_MODE=entra
VITE_ENVIRONMENT=Development
VITE_API_BASE_URL=http://127.0.0.1:51470
VITE_TENANT_ID=YOUR_DIRECTORY_UUID
VITE_CLIENT_ID=YOUR_OPERATOR_SPA_UUID
VITE_API_SCOPE=api://YOUR_API_APPLICATION_UUID/access_as_user
```

Run `corepack yarn dev` and open `http://localhost:5176/users`. Restart Vite after changing settings. Do not substitute `127.0.0.1` for `localhost` in the web address unless you also update the redirect and CORS registrations.

## Connect to the local API sandbox

The `kanban-tasker` repository's Compose example starts the workspace API on `http://127.0.0.1:51470`. Its generated settings allow the workspace site on port 51472. Adding the Admin container or running Vite alone leaves the API without an operator registration.

1. Follow the API checkout's local Compose instructions and wait for [API readiness](http://127.0.0.1:51470/health/ready). Complete the [Entra registration](#operator-registration) above. Keep workspace sign-in and its email policy intact.
2. In the API checkout, edit the ignored `.community/compose/appsettings.Local.json`. If running the API from source instead, use `src/KanbanTasker.Api/appsettings.Local.json`. Merge the settings below with the generated values. The dots describe nested JSON properties. Preserve the existing keys, test identities and other origins.

| API setting                                                  | Value for the local example                                                                                                                        |
| ------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| `AzureAd.Instance`                                           | `https://login.microsoftonline.com/` for the public Microsoft cloud                                                                                |
| `AzureAd.TenantId` and `Authentication.AdminAccess.TenantId` | Directory UUID matching Admin's `VITE_TENANT_ID`                                                                                                   |
| `AzureAd.ClientId`                                           | API application UUID used in `VITE_API_SCOPE`. The browser uses the separate SPA UUID for `VITE_CLIENT_ID`.                                        |
| `Authentication.AdminAccess.OperatorObjectIds`               | Array of permitted operator user object UUIDs in that directory                                                                                    |
| `Cors.AllowedOrigins`                                        | Keep `http://127.0.0.1:51472` and append `http://localhost:5176`.                                                                                  |
| `Authentication.BrowserSessions.AllowedOrigins`              | Keep workspace origins only, here `["http://127.0.0.1:51472"]`. If omitted, the API falls back to the broader CORS list. Admin uses bearer tokens. |

3. With the database and identity service running, run `docker compose up -d --no-deps --force-recreate api` from the API checkout. For a source launch, restart the API process instead. Check readiness again. The Admin site and API read separate configuration files.
4. In the Admin checkout use the [development profile](#reuse-settings-across-checkouts) or the individual fields above. Run `corepack yarn dev` and visit [Users](http://localhost:5176/users). Stop any Admin container using that port first.
5. Verify `/api/v1/admin/context` returns 200 with the test operator and that Users still opens after reload. Repeat with an unassigned account in another profile and [test revocation](hosting.md#verify-the-installation). For a failed preflight check the CORS origin. For a 401 check the API registration and token audience. For a 403 check the role, tenant, delegated scope and operator object ID.

## Public settings

All values can be read by visitors to the site. Never put credentials, tokens, private keys or operator allowlists in these files. Keep local overrides untracked.

[Runtime selection](../src/config/runtime.ts) happens once at startup. The page loads `/env-config.js` before the application. A non-null `window.__KANBAN_ADMIN_CONFIG__` **replaces the entire Vite configuration**. Supply a complete object using [the operator example](../community/operator.example.js). An incomplete object cannot inherit a missing field from Vite. If no object is supplied, Vite values were fixed when the dev server started or the bundle was built. Keep the tracked placeholder unchanged.

| Vite variable       | Runtime field | Vite default and rules                                                                                                       |
| ------------------- | ------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| `VITE_AUTH_MODE`    | `authMode`    | `entra`. Other modes are `app-service`, `static-web-apps` and the isolated `local-dev` fixture.                              |
| `VITE_ENVIRONMENT`  | `environment` | `Development`. Also accepts `Staging` and `Production`. Case matters. A release build alone does not select the environment. |
| `VITE_API_BASE_URL` | `apiBaseUrl`  | Required. Absolute API origin only. A trailing slash is stripped. Omit `/api`, credentials, query and fragment.              |
| `VITE_TENANT_ID`    | `tenantId`    | Empty. Supply your directory UUID.                                                                                           |
| `VITE_CLIENT_ID`    | `clientId`    | Empty. Supply your operator SPA UUID.                                                                                        |
| `VITE_API_SCOPE`    | `apiScope`    | Empty. Supply the full `api://` delegated scope for the API. The SWA packager requires the `access_as_user` scope.           |

[Startup validation](../src/config/parseConfig.ts) checks both IDs and scope for every mode except the fixture, including App Service. Both origins require HTTPS outside loopback. HTTP is possible in Development on `localhost`, `127.0.0.1` or `[::1]`. Static Web Apps always requires HTTPS. Staging and Production require HTTPS on both origins and either App Service or Static Web Apps.

## Choose a sign-in flow

| Mode              | How the browser obtains authorization                                                                                                                               |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `entra`           | For Development, MSAL uses the site origin as its redirect, keeps the session in tab storage and requests the API scope.                                            |
| `app-service`     | Platform authentication and its token store supply an API access token through same-origin `/.auth/` routes. Configure the provider to request the delegated scope. |
| `static-web-apps` | The host checks the `kanban_operator` site role. MSAL separately requests the API scope with `/auth-redirect.html` as its redirect.                                 |
| `local-dev`       | The browser fixture sends a synthetic development identity. Requires Vite dev mode, Development and two loopback origins. Static builds refuse this mode.           |

The supported API profiles reject `Authentication__AllowLocalDevAuth`. Keep that option disabled. Use `corepack yarn test:browser` for mock responses. `corepack yarn dev:local-auth` selects the tracked fixture targeting `http://localhost:5003` and does not create an API.

Billing and the [announcement audience](announcement-audiences.md) come from the authorized API context. They have no Vite switches. See [hosting](hosting.md) for the separate SWA packaging inputs and [development](development.md) for build metadata and the browser test port.
