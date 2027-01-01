# @openinf/util-core

The shared vocabulary the rest of the SDK is written in: the `Guard` and
`Validator` types, `Tagged`, `Comparable`, `Equatable`, and one predicate per
elementary type test.

It has no dependencies, so a package needing only that vocabulary does not have
to depend on all of
[`@openinf/util`](https://www.npmjs.com/package/@openinf/util). That is also
what lets the rest of the workspace layer cleanly on top of it.

## Installation

```bash
npm install @openinf/util-core
```

## Usage

```ts
import { isString, type Guard } from '@openinf/util-core';

isString('hi'); // ↪ true
```

### Checking the shape of data

Guards are made from other guards, down to the smallest part of a value. The
shape is given to the guard, and TypeScript checks that the two agree:

```ts
import {
  hasInterface,
  isArrayOf,
  isOneOf,
  isString,
  optional,
  toStandardSchema,
} from '@openinf/util-core';

interface Article {
  title: string;
  state: 'draft' | 'published';
  tags: string[];
  summary?: string | undefined;
}

const isArticle = hasInterface<Article>('Article', {
  title: isString,
  state: isOneOf('draft', 'published'),
  tags: isArrayOf(isString),
  summary: optional(isString),
});

isArticle({ title: 'Hello', state: 'draft', tags: [] }); // ↪ true

// For a form, router or API library that takes any Standard Schema:
const schema = toStandardSchema(isArticle);
const result = schema['~standard'].validate({
  title: 'Hello',
  state: 'new',
  tags: [1],
});

result.issues?.map(({ path }) => path.join('.')); // ↪ ['state', 'tags.0']
```

### Using a guard as the input of an AI tool

The same schema gives a [JSON Schema](https://json-schema.org), which tells a
language model what to send. So it can be the `inputSchema` of a tool in any
toolkit that takes a
[Standard JSON Schema](https://standardschema.dev/json-schema). A call that does
not fit is answered with what was expected, and where:

```ts
import {
  hasInterface,
  isNumber,
  isString,
  optional,
  toStandardSchema,
  withDescription,
} from '@openinf/util-core';

interface ForecastQuery {
  city: string;
  days?: number | undefined;
}

function isDays(value: unknown): value is number {
  return isNumber(value) && value >= 1 && value <= 7;
}
isDays.expectation = 'be a number of days from 1 to 7';
isDays.jsonSchema = { type: 'number', minimum: 1, maximum: 7 };

const isForecastQuery = hasInterface<ForecastQuery>('ForecastQuery', {
  city: withDescription(isString, 'The city, in English'),
  days: optional(withDescription(isDays, 'How far to look ahead')),
});

const inputSchema = toStandardSchema(isForecastQuery);
const { properties } = inputSchema['~standard'].jsonSchema.input({
  target: 'draft-2020-12',
});

Object.keys(properties ?? {}); // ↪ ['city', 'days']
```

A guard of your own needs a `jsonSchema`, as `isDays` has here. The ones in the
OpenINF packages have one, unless they are for something that JSON cannot hold,
such as a `Date`. The guards that `not` makes have none either.

### Making a guard from a JSON Schema

Where the data already has a JSON Schema, `fromJsonSchema` makes the guard from
it. TypeScript reads the type from the schema, so there is nothing to write
twice:

```ts
import { fromJsonSchema } from '@openinf/util-core';

const isBooking = fromJsonSchema({
  type: 'object',
  properties: {
    room: { enum: ['garden', 'attic'] },
    nights: { type: 'integer', minimum: 1 },
  },
  required: ['room'],
});

const request: unknown = { room: 'attic', nights: 2 };

if (isBooking(request)) {
  request.room; // ↪ 'attic'
}
```

A schema from a file or a server is only known when the program runs. The guard
checks it all the same, but its type is yours to state, as in
`fromJsonSchema(schema) as Guard<Booking>`.

A schema that asks for something the guard cannot check is refused with an error
that says where, so no part of it goes unchecked in silence. That includes `if`,
`dependentRequired`, `unevaluatedProperties` and a `$ref` to another document.
Only keywords that start with `x-` are passed over, since they are notes of your
own.

A `format` needs a `type` beside it and a guard of its own. The one for `email`
here is from another package, which `npm install @openinf/util-string` adds:

```ts
import { fromJsonSchema } from '@openinf/util-core';
import { isEmail } from '@openinf/util-string';

const isAddress = fromJsonSchema(
  { type: 'string', format: 'email' },
  { formats: { email: isEmail } }
);

isAddress('ada@example.com'); // ↪ true

isAddress('ada'); // ↪ false
```

Only give it a schema that you trust, since a regular expression in one can be
made to run for ever. `fromJsonSchema` is experimental: it may still change in a
minor release.

### Cleaning data as it comes in

A guard says whether a value is right. `clean` also makes it so: it gives a new
value with only the fields that the guard names, with defaults filled in and
text read as numbers and booleans where the guard says to.

```ts
import {
  clean,
  fromText,
  hasInterface,
  isBoolean,
  isNumber,
  isString,
  withDefault,
} from '@openinf/util-core';

interface Settings {
  host: string;
  port: number;
  debug: boolean;
}

const isSettings = hasInterface<Settings>('Settings', {
  host: withDefault(isString, 'localhost'),
  port: fromText(isNumber),
  debug: withDefault(fromText(isBoolean), false),
});

const { value } = clean(isSettings, { port: '3000', path: '/bin' });
value; // ↪ { host: 'localhost', port: 3000, debug: false }

const { issues } = clean(isSettings, { port: '' });
issues?.map(({ path }) => path.join('.')); // ↪ ['port']
```

To read the settings of a program, use `clean(isSettings, process.env)`. It
takes only the variables that the guard names.

`fromText` refuses what could mean more than one thing, such as an empty text or
`'yes'`. For any other conversion there is `withConversion`, which takes a
function of yours.

What a guard says nothing about stays in the data. That goes for the inside of
an object that is only checked with `isObject` or a function of your own, for
the instances of a class, and for a guard from `fromJsonSchema`. Such an object
is not copied, so a change to it in the result also changes what was given.

`clean`, `fromText`, `withConversion` and `withDefault` are experimental: they
may still change in a minor release.

## What belongs here

The parts of the ECMAScript specification that every other package is built on,
and nothing else:

1. The language types of section 6, with one guard per type: `isUndefined`,
   `isNull`, `isBoolean`, `isString`, `isSymbol`, `isNumber`, `isBigInt` and
   `isObject`. Also the unions over them, `isNullish`, `isNonNullish`,
   `isDefined`, `isPrimitive` and `isObjectLike`, and the types that name them,
   such as `Primitive` and `Nullish`.
2. Testing and comparison, from section 7.2: `isArray` for IsArray and
   `isFunction` for IsCallable, with what every guard is made from: `Guard`,
   `Validator`, `HasExpectation`, `and`, `or`, `not`, `optional`, `isOneOf`,
   `isArrayOf`, `isTupleOf`, `isRecordOf`, `hasInterface`, `isAny` and
   `isUnknown`. `toStandardSchema` hands a guard to other libraries,
   `withDescription` tells them what a value is for, and `fromJsonSchema` makes
   a guard from what they describe. `clean` takes data in, with `fromText`,
   `withConversion` and `withDefault` for the parts that need more than a check.
3. The types of the shared vocabulary: `Tag`, `Tagged`, `Comparable`,
   `Equatable`, `ComparisonResult`, `Narrowable`, `AnyFunction`,
   `AnyConstructor`, `AnyObject` and `Arrayish`.

A guard about a particular kind of built-in object belongs with that object
instead. An integer range, a `Date` and a `Map` each have a chapter of the
specification, and a package that follows it. That is what keeps this package
free of dependencies: nothing here needs anything more specific than itself.

Most consumers should reach for
[`@openinf/util`](https://www.npmjs.com/package/@openinf/util), which re-exports
everything here alongside its full set of type guards.

## Requirements

TypeScript 6 or newer, which CI type-checks the published declarations with, and
a `module` and `moduleResolution` pair that reads an `exports` map:

- `node16` with `node16`
- `nodenext` with `nodenext`
- `commonjs`, `esnext`, or `preserve` with `bundler`

## Documentation

The API reference for `@openinf/util-core` and the other OpenINF packages is on
the [OpenINF portal](https://open.inf.is/docs/sdk/), one version per release.
