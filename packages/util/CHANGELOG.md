# @openinf/util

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
