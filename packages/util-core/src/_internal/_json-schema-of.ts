// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.

import type { JsonSchema, Validator } from '../types';
import { _expectationOf } from './_expectation-of';

// Each version with its address and where it keeps definitions.
const versions = new Map([
  [
    'draft-2020-12',
    { $schema: 'https://json-schema.org/draft/2020-12/schema', at: '$defs' },
  ],
  [
    'draft-07',
    { $schema: 'http://json-schema.org/draft-07/schema#', at: 'definitions' },
  ],
]);

// The keywords that mean the same whatever stands beside them, as long as that
// is one of these too. What `additionalProperties` is about, for one, depends on
// `properties`, and what `items` is about depends on `prefixItems`.
const independent = new Set([
  'description',
  'enum',
  'exclusiveMaximum',
  'exclusiveMinimum',
  'items',
  'maxItems',
  'maxLength',
  'maxProperties',
  'maximum',
  'minItems',
  'minLength',
  'minProperties',
  'minimum',
  'multipleOf',
  'pattern',
  'properties',
  'required',
  'title',
  'type',
]);

// The keywords whose value is data, not a schema.
const literals = new Set(['const', 'default', 'enum', 'examples']);

// The keywords whose value is a schema for each name.
const namedSchemas = new Set([
  '$defs',
  'definitions',
  'dependentSchemas',
  'patternProperties',
  'properties',
]);

const isSame = (first: unknown, second: unknown): boolean =>
  JSON.stringify(first) === JSON.stringify(second);

const isNever = (schema: unknown): boolean =>
  schema === false || isSame(schema, { not: {} });

// The type or types that both allow, where every integer is a number too, or
// `undefined` if there are none.
function commonType(first: unknown, second: unknown): unknown {
  const others = [second].flat();
  const common = [first]
    .flat()
    .flatMap((type) =>
      others.includes(type) || (type === 'integer' && others.includes('number'))
        ? [type]
        : type === 'number' && others.includes('integer')
          ? ['integer']
          : []
    );
  const [type, ...rest] = new Set(common);
  return rest.length > 0 ? [type, ...rest] : type;
}

// What a keyword has to say to mean what two values of it mean together, or
// `undefined` if it cannot say that.
function commonValue(
  keyword: string,
  first: unknown,
  second: unknown,
  simplified: (schema: JsonSchema) => JsonSchema
): unknown {
  switch (keyword) {
    case 'description':
      return `${String(first)}; ${String(second)}`;
    case 'items':
      return simplified({ allOf: [first, second] });
    case 'properties': {
      const properties = new Map(Object.entries(first as object));
      for (const [key, value] of Object.entries(second as object)) {
        properties.set(
          key,
          properties.has(key)
            ? simplified({ allOf: [properties.get(key), value] })
            : value
        );
      }
      return Object.fromEntries(properties);
    }
    case 'required':
      return [...new Set([first, second].flat())];
    case 'title':
      return `${String(first)} & ${String(second)}`;
    case 'type':
      return commonType(first, second);
    default:
      return undefined;
  }
}

// One schema instead of several that all have to match, which not every library
// takes, or `undefined` where that would mean something else.
function merge(
  schemas: readonly JsonSchema[],
  simplified: (schema: JsonSchema) => JsonSchema
): JsonSchema | undefined {
  const merged: Record<string, unknown> = {};
  for (const [keyword, value] of schemas.flatMap(Object.entries)) {
    // A list has a schema for each place, and says nothing about the rest.
    const isList = keyword === 'items' && Array.isArray(value);
    if (!independent.has(keyword) || isList) return undefined;
    const other = merged[keyword];
    const common =
      other === undefined || isSame(other, value)
        ? value
        : commonValue(keyword, other, value, simplified);
    if (common === undefined) return undefined;
    merged[keyword] = common;
  }
  return merged;
}

// The schema with each `$ref` to a part of itself changed to where that part is
// once the schema is the definition called `id`, at `own`.
function move(schema: unknown, id: string, own: string): unknown {
  if (Array.isArray(schema)) return schema.map((each) => move(each, id, own));
  if (typeof schema !== 'object' || schema === null) return schema;
  return Object.fromEntries(
    Object.entries(schema).map(([keyword, value]: [string, unknown]) => {
      if (literals.has(keyword)) return [keyword, value];
      if (namedSchemas.has(keyword)) {
        const named = Object.entries(value as object);
        return [
          keyword,
          Object.fromEntries(named.map(([k, v]) => [k, move(v, id, own)])),
        ];
      }
      // Another guard may have an anchor with the same name.
      if (keyword === '$anchor') return [keyword, `${id}-${String(value)}`];
      if (keyword !== '$ref') return [keyword, move(value, id, own)];
      const moved = String(value)
        .replace(/^#(?=\/|$)/, own)
        .replace(/^#(?!\/)/, `#${id}-`);
      return [keyword, moved];
    })
  );
}

// The schema without the parts that add nothing to it.
function simplify(schema: JsonSchema): JsonSchema {
  const { allOf, anyOf, ...rest } = schema;
  if (Object.keys(rest).length > 0 || (allOf && anyOf)) return schema;

  if (Array.isArray(allOf)) {
    if (allOf.some(isNever)) return { not: {} };
    const schemas = (allOf as JsonSchema[]).filter(
      (each) => Object.keys(each).length > 0
    );
    if (schemas.length < 2) return schemas[0] ?? {};
    const types: unknown[] = schemas
      .map((each) => each['type'])
      .filter((type) => type !== undefined);
    const type = types.length > 0 ? types.reduce(commonType) : undefined;
    return (
      merge(schemas, simplify) ?? {
        // The input of a tool has to be an object, which libraries look for here.
        ...(type !== undefined && { type }),
        allOf: schemas,
      }
    );
  }

  if (Array.isArray(anyOf)) {
    const schemas = (anyOf as JsonSchema[]).filter((each) => !isNever(each));
    return schemas.length < 2
      ? (schemas[0] ?? { not: {} })
      : { anyOf: schemas };
  }

  return schema;
}

/**
 * The JSON Schema of the values that a validator accepts, as far as JSON can
 * hold them.
 * @private
 * @param root The validator.
 * @param target The version of JSON Schema.
 * @returns The schema. Changing it leaves the validators as they are.
 */
export function _jsonSchemaOf(
  root: Validator,
  target: string
): Record<string, unknown> {
  const version = versions.get(target);
  if (version === undefined) {
    throw new RangeError(
      `Expected JSON Schema version to be one of ${[...versions.keys()]
        .map((name) => `'${name}'`)
        .join(', ')}, but got '${target}'`
    );
  }

  const prefix = `#/${version.at}/`;
  // Each definition, by the address that a `$ref` has for it.
  const definitions = new Map<string, JsonSchema>();
  // Where to find each validator that contains itself.
  const pointers = new Map<Validator, string>();
  // The validators being converted, from the outside in, and the way there.
  const inside: Validator[] = [];
  const path: PropertyKey[] = [];

  const convert = (validator: Validator, key?: PropertyKey): JsonSchema => {
    if (typeof key === 'symbol') {
      const at = [...path, key].map(String).join('.');
      throw new TypeError(`Expected key of '${at}' to be a string, as in JSON`);
    }
    if (inside.includes(validator) && !pointers.has(validator)) {
      const pointer =
        validator === root ? '#' : `${prefix}schema${pointers.size + 1}`;
      pointers.set(validator, pointer);
    }
    const pointer = pointers.get(validator);
    if (pointer !== undefined) return { $ref: pointer };

    if (key !== undefined) path.push(key);
    inside.push(validator);
    try {
      const { jsonSchema } = validator;
      const at = path.length > 0 ? ` of '${path.map(String).join('.')}'` : '';
      if (jsonSchema === undefined) {
        throw new TypeError(
          `Expected guard${at} to have a jsonSchema, but the one for a value to ${_expectationOf(validator)} has none`
        );
      }
      if (typeof jsonSchema !== 'function' && validator !== root) {
        const text = JSON.stringify(jsonSchema);
        // A `$ref` that starts from the top of this JSON Schema has to start from
        // where it ends up.
        if (text.includes('"$ref":"#') && jsonSchema['$id'] === undefined) {
          const id = `schema${pointers.size + 1}`;
          const own = prefix + id;
          pointers.set(validator, own);
          definitions.set(own, move(JSON.parse(text), id, own) as JsonSchema);
          return { $ref: own };
        }
      }

      let schema =
        typeof jsonSchema === 'function'
          ? simplify(jsonSchema(convert, target))
          : jsonSchema;
      if (validator === root) {
        const { $ref, ...rest } = schema;
        const definition = definitions.get(String($ref));
        // The input of a tool has to be an object, and libraries look for its
        // type at the top, without following a `$ref`. Beside one, anything but a
        // description is one more thing to satisfy.
        if (definition !== undefined) {
          schema = Object.keys(rest).every((name) => name === 'description')
            ? { ...definition, ...rest }
            : { type: definition['type'], ...schema };
        }
      }
      // Before 2019, whatever stands beside a `$ref` was ignored.
      if (target === 'draft-07' && Object.keys(schema).length > 1) {
        const { $ref, ...rest } = schema;
        if ($ref !== undefined) {
          const { allOf = [] } = rest as { allOf?: readonly JsonSchema[] };
          schema = { ...rest, allOf: [...allOf, { $ref }] };
        }
      }

      const own = pointers.get(validator);
      if (own === undefined || validator === root) return schema;
      definitions.set(own, schema);
      return { $ref: own };
    } finally {
      inside.pop();
      if (key !== undefined) path.pop();
    }
  };

  const converted = convert(root);
  const schema = {
    $schema: version.$schema,
    ...converted,
    ...(definitions.size > 0 && {
      [version.at]: {
        ...(converted[version.at] as object | undefined),
        ...Object.fromEntries(
          [...definitions].map(([at, each]) => [at.slice(prefix.length), each])
        ),
      },
    }),
  };
  // Some libraries write to what they get, so no part of it may belong to a
  // guard, or be in it twice.
  return JSON.parse(JSON.stringify(schema)) as Record<string, unknown>;
}
