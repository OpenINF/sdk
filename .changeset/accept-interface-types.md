---
'@openinf/util-object': minor
'@openinf/util-array': minor
'@openinf/util-errors': minor
---

The helpers that read an object key by key accept one that an `interface` or a
class describes: `getOwnKeys`, `getEntries`, `getAllKeys`, `create`,
`equalOwnProperties`, `objectsEqualShallow` and `map`. The compiler used to
refuse it for want of an index signature. `getProperty` and `ownProperty` also
read an optional property. `indexInArray`, `merge` and the errors that list
expected types accept a readonly array.
