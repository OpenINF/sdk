# @openinf/assert

## 3.0.0

### Minor Changes

- a13c5a2: First release: assertions that narrow, such as `assert`,
  `assertValue` and `assertIsDefined`, the `Assert` decorator for an `accessor`,
  and guards that compare, such as `isEqualTo`, `isDeepEqualTo`, `isGreaterThan`
  and `isMatch`. `isDeepEqual` compares two values directly, `Temporal` objects
  included. A failure throws an `AssertionError` whose message says what was
  expected and what arrived.

### Patch Changes

- Updated dependencies [a13c5a2]
- Updated dependencies [a13c5a2]
  - @openinf/util-core@3.0.0
  - @openinf/util-text@3.0.0
