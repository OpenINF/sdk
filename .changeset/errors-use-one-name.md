---
'@openinf/util-errors': minor
---

An error's stack begins with its own name, `InvalidArgTypeError [CODE]`, rather
than with `TypeError [CODE]`, so it agrees with `name` and `toString()`.
`toString` is a method instead of a property of each error, which keeps it out
of what `console.log` prints. `OutOfRangeError` no longer puts separators into a
number written with an exponent, and `MissingArgsError` accepts an array of
alternatives for an argument.
