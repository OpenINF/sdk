---
'@openinf/util': minor
'@openinf/util-array': minor
'@openinf/util-number': minor
'@openinf/util-object': minor
'@openinf/util-string': minor
'@openinf/util-types': minor
---

Guards for a built-in object narrow to it, as the ones in `node:util` do. After
`if (isMap(value))`, `value.get(key)` compiles without a cast. This covers
`isMap`, `isSet`, `isWeakMap`, `isWeakSet`, `isWeakRef`,
`isFinalizationRegistry`, `isPromise`, `isRegExp`, `isNativeError`,
`isArgumentsObject`, `isPlainObject`, `isObjectCoercible`, the array buffer and
generator guards, every typed array and every boxed primitive. Each carries an
`expectation`, so `assertValue` can narrow with it and name it in its message.
