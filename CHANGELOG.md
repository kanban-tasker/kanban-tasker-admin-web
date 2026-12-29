# Changes

## Unreleased

An expired Microsoft redirect no longer prevents a new sign-in attempt in independent Entra deployments.

The optional operator client separates administrative access from workspace membership. Independent deployments supply their own identity registration and API origin.

An operator must set an explicit API origin. Development builds reject remote HTTP sites and APIs, while retaining loopback HTTP for local testing.

See the [compatibility notes](COMPATIBILITY.md) before changing an existing installation.
