---
'@openinf/util-core': minor
'@openinf/util-object': minor
'@openinf/util': minor
---

`clean(guard, value)` takes in data from outside. Where the guard names the
fields of an object, it gives a new one with only those. What the guard says
nothing about, such as the inside of an `isObject`, stays as it was given. When
the data is wrong, there is a list of what is wrong instead. In the guard,
`fromText` reads a number or a boolean from text, `withDefault` fills in what is
missing, and `withConversion` calls a function of yours. All four are
experimental.
