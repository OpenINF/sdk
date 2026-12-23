---
'@openinf/util': minor
'@openinf/assert': minor
'@openinf/util-object': minor
'@openinf/util-string': minor
---

A failed guard no longer turns its value into `never` where the value can still
be of the type it had. After `if (!isNonEmptyString(name))`, `name` is still a
string, as it is after `isStringContaining`, `isStringNotContaining` and
`isMatch`; a `PropertyDescriptor` survives `isAccessorDescriptor` and
`isDataDescriptor`, and an object survives `isObjectOfType` and `has`. Each
refines to a type of its own, and `isEmptyString` refines to `''`.

`has`, `getPropertyDescriptor`, `propertyIsEnumerable` and `isEmptyObject`
accept any object, rather than one already known to carry the key. The guards
that `isOfType` and `isObjectOfType` create now carry an `expectation`.
