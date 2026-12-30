---
'@openinf/util-core': patch
---

The expectation of a guard made with `and`, `or`, `not` or `optional` now has
parentheses where its meaning was unclear. `not(or(isString, isNumber))` says
`not (be a string or be a number)`, where it seemed to allow a number.
