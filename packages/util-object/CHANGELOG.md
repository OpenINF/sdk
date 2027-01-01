# @openinf/util-object

## 3.2.0

### Minor Changes

- dc2c739: `clean(guard, value)` takes in data from outside. Where the guard
  names the fields of an object, it gives a new one with only those. What the
  guard says nothing about, such as the inside of an `isObject`, stays as it was
  given. When the data is wrong, there is a list of what is wrong instead. In
  the guard, `fromText` reads a number or a boolean from text, `withDefault`
  fills in what is missing, and `withConversion` calls a function of yours. All
  four are experimental.

### Patch Changes

- Updated dependencies
  - @openinf/util-core@3.2.0
  - @openinf/util-array@3.2.0

## 3.1.0

### Minor Changes

- d8e956f: The helpers that read an object key by key accept one that an
  `interface` or a class describes: `getOwnKeys`, `getEntries`, `getAllKeys`,
  `create`, `equalOwnProperties`, `objectsEqualShallow` and `map`. The compiler
  used to refuse it for want of an index signature. `getProperty` and
  `ownProperty` also read an optional property. `indexInArray`, `merge` and the
  errors that list expected types accept a readonly array.
- 723d46c: `toStandardSchema` also gives a JSON Schema, as Standard JSON Schema
  describes it. Libraries that let a language model call a tool ask for one, so
  a guard can say what that tool takes. The guards of the packages say what they
  accept in `jsonSchema`, and one of your own can too. The new `withDescription`
  adds a description to a guard.
- 55c668e: An object may leave out a property whose guard comes from `optional`.
  `hasInterface` and `hasProperties` used to refuse such an object, unless the
  property was there and held `undefined`. `hasInterface<User>` also takes
  `optional(isString)` for a property declared as `nickname?: string`, which was
  a type error, and narrows to `User`. Where TypeScript's
  `exactOptionalPropertyTypes` is on, as in a project made with `tsc --init`,
  declare the property as `nickname?: string | undefined`, because `optional`
  passes `undefined` too. There, `hasInterface<User>` narrowed to
  `Required<User>`, as if the property were always present, and now narrows to
  `User`. The new type `OptionalGuard` is what `optional` returns, and is a
  `Guard` too.

### Patch Changes

- b56dab1: The published types now include the `expectation` of the guards in
  these packages, so `isInteger.expectation` compiles and is a `string`. It was
  always there at run time, but TypeScript reported that the property did not
  exist.
- Updated dependencies
  - @openinf/util-array@3.1.0
  - @openinf/util-core@3.1.0

## 3.0.0

### Major Changes

- a13c5a2: First release from the OpenINF SDK repository.

  **Breaking changes:**

  - Node.js 22.12.0 or newer is required, and the package can only be imported
    from its root. Both `import` and `require` work.
  - `map` is gone. Use `Object.assign(Object.create(null), initial)`.
  - `deepMerge` merges plain objects only. Any other object on the source, such
    as a class instance, replaces what the target holds. Its properties were
    copied into the target's object.
  - `omit` returns the type of the object without the properties removed, rather
    than a `Record`.
  - `objectsEqualShallow` tells a property set to `undefined` from a missing
    one.

  **Security:**

  - `deepMerge` and `omit` skip `__proto__`, `constructor` and `prototype`, so a
    parsed JSON document can no longer replace the prototype of an object they
    write to. An object they pass along whole is not searched for such keys.

  **Fixed:**

  - `deepMerge` accepts a source that holds the same object at two paths. It
    took that for a circular reference and threw. Coming back to an object it is
    already merging still throws.
  - `deepMerge` and `omit` take time in proportion to their input. Both slowed
    down with the square of it.

  **Added:**

  - `deepMerge` and `omit` accept an object typed with an `interface`, and what
    `deepMerge` returns has the types of both objects.
  - `hasOwn` narrows the object it is given, so the property can be read without
    a cast.
  - Copying and merging: `clone`, `create`, `mixin`, `deepMixin` and
    `deepAssign`.
  - Reading properties: `has`, `hasProperties`, `getProperty`, `getAllKeys`,
    `getOwnKeys`, `getOwnValues`, `getEntries`, `getPropertyDescriptor` and
    `equalOwnProperties`.
  - Guards: `isPlainObject`, `isMapLike`, `isEmptyObject`, `isNonEmptyObject`,
    `isClass`, `isError`, `isNativeError`, `isConstructor`, `isNamed`,
    `isDataDescriptor`, `isAccessorDescriptor`, `isBooleanObject`,
    `isSymbolObject` and `isArgumentsObject`.
  - Naming the type of a value: `type`, `getObjectType`, `isOfType`,
    `isObjectOfType`, and the lists of names they use.
  - `assertIsNamed`, `createClassWrapper`, `getConstructorOf` and
    `getFunctionName`.

### Patch Changes

- Updated dependencies [a13c5a2]
  - @openinf/util-array@3.0.0
  - @openinf/util-core@3.0.0
