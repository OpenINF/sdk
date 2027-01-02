# @openinf/util

## 3.2.0

### Minor Changes

- dc2c739: `clean(guard, value)` takes in data from outside. Where the guard
  names the fields of an object, it gives a new one with only those. What the
  guard says nothing about, such as the inside of an `isObject`, stays as it was
  given. When the data is wrong, there is a list of what is wrong instead. In
  the guard, `fromText` reads a number or a boolean from text, `withDefault`
  fills in what is missing, and `withConversion` calls a function of yours. All
  four are experimental.
- ef1c09a: `fromJsonSchema` makes a guard from a JSON Schema, for data that
  already has one. TypeScript reads the type from a schema that is written in
  the code, and `toStandardSchema` hands the guard to a library, with the same
  JSON Schema. What a guard cannot check is refused instead of passed over. It
  is experimental, so it may still change in a minor release.
- 84aceb7: Three functions make a guard with limits:
  `isIntegerInRange(1, 65_535)`, `isNumberInRange(0, 100)` and
  `isStringOfLength(3, 20)`. Without the second number there is only a smallest
  one. The limits are in the error message and in the JSON Schema of the guard
  as well.

### Patch Changes

- Updated dependencies
  - @openinf/util-core@3.2.0
  - @openinf/util-object@3.2.0
  - @openinf/util-number@3.2.0
  - @openinf/util-string@3.2.0
  - @openinf/assert@3.2.0
  - @openinf/util-date@3.2.0
  - @openinf/util-errors@3.2.0
  - @openinf/util-text@3.2.0
  - @openinf/util-types@3.2.0

## 3.1.0

### Minor Changes

- 723d46c: `toStandardSchema` also gives a JSON Schema, as Standard JSON Schema
  describes it. Libraries that let a language model call a tool ask for one, so
  a guard can say what that tool takes. The guards of the packages say what they
  accept in `jsonSchema`, and one of your own can too. The new `withDescription`
  adds a description to a guard.

### Patch Changes

- d8e956f: An error about an argument describes it better. A web stream, such as
  the `body` of a `Response`, was said to be `undefined`, and a long string with
  line breaks was spread over several lines. `validateOneOf` tells the allowed
  values apart, where `[]` was shown as nothing, `1n` as `1`, and an object
  without a prototype made it throw another error.
- 681141f: The published types now include the `expectation` of the guards in
  these packages, so `isTruthy.expectation` compiles and is a `string`. It was
  always there at run time, but TypeScript reported that the property did not
  exist.
- Updated dependencies
  - @openinf/util-object@3.1.0
  - @openinf/util-errors@3.1.0
  - @openinf/assert@3.1.0
  - @openinf/util-core@3.1.0
  - @openinf/util-number@3.1.0
  - @openinf/util-string@3.1.0
  - @openinf/util-types@3.1.0
  - @openinf/util-date@3.1.0
  - @openinf/util-text@3.1.0

## 3.0.0

### Minor Changes

- a13c5a2: First release: everything in `@openinf/util-core`,
  `@openinf/util-number`, `@openinf/util-date` and `@openinf/util-string` under
  one name, together with validators for function arguments, such as
  `validateString` and `validateOneOf`, and `isTruthy` and `isBrowser`. A
  validator throws one of the errors in `@openinf/util-errors`, and narrows the
  argument when it passes.

### Patch Changes

- Updated dependencies [a13c5a2]
  - @openinf/assert@3.0.0
  - @openinf/util-core@3.0.0
  - @openinf/util-date@3.0.0
  - @openinf/util-errors@3.0.0
  - @openinf/util-number@3.0.0
  - @openinf/util-object@3.0.0
  - @openinf/util-string@3.0.0
  - @openinf/util-text@3.0.0
  - @openinf/util-types@3.0.0
