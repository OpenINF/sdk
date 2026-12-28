# @openinf/util-core

## 3.0.0

### Minor Changes

- a13c5a2: First release: the types and guards the other packages are built on.
  It has the `Guard` and `Validator` types, `Tagged` for branded types, guards
  for the language types such as `isString` and `isObject`, and `and`, `or`,
  `not`, `optional`, `isOneOf`, `isArrayOf`, `isTupleOf`, `isRecordOf` and
  `hasInterface` to build guards from. `toStandardSchema` makes a guard work in
  any library that takes a [Standard Schema](https://standardschema.dev). It has
  no dependencies.
