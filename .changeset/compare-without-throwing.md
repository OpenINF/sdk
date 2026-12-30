---
'@openinf/assert': patch
---

`isEqualTo` answers `false` when the expected value's own `equals` method
throws, as a `Buffer`'s does when it is given a string. The error used to reach
the caller. `isDeepEqual` now compares the two errors that a `SuppressedError`
holds, so two that hold different ones are no longer equal.
