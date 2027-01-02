# @openinf/util-number

## 3.2.0

### Minor Changes

- 84aceb7: Three functions make a guard with limits:
  `isIntegerInRange(1, 65_535)`, `isNumberInRange(0, 100)` and
  `isStringOfLength(3, 20)`. Without the second number there is only a smallest
  one. The limits are in the error message and in the JSON Schema of the guard
  as well.

### Patch Changes

- Updated dependencies
  - @openinf/util-core@3.2.0

## 3.1.0

### Minor Changes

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

- a13c5a2: First release: guards for numbers. It covers integers, their sign and
  their ranges, such as `isInteger`, `isEvenInteger`, `isPositive`, `isInt32`
  and `isUint8`, along with `Number` and `BigInt` objects, and
  `maybeUnboxNumber`.

### Patch Changes

- Updated dependencies [a13c5a2]
  - @openinf/util-core@3.0.0
