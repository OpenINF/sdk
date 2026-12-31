# @openinf/util-number

Guards for ECMAScript numbers, following sections 21.1 and 21.2 of the
specification, Number and BigInt, and the numeric conversions of section 7.1.
That covers integers and their sign, the 32-bit ranges `ToInt32` and `ToUint32`
produce, the lengths `ToLength` produces, and the boxed `Number` and `BigInt`
objects.

`isIntegerInRange` and `isNumberInRange` make a guard for any limits.

The number guards narrow to branded types such as `Integer` and `Uint32`, so a
value checked once carries the check with it. There is a guard for each range a
conversion produces, `isInt8` through `isUint32`, one for the safe integers,
`isSafeInteger`, and one for `-0`, `isNegativeZero`, which the operators cannot
tell from `0`.

It depends only on
[`@openinf/util-core`](https://www.npmjs.com/package/@openinf/util-core), which
supplies the `isNumber` type guard these refine.

## Installation

```bash
npm install @openinf/util-number
```

## Usage

```ts
import { isInteger, isIntegerInRange, isUint32 } from '@openinf/util-number';

isInteger(4); // ↪ true
isInteger(4.5); // ↪ false
isUint32(-1); // ↪ false

const isPort = isIntegerInRange(1, 65_535);
isPort(443); // ↪ true
isPort(0); // ↪ false
```

## Requirements

TypeScript 6 or newer, which CI type-checks the published declarations with, and
a `module` and `moduleResolution` pair that reads an `exports` map:

- `node16` with `node16`
- `nodenext` with `nodenext`
- `commonjs`, `esnext`, or `preserve` with `bundler`

## Documentation

The API reference for `@openinf/util-number` and the other OpenINF packages is
on the [OpenINF portal](https://open.inf.is/docs/sdk/), one version per release.
