# @openinf/util-types

## 3.2.0

### Patch Changes

- Updated dependencies
  - @openinf/util-core@3.2.0
  - @openinf/util-object@3.2.0
  - @openinf/util-number@3.2.0
  - @openinf/util-string@3.2.0
  - @openinf/util-array@3.2.0
  - @openinf/util-date@3.2.0

## 3.1.0

### Minor Changes

- 723d46c: `toStandardSchema` also gives a JSON Schema, as Standard JSON Schema
  describes it. Libraries that let a language model call a tool ask for one, so
  a guard can say what that tool takes. The guards of the packages say what they
  accept in `jsonSchema`, and one of your own can too. The new `withDescription`
  adds a description to a guard.

### Patch Changes

- d8e956f: In Firefox before 146, `isFinalizationRegistry` no longer answers
  `false` for every `FinalizationRegistry`, and `canBeHeldWeakly` no longer
  answers `true` for symbols, which that browser refuses to hold weakly.
- b56dab1: The published types now include the `expectation` of the guards in
  these packages, so `isInteger.expectation` compiles and is a `string`. It was
  always there at run time, but TypeScript reported that the property did not
  exist.
- Updated dependencies
  - @openinf/util-object@3.1.0
  - @openinf/util-array@3.1.0
  - @openinf/util-core@3.1.0
  - @openinf/util-number@3.1.0
  - @openinf/util-string@3.1.0
  - @openinf/util-date@3.1.0

## 3.0.0

### Major Changes

- a13c5a2: First release from the OpenINF SDK repository.

  **Breaking changes:**

  - Node.js 22.12.0 or newer is required, and the package can only be imported
    from its root. Both `import` and `require` work.
  - `isArray`, `isObject` and `isFiniteNumber` are in `@openinf/util`.
    `isObject` accepts any object that is not a function; use `isPlainObject`
    from `@openinf/util-object` for the old meaning, a plain object.
  - `toArray` is in `@openinf/util-array`, where it wraps a single value and
    leaves an array alone. Use `Array.from` to turn an array-like into an array.
  - `isOrdinaryFunction` and `toString` are gone. `isFunction` from
    `@openinf/util` also accepts async and generator functions, so rule those
    out with `isAsyncFunction`, `isGeneratorFunction` and
    `isAsyncGeneratorFunction` if it matters. For `toString`, use
    `Object.prototype.toString.call`.
  - Guards check what an object is rather than what its `Symbol.toStringTag`
    says, so a look-alike is refused. Where the language offers no way to tell,
    as with generators and iterators, the documentation says so.
  - `isTypedArray` accepts `BigInt64Array` and `BigUint64Array`.

  **Added:**

  - Guards for a built-in object narrow the value they accept, so
    `value.get(key)` compiles after `isMap(value)`. Each carries an
    `expectation` that `assertValue` from `@openinf/assert` puts in its message.
  - Guards for iteration: `isIterable`, `isAsyncIterable`, `isIterator`,
    `isArrayIterator`, `isStringIterator`, `isRegExpStringIterator` and
    `isIteratorHelper`.
  - Guards for memory and resource management: `isWeakRef`,
    `isFinalizationRegistry`, `canBeHeldWeakly`, `isDisposableStack` and
    `isAsyncDisposableStack`.
  - Guards for buffers: `isResizableArrayBuffer`, `isGrowableSharedArrayBuffer`,
    `isDetachedArrayBuffer` and `isFloat16Array`.
  - Guards for what browsers and Node.js share: `isURL`, `isURLSearchParams`,
    `isBlob`, `isFile`, `isFormData`, `isReadableStream` and `isWritableStream`,
    and `isHTMLElement` for browsers.
  - `isJSONValue`, for a value that JSON can carry without loss, and guards for
    whether a map or a set is empty: `isEmptyMap`, `isNonEmptyMap`, `isEmptySet`
    and `isNonEmptySet`.
  - `isAsyncGenerator`, `isAsyncGeneratorFunction`, `isRawJSON`, `isProxy`,
    `isExternal`, `isWebAssemblyCompiledModule` and `getExpectation`.

### Patch Changes

- Updated dependencies [a13c5a2]
  - @openinf/util-array@3.0.0
  - @openinf/util-core@3.0.0
  - @openinf/util-date@3.0.0
  - @openinf/util-number@3.0.0
  - @openinf/util-object@3.0.0
  - @openinf/util-string@3.0.0
