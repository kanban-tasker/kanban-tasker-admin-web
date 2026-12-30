# Third-party notices

Official Kanban Tasker icons and logos are covered separately in ARTWORK.md in the source repository. You may use them for private builds and contributions. Use your own name and artwork for an independent release or hosted service.

The [MIT license](LICENSE.txt) covers original project code. Third-party software, fonts, icons and brands retain their respective terms. Use distinct branding for independent releases.

The project MIT license includes the original neutral boards icon and the sample screenshot, apart from third-party work they contain. The official hosted brand and provider marks are separate.

This site uses the variable Inter font from `@fontsource-variable/inter`. Preserve its copyright and [SIL Open Font License 1.1](https://openfontlicense.org/open-font-license-official-text/) with the distributed WOFF2 subsets. Their terms appear in [THIRD_PARTY_LICENSES.txt](THIRD_PARTY_LICENSES.txt). Test fixtures and documentation screenshots stay outside the compiled site.

The `@mui/icons-material` React components use the MIT license. The underlying [Google Material Icons](https://developers.google.com/fonts/docs/material_icons#licensing) artwork uses the Apache License 2.0. Its terms are included in [THIRD_PARTY_LICENSES.txt](THIRD_PARTY_LICENSES.txt).

Both `yarn build` and `yarn build:swa` write `LICENSE.txt`, `THIRD_PARTY_LICENSES.txt` and `THIRD_PARTY_NOTICES.md` to the site root. Keep all three files with the site.

## Dependency references

This table covers direct declarations, tests and build inputs. The [license and notice texts](THIRD_PARTY_LICENSES.txt) include additional locked packages where available. Before distributing a binary, site or image, reconcile its exact contents with the resolved dependency graph and include all applicable terms.

| Dependency                    | Version or revision                      | Scope                         | Terms or source                                                                                                           |
| ----------------------------- | ---------------------------------------- | ----------------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| `actions/checkout`            | de0fac2e4500dabe0009e67214ff5f5447ce83dd | Verification                  | [Upstream license](https://raw.githubusercontent.com/actions/checkout/de0fac2e4500dabe0009e67214ff5f5447ce83dd/LICENSE)   |
| `actions/setup-node`          | 249970729cb0ef3589644e2896645e5dc5ba9c38 | Verification                  | [Upstream license](https://raw.githubusercontent.com/actions/setup-node/249970729cb0ef3589644e2896645e5dc5ba9c38/LICENSE) |
| `Yarn`                        | 4.14.1                                   | Build                         | See upstream distribution                                                                                                 |
| `nginxinc/nginx-unprivileged` | stable-alpine                            | Container                     | See upstream distribution                                                                                                 |
| `node`                        | 24-bookworm                              | Container                     | See upstream distribution                                                                                                 |
| `@azure/msal-browser`         | 5.22.0                                   | Application                   | MIT                                                                                                                       |
| `@emotion/react`              | 11.14.0                                  | Application                   | MIT                                                                                                                       |
| `@emotion/styled`             | 11.14.1                                  | Application                   | MIT                                                                                                                       |
| `@eslint/js`                  | 9.39.5                                   | Build and test                | MIT                                                                                                                       |
| `@fontsource-variable/inter`  | 5.3.0                                    | Application                   | OFL-1.1                                                                                                                   |
| `@mui/icons-material`         | 9.4.0                                    | Application                   | MIT                                                                                                                       |
| `@mui/material`               | 9.4.0                                    | Application                   | MIT                                                                                                                       |
| `@playwright/test`            | 1.63.0                                   | Build and test                | Apache-2.0                                                                                                                |
| `@tanstack/react-query`       | 5.103.1                                  | Application                   | MIT                                                                                                                       |
| `@testing-library/dom`        | 10.4.2                                   | Build and test                | MIT                                                                                                                       |
| `@testing-library/react`      | 16.3.3                                   | Build and test                | MIT                                                                                                                       |
| `@testing-library/user-event` | 14.6.7                                   | Build and test                | MIT                                                                                                                       |
| `@types/node`                 | 24.13.5                                  | Build and test                | MIT                                                                                                                       |
| `@types/react`                | 19.3.0                                   | Build and test                | MIT                                                                                                                       |
| `@types/react-dom`            | 19.3.0                                   | Build and test                | MIT                                                                                                                       |
| `@vitejs/plugin-react`        | 6.1.1                                    | Build and test                | MIT                                                                                                                       |
| `eslint`                      | 9.39.5                                   | Build and test                | MIT                                                                                                                       |
| `eslint-plugin-react-hooks`   | 7.1.1                                    | Build and test                | MIT                                                                                                                       |
| `globals`                     | 17.12.0                                  | Build and test                | MIT                                                                                                                       |
| `jsdom`                       | 27.4.0                                   | Build and test                | MIT                                                                                                                       |
| `prettier`                    | 3.9.8                                    | Build and test                | MIT                                                                                                                       |
| `react`                       | 19.3.0                                   | Application                   | MIT                                                                                                                       |
| `react-dom`                   | 19.3.0                                   | Application                   | MIT                                                                                                                       |
| `react-router`                | 8.5.1                                    | Application                   | MIT                                                                                                                       |
| `typescript`                  | 5.9.3                                    | Build and test / Other locked | Apache-2.0                                                                                                                |
| `typescript-eslint`           | 8.70.0                                   | Build and test                | MIT                                                                                                                       |
| `vite`                        | 8.3.7                                    | Build and test                | MIT                                                                                                                       |
| `vitest`                      | 4.1.12                                   | Build and test                | MIT                                                                                                                       |
| `zod`                         | 4.6.6                                    | Application                   | MIT                                                                                                                       |
