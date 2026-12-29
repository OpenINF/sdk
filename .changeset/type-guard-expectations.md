---
'@openinf/util-array': patch
'@openinf/util-core': patch
'@openinf/util-date': patch
'@openinf/util-number': patch
'@openinf/util-object': patch
'@openinf/util-string': patch
'@openinf/util-types': patch
---

The published types now include the `expectation` of the guards in these
packages, so `isInteger.expectation` compiles and is a `string`. It was always
there at run time, but TypeScript reported that the property did not exist.
