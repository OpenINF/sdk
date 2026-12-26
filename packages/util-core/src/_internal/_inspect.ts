// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.

import { _hostModule } from './_host-module';
import { _isError } from './_is-error';
import { _isRegExp } from './_is-reg-exp';
import { _slotCheck } from './_slot-check';

// Declared here rather than taken from Node's types, which would then have to be
// installed to read this package's declarations.
interface InspectOptions {
  breakLength?: number;
  colors?: boolean;
  compact?: boolean;
  customInspect?: boolean;
  depth?: number;
  getters?: boolean;
  maxArrayLength?: number;
  maxStringLength?: number;
  showHidden?: boolean;
  showProxy?: boolean;
  sorted?: boolean;
}

const hostInspect = _hostModule<{
  inspect(value: unknown, options?: InspectOptions): string;
}>('node:util')?.['inspect'];

const { apply } = Reflect;
// oxlint-disable-next-line typescript/unbound-method -- invoked with captured Reflect.apply.
const objectToString = Object.prototype.toString;

// These also know a built-in of another realm, such as an iframe.
const isDate = _slotCheck(Date, 'getTime', 'value', 'isDate') as (
  value: unknown
) => value is Date;
const isMap = _slotCheck(Map, 'has', 'value', 'isMap') as (
  value: unknown
) => value is Map<unknown, unknown>;
const isSet = _slotCheck(Set, 'has', 'value', 'isSet') as (
  value: unknown
) => value is Set<unknown>;
const isRegExp = _isRegExp as (value: unknown) => value is RegExp;
const isError = _isError as (value: unknown) => value is Error;

/** How deep the fallback goes when it is not told, as `util.inspect` does. */
const DEFAULT_DEPTH = 2;
/** The most entries of one object the fallback shows. */
const MAX_ENTRIES = 100;

function describeString(value: string): string {
  // JSON escapes what would break a line; the quotes are what differ.
  const escaped = JSON.stringify(value).slice(1, -1).replaceAll('\\"', '"');
  if (!value.includes("'")) return `'${escaped}'`;
  if (!value.includes('"')) return `"${escaped}"`;
  return value.includes('`') || value.includes('${')
    ? `'${escaped.replaceAll("'", "\\'")}'`
    : `\`${escaped}\``;
}

function describeFunction(value: { name?: unknown }): string {
  const name = value.name;
  return typeof name === 'string' && name !== ''
    ? `[Function: ${name}]`
    : '[Function (anonymous)]';
}

function describeKey(key: string | symbol): string {
  if (typeof key === 'symbol') return String(key);
  return /^[A-Za-z_][\w]*$/.test(key) ? key : describeString(key);
}

function isIndex(key: string): boolean {
  // 2 ** 32 - 1 is the longest an array can be, so its last index is one less.
  return /^(?:0|[1-9]\d*)$/.test(key) && Number(key) < 2 ** 32 - 1;
}

function enumerableKeys(value: object): (string | symbol)[] {
  return [
    ...Object.keys(value),
    ...Object.getOwnPropertySymbols(value).filter((symbol) =>
      Object.prototype.propertyIsEnumerable.call(value, symbol)
    ),
  ];
}

/**
 * Takes the first entries of a collection, without reading the rest of it.
 * @param collection The collection.
 * @returns As many of its entries as are shown.
 */
function firstEntries<T>(collection: Iterable<T>): T[] {
  const entries: T[] = [];
  for (const entry of collection) {
    entries.push(entry);
    if (entries.length === MAX_ENTRIES) break;
  }
  return entries;
}

/**
 * Describes the elements of an array. Empty slots in a row are one entry, as
 * they are in `util.inspect`.
 * @param array The array.
 * @param indices The indices that hold an element, in order.
 * @param within Describes an element.
 * @returns As many descriptions as are shown, and a mark if there are more.
 */
function describeElements(
  array: unknown[],
  indices: string[],
  within: (child: unknown) => string
): string[] {
  const entries: string[] = [];
  let next = 0;
  const skipTo = (index: number): void => {
    const empty = index - next;
    if (empty > 0 && entries.length < MAX_ENTRIES) {
      entries.push(`<${empty} empty item${empty === 1 ? '' : 's'}>`);
      next = index;
    }
  };
  for (const index of indices) {
    skipTo(Number(index));
    if (entries.length === MAX_ENTRIES) break;
    entries.push(within(array[next]));
    next += 1;
  }
  skipTo(array.length);
  if (next < array.length) entries.push('...');
  return entries;
}

function describe(value: unknown, depth: number, ancestors: object[]): string {
  if (typeof value === 'string') return describeString(value);
  if (typeof value === 'bigint') return `${value}n`;
  if (Object.is(value, -0)) return '-0';
  if (typeof value === 'function') return describeFunction(value);
  if (typeof value !== 'object' || value === null) return String(value);
  if (ancestors.includes(value)) return '[Circular *1]';

  if (isDate(value)) {
    return Number.isNaN(value.getTime()) ? 'Invalid Date' : value.toISOString();
  }
  if (isRegExp(value)) return String(value);
  if (isError(value)) {
    const stack: unknown = value.stack;
    return typeof stack === 'string' ? stack : String(value);
  }

  const isArray = Array.isArray(value);
  const tag = apply(objectToString, value, []).slice(8, -1);
  // The class is what the prototype names. A property of the value itself that
  // is called `constructor` says nothing about it.
  const constructor = (
    Object.getPrototypeOf(value) as {
      constructor?: { name?: unknown };
    } | null
  )?.constructor?.name;
  const name =
    typeof constructor === 'string' && constructor !== '' ? constructor : tag;
  if (depth < 0) return `[${name}]`;

  const path = [...ancestors, value];
  const within = (child: unknown): string => describe(child, depth - 1, path);
  // An array's elements, and a collection's entries, come before the properties
  // it was given, as they do in `util.inspect`.
  let entries: string[] = [];
  let size = 0;
  let keys = enumerableKeys(value);
  if (isArray) {
    const indices = Object.getOwnPropertyNames(value).filter(isIndex);
    entries = describeElements(value, indices, within);
    keys = keys.filter((key) => typeof key === 'symbol' || !isIndex(key));
  } else if (isMap(value)) {
    entries = firstEntries(value).map(
      ([key, entry]) => `${within(key)} => ${within(entry)}`
    );
    size = value.size;
  } else if (isSet(value)) {
    entries = firstEntries(value).map(within);
    size = value.size;
  }
  if (size > entries.length) entries.push('...');
  for (const key of keys.slice(0, MAX_ENTRIES)) {
    const property = (value as Record<PropertyKey, unknown>)[key];
    entries.push(`${describeKey(key)}: ${within(property)}`);
  }
  if (keys.length > MAX_ENTRIES) entries.push('...');

  const list = entries.join(', ');
  if (isArray) return entries.length === 0 ? '[]' : `[ ${list} ]`;
  const body = entries.length === 0 ? '{}' : `{ ${list} }`;
  if (isMap(value) || isSet(value)) {
    return `${name}(${size}) ${body}`;
  }
  return name === 'Object' ? body : `${name} ${body}`;
}

/**
 * Describes a value for an error message: `util.inspect` where the host has
 * it, and a plainer description in the same style where it does not.
 * @private
 * @param value The value to describe.
 * @param options What `util.inspect` takes. The fallback heeds `depth` only.
 * @returns The description.
 */
export function _inspect(value: unknown, options: InspectOptions = {}): string {
  if (hostInspect !== undefined) return hostInspect(value, options);
  try {
    return describe(value, options.depth ?? DEFAULT_DEPTH, []);
  } catch {
    // A revoked proxy, or a getter that throws.
    return '[Object]';
  }
}
