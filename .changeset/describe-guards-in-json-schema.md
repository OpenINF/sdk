---
'@openinf/util-core': minor
'@openinf/util': minor
'@openinf/util-array': minor
'@openinf/util-number': minor
'@openinf/util-object': minor
'@openinf/util-string': minor
'@openinf/util-types': minor
'@openinf/assert': minor
---

`toStandardSchema` also gives a JSON Schema, as Standard JSON Schema describes
it. Libraries that let a language model call a tool ask for one, so a guard can
say what that tool takes. The guards of the packages say what they accept in
`jsonSchema`, and one of your own can too. The new `withDescription` adds a
description to a guard.
