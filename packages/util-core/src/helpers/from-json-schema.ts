// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.

import { _describeJoined, _expectationOf } from '../_internal/_expectation-of';
import {
  _isDataKeyword,
  _isJsonObject,
  _isSameJson,
  _itemsOf,
  _jsonText,
  _keysOf,
  _namedSchemas,
  _ownValue,
  _pathOf,
  type _JsonObject,
} from '../_internal/_json-value';
import { _parts, _schemaIn, type Composite } from '../_internal/_parts';
import { _translateJsonSchema } from '../_internal/_translate-json-schema';
import { isAny } from '../guards/is-any';
import { isArray } from '../guards/is-array';
import { isBoolean } from '../guards/is-boolean';
import { isFunction } from '../guards/is-function';
import { isNull } from '../guards/is-null';
import { isString } from '../guards/is-string';
import { not } from '../guards/not';
import { or } from '../guards/or';
import type { Guard, JsonSchema, Validator } from '../types';

type IsAny<T> = 0 extends 1 & T ? true : false;

type IsUnion<T> = [T] extends [
  (T extends unknown ? (each: T) => void : never) extends (
    all: infer TAll
  ) => void
    ? TAll
    : never,
]
  ? false
  : true;

/** Whether it is one name, and not `string`, `item-${string}` or a union. */
type IsOneName<T> = [T] extends [string]
  ? {} extends Record<T, 1>
    ? false
    : IsUnion<T> extends true
      ? false
      : true
  : false;

// Only the names that are in the list for certain, so none of one that may be
// longer, shorter or another list than the compiler can tell.
type NameIn<TList extends readonly unknown[]> = number extends TList['length']
  ? never
  : true extends IsUnion<TList> | IsUnion<TList['length']>
    ? never
    : {
        [I in keyof TList]: IsOneName<TList[I]> extends true ? TList[I] : never;
      }[number] &
        string;

type RequiredName<S> = S extends {
  readonly required: infer TList extends readonly unknown[];
}
  ? NameIn<TList>
  : never;

// Whether the schema has the keyword, or may have it.
type MayHave<S, TKeyword> = TKeyword extends keyof S ? true : never;

type RecordType<S> = Record<
  string,
  true extends MayHave<S, 'patternProperties' | 'properties'>
    ? unknown
    : S extends { readonly additionalProperties: infer TOther }
      ? FromJsonSchema<TOther> | undefined
      : unknown
>;

type Flat<T> = { [K in keyof T]: T[K] };

// The names that every object inherits something for. An object without a
// property of its own by that name still has a value there.
type InheritedName =
  | `__${string}__`
  | 'constructor'
  | 'hasOwnProperty'
  | 'isPrototypeOf'
  | 'propertyIsEnumerable'
  | 'toLocaleString'
  | 'toString'
  | 'valueOf';

type Known<P, TRequired extends string> = {
  -readonly [K in keyof P as K extends TRequired ? K : never]: FromJsonSchema<
    P[K]
  >;
} & {
  -readonly [
    K in keyof P as K extends TRequired
      ? never
      : // What is in `properties` by any name is not in it for certain.
        {} extends Record<K, 1>
        ? never
        : K
  ]?: K extends InheritedName ? unknown : FromJsonSchema<P[K]> | undefined;
} & { [K in Exclude<TRequired, keyof P>]: unknown };

type ObjectType<S, TRequired extends string = RequiredName<S>> = S extends {
  readonly properties: infer P;
}
  ? Flat<Known<P, TRequired>>
  : [TRequired] extends [never]
    ? RecordType<S>
    : { [K in TRequired]: unknown };

type ArrayType<S> =
  true extends MayHave<S, 'prefixItems'>
    ? unknown[]
    : S extends { readonly items: infer TItem }
      ? FromJsonSchema<TItem>[]
      : unknown[];

type NamedType<S, TName> = TName extends 'string'
  ? string
  : TName extends 'number' | 'integer'
    ? number
    : TName extends 'boolean'
      ? boolean
      : TName extends 'null'
        ? null
        : TName extends 'array'
          ? ArrayType<S>
          : TName extends 'object'
            ? ObjectType<S>
            : unknown;

type AnyType<T> = T extends readonly (infer S)[]
  ? S extends unknown
    ? FromJsonSchema<S>
    : never
  : unknown;

/**
 * The type of the values that a JSON Schema accepts, as far as the compiler can
 * read it from the schema. It is `unknown` for what only the program knows, such
 * as a schema from a file, and for what is behind a `$ref`.
 *
 * With `additionalProperties` alone it is a `Record`, which in TypeScript says
 * nothing of the names that every object inherits, such as `toString`.
 * @since 3.2.0
 * @experimental
 * @category Testing and Comparison Operations
 * @template S The type of the schema.
 * @example
 * ```ts
 * import type { FromJsonSchema } from '@openinf/util-core';
 *
 * type Size = FromJsonSchema<{ enum: ['small', 'large'] }>; // 'small' | 'large'
 * ```
 */
export type FromJsonSchema<S> =
  IsAny<S> extends true
    ? unknown
    : S extends false
      ? never
      : (S extends { readonly type: infer TName }
          ? NamedType<S, TName extends readonly (infer T)[] ? T : TName>
          : unknown) &
          (S extends { readonly const: infer TValue }
            ? // JSON leaves the keyword out then.
              undefined extends TValue
              ? unknown
              : TValue
            : unknown) &
          (S extends { readonly enum: readonly (infer TValue)[] }
            ? TValue
            : unknown) &
          (S extends { readonly anyOf: infer T } ? AnyType<T> : unknown) &
          (S extends { readonly oneOf: infer T } ? AnyType<T> : unknown);

/**
 * What {@link fromJsonSchema} cannot find in the schema.
 * @since 3.2.0
 * @experimental
 * @category Testing and Comparison Operations
 */
export interface FromJsonSchemaOptions {
  /**
   * The guard for each `format` that the schema names, such as `email`. It is
   * asked about strings, or about numbers where the `type` beside the `format`
   * has no strings.
   */
  readonly formats?: Readonly<Record<string, Validator>>;
}

const oldVersion = /^http:\/\/json-schema\.org\/draft-0[67]\/schema#?$/;
const newVersion = /^https:\/\/json-schema\.org\/draft\/2020-12\/schema#?$/;

// The keywords that say nothing about which values are right.
const annotations = new Set([
  '$comment',
  '$defs',
  'default',
  'definitions',
  'deprecated',
  'description',
  'examples',
  'readOnly',
  'title',
  'writeOnly',
]);

function isAnnotation(keyword: string): boolean {
  return annotations.has(keyword) || keyword.startsWith('x-');
}

function describe(
  test: (value: unknown) => boolean,
  expectation: string
): Validator {
  const validator: Validator = (value) => test(value);
  validator.expectation = expectation;
  return validator;
}

const isFiniteNumber = (value: unknown): value is number =>
  Number.isFinite(value);
const isCount = (value: unknown): value is number =>
  Number.isInteger(value) && (value as number) >= 0;
const isAboveZero = (value: unknown): value is number =>
  isFiniteNumber(value) && value > 0;

const isPresent = describe(() => false, 'be present');
const isLeftOut = describe(() => false, 'be left out');

const types = new Map<unknown, Validator>([
  ['array', isArray],
  ['boolean', isBoolean],
  ['integer', describe(Number.isInteger, 'be an integer')],
  ['null', isNull],
  ['number', describe(isFiniteNumber, 'be a number')],
  ['object', describe(_isJsonObject, 'be an object')],
  ['string', isString],
]);

function decimalOf(value: number): readonly [digits: bigint, power: number] {
  const [digits, power] = value.toExponential().split('e') as [string, string];
  const [whole, fraction = ''] = digits.split('.') as [string, string?];
  return [BigInt(whole + fraction), Number(power) - fraction.length];
}

function isMultiple(value: number, factor: number): boolean {
  if (value % factor === 0) return true;
  if (!Number.isFinite(value)) return false;
  // 0.3 is a multiple of 0.1 only as the decimals that JSON holds, since
  // neither is exact as a binary number.
  const [digits, power] = decimalOf(value);
  const [factorDigits, factorPower] = decimalOf(factor);
  const least = Math.min(power, factorPower);
  return (
    (digits * 10n ** BigInt(power - least)) %
      (factorDigits * 10n ** BigInt(factorPower - least)) ===
    0n
  );
}

function quote(value: unknown): string {
  return typeof value === 'string' ? `'${value}'` : JSON.stringify(value);
}

type Part = readonly [key: PropertyKey, validator: Validator, value: unknown];

/** One schema of the whole, and what is needed to make its guard. */
interface Place {
  readonly schema: _JsonObject;
  readonly isOld: boolean;
  readonly isNew: boolean;
  readonly isRoot: boolean;
  readonly formats: Readonly<Record<string, Validator>>;
  /** The names in `type`. */
  readonly names: readonly unknown[];
  /** The guards for `properties`. */
  readonly properties: ReadonlyMap<string, Validator>;
  /** The guards for `patternProperties`. */
  readonly patterns: readonly (readonly [RegExp, Validator])[];
  /** Makes a guard for something that the value holds. */
  readonly inside: (path: string, schema: unknown) => Validator;
  /** Makes a guard for the same value. */
  readonly beside: (path: string, schema: unknown) => Validator;
  /** Makes a guard for the same value from another part of the whole. */
  readonly follow: (ref: unknown) => Validator;
  readonly refuse: (expected: string, actual: unknown) => never;
}

type Rule = (value: unknown, place: Place, keyword: string) => Validator[];

function check(
  isMeant: (value: unknown) => boolean,
  test: (value: never) => boolean,
  expectation: string
): Validator[] {
  return [
    describe((value) => !isMeant(value) || test(value as never), expectation),
  ];
}

// Checks what a value holds, so that an error can say where it is wrong.
function checkParts(find: (value: unknown) => readonly Part[]): Composite {
  const parts: Composite = (value) =>
    find(value).every(([, validator, part]) => validator(part));
  parts[_parts] = (value) =>
    find(value).map(([key, validator, part]) => ({
      key,
      validator,
      value: part,
    }));
  return parts;
}

function checkObject(find: (value: _JsonObject) => readonly Part[]): Composite {
  return checkParts((value) => (_isJsonObject(value) ? find(value) : []));
}

function checkItems(from: number, validator: Validator): Validator[] {
  return [
    checkParts((value) =>
      isArray(value)
        ? _itemsOf(value)
            .map((item, index): Part => [index, validator, item])
            .slice(from)
        : []
    ),
  ];
}

const checkPositions: Rule = (value, place, keyword) => {
  if (!isArray(value)) return place.refuse(`have a list as ${keyword}`, value);
  const validators = value.map((part, index) =>
    place.inside(`${keyword}/${index}`, part)
  );
  return [
    checkParts((list) =>
      isArray(list)
        ? validators
            .slice(0, list.length)
            .map((validator, index) => [index, validator, list[index]])
        : []
    ),
  ];
};

function checkCount(
  isMeant: (value: unknown) => boolean,
  count: (value: never) => number,
  one: string,
  more: string
): Rule {
  return (limit, { refuse }, keyword) => {
    if (!isCount(limit)) {
      return refuse(`have a whole number as ${keyword}`, limit);
    }
    const isLeast = keyword.startsWith('min');
    return check(
      isMeant,
      (value) => (isLeast ? count(value) >= limit : count(value) <= limit),
      `have at ${isLeast ? 'least' : 'most'} ${limit} ${limit === 1 ? one : more}`
    );
  };
}

function checkNumber(
  test: (value: number, limit: number) => boolean,
  expectation: string,
  isLimit = isFiniteNumber
): Rule {
  return (limit, { refuse }, keyword) =>
    isLimit(limit)
      ? check(
          (value) => typeof value === 'number',
          (value) => test(value, limit),
          `${expectation} ${limit}`
        )
      : refuse(`have another number as ${keyword}`, limit);
}

function checkValues(values: readonly unknown[]): Validator[] {
  if (values.length === 0) return [isLeftOut];
  return [
    describe(
      (value) => values.some((wanted) => _isSameJson(value, wanted)),
      values.length === 1
        ? `be ${quote(values[0])}`
        : `be one of ${values.map(quote).join(', ')}`
    ),
  ];
}

function toRegExp(pattern: unknown, { refuse }: Place): RegExp {
  if (isString(pattern)) {
    try {
      return new RegExp(pattern, 'u');
    } catch {
      // Refused below, with the place it is in.
    }
  }
  return refuse('have a valid regular expression', pattern);
}

function allBeside(
  value: unknown,
  { beside, refuse }: Place,
  keyword: string
): Validator[] {
  return isArray(value) && value.length > 0
    ? value.map((part, index) => beside(`${keyword}/${index}`, part))
    : refuse(`have a list of schemas as ${keyword}`, value);
}

const countCharacters = checkCount(
  isString,
  // As JSON Schema counts, where 😀 is one.
  (text: string) => Array.from(text).length,
  'character',
  'characters'
);
const countItems = checkCount(
  isArray,
  (list: unknown[]) => list.length,
  'item',
  'items'
);
const countProperties = checkCount(
  _isJsonObject,
  (value: _JsonObject) => _keysOf(value).length,
  'property',
  'properties'
);

// What each keyword checks. One that is not here is refused.
const rules = new Map<string, Rule>([
  [
    'type',
    (value, { names, refuse }) =>
      names.length > 0
        ? [
            or(
              ...names.map(
                (name) =>
                  types.get(name) ?? refuse('have a type that JSON has', name)
              )
            ),
          ]
        : refuse('have a type', value),
  ],
  [
    '$id',
    (value, { isRoot, refuse }) =>
      isRoot ? [] : refuse('have no $id of its own', value),
  ],
  [
    '$schema',
    (value, { isRoot, isOld, isNew, refuse }) =>
      isRoot && (isOld || isNew)
        ? []
        : refuse('be in draft 2020-12, draft-07 or draft-06', value),
  ],
  [
    '$ref',
    (value, { schema, isOld, follow, refuse }) => {
      const other = Object.keys(schema).find(
        (keyword) => !keyword.startsWith('$') && !isAnnotation(keyword)
      );
      return isOld && other !== undefined
        ? refuse('have nothing beside its $ref, as draft-07 ignores it', other)
        : [follow(value)];
    },
  ],
  ['const', (value) => checkValues([value])],
  [
    'enum',
    (value, { refuse }) =>
      isArray(value)
        ? checkValues(value)
        : refuse('have a list as enum', value),
  ],
  [
    'format',
    (value, { names, formats, refuse }) => {
      const format = isString(value) ? _ownValue(formats, value) : undefined;
      if (!isFunction(format)) {
        return refuse('have a guard in `formats` for its format', value);
      }
      const guard = format as Validator;
      const isOfStrings = names.includes('string');
      if (
        !isOfStrings &&
        !names.includes('number') &&
        !names.includes('integer')
      ) {
        return refuse('have a type of string or number beside a format', value);
      }
      return check(
        (each) => typeof each === (isOfStrings ? 'string' : 'number'),
        guard,
        _expectationOf(guard)
      );
    },
  ],
  ['minLength', countCharacters],
  ['maxLength', countCharacters],
  [
    'pattern',
    (value, place) => {
      const pattern = toRegExp(value, place);
      return check(
        isString,
        (text: string) => pattern.test(text),
        `match ${pattern}`
      );
    },
  ],
  ['minimum', checkNumber((value, limit) => value >= limit, 'be at least')],
  ['maximum', checkNumber((value, limit) => value <= limit, 'be at most')],
  [
    'exclusiveMinimum',
    checkNumber((value, limit) => value > limit, 'be more than'),
  ],
  [
    'exclusiveMaximum',
    checkNumber((value, limit) => value < limit, 'be less than'),
  ],
  ['multipleOf', checkNumber(isMultiple, 'be a multiple of', isAboveZero)],
  ['minItems', countItems],
  ['maxItems', countItems],
  [
    'uniqueItems',
    (value, { refuse }) => {
      if (!isBoolean(value))
        return refuse('have a boolean as uniqueItems', value);
      return value
        ? check(
            isArray,
            (list: unknown[]) =>
              new Set(_itemsOf(list).map((item) => _jsonText(item))).size ===
              list.length,
            'have no item twice'
          )
        : [];
    },
  ],
  [
    'prefixItems',
    (value, place, keyword) =>
      place.isOld || isArray(place.schema['items'])
        ? place.refuse('use items for a list, as in draft-07', keyword)
        : checkPositions(value, place, keyword),
  ],
  [
    'items',
    (value, place, keyword) => {
      if (!isArray(value)) {
        const before = place.schema['prefixItems'];
        return checkItems(
          isArray(before) ? before.length : 0,
          place.inside(keyword, value)
        );
      }
      return place.isNew
        ? place.refuse(
            'use prefixItems for a list, as in draft 2020-12',
            keyword
          )
        : checkPositions(value, place, keyword);
    },
  ],
  [
    'additionalItems',
    (value, { schema, isNew, inside, refuse }, keyword) => {
      if (isNew) return refuse('use items, as in draft 2020-12', keyword);
      const validator = inside(keyword, value);
      const before = schema['items'];
      return isArray(before) ? checkItems(before.length, validator) : [];
    },
  ],
  [
    'contains',
    (value, { inside }, keyword) => {
      const isWanted = inside(keyword, value);
      return check(
        isArray,
        (list: unknown[]) => _itemsOf(list).some((item) => isWanted(item)),
        'have an item that fits'
      );
    },
  ],
  ['minProperties', countProperties],
  ['maxProperties', countProperties],
  [
    'required',
    (value, { properties, refuse }) => {
      if (!isArray(value) || !value.every(isString)) {
        return refuse('have a list of names as required', value);
      }
      const names: readonly string[] = value;
      if (names.length === 0) return [];
      const validator = checkObject((object) =>
        names
          .filter((name) => _ownValue(object, name) === undefined)
          .map((name) => {
            const property = properties.get(name);
            // The property's own guard says more, as long as it says anything.
            return property === undefined || property(undefined)
              ? [name, isPresent, undefined]
              : [name, property, undefined];
          })
      );
      validator.expectation = `have ${names.map(quote).join(', ')}`;
      return [validator];
    },
  ],
  [
    'properties',
    (_, { properties }) => [
      checkObject((object) =>
        [...properties]
          .map(([name, validator]): Part => [
            name,
            validator,
            _ownValue(object, name),
          ])
          .filter(([, , value]) => value !== undefined)
      ),
    ],
  ],
  [
    'patternProperties',
    (_, { patterns }) => [
      checkObject((object) =>
        _keysOf(object).flatMap((key) =>
          patterns
            .filter(([pattern]) => pattern.test(key))
            .map(([, validator]): Part => [key, validator, object[key]])
        )
      ),
    ],
  ],
  [
    'additionalProperties',
    (value, { properties, patterns, inside }, keyword) => {
      const validator = inside(keyword, value);
      return [
        checkObject((object) =>
          _keysOf(object)
            .filter(
              (key) =>
                !properties.has(key) &&
                !patterns.some(([pattern]) => pattern.test(key))
            )
            .map((key) => [key, validator, object[key]])
        ),
      ];
    },
  ],
  [
    'propertyNames',
    (value, { inside }, keyword) => {
      const validator = inside(keyword, value);
      return [
        checkObject((object) =>
          _keysOf(object).map((key) => [key, validator, key])
        ),
      ];
    },
  ],
  ['allOf', allBeside],
  ['anyOf', (...given) => [or(...allBeside(...given))]],
  [
    'oneOf',
    (...given) => {
      const choices = allBeside(...given);
      const isAnyOf = or(...choices);
      const validator: Validator = (value) =>
        choices.filter((choice) => choice(value)).length === 1;
      validator.expectation = () =>
        `meet exactly one of these: ${_expectationOf(isAnyOf)}`;
      return [validator];
    },
  ],
  ['not', (value, { beside }, keyword) => [not(beside(keyword, value))]],
]);

// Whether JSON has a value of the same type for it.
function isInJson(value: unknown): boolean {
  if (typeof value === 'number') return Number.isFinite(value);
  if (typeof value !== 'object') return isString(value) || isBoolean(value);
  if (value === null || isArray(value)) return true;
  const prototype: unknown = Object.getPrototypeOf(value);
  return prototype === null || Object.getPrototypeOf(prototype) === null;
}

type Content = 'schema' | 'schemas by name' | 'data' | 'note';

// What is in a part of something, by the key of that part.
function contentOf(around: Content, key: string): Content {
  if (around === 'schemas by name') return 'schema';
  if (around !== 'schema') return around;
  if (_isDataKeyword(key)) return isAnnotation(key) ? 'note' : 'data';
  return _namedSchemas.has(key) ? 'schemas by name' : 'schema';
}

// Copies a schema without asking its `toJSON`, since the type of the guard comes
// from the original. For the same reason, it refuses what JSON would change.
function copyOf(
  value: unknown,
  content: Content = 'schema',
  at = '#',
  around: readonly unknown[] = []
): unknown {
  if (!isInJson(value) || around.includes(value)) {
    throw new TypeError(
      `Expected JSON Schema at '${at}' to have only what JSON can hold, but got ${typeof value === 'number' ? value : Object.prototype.toString.call(value)}`
    );
  }
  if (typeof value !== 'object' || value === null) return value;
  const inside = [...around, value];
  if (isArray(value)) {
    return _itemsOf(value).map((item, index) =>
      copyOf(item, content, `${at}/${index}`, inside)
    );
  }
  return Object.fromEntries(
    Object.entries(value).flatMap(([key, part]): [string, unknown][] => {
      // JSON leaves out what is `undefined`. The type of a guard allows for that
      // in a keyword, but not inside a `const`.
      if (part === undefined && content !== 'data') return [];
      const next = contentOf(content, key);
      return [[key, copyOf(part, next, `${at}/${key}`, inside)]];
    })
  );
}

// The part of a schema that a `$ref` points to, or `undefined`. What is in data,
// such as an `x-` keyword, is no part, even if it looks like a schema.
function find(root: unknown, ref: unknown): unknown {
  const path = _pathOf(ref);
  if (path === undefined) return undefined;
  let found = root;
  let isSchema = true;
  for (const key of path) {
    if (typeof found !== 'object' || found === null) return undefined;
    if (isSchema && _isDataKeyword(key)) return undefined;
    isSchema = !isSchema || isArray(found) || !_namedSchemas.has(key);
    found = _ownValue(found as _JsonObject, key);
  }
  return found;
}

// Whether following the graph from any of its nodes leads back to it.
function hasLoop(graph: ReadonlyMap<unknown, readonly unknown[]>): boolean {
  const done = new Set();
  const inside = new Set();
  const leadsBack = (node: unknown): boolean => {
    if (inside.has(node)) return true;
    if (done.has(node)) return false;
    inside.add(node);
    const found = (graph.get(node) ?? []).some(leadsBack);
    inside.delete(node);
    done.add(node);
    return found;
  };
  return [...graph.keys()].some(leadsBack);
}

function makeGuard(
  root: unknown,
  formats: Readonly<Record<string, Validator>>
): Validator {
  const version = String(_isJsonObject(root) && root['$schema']);
  const isOld = oldVersion.test(version);
  const isNew = newVersion.test(version);
  const made = new Map<unknown, Validator>();
  // Which schemas are asked about the same value as another one.
  const alongside = new Map<unknown, unknown[]>();

  const convert = (schema: unknown, at: string): Validator => {
    if (schema === true) return isAny;
    if (schema === false) return isLeftOut;
    const known = made.get(schema);
    if (known !== undefined) return known;

    const refuse = (expected: string, actual: unknown): never => {
      throw new TypeError(
        `Expected JSON Schema at '${at}' to ${expected}, but got ${quote(actual)}`
      );
    };
    if (!_isJsonObject(schema)) {
      return refuse('be an object or a boolean', schema);
    }

    let checks: Validator[] = [];
    const guard: Composite = (value) => checks.every((each) => each(value));
    // Known before it is complete, since a schema may contain itself.
    made.set(schema, guard);

    const neighbors: unknown[] = [];
    alongside.set(schema, neighbors);
    const inside: Place['inside'] = (path, part) =>
      convert(part, `${at}/${path}`);
    const named = (keyword: string): [string, unknown][] => {
      const value = _ownValue(schema, keyword);
      if (value === undefined) return [];
      return _isJsonObject(value)
        ? Object.entries(value)
        : refuse(`have an object as ${keyword}`, value);
    };
    const properties = new Map(
      named('properties').map(([name, part]) => [
        name,
        inside(`properties/${name}`, part),
      ])
    );
    const patterns: (readonly [RegExp, Validator])[] = [];
    const isTyped = Object.hasOwn(schema, 'type');
    const place: Place = {
      schema,
      isOld,
      isNew,
      isRoot: schema === root,
      formats,
      names: isTyped ? [schema['type']].flat() : [],
      properties,
      patterns,
      inside,
      beside: (path, part) => {
        neighbors.push(part);
        return inside(path, part);
      },
      follow: (ref) => {
        const target = find(root, ref);
        if (target === undefined) {
          return refuse('have a $ref to a part of the same schema', ref);
        }
        neighbors.push(target);
        return convert(target, String(ref));
      },
      refuse,
    };
    // Made even if no `$ref` leads there, so that nothing in them goes unread.
    for (const keyword of ['$defs', 'definitions']) {
      for (const [name, part] of named(keyword)) {
        inside(`${keyword}/${name}`, part);
      }
    }
    for (const [pattern, part] of named('patternProperties')) {
      patterns.push([
        toRegExp(pattern, place),
        inside(`patternProperties/${pattern}`, part),
      ]);
    }

    // The type comes first, because a value of the wrong one cannot be right in
    // any other way.
    const keywords = Object.keys(schema).filter((name) => name !== 'type');
    checks = [...(isTyped ? ['type'] : []), ...keywords]
      .filter((keyword) => !isAnnotation(keyword))
      .flatMap((keyword) => {
        const rule = rules.get(keyword);
        return rule === undefined
          ? refuse('only have keywords that a guard can check', keyword)
          : rule(schema[keyword], place, keyword);
      });

    const described = checks.filter((each) => each.expectation !== undefined);
    if (described.length > 0) _describeJoined(guard, described, 'and');
    guard[_parts] = (value) => {
      const failed = checks.filter((each) => !each(value));
      return failed
        .slice(0, isTyped && failed[0] === checks[0] ? 1 : failed.length)
        .map((validator) => ({ validator, value }));
    };
    return guard;
  };

  const guard = convert(root, '#');
  if (hasLoop(alongside)) {
    throw new TypeError(
      'Expected JSON Schema to have an end, but got a $ref that leads back to itself'
    );
  }
  return guard;
}

/**
 * Makes a guard from a [JSON Schema](https://json-schema.org), to check data
 * that is already described by one. The guard is like any other: it can be part
 * of a bigger one, and {@link toStandardSchema} hands it to a library.
 *
 * TypeScript reads the type from a schema that is written in the code. A schema
 * from a file or a server gives a guard for `unknown`, so there the type is yours
 * to state: `fromJsonSchema(schema) as Guard<User>`.
 *
 * A guard never passes over a part of its schema. If there is one that it cannot
 * check, or does not know, no guard is made. That goes for `if`, `dependencies`,
 * `unevaluatedProperties`, a `$ref` to another document, and a `format` without
 * a guard in `formats` or a `type` beside it. Only a keyword that starts with
 * `x-` is yours to use, and is not checked.
 *
 * Only give it a schema that you trust. A `pattern` made for it can take a regular
 * expression longer than anybody will wait.
 * @since 3.2.0
 * @experimental
 * @category Testing and Comparison Operations
 * @param schema The schema, in draft 2020-12, draft-07 or draft-06. Changing it
 * later leaves the guard as it is.
 * @param options What cannot be found in the schema.
 * @returns The guard.
 * @throws {TypeError} When a part of the schema cannot be checked, with the place
 * of that part.
 * @example
 * ```ts
 * import { fromJsonSchema } from '@openinf/util-core';
 *
 * const isForecastQuery = fromJsonSchema({
 *   type: 'object',
 *   properties: {
 *     city: { type: 'string' },
 *     days: { type: 'integer', maximum: 7 },
 *   },
 *   required: ['city'],
 * });
 *
 * isForecastQuery({ city: 'Oslo', days: 3 }); // ↪ true
 *
 * isForecastQuery({ city: 'Oslo', days: 9 }); // ↪ false
 * ```
 */
export function fromJsonSchema<const S extends JsonSchema | boolean>(
  schema: S,
  options?: FromJsonSchemaOptions
): Guard<FromJsonSchema<S>>;
export function fromJsonSchema(
  schema: JsonSchema | boolean,
  { formats = {} }: FromJsonSchemaOptions = {}
): Validator {
  const root = copyOf(schema);
  const guard = makeGuard(root, formats);

  const result: Composite = (value) => guard(value);
  result.expectation = () => _expectationOf(guard);
  result[_parts] = (value) => [{ validator: guard, value }];
  if (_isJsonObject(root)) {
    result.jsonSchema = root;
    result[_schemaIn] = (target) => _translateJsonSchema(root, target);
  } else {
    result.jsonSchema = root === true ? {} : { not: {} };
  }
  return result;
}
