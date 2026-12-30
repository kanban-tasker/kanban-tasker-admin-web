# Contributing to Administration client

The [official icons and logos](ARTWORK.md) have their own terms. Keep this notice with copies of the artwork. Use a distinct name and artwork for an independent release or hosted service.

Start with the [local setup](README.md). Work from the current development revision and keep the change focused. For a fix, include a regression test that fails on the previous behavior. For a UI change, include a fictional example and check keyboard access and text scaling.

## Local checks

Use Node 24 and the pinned package manager through Corepack. Configure an independent operator registration and the matching API permission before enabling this optional site.

```sh
corepack yarn install --immutable
corepack yarn typecheck
corepack yarn lint
corepack yarn test
corepack yarn build
corepack yarn playwright install chromium
corepack yarn test:browser
```

Test a signed-out visitor, an ordinary member, a permitted operator and a revoked operator. Verify a direct reload of Users, the empty state and keyboard access to the account panel. Use fictional records only. Check the Billing section with the service both enabled and disabled. Hiding an action in this UI never replaces an API authorization check.

## Rights and attribution

Submit original work you have permission to contribute under the [MIT license](LICENSE.txt). For third-party code or artwork, identify the source, version, license and any modifications in your pull request. Preserve required notices and update [third-party notices](THIRD_PARTY_NOTICES.md) and [license texts](THIRD_PARTY_LICENSES.txt) as needed. Keep official hosted assets and private configuration out of contributions.

## Sending a change

Explain the behavior before and after the change and list which checks ran. Call out any required configuration, migration or rollback steps. Keep local settings, provider registrations, store files and real user data out of the diff. List the source and redistribution terms of new dependencies and assets. Use the [private process](SECURITY.md) for sensitive reports.
