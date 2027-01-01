# @openinf/util-array

## 3.2.0

### Patch Changes

- Updated dependencies
  - @openinf/util-core@3.2.0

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

### Patch Changes

- b56dab1: The published types now include the `expectation` of the guards in
  these packages, so `isInteger.expectation` compiles and is a `string`. It was
  always there at run time, but TypeScript reported that the property did not
  exist.
- Updated dependencies
  - @openinf/util-core@3.1.0

## 3.0.0

### Minor Changes

- a13c5a2: First release: a guard for every typed array, `isArrayLike`,
  `isEmptyArray`, `isNonEmptyArray` and `isHomogeneousArray`, and helpers for
  arrays and array-likes, such as `copyArray`, `arraysEqual`, `merge` and
  `pushIfUnique`.

### Patch Changes

- Updated dependencies [a13c5a2]
  - @openinf/util-core@3.0.0
