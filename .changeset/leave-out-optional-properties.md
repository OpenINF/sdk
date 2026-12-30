---
'@openinf/util-core': minor
'@openinf/util-object': minor
---

An object may leave out a property whose guard comes from `optional`.
`hasInterface` and `hasProperties` used to refuse such an object, unless the
property was there and held `undefined`. `hasInterface<User>` also takes
`optional(isString)` for a property declared as `nickname?: string`, which was a
type error, and narrows to `User`. Where TypeScript's
`exactOptionalPropertyTypes` is on, as in a project made with `tsc --init`,
declare the property as `nickname?: string | undefined`, because `optional`
passes `undefined` too. There, `hasInterface<User>` narrowed to
`Required<User>`, as if the property were always present, and now narrows to
`User`. The new type `OptionalGuard` is what `optional` returns, and is a
`Guard` too.
