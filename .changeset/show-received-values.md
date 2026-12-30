---
'@openinf/assert': patch
'@openinf/util-core': patch
---

Assertion messages now show what was received. An empty array was shown as
nothing, `['1']` looked the same as `[1]`, `NaN` in an object was shown as
`null`, a property holding `undefined` was left out, and a `Map` was only
`[object Map]`. A `Date` is shown with its milliseconds, and a boxed primitive
as `[Number: 1]` rather than as the primitive. In a browser, all of a long array
or collection is shown.
