---
'@openinf/util': minor
---

The argument validators are assertion functions, so a value that passed one has
the type it was checked for: `value.toUpperCase()` compiles after
`validateString(value, 'value')`. `validateOneOf` narrows to the values listed.
`validateArgCount` takes plain numbers rather than ones already branded as
`Integer`.
