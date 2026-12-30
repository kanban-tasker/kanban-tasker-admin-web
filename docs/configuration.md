# Configure an operator site

[Start here](../README.md) · [Hosting](hosting.md) · [Architecture](development.md)

Admin has its own web origin, sign-in settings and authorization policy. These remain separate from the workspace client's OIDC or direct provider settings. Leave Admin out of the installation if you have no operator registration.

## Reuse settings across checkouts

You can keep operator site settings in a separate private repository. Create an ignored `.env.local` in this checkout with a single pointer. Use an absolute path outside the web project, with forward slashes on Windows.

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

Run `corepack yarn dev` for `development`. Add `production` for `corepack yarn build` and `staging` for `corepack yarn build --mode staging`. Use HTTPS and the host's authentication mode for hosted sites. See [hosting](hosting.md) for the separate routing, callbacks and operator gate. Building the bundle alone does not install that gate.

Each group replaces browser build inputs from the shell and dotenv files. Missing modes, non-string values, unknown fields and mismatched environments stop the build. The host can still supply a complete runtime configuration. Without a pointer, documented Vite settings continue to work. The explicit `dev:local-auth` command uses its loopback-only development configuration. CI refuses the local pointer. Restart Vite after edits.

Only the [six approved browser fields](../community/publicSettings.ts) belong in this file. They are visible to users. Keep credentials, operator object IDs and role assignments on the server. Use a separate web origin and registration for each environment. Independent installations can run with or without Billing and with or without this operator site. The API enforces the same operator check in both Billing modes.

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

For a first session, copy [the Vite example](../.env.example) to `.env.local` in the repository root and replace the placeholders in this example with your own registration values.

```dotenv
VITE_AUTH_MODE=entra
VITE_ENVIRONMENT=Development
VITE_API_BASE_URL=http://127.0.0.1:51470
VITE_TENANT_ID=YOUR_DIRECTORY_UUID
VITE_CLIENT_ID=YOUR_OPERATOR_SPA_UUID
VITE_API_SCOPE=api://YOUR_API_APPLICATION_UUID/access_as_user
```

Run `corepack yarn dev` and open `http://localhost:5176/users`. Restart Vite after changing settings. Do not substitute `127.0.0.1` for `localhost` in the web address unless you also update the redirect and CORS registrations.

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
