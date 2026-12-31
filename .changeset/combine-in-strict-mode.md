---
'@openinf/util-core': patch
---

`and` gives one JSON Schema for guards of objects or arrays, where it gave an
`allOf`. The strict mode of OpenAI refuses `allOf`, so a guard such as
`and(isNonEmptyArray, isArrayOf(isString))` could not describe what a model
answers. What the guard accepts is the same.
