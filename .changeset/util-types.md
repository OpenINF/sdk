---
'@openinf/util-types': major
---

First release from the OpenINF SDK repository.

**Breaking changes:**

- Node.js 22.12.0 or newer is required, and the package can only be imported
  from its root. Both `import` and `require` work.
- `isArray`, `isObject` and `isFiniteNumber` are in `@openinf/util`. `isObject`
  accepts any object that is not a function; use `isPlainObject` from
  `@openinf/util-object` for the old meaning, a plain object.
- `toArray` is in `@openinf/util-array`, where it wraps a single value and
  leaves an array alone. Use `Array.from` to turn an array-like into an array.
- `isOrdinaryFunction` and `toString` are gone. `isFunction` from
  `@openinf/util` also accepts async and generator functions, so rule those out
  with `isAsyncFunction`, `isGeneratorFunction` and `isAsyncGeneratorFunction`
  if it matters. For `toString`, use `Object.prototype.toString.call`.
- Guards check what an object is rather than what its `Symbol.toStringTag` says,
  so a look-alike is refused. Where the language offers no way to tell, as with
  generators and iterators, the documentation says so.
- `isTypedArray` accepts `BigInt64Array` and `BigUint64Array`.

**Added:**

- Guards for a built-in object narrow the value they accept, so `value.get(key)`
  compiles after `isMap(value)`. Each carries an `expectation` that
  `assertValue` from `@openinf/assert` puts in its message.
- Guards for iteration: `isIterable`, `isAsyncIterable`, `isIterator`,
  `isArrayIterator`, `isStringIterator`, `isRegExpStringIterator` and
  `isIteratorHelper`.
- Guards for memory and resource management: `isWeakRef`,
  `isFinalizationRegistry`, `canBeHeldWeakly`, `isDisposableStack` and
  `isAsyncDisposableStack`.
- Guards for buffers: `isResizableArrayBuffer`, `isGrowableSharedArrayBuffer`,
  `isDetachedArrayBuffer` and `isFloat16Array`.
- `isAsyncGenerator`, `isAsyncGeneratorFunction`, `isRawJSON`, `isProxy`,
  `isExternal`, `isWebAssemblyCompiledModule` and `getExpectation`.
