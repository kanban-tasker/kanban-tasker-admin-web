# Working on Kanban Admin

Follow [the architecture](docs/architecture.md) and [the contribution guide](CONTRIBUTING.md) when making changes. Use [the setup guide](README.md) and [development checks](docs/development.md) for local work.

- Trace each protected request through the operator gate and API client. Keep operator sign-in separate from workspace sign-in. Access checks belong on every API operation.
- Use fictional operators, members and records. Keep account details read-only. Exercise writes only against disposable feedback and announcement fixtures.
- Check [operator configuration](docs/configuration.md) and [hosting](docs/hosting.md) before changing sign-in, routes or static assets. Preserve callback and sign-out behavior.
- For a fix, add a failing regression case first. Use the [Admin testing skill](.agents/skills/kanban-admin-testing/SKILL.md) to select checks and record what remains untested.
- Follow [security reporting](SECURITY.md) for sensitive findings and [release guidance](docs/releases.md) for version changes. Keep credentials, tenant details and browser traces out of commits.
