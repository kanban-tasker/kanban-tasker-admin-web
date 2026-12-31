# Kanban Admin

Kanban Admin is the optional operator site for a Kanban Tasker API. Inspect service health, audit events, operations and user records, triage feedback and publish announcements. Account and plan details are read-only. Feedback and announcement actions can change server data.

Self-hosters can run Kanban Tasker without this site. For operator access, use a separate Microsoft Entra registration. Owning a workspace or signing in through the workspace identity provider gives no operator privileges.

[Local tests](#try-the-client-without-an-operator) · [Operator access](#operator-access) · [Configuration](docs/configuration.md) · [Architecture](docs/architecture.md) · [Hosting](docs/hosting.md)

![Admin overview with activity, feedback, announcements and operations to review](docs/images/overview.png)

[Review feedback in Admin (33 s, silent MP4)](docs/demos/feedback-review.mp4) · Find a fictional [account](docs/images/account.png), open its feedback and mark a request as reviewed with high priority. Then check announcements.

The examples use fictional data in dark mode. Both light and dark modes are supported. [Artwork terms](ARTWORK.md)

| Goal                                             | What you need                                                                                                                                                                 |
| ------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Work on Admin screens and test access rules      | Node, Corepack and Chromium. Start with the [browser tests](#try-the-client-without-an-operator).                                                                             |
| Sign in to a local installation                  | The [Kanban Tasker API](https://github.com/kanban-tasker/kanban-tasker), your [operator registration](docs/configuration.md#operator-registration) and an assigned test user. |
| Run the workspace app or try the local OIDC demo | Use the [workspace web client](https://github.com/kanban-tasker/kanban-tasker-web-react). You can leave Admin out.                                                            |

## Try the client without an operator

Use Node 24.16 or later in the Node 24 line with Corepack. The project pins Yarn 4.14.1. Run these commands in a clean checkout without environment overrides.

```sh
corepack yarn install --immutable
corepack yarn test
corepack yarn playwright install chromium
corepack yarn test:browser
```

Playwright starts a loopback Vite server and supplies fictional API responses in Chromium. No API, tenant, credentials or payment provider is needed.

Running `corepack yarn dev` in an unconfigured checkout displays **Administrator configuration could not be loaded**. To try the interface without a registration, use the browser tests. For a working operator session, follow [Operator access](#operator-access).

For a shorter first run, replace the final command with the following. These two tests simulate a failed redirect, ordinary member denial, operator access and loss of that access while the tab stays open. They cover installations with and without Billing.

```sh
corepack yarn test:browser tests/browser/independent-auth.spec.ts
```

Add `--headed` to watch the access checks in Chromium. See [development and testing](docs/development.md) for type checks, lint, builds, packaging checks and the source map.

## Operator access

1. Start a disposable API and configure [the operator registration, API access policy and CORS](docs/configuration.md#operator-registration). Register `http://localhost:5176` as a SPA redirect. If you use the Kanban Tasker Compose example, [enable operator access on its API](docs/configuration.md#connect-to-the-local-api-sandbox) first. Its generated workspace accounts cannot sign in to Admin.
2. Follow the [one-time setup](docs/configuration.md#set-up-a-checkout-once). In the ignored `.env.local`, use either your public registration fields from [.env.example](.env.example) or [a pointer to a separate configuration file](docs/configuration.md#reuse-settings-across-checkouts). Check that the API origin matches the running API. Keep credentials out of browser files and local settings out of contributions.
3. Run `corepack yarn dev` and open [Users](http://localhost:5176/users) in a separate browser profile. Sign in with an assigned test operator. Open a fictional account and reload its detail URL. Repeat with a regular account and confirm denial.

In the browser's Network panel look for `GET /api/v1/admin/context` on the selected API. The operator should get a 200 before the Users data loads. A rejected account must see no records. The API checks access on protected calls. A hosted site also has a separate platform sign-in gate. Follow [the acceptance checks](docs/hosting.md#verify-the-installation) before letting operators use it.

## Static hosting

`corepack yarn build` produces `dist/`, including the three [license and notice files](docs/hosting.md#ordinary-static-build-and-app-service). Serve the entire directory at the site root.

A usable build needs [public configuration](docs/configuration.md) and a compatible API. The [hosting guide](docs/hosting.md) covers a loopback Docker example, static files, App Service and upgrades. Remote sites require HTTPS and a supported platform sign-in gate.

### Azure Static Web Apps

Follow the [Static Web Apps packaging steps](docs/hosting.md#azure-static-web-apps) to configure the site role, redirects and API scope. `corepack yarn build:swa` creates `artifacts/static-web-apps/` with gated routes and standalone callback files. Deploy the contents of that directory together. The build performs no upload.

## Forks and branding

Local builds include the official Kanban Tasker icons. You can clone, fork, test and contribute with them in place. Before distributing your own app or offering your own service, choose a distinct name and replace the official artwork. The [artwork terms](ARTWORK.md) list the files to replace. You may describe your project as “based on Kanban Tasker.”

Identify the operator on the sign-in page and give users a support contact. Use your own domain, identity registration and redirect URLs.

The [MIT license](LICENSE.txt) covers original code and neutral sample artwork. Keep its copyright and license notices. The official icons and logos have separate terms.

## Project guides

[Architecture](docs/architecture.md) · [Development and tests](docs/development.md) · [Settings and access](docs/configuration.md) · [Announcement audiences](docs/announcement-audiences.md) · [Hosting and troubleshooting](docs/hosting.md) · [Release versions](docs/releases.md)

[Compatibility and upgrades](COMPATIBILITY.md) · [Contributing](CONTRIBUTING.md) · [Getting help](SUPPORT.md) · [Private reporting](SECURITY.md) · [Changes](CHANGELOG.md)

[License](LICENSE.txt) · [Third-party notices](THIRD_PARTY_NOTICES.md) · [Third-party licenses](THIRD_PARTY_LICENSES.txt)
