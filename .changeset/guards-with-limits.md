---
'@openinf/util-number': minor
'@openinf/util-string': minor
'@openinf/util': minor
---

Three functions make a guard with limits: `isIntegerInRange(1, 65_535)`,
`isNumberInRange(0, 100)` and `isStringOfLength(3, 20)`. Without the second
number there is only a smallest one. The limits are in the error message and in
the JSON Schema of the guard as well.
