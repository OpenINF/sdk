---
'@openinf/assert': patch
'@openinf/util-core': patch
---

`isGreaterThan`, `isLessThan` and the two that allow equality go by the sign of
what `compareTo` returns, so one that returns a difference such as `5` is
understood, and they answer `false` when it throws. A failed assertion throws an
`AssertionError` in Firefox before 138, where it threw a `TypeError` about
`captureStackTrace`. The expectation of `isOneOf` writes a bigint as `1n`.
