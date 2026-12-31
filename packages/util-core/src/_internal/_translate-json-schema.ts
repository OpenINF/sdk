// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.

import type { JsonSchema } from '../types';
import { _isDataKeyword, _namedSchemas, _pathOf } from './_json-value';

/**
 * Says the same in another version of JSON Schema. The versions differ in how
 * they describe an array by position, and in whether anything beside a `$ref`
 * counts.
 * @private
 * @param root The schema, made of the keywords that `fromJsonSchema` takes.
 * @param target The version of JSON Schema.
 * @returns A new schema, without the address and the version of its own.
 * @throws {TypeError} When a `$ref` leads through a part that has to move.
 */
export function _translateJsonSchema(
  root: JsonSchema,
  target: string
): JsonSchema {
  const isOld = target === 'draft-07';
  const refs: unknown[] = [];
  const moved: string[][] = [];

  const translate = (schema: unknown, path: readonly string[]): unknown => {
    if (Array.isArray(schema)) {
      return schema.map((each, index) =>
        translate(each, [...path, String(index)])
      );
    }
    if (typeof schema !== 'object' || schema === null) return schema;

    const { $ref, ...given } = schema as JsonSchema;
    const isListed = Array.isArray(given['items']);
    const names = new Map(
      isListed
        ? isOld
          ? []
          : [
              ['items', 'prefixItems'],
              ['additionalItems', 'items'],
            ]
        : [
            // It means nothing without a list in `items`.
            ['additionalItems', undefined],
            ...(isOld && given['prefixItems'] !== undefined
              ? [
                  ['prefixItems', 'items'] as const,
                  ['items', 'additionalItems'] as const,
                ]
              : []),
          ]
    );

    const translated: Record<string, unknown> = Object.fromEntries(
      Object.entries(given).flatMap(([keyword, value]) => {
        const at = [...path, keyword];
        const name = names.has(keyword) ? names.get(keyword) : keyword;
        if (name !== keyword) moved.push(at);
        if (name === undefined) return [];
        if (_isDataKeyword(keyword)) return [[name, value]];
        if (!_namedSchemas.has(keyword)) return [[name, translate(value, at)]];
        const parts = Object.entries(value as object).map(([key, each]) => [
          key,
          translate(each, [...at, key]),
        ]);
        return [[name, Object.fromEntries(parts)]];
      })
    );
    if ($ref === undefined) return translated;

    refs.push($ref);
    if (!isOld || Object.keys(translated).length === 0) {
      return { ...translated, $ref };
    }
    const allOf = (translated['allOf'] ?? []) as readonly unknown[];
    return { ...translated, allOf: [...allOf, { $ref }] };
  };

  const { $schema: _, $id: __, ...own } = root;
  const translated = translate(own, []) as JsonSchema;
  const lost = refs.find((ref) => {
    const path = _pathOf(ref) ?? [];
    return moved.some((from) => from.every((key, at) => key === path[at]));
  });
  if (lost !== undefined) {
    throw new TypeError(
      `Expected JSON Schema to have no $ref into the items of an array, to be given as ${target}, but got '${lost as string}'`
    );
  }
  return translated;
}
