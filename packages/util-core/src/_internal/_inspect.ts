// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.

import { _hostModule } from './_host-module';
import { _isError } from './_is-error';
import { _isRegExp } from './_is-reg-exp';
import { _globals, _slotCheck, _slotReader } from './_slot-check';
import { _typedArrayName } from './_typed-array-name';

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
const readTime = _slotReader<number>(Date.prototype, 'getTime', 'value');
const mapSize = _slotReader<number>(Map.prototype, 'size');
const mapEntries = _slotReader<Iterable<[unknown, unknown]>>(
  Map.prototype,
  'entries',
  'value'
);
const setSize = _slotReader<number>(Set.prototype, 'size');
const setValues = _slotReader<Iterable<unknown>>(
  Set.prototype,
  'values',
  'value'
);
const typedArrayLength = _slotReader<number>(
  Object.getPrototypeOf(Uint8Array.prototype) as object,
  'length'
);
const viewLength = _slotReader<number>(DataView.prototype, 'byteLength');
const viewOffset = _slotReader<number>(DataView.prototype, 'byteOffset');
const viewBuffer = _slotReader<ArrayBuffer>(DataView.prototype, 'buffer');
const boxes = (
  ['Number', 'String', 'Boolean', 'Symbol', 'BigInt'] as const
).map((name) => ({
  is: _slotCheck(globalThis[name], 'valueOf', 'value', `is${name}Object`),
  name,
  read: globalThis[name].prototype.valueOf,
}));
const buffers = [
  _slotCheck(ArrayBuffer, 'byteLength', 'get', 'isArrayBuffer'),
  _slotCheck(
    _globals['SharedArrayBuffer'],
    'byteLength',
    'get',
    'isSharedArrayBuffer'
  ),
];
const isBuffer = (value: unknown): value is ArrayBuffer =>
  buffers.some((is) => is(value));
const isDataView = _slotCheck(DataView, 'byteLength', 'get', 'isDataView') as (
  value: unknown
) => value is DataView;
const isRegExp = _isRegExp as (value: unknown) => value is RegExp;
const isError = _isError as (value: unknown) => value is Error;

/** How deep the fallback goes when it is not told, as `util.inspect` does. */
const DEFAULT_DEPTH = 2;
/** The most entries of one object the fallback shows when it is not told. */
const DEFAULT_MAX_ENTRIES = 100;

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

function isNoIndex(key: string | symbol): boolean {
  return typeof key === 'symbol' || !isIndex(key);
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
 * @param maxEntries The most entries to take.
 * @returns As many of its entries as are shown.
 */
function firstEntries<T>(collection: Iterable<T>, maxEntries: number): T[] {
  const entries: T[] = [];
  if (maxEntries <= 0) return entries;
  for (const entry of collection) {
    entries.push(entry);
    if (entries.length >= maxEntries) break;
  }
  return entries;
}

/**
 * Describes the elements of an array. Empty slots in a row are one entry, as
 * they are in `util.inspect`.
 * @param array The array.
 * @param indices The indices that hold an element, in order.
 * @param within Describes an element.
 * @param maxEntries The most entries to show.
 * @returns As many descriptions as are shown, and a mark if there are more.
 */
function describeElements(
  array: unknown[],
  indices: string[],
  within: (child: unknown) => string,
  maxEntries: number
): string[] {
  const entries: string[] = [];
  let next = 0;
  const skipTo = (index: number): void => {
    const empty = index - next;
    if (empty > 0 && entries.length < maxEntries) {
      entries.push(`<${empty} empty item${empty === 1 ? '' : 's'}>`);
      next = index;
    }
  };
  for (const index of indices) {
    skipTo(Number(index));
    if (entries.length >= maxEntries) break;
    entries.push(within(array[next]));
    next += 1;
  }
  skipTo(array.length);
  if (next < array.length) entries.push('...');
  return entries;
}

/**
 * Describes an error. Only V8 begins `stack` with the name and the message.
 * @param error The error.
 * @returns Its name and message, then where it was made if that is known.
 */
function describeError(error: Error): string {
  let text = '';
  try {
    text = String(error);
  } catch {
    // The stack still tells what it is.
  }
  const stack: unknown = error.stack;
  if (typeof stack !== 'string' || stack === '') {
    return text || '[object Error]';
  }
  const hasHeader = /^ +at /m.test(stack) && !/^ +at /.test(stack);
  return stack.startsWith(text) || hasHeader ? stack : `${text}\n${stack}`;
}

/**
 * Describes the bytes of a buffer, in the style of `util.inspect`.
 * @param buffer The buffer.
 * @param maxEntries The most bytes to show.
 * @returns The bytes in hexadecimal, and the length.
 */
function describeBytes(buffer: ArrayBuffer, maxEntries: number): string[] {
  let all: Uint8Array;
  try {
    all = new Uint8Array(buffer);
  } catch {
    // Nothing can view a buffer that was transferred to another thread.
    return ['(detached)', '[byteLength]: 0'];
  }
  const shown = all.subarray(0, maxEntries);
  const bytes = Array.from(shown, (byte) => byte.toString(16).padStart(2, '0'));
  if (all.length > shown.length) bytes.push('...');
  return [
    `[Uint8Contents]: <${bytes.join(' ')}>`,
    `[byteLength]: ${all.length}`,
  ];
}

/**
 * Whether an object can be described without looking for internal slots, which
 * takes an exception for each one it lacks. The tag of most built-ins comes
 * from a slot, unless a property named by `Symbol.toStringTag` hides it. The
 * others are known by the names their prototypes give them, as they are to
 * `@openinf/assert`, which limits how much is shown: it has not counted the
 * entries of one without those names.
 * @param value The object.
 * @param tag What `Object.prototype.toString` calls it.
 * @returns `true` if it can.
 */
function isUntagged(value: object, tag: string): boolean {
  if (tag !== 'Object' || ArrayBuffer.isView(value)) return false;
  try {
    return !(
      Symbol.toStringTag in value ||
      'size' in value ||
      'byteLength' in value
    );
  } catch {
    // A proxy that refuses to be asked.
    return false;
  }
}

function describe(
  value: unknown,
  depth: number,
  ancestors: object[],
  maxEntries: number
): string {
  if (typeof value === 'string') return describeString(value);
  if (typeof value === 'bigint') return `${value}n`;
  if (Object.is(value, -0)) return '-0';
  if (typeof value === 'function') return describeFunction(value);
  if (typeof value !== 'object' || value === null) return String(value);
  if (ancestors.includes(value)) return '[Circular *1]';

  const path = [...ancestors, value];
  const within = (child: unknown): string =>
    describe(child, depth - 1, path, maxEntries);
  const describeProperties = (keys: (string | symbol)[]): string[] => {
    const properties = keys.slice(0, maxEntries).map((key) => {
      const property = (value as Record<PropertyKey, unknown>)[key];
      return `${describeKey(key)}: ${within(property)}`;
    });
    if (keys.length > maxEntries) properties.push('...');
    return properties;
  };
  const withProperties = (text: string, characters = 0): string => {
    // The characters of a boxed string are properties of it as well.
    const keys = depth < 0 ? [] : enumerableKeys(value).slice(characters);
    return keys.length === 0
      ? text
      : `${text} { ${describeProperties(keys).join(', ')} }`;
  };

  const isArray = Array.isArray(value);
  const tag = apply(objectToString, value, []).slice(8, -1);
  const mayHaveSlots = !isArray && !isUntagged(value, tag);
  if (mayHaveSlots && isDate(value)) {
    const time = readTime(value);
    return withProperties(
      Number.isNaN(time) ? 'Invalid Date' : new Date(time).toISOString()
    );
  }
  if (mayHaveSlots && isRegExp(value)) return withProperties(String(value));
  if (mayHaveSlots && isError(value)) return describeError(value);

  const box = mayHaveSlots ? boxes.find(({ is }) => is(value)) : undefined;
  if (box !== undefined) {
    const held = apply(box.read, value, []);
    return withProperties(
      `[${box.name}: ${describe(held, depth, ancestors, maxEntries)}]`,
      typeof held === 'string' ? held.length : 0
    );
  }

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

  // An array's elements, and a collection's entries, come before the properties
  // it was given, as they do in `util.inspect`.
  let entries: string[] = [];
  let size = 0;
  const isTypedArray = _typedArrayName(value) !== undefined;
  const length = isTypedArray ? typedArrayLength(value) : 0;
  // The keys of a typed array include every index. Listing them takes seconds
  // for a big one, so one that is cut short is shown without its properties.
  let keys = length > maxEntries ? [] : enumerableKeys(value);
  if (isTypedArray) {
    const elements = value as Uint8Array;
    for (let index = 0; index < length && index < maxEntries; index += 1) {
      entries.push(within(elements[index]));
    }
    if (length > maxEntries) entries.push('...');
    keys = keys.filter(isNoIndex);
  } else if (mayHaveSlots && isBuffer(value)) {
    entries = describeBytes(value, maxEntries);
  } else if (mayHaveSlots && isDataView(value)) {
    entries = [
      `[byteLength]: ${viewLength(value)}`,
      `[byteOffset]: ${viewOffset(value)}`,
      `[buffer]: ${within(viewBuffer(value))}`,
    ];
  } else if (isArray) {
    const indices = Object.getOwnPropertyNames(value).filter(isIndex);
    entries = describeElements(value, indices, within, maxEntries);
    keys = keys.filter(isNoIndex);
  } else if (mayHaveSlots && isMap(value)) {
    entries = firstEntries(mapEntries(value), maxEntries).map(
      ([key, entry]) => `${within(key)} => ${within(entry)}`
    );
    size = mapSize(value);
  } else if (mayHaveSlots && isSet(value)) {
    entries = firstEntries(setValues(value), maxEntries).map(within);
    size = setSize(value);
  }
  if (size > entries.length) entries.push('...');
  // Safari takes no more than 65,536 arguments, so this is no `push`.
  entries = entries.concat(describeProperties(keys));

  const list = entries.join(', ');
  if (isArray || isTypedArray) {
    const prefix = isArray ? '' : `${name}(${length}) `;
    return entries.length === 0 ? `${prefix}[]` : `${prefix}[ ${list} ]`;
  }
  const body = entries.length === 0 ? '{}' : `{ ${list} }`;
  if (mayHaveSlots && (isMap(value) || isSet(value))) {
    return `${name}(${size}) ${body}`;
  }
  return name === 'Object' ? body : `${name} ${body}`;
}

/**
 * Describes a value for an error message: `util.inspect` where the host has
 * it, and a plainer description in the same style where it does not.
 * @private
 * @param value The value to describe.
 * @param options What `util.inspect` takes. The fallback heeds `depth` and
 * `maxArrayLength` only.
 * @returns The description.
 */
export function _inspect(value: unknown, options: InspectOptions = {}): string {
  try {
    if (hostInspect !== undefined) {
      try {
        return hostInspect(value, options);
      } catch {
        // The method by which a value describes itself can throw.
        return hostInspect(value, { ...options, customInspect: false });
      }
    }
    return describe(
      value,
      options.depth ?? DEFAULT_DEPTH,
      [],
      Math.max(0, options.maxArrayLength ?? DEFAULT_MAX_ENTRIES)
    );
  } catch {
    // A getter that throws, or a proxy that refuses to be read.
    return typeof value === 'function' ? '[Function]' : '[Object]';
  }
}
