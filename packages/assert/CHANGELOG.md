# @openinf/assert

## 3.2.0

### Patch Changes

- 4391ebc: Assertion messages no longer go by the tag that an object gives
  itself. An object whose `Symbol.toStringTag` throws when it is read is shown
  by the text its `toString` gives, and in a browser a `Date` tagged `Object` is
  shown with its time.
- Updated dependencies
  - @openinf/util-core@3.2.0
  - @openinf/util-text@3.2.0

## 3.1.0

### Minor Changes

- 723d46c: `toStandardSchema` also gives a JSON Schema, as Standard JSON Schema
  describes it. Libraries that let a language model call a tool ask for one, so
  a guard can say what that tool takes. The guards of the packages say what they
  accept in `jsonSchema`, and one of your own can too. The new `withDescription`
  adds a description to a guard.
- 45fa76a: The error from `assertValue` now names the parts of a value that are
  wrong, when the guard is made from others with `hasInterface`, `isArrayOf`,
  `isRecordOf`, `isTupleOf`, `and` or `optional`. It says what each has to be,
  as in `“tags[1]” has to be a string`, and stops at three.

### Patch Changes

- d8e956f: `isGreaterThan`, `isLessThan` and the two that allow equality go by
  the sign of what `compareTo` returns, so one that returns a difference such as
  `5` is understood, and they answer `false` when it throws. A failed assertion
  throws an `AssertionError` in Firefox before 138, where it threw a `TypeError`
  about `captureStackTrace`. The expectation of `isOneOf` writes a bigint as
  `1n`.
- d8e956f: `isEqualTo` answers `false` when the expected value's own `equals`
  method throws, as a `Buffer`'s does when it is given a string. The error used
  to reach the caller. `isDeepEqual` now compares the two errors that a
  `SuppressedError` holds, so two that hold different ones are no longer equal.
- d8e956f: In Firefox, `copyError` now keeps the stack, which was lost. In
  Firefox and Safari, an assertion message that shows an error inside another
  value now gives the error's name and message, not only its stack. In every
  browser, such a message shows the elements of a typed array and the bytes of a
  buffer, and no longer takes seconds for a big one. `isDeepEqual` is faster on
  values that hold one big typed array many times.
- d8e956f: Assertion messages now show what was received. An empty array was
  shown as nothing, `['1']` looked the same as `[1]`, `NaN` in an object was
  shown as `null`, a property holding `undefined` was left out, and a `Map` was
  only `[object Map]`. A `Date` is shown with its milliseconds, and a boxed
  primitive as `[Number: 1]` rather than as the primitive. In a browser, all of
  a long array or collection is shown.
- 681141f: The published types now include the `expectation` of the guards in
  these packages, so `isTruthy.expectation` compiles and is a `string`. It was
  always there at run time, but TypeScript reported that the property did not
  exist.
- Updated dependencies
  - @openinf/util-core@3.1.0
  - @openinf/util-text@3.1.0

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
  - @openinf/util-core@3.0.0
  - @openinf/util-text@3.0.0
