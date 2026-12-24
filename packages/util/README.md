# @openinf/util

Type guards, assertion helpers, and function argument validators covering every
ECMAScript primitive.

The guards are not ordinary type-check shorthands. Each carries an `expectation`
describing what it tests, which the assertion helpers and argument validators
read to build their error messages, so a guard doubles as the specification for
its own check.

## Installation

```bash
npm install @openinf/util
```

## Usage

```ts
import { and, isInteger, isPositive, isValidDate } from '@openinf/util';

isValidDate(new Date('nope')); // ↪ false — a Date, but not a usable one
isInteger(3); // ↪ true

// Guards compose, and the combined guard keeps a combined expectation.
const isPositiveInteger = and(isInteger, isPositive);
isPositiveInteger(3); // ↪ true
```

Argument validators throw the corresponding `@openinf/util-errors` exception, so
a caller can catch by class:

```ts
import { validateString } from '@openinf/util';
import { InvalidArgTypeError } from '@openinf/util-errors';

try {
  validateString(42, 'name');
} catch (error) {
  error instanceof InvalidArgTypeError; // ↪ true
}
```

## Relationship to the other packages

This package re-exports four others in full, so importing from either name gives
you the same function:

- [`@openinf/util-core`](https://www.npmjs.com/package/@openinf/util-core) holds
  the shared vocabulary every `@openinf` package builds on: the `Guard` and
  `Validator` types, `Tagged`, `Comparable`, `Equatable`, the language type
  guards such as `isString` and `isNumber`, and the ones that make guards from
  others, such as `isArrayOf` and `hasInterface`. It has no dependencies.
- [`@openinf/util-number`](https://www.npmjs.com/package/@openinf/util-number)
  holds the number guards: `isInteger`, `isInt32`, `isUint32`, `isLength`,
  `isNaN` and the sign checks.
- [`@openinf/util-date`](https://www.npmjs.com/package/@openinf/util-date) holds
  the date guards: `isDate`, `isValidDate`, and one for each `Temporal` type.
- [`@openinf/util-string`](https://www.npmjs.com/package/@openinf/util-string)
  holds the string and regular expression guards, such as `isRegExp` and
  `isEmptyString`.

Depend on one of those directly if it is all you need; depend on this package
for the full set of guards, validators, and helpers.

## Requirements

TypeScript 6 or newer, which CI type-checks the published declarations with, and
a `module` and `moduleResolution` pair that reads an `exports` map:

- `node16` with `node16`
- `nodenext` with `nodenext`
- `commonjs`, `esnext`, or `preserve` with `bundler`

It re-exports `@openinf/util-date`, whose declarations name `Temporal`, so `lib`
needs `esnext.temporal`, or all of `esnext`. It also refers to Node's `Buffer`
and, through `@openinf/util-array`, to `Float16Array`, so it needs `@types/node`
installed and `node` in `types`, which TypeScript 6 no longer fills in by
itself. Unless `lib` has `es2025` or later, that has to be `@types/node` 24 or
later, since earlier releases do not declare `Float16Array`.

## Documentation

The API reference for `@openinf/util` and the other OpenINF packages is on the
[OpenINF portal](https://open.inf.is/docs/sdk/), one version per release.
