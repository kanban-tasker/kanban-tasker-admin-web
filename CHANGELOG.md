# Changes

## 0.2.0

Kanban Admin 0.1.1 keeps protected pages closed when a hosted session omits its expiration time. A new browser test verifies that no Admin API requests are made in that state.

Each release now includes a downloadable [dependency inventory](docs/releases.md).

## 0.1.0

An expired Microsoft redirect no longer prevents a new sign-in attempt in independent Entra deployments.

The optional operator client separates administrative access from workspace membership. Independent deployments supply their own identity registration and API origin.

An operator must set an explicit API origin. Development builds reject remote HTTP sites and APIs, while retaining loopback HTTP for local testing.

See the [compatibility notes](COMPATIBILITY.md) before changing an existing installation.
