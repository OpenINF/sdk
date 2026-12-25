---
'@openinf/assert': minor
---

First release: assertions that narrow, such as `assert`, `assertValue` and
`assertIsDefined`, the `Assert` decorator for an `accessor`, and guards that
compare, such as `isEqualTo`, `isDeepEqualTo`, `isGreaterThan` and `isMatch`.
`isDeepEqual` compares two values directly, `Temporal` objects included. A
failure throws an `AssertionError` whose message says what was expected and what
arrived.
