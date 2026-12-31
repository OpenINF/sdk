// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.

/** An object as JSON knows it, which an array is not. */
export type _JsonObject = Record<string, unknown>;

// The keywords whose value is data, not a schema.
const literals = new Set(['const', 'default', 'enum', 'examples']);

/**
 * Whether the value of a keyword is data, not a schema.
 * @private
 * @param keyword The keyword.
 * @returns Whether it is data.
 */
export function _isDataKeyword(keyword: string): boolean {
  return literals.has(keyword) || keyword.startsWith('x-');
}

/** The keywords whose value is a schema for each name. */
export const _namedSchemas: ReadonlySet<string> = new Set([
  '$defs',
  'definitions',
  'dependentSchemas',
  'patternProperties',
  'properties',
]);

/**
 * Whether a value is what JSON calls an object.
 * @private
 * @param value The value.
 * @returns Whether it is an object, and not an array.
 */
export function _isJsonObject(value: unknown): value is _JsonObject {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/**
 * The value that an object itself has for a key.
 * @private
 * @param value The object.
 * @param key The key.
 * @returns The value, or `undefined` if it has none or inherits it.
 */
export function _ownValue(value: _JsonObject, key: string): unknown {
  return Object.hasOwn(value, key) ? value[key] : undefined;
}

/**
 * The keys that an object still has in JSON, which has no `undefined`.
 * @private
 * @param value The object.
 * @returns The keys.
 */
export function _keysOf(value: _JsonObject): string[] {
  return Object.keys(value).filter((key) => value[key] !== undefined);
}

/**
 * The items of an array, whatever the array says about itself, since it can have
 * a `map` or an iterator of its own.
 * @private
 * @param list The array.
 * @returns A new array, where a hole is `undefined`.
 */
export function _itemsOf(list: readonly unknown[]): unknown[] {
  return Array.from({ length: list.length }, (_, index) => list[index]);
}

/**
 * Whether a value is the same in JSON as another one.
 * @private
 * @param value The value, which may contain itself.
 * @param wanted The other one, which has to come from JSON.
 * @returns Whether they are the same.
 */
export function _isSameJson(value: unknown, wanted: unknown): boolean {
  if (Array.isArray(wanted)) {
    return (
      Array.isArray(value) &&
      value.length === wanted.length &&
      wanted.every((each, index) => _isSameJson(value[index], each))
    );
  }
  if (!_isJsonObject(wanted)) return value === wanted;
  return (
    _isJsonObject(value) &&
    _keysOf(value).length === Object.keys(wanted).length &&
    Object.entries(wanted).every(([key, each]) =>
      _isSameJson(_ownValue(value, key), each)
    )
  );
}

/**
 * A text that two values share only if they are the same in JSON, so that a list
 * can be searched for them without comparing each with all the others.
 * @private
 * @param value The value.
 * @param around The values it is in, from the outside in.
 * @returns The text.
 */
export function _jsonText(
  value: unknown,
  around: readonly unknown[] = []
): string {
  if (typeof value === 'string') return JSON.stringify(value);
  // JSON holds no functions, and one can have any `toString`.
  if (typeof value === 'function') return 'function';
  if (typeof value !== 'object' || value === null) {
    return `${typeof value} ${String(value)}`;
  }
  if (around.includes(value)) return 'itself';
  const inside = [...around, value];
  if (Array.isArray(value)) {
    const items = _itemsOf(value).map((each) => _jsonText(each, inside));
    return `[${items.join()}]`;
  }
  const object = value as _JsonObject;
  const entries = _keysOf(object)
    .sort()
    .map((key) => `${JSON.stringify(key)}:${_jsonText(object[key], inside)}`);
  return `{${entries.join()}}`;
}

/**
 * The keys that a `$ref` leads through, from the root of the schema it is in.
 * @private
 * @param ref The `$ref`.
 * @returns The keys, or `undefined` if it does not point into the same schema.
 */
export function _pathOf(ref: unknown): string[] | undefined {
  if (typeof ref !== 'string' || !ref.startsWith('#')) return undefined;
  let pointer: string;
  try {
    // Before it is split, since an encoded slash separates keys like any other.
    pointer = decodeURIComponent(ref.slice(1));
  } catch {
    return undefined;
  }
  const [before, ...keys] = pointer.split('/');
  return before === ''
    ? keys.map((key) => key.replaceAll('~1', '/').replaceAll('~0', '~'))
    : undefined;
}
