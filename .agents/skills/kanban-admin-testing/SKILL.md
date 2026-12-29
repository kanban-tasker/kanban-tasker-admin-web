---
name: kanban-admin-testing
description: Test Kanban Admin changes to sign-in, operator access, protected routes, account details, announcements, feedback or static site packaging. Use for local regression checks and test reports.
---

# Test Kanban Admin

Read [the architecture](../../../docs/architecture.md) and [test setup](../../../docs/development.md). Work from the repository root with Node 24.16 or newer on the 24 line, the pinned Corepack Yarn and Chromium. Start with `corepack yarn install --immutable` on a fresh checkout. Use fictional fixtures and a disposable browser profile.

## Reproduce the change

1. Add a failing case beside the relevant [API test](../../../src/api/client.test.ts) or [browser spec](../../../tests/browser). Run `corepack yarn test` for Vitest.
2. For sign-in or authorization, run `corepack yarn test:browser tests/browser/independent-auth.spec.ts`. This uses a simulated identity provider and API. Choose an unused `ADMIN_TEST_PORT` if another site is on port 5186.
3. For routes or hosting, run `corepack yarn test:swa` with Chromium installed. Verify the callback, bridge and signed-out page load independently while protected deep links require the operator role.
4. Before handoff, follow [the full checks](../../../CONTRIBUTING.md). Include the affected UI with keyboard navigation, enlarged text and a direct reload.

## Probe failure paths

- Test signed out, ordinary member, authorized operator and revoked operator. Revoke during an active request, then return to the tab. Confirm protected rows disappear and a delayed response cannot restore them.
- With Billing disabled, verify the plan section and its lookup are absent. Include an older context response without the flag.
- For announcement changes, compare [audience codes](../../../docs/announcement-audiences.md) through preview, save and reload. Reject a write and check that the UI preserves the draft and reports failure.

Report commands, test counts, skipped checks and the observed access transitions. Distinguish fixtures from checks with a real registration. Keep tokens, personal records, traces and screenshots with sensitive data private.
