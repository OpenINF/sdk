# @openinf/util-core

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

### Patch Changes

- 114980b: `and` gives one JSON Schema for guards of objects or arrays, where it
  gave an `allOf`. The strict mode of OpenAI refuses `allOf`, so a guard such as
  `and(isNonEmptyArray, isArrayOf(isString))` could not describe what a model
  answers. What the guard accepts is the same.
- 2cb2da8: Guards from `hasInterface` answer several times faster. A guard now
  reads its validators once, when it is first used, so adding one to the object
  afterwards has no effect.
- 4391ebc: Assertion messages no longer go by the tag that an object gives
  itself. An object whose `Symbol.toStringTag` throws when it is read is shown
  by the text its `toString` gives, and in a browser a `Date` tagged `Object` is
  shown with its time.

## 3.1.0

### Minor Changes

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

- d8e956f: `isGreaterThan`, `isLessThan` and the two that allow equality go by
  the sign of what `compareTo` returns, so one that returns a difference such as
  `5` is understood, and they answer `false` when it throws. A failed assertion
  throws an `AssertionError` in Firefox before 138, where it threw a `TypeError`
  about `captureStackTrace`. The expectation of `isOneOf` writes a bigint as
  `1n`.
- d8e956f: The expectation of a guard made with `and`, `or`, `not` or `optional`
  now has parentheses where its meaning was unclear.
  `not(or(isString, isNumber))` says `not (be a string or be a number)`, where
  it seemed to allow a number.
- 45fa76a: The error from `assertValue` now names the parts of a value that are
  wrong, when the guard is made from others with `hasInterface`, `isArrayOf`,
  `isRecordOf`, `isTupleOf`, `and` or `optional`. It says what each has to be,
  as in `“tags[1]” has to be a string`, and stops at three.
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
- b56dab1: The published types now include the `expectation` of the guards in
  these packages, so `isInteger.expectation` compiles and is a `string`. It was
  always there at run time, but TypeScript reported that the property did not
  exist.

## 3.0.0

### Minor Changes

- a13c5a2: First release: the types and guards the other packages are built on.
  It has the `Guard` and `Validator` types, `Tagged` for branded types, guards
  for the language types such as `isString` and `isObject`, and `and`, `or`,
  `not`, `optional`, `isOneOf`, `isArrayOf`, `isTupleOf`, `isRecordOf` and
  `hasInterface` to build guards from. `toStandardSchema` makes a guard work in
  any library that takes a [Standard Schema](https://standardschema.dev). It has
  no dependencies.
