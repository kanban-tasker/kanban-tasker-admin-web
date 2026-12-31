# Administration client compatibility

## Supported setup

Use Node 24 and the pinned package manager through Corepack. Configure an independent operator registration and the matching API permission before enabling this optional site.

The local operator flow uses Entra on an explicit API origin. Hosted profiles also require a platform identity gate. Check the [operator setup](README.md#operator-access) and keep authentication for end users separate. This site remains optional for a workspace installation. It cannot grant itself access or change database schemas. This project does not promise a particular support period.

## Upgrade checks

1. Record the UI and API revisions, environment, public identifiers, operator policies and routing. Retain the complete last working static bundle, matching runtime configuration and host rules privately.
2. Use a disposable installation to check both UI revisions against the same target API. Confirm the host blocks unauthenticated visitors before serving the site where platform sign-in is required. Keep the API's operator restrictions active throughout.
3. Publish the assets before switching HTML. Keep previous hashed assets for open tabs. Check that `/env-config.js` has the current public settings, JavaScript content type and fresh cache policy. Preserve `/auth-redirect.html` and platform sign-in routes where applicable.
4. Confirm sign-in and sign-out work in a fresh profile. Keep a second signed-in operator tab open through the switch. Recheck refresh, a direct account URL and a rejected session. A 401 must not replay the rejected credential. A 403 must remove protected views.

For [Static Web Apps](README.md#azure-static-web-apps), retain the complete prebuilt package including `staticwebapp.config.json`, `auth/redirect-bridge.js`, `auth-redirect.html` and `signed-out.html`. Verify that only the three authentication files can be served anonymously. Check the site role and API assignments separately after an update or rollback.

Test a signed-out visitor, an ordinary member, a permitted operator and a revoked operator. Verify a direct reload of Users, the empty state and keyboard access to the account panel. Use fictional records only. Check the Billing section with the service both enabled and disabled. Hiding an action in this UI never replaces an API authorization check.

## Rollback

If authorization or sign-in fails, restrict the admin site while investigating. Restore the previous compatible static bundle, its public configuration and routing as one unit. Keep the current operator allowlist and revocations. Revalidate HTML and configuration, then repeat all four access checks before reopening. Never relax role checks, use fixture mode or restore a user database to recover the site.

## Compatibility checks for v0.1.0

From a full clone of this repository, open the exact source used for these checks in a new sibling directory. Run in Bash with an unused destination.

```sh
git fetch --no-tags origin refs/tags/v0.1.0 &&
  test "$(git rev-parse 'FETCH_HEAD^{commit}')" = "38b2d591a5df28d0ed23295459936c3e12249730" &&
  git worktree add --detach ../kanban-tasker-admin-web-v0.1.0 38b2d591a5df28d0ed23295459936c3e12249730
```

For an upgrade to this static bundle, keep the corresponding runtime configuration and host rules together. The ordinary container uses the origin callback. Build the Static Web Apps package separately for its three dedicated sign-in resources.

| Client | Counterpart | What was verified |
| --- | --- | --- |
| Kanban Admin 0.1.0 | Simulated independent sign-in with Billing enabled | Chromium exercised redirect retry and removal of the operator role during a session. |
| Kanban Admin 0.1.0 | Simulated independent sign-in with Billing disabled | The same redirect and access checks passed without Billing. |

Both tests used fixtures. For [API 2.1.54](https://github.com/kanban-tasker/kanban-tasker/tree/v0.1.0), verify your own identity registration, normal member denial and role revocation against the running server.
