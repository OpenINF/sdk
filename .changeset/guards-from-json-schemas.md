---
'@openinf/util-core': minor
'@openinf/util': minor
---

`fromJsonSchema` makes a guard from a JSON Schema, for data that already has
one. TypeScript reads the type from a schema that is written in the code, and
`toStandardSchema` hands the guard to a library, with the same JSON Schema. What
a guard cannot check is refused instead of passed over. It is experimental, so
it may still change in a minor release.
