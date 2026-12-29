---
'@openinf/assert': minor
'@openinf/util-core': patch
---

The error from `assertValue` now names the parts of a value that are wrong, when
the guard is made from others with `hasInterface`, `isArrayOf`, `isRecordOf`,
`isTupleOf`, `and` or `optional`. It says what each has to be, as in
`“tags[1]” has to be a string`, and stops at three.
