# Kanban Admin

Kanban Admin is the optional operator site for a Kanban Tasker API. Inspect service health, audit events, operations and user records, triage feedback and publish announcements. Account and plan details are read-only. Feedback and announcement actions can change server data.

Self-hosters can run Kanban Tasker without this site. For operator access, use a separate Microsoft Entra registration. Owning a workspace or signing in through the workspace identity provider gives no operator privileges.

[Local tests](#try-the-client-without-an-operator) · [Operator access](#operator-access) · [Architecture](docs/architecture.md) · [Hosting](docs/hosting.md)

![Read-only account details and sign-in identities for a fictional operator test case](docs/images/account.png)

_A fictional account on an independent server with Billing disabled._

## Try the client without an operator

Use Node 24.16 or later in the Node 24 line with Corepack. The project pins Yarn 4.14.1. Run these commands in a clean checkout without environment overrides.

```sh
corepack yarn install --immutable
corepack yarn test
corepack yarn playwright install chromium
corepack yarn test:browser
```

Playwright starts a loopback Vite server and supplies fictional API responses in Chromium. No API, tenant, credentials or payment provider is needed.

For a shorter first run, replace the final command with the following. These two tests simulate a failed redirect, ordinary member denial, operator access and loss of that access while the tab stays open. They cover installations with and without Billing.

```sh
corepack yarn test:browser tests/browser/independent-auth.spec.ts
```

Add `--headed` to watch the access checks in Chromium. See [development and testing](docs/development.md) for type checks, lint, builds, packaging checks and the source map.

## Operator access

1. Start a disposable API and configure [the operator registration, API access policy and CORS](docs/configuration.md#operator-registration). Register `http://localhost:5176` as a SPA redirect.
2. Copy [.env.example](.env.example) to the ignored `.env.local`. Fill in your public tenant ID, operator SPA client ID and delegated API scope. Check that the API origin matches the running API. Keep credentials out of browser files.
3. Run `corepack yarn dev` and open [Users](http://localhost:5176/users) in a separate browser profile. Sign in with an assigned test operator. Open a fictional account and reload its detail URL. Repeat with a regular account and confirm denial.

The API checks access on protected calls. A hosted site also has a separate platform sign-in gate. Follow [the acceptance checks](docs/hosting.md#verify-the-installation) before letting operators use it.

## Static hosting

`corepack yarn build` produces `dist/`, including the three [license and notice files](docs/hosting.md#ordinary-static-build-and-app-service). Serve the entire directory at the site root.

A usable build needs [public configuration](docs/configuration.md) and a compatible API. The [hosting guide](docs/hosting.md) covers a loopback Docker example, static files, App Service and upgrades. Remote sites require HTTPS and a supported platform sign-in gate.

### Azure Static Web Apps

Follow the [Static Web Apps packaging steps](docs/hosting.md#azure-static-web-apps) to configure the site role, redirects and API scope. `corepack yarn build:swa` creates `artifacts/static-web-apps/` with gated routes and standalone callback files. Deploy the contents of that directory together. The build performs no upload.

## Forks and branding

You can fork the repository, build locally and contribute without renaming anything. If you distribute your own app or offer a separate service, please use a distinct name and logo. You can say “based on Kanban Tasker” without presenting your version as official.

Identify the operator on the sign-in page and give users a support contact. Use your own domain, identity registration and redirect URLs.

The [MIT license](LICENSE.txt) covers the original code and neutral sample artwork. Keep the copyright and license notices. The official Kanban Tasker name and logo are separate from the sample artwork. This guidance does not add conditions to the MIT license.

## Project guides

[Architecture](docs/architecture.md) · [Development and tests](docs/development.md) · [Settings and access](docs/configuration.md) · [Announcement audiences](docs/announcement-audiences.md) · [Hosting and troubleshooting](docs/hosting.md)

[Compatibility and upgrades](COMPATIBILITY.md) · [Contributing](CONTRIBUTING.md) · [Getting help](SUPPORT.md) · [Private reporting](SECURITY.md) · [Changes](CHANGELOG.md)

[License](LICENSE.txt) · [Third-party notices](THIRD_PARTY_NOTICES.md) · [Third-party licenses](THIRD_PARTY_LICENSES.txt)
