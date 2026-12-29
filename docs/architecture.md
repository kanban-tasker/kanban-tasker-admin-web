# Kanban Admin architecture

[Agent guidance](../AGENTS.md) · [Development](development.md) · [Configuration](configuration.md) · [Hosting](hosting.md)

Kanban Admin is an optional React operator site on its own origin. It reads support and diagnostic data from the Kanban API. Operators can triage feedback and manage announcements. User and workspace details are read-only.

## Access and session lifetime

1. [The entry point](../src/main.tsx) starts [the router and providers](../src/app/App.tsx). A remote host also checks access before serving protected routes. [The static site packager](../community/package-swa.ts) keeps redirect and sign-out resources reachable outside that gate.
2. [The sign-in adapter](../src/auth/auth.ts) acquires an API token for the operator. [AuthGate](../src/auth/AuthGate.tsx) requests `GET /api/v1/admin/context` before rendering protected pages. The API verifies the operator on every operation.
3. The gate rechecks access every minute while visible and when the tab returns. On authorization failure, hide protected content and clear [cached queries](../src/app/queryClient.ts) during revalidation. A late response from a previous session must never restore its data.

## Following a page change

Start with [the page](../src/pages) and its [query hooks](../src/hooks). Follow the request through [the API client](../src/api/client.ts) and [Zod response contracts](../src/api/contracts.ts). The client sends bearer authorization, omits cookies and disables HTTP caching. Platform sign-in cookies stay on the host.

When adding a field, update the contract, fixtures and rendering together. Check responses from older servers. For example, an explicit `billingEnabled: false` hides the plan panel and skips the Billing lookup. An absent field preserves the older behavior.

For writes, follow [announcement audience rules](announcement-audiences.md) from editing through preview, confirmation and reload. Preserve stored audience codes when changing labels. Exercise [browser fixtures](../tests/browser) for denied access and failed saves as well as success.
