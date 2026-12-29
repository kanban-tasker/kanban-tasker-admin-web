# Announcement audiences

[Development guide](development.md) · [Verify the installation](hosting.md#verify-the-installation)

The authorized Admin context supplies `announcementAudienceMode`. The [audience helpers](../src/features/announcements/audience.ts) apply the same setting to the editor, preview, confirmation and list. An explicit `billingEnabled: false` takes precedence over any supplied mode and selects `allOnly`.

| Mode          | Choices for a new announcement       |
| ------------- | ------------------------------------ |
| `managed`     | Everyone, Free users, Personal users |
| `independent` | Everyone, Free users, Paid users     |
| `allOnly`     | Everyone                             |

The existing API values are `all`, `free` and `personal`. Independent servers use `personal` for the non-free group, including custom plans. This choice addresses a group across plans. It does not select an individual plan or grant access.

When Billing is disabled, the updated API delivers only announcements for Everyone. Saved targeted announcements keep their audience and schedule. An operator can edit or archive one without expanding its reach. Selecting Everyone and confirming the change explicitly broadens the audience. If Billing is enabled again, unarchived targeted announcements can appear for matching users within their publication windows.

For older servers, an omitted audience mode keeps the managed labels unless Billing is explicitly disabled. Update the API to enforce delivery rules for saved announcements and to advertise independent catalogs.

## Verify an audience change

With Chromium installed, run `corepack yarn test:browser tests/browser/announcement-audiences.spec.ts`. On a disposable API, prepare a future announcement for a paid group, then disable Billing. Edit only the title, save and reload. Check the stored audience and schedule are unchanged. Confirm a new announcement offers only Everyone. Archive the test announcement before the scheduled start.
