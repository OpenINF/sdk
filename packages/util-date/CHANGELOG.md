# @openinf/util-date

## 3.2.0

### Patch Changes

- Updated dependencies
  - @openinf/util-core@3.2.0

## 3.1.0

### Patch Changes

- b56dab1: The published types now include the `expectation` of the guards in
  these packages, so `isInteger.expectation` compiles and is a `string`. It was
  always there at run time, but TypeScript reported that the property did not
  exist.
- Updated dependencies
  - @openinf/util-core@3.1.0

## 3.0.0

### Minor Changes

- a13c5a2: First release: guards for dates. `isDate` detects a `Date`,
  `isValidDate` one that holds a usable time, and there is a guard for each
  `Temporal` type.

### Patch Changes

- Updated dependencies [a13c5a2]
  - @openinf/util-core@3.0.0
