---
'@openinf/assert': patch
'@openinf/util': patch
---

The published types now include the `expectation` of the guards in these
packages, so `isTruthy.expectation` compiles and is a `string`. It was always
there at run time, but TypeScript reported that the property did not exist.
