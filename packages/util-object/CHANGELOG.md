# @openinf/util-object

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
- Updated dependencies [a13c5a2]
  - @openinf/util-array@3.0.0
  - @openinf/util-core@3.0.0
