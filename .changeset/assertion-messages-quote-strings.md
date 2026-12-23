---
'@openinf/assert': minor
---

Assertion messages quote strings and mark bigints and negative zero, so
`assertEqual('4', 4)` reports `Expected '4' === 4` instead of
`Expected 4 === 4`. `generateStackTrace` is no longer exported: nothing used it,
and the stack it returned described itself.
