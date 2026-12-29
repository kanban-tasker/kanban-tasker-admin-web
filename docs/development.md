# Develop and test Kanban Admin

[Start here](../README.md) · [Configuration](configuration.md) · [Hosting](hosting.md)

## Follow a request

```mermaid
flowchart LR
  Browser --> Host["Static host and optional platform gate"]
  Host --> UI["React and React Router"]
  UI --> Auth["AuthGate and token acquisition"]
  Auth --> Context["Admin context"]
  Context --> Pages["Protected routes"]
  Pages --> Client["Query hooks and API client"]
  Client --> API["Kanban Tasker API"]
  Context --> API
```

1. [The entry point](../src/main.tsx) loads [the app](../src/app/App.tsx). The theme, error boundary, TanStack Query client and router wrap the protected layout. The root redirects to `/overview`.
2. [AuthGate](../src/auth/AuthGate.tsx) uses [the configured sign-in adapter](../src/auth/auth.ts) to call `GET /api/v1/admin/context`. A successful response allows protected pages to render. The gate rechecks context every 60 seconds while visible and on tab return. An authorization rejection on any protected request hides the application during revalidation and clears protected queries. The timer stops on failure or sign-out. The API must authorize every operation, including those within that interval.
3. [Pages](../src/pages) compose [components](../src/components) and [hooks](../src/hooks). Overview, System, Audit and Operations expose diagnostics. Users shows accounts and sign-in identities. Feedback triage and the announcement editor contain writes.
4. [The request client](../src/api/client.ts) prefixes `/api/v1/admin/`, attaches authorization, omits cookies on API requests, disables HTTP caching and applies a 20-second timeout. It validates JSON against [Zod contracts](../src/api/contracts.ts). Platform cookies stay with platform sign-in routes.
5. On lost access the gate removes protected queries and rechecks context. Sign-out and context failure hide protected content. A stale response must never reveal a previous operator's records.

### Independent and managed servers

`billingEnabled: false` suppresses the plan panel and billing lookup. An omitted flag preserves compatibility with older servers that supported Billing. The context also selects [announcement audiences](announcement-audiences.md). Keep the editor, preview, confirmation and saved records consistent across independent and managed servers. Changing a label must preserve the stored audience code.

### Changing a feature

For a read, start with its API contract, add a hook with a query key covering all filters and use a route component for the empty, loading, denied and error states. Reset pagination when filters change. For a write, keep the draft available during a conflict, check the saved record after a timeout and avoid blindly repeating a request. Add a fixture for denied access. Check keyboard focus, narrow layouts and both themes.

When adding a route, update both [React Router](../src/app/App.tsx) and [the gated host rewrites](../community/package-swa.ts). Test a direct reload on the new URL.

## Local checks

Run from the root with Node 24.16+ in the Node 24 series. Corepack selects Yarn 4.14.1 from [package.json](../package.json). [.yarnrc.yml](../.yarnrc.yml) uses `node_modules`. Start without local overrides so the fixture owns its API origin.

```sh
corepack yarn install --immutable
corepack yarn typecheck
corepack yarn lint
corepack yarn test
corepack yarn build
corepack yarn playwright install chromium
corepack yarn test:swa
corepack yarn test:browser
```

- `test` runs Vitest tests under `src/`. `typecheck` checks TypeScript without emitting files. `build` type-checks again and writes the ordinary Vite bundle to `dist/`. `preview` serves that build on `http://localhost:5176`. Stop `dev` or the container first.
- `test:swa` builds a disposable package and verifies the access rules, files and callback failure handling. It needs Chromium and no hosted account. `build:swa` uses [your own public inputs](hosting.md#azure-static-web-apps).
- [Browser tests](../tests/browser) use a separate Vite server. For a focused run use `corepack yarn test:browser tests/browser/hosted-auth.spec.ts --workers=1`. The fixtures simulate platform sign-in, expiry and revocation. Real host and API checks are [separate](hosting.md#verify-the-installation).
- `format:check` checks Prettier formatting. `format` rewrites files. Review the diff before submitting. See [the CI workflow](../.github/workflows/ci.yml) for the Linux checks, including a container smoke test.

## Tooling settings

These are process inputs for [Vite](../vite.config.ts) and [Playwright](../playwright.config.ts). Keep them outside the [browser configuration](configuration.md#public-settings).

| Input             | Default and effect                                                                                                                                                                                                 |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `VCS_REF`         | Unset. First choice for the public build revision.                                                                                                                                                                 |
| `GITHUB_SHA`      | Unset locally. Used if `VCS_REF` is empty. Without either revision the UI reports `Unknown` and version `Local`. A known revision uses the package version. The bundle and `/build-info.json` include both fields. |
| `ADMIN_TEST_PORT` | `5186`. Integer 1024 through 65535 for the localhost browser fixture, independent of the operator port 5176 and mock API port 5003.                                                                                |
| `CI`              | Unset locally. Any nonempty value disables server reuse, enables one retry and raises the expectation timeout from 5 to 15 seconds. Unset the variable to restore local defaults.                                  |

Vite supplies `import.meta.env.DEV`. The `local-dev` mode loads [the fixture settings](../.env.local-dev), while `static-web-apps` changes the asset directory to `admin-assets`. These mode names do not select `VITE_ENVIRONMENT`. Source maps are disabled in the build. The [container](../community/Dockerfile) accepts no project-specific build arguments.
