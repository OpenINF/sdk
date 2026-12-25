// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.

import {
  _globals,
  _isError,
  _isRegExp,
  _slotCheck,
  _typedArrayName,
} from '@openinf/util-core';

import { _temporalContents } from '../_internal/_temporal-contents';

const { getOwnPropertyDescriptor, getOwnPropertySymbols, getPrototypeOf } =
  Object;
const { apply } = Reflect;
const objectPrototype = Object.prototype;
// oxlint-disable-next-line typescript/unbound-method -- invoked with captured Reflect.apply.
const propertyIsEnumerable = Object.prototype.propertyIsEnumerable;

/**
 * Captures a method or getter that reads what a built-in object holds, so that
 * one overridden on the value is never asked instead.
 * @param prototype The built-in prototype it is defined on.
 * @param key Its name.
 * @param kind Whether it is a method or a getter.
 * @returns A function that calls it on an object.
 */
function reader<R>(
  prototype: object,
  key: string,
  kind: 'value' | 'get' = 'get'
): (target: object, ...args: unknown[]) => R {
  const method = getOwnPropertyDescriptor(prototype, key)?.[kind] as (
    this: unknown,
    ...args: unknown[]
  ) => R;
  return (target, ...args) => apply(method, target, args);
}

type AnyMap = Map<unknown, unknown>;
type Entries = IterableIterator<[unknown, unknown]>;
const mapSize = reader<number>(Map.prototype, 'size');
const mapEntries = reader<Entries>(Map.prototype, 'entries', 'value');
const mapHas = reader<boolean>(Map.prototype, 'has', 'value');
const mapGet = reader<unknown>(Map.prototype, 'get', 'value');
const setSize = reader<number>(Set.prototype, 'size');
const setValues = reader<IterableIterator<unknown>>(
  Set.prototype,
  'values',
  'value'
);
const setHas = reader<boolean>(Set.prototype, 'has', 'value');
const typedArrayLength = reader<number>(
  getPrototypeOf(Uint8Array.prototype) as object,
  'length'
);
const typedArrayKeys = reader<unknown>(
  getPrototypeOf(Uint8Array.prototype) as object,
  'keys',
  'value'
);
const viewBuffer = reader<ArrayBuffer>(DataView.prototype, 'buffer');
const viewOffset = reader<number>(DataView.prototype, 'byteOffset');
const viewLength = reader<number>(DataView.prototype, 'byteLength');
// `toString` and the `flags` getter both read the properties of the value, so
// each flag is asked for by itself. A host may not have the newer ones.
const regExpParts = [
  'source',
  'hasIndices',
  'global',
  'ignoreCase',
  'multiline',
  'dotAll',
  'unicode',
  'unicodeSets',
  'sticky',
]
  .filter((key) => Object.hasOwn(RegExp.prototype, key))
  .map((key) => reader<unknown>(RegExp.prototype, key));

// The built-ins that one primitive stands for, each with the method that reads
// it. The methods are captured, so one overridden on the value is not called.
const valued = (
  ['Date', 'Number', 'String', 'Boolean', 'Symbol', 'BigInt'] as const
).map((name) => ({
  is: _slotCheck(
    globalThis[name],
    'valueOf',
    'value',
    name === 'Date' ? 'isDate' : `is${name}Object`
  ),
  read: reader<unknown>(globalThis[name].prototype, 'valueOf', 'value'),
}));
const isMap = _slotCheck(Map, 'has', 'value', 'isMap');
const isSet = _slotCheck(Set, 'has', 'value', 'isSet');
const isBuffer = [
  _slotCheck(ArrayBuffer, 'byteLength', 'get', 'isArrayBuffer'),
  _slotCheck(
    _globals['SharedArrayBuffer'],
    'byteLength',
    'get',
    'isSharedArrayBuffer'
  ),
];
// oxlint-disable-next-line typescript/unbound-method -- it does not read `this`.
const { isView } = ArrayBuffer;

// Everything compared by what it holds rather than by its properties alone.
const contentTests = [
  isMap,
  isSet,
  ...valued.map(({ is }) => is),
  _isRegExp,
  _isError,
  isView,
  ...isBuffer,
];

function holdsContents(value: object): boolean {
  return contentTests.some((is) => is(value));
}

function sameValueZero(a: unknown, b: unknown): boolean {
  return a === b || (a !== a && b !== b);
}

function isObject(value: unknown): value is object {
  return typeof value === 'object' && value !== null;
}

function isPlainObject(value: object): boolean {
  const prototype = getPrototypeOf(value) as object | null;
  return (
    prototype === objectPrototype ||
    prototype === null ||
    getPrototypeOf(prototype) === null
  );
}

function enumerableOwnSymbols(value: object): symbol[] {
  return getOwnPropertySymbols(value).filter((symbol) =>
    apply(propertyIsEnumerable, value, [symbol])
  );
}

/**
 * Whether an array's enumerable properties are its elements, all of them, and
 * nothing else. Indices come first among the keys, in order, so as many keys as
 * elements with the last index at the end leaves no room for a hole.
 * @param array The array.
 * @param keys Its keys.
 * @returns `true` if they are.
 */
function isDense(array: unknown[], keys: string[]): boolean {
  const { length } = array;
  return keys.length === length && keys[length - 1] === String(length - 1);
}

/**
 * Whether a typed array still has the buffer it views. One whose buffer was
 * transferred has the length 0, as an empty one does, but refuses its methods.
 * @param array The typed array.
 * @returns `true` if its elements can be read.
 */
function isReadable(array: object): boolean {
  try {
    typedArrayKeys(array);
    return true;
  } catch {
    return false;
  }
}

function sameElements(a: object, b: object): boolean {
  const length = typedArrayLength(a);
  if (length !== typedArrayLength(b)) return false;
  if (length === 0) return isReadable(a) && isReadable(b);
  // No property of a typed array can stand in front of its elements.
  const aElements = a as ArrayLike<unknown>;
  const bElements = b as ArrayLike<unknown>;
  for (let index = 0; index < length; index += 1) {
    if (!sameValueZero(aElements[index], bElements[index])) return false;
  }
  return true;
}

function viewedBytes(view: DataView): Uint8Array {
  return new Uint8Array(viewBuffer(view), viewOffset(view), viewLength(view));
}

function bufferBytes(buffer: object): Uint8Array {
  return new Uint8Array(buffer as ArrayBuffer);
}

/**
 * Compares the bytes that two objects hold.
 * @param a One object.
 * @param b The other.
 * @param bytesOf Reads the bytes of either.
 * @returns `true` if they are the same. A buffer that was transferred has none
 * left to read, so it equals no other.
 */
function sameBytes<T extends object>(
  a: T,
  b: T,
  bytesOf: (value: T) => Uint8Array
): boolean {
  try {
    return sameElements(bytesOf(a), bytesOf(b));
  } catch {
    return false;
  }
}

/**
 * One comparison of two graphs of objects. It keeps the pairs already compared,
 * or being compared further up, and takes one it meets again as equal: if it is
 * not, the comparison that met it first says so. That ends a cycle, and compares
 * an object reached along many paths once.
 */
class Comparison {
  // How many more pairs to compare before recording any. Most graphs are small
  // and hold no cycle, and recording costs more than comparing does. Starting
  // late changes no answer: a cycle goes around until its pairs are recorded,
  // and an object can only be reached along so many paths before that.
  #untracked = 64;
  // An object nearly always meets one partner, so that one is kept as it is, and
  // only further ones get a set.
  #partner: Map<object, object> | undefined;
  #others: Map<object, Set<object>> | undefined;
  readonly #added: object[] = [];

  /**
   * Records a pair of objects as compared.
   * @param a One object.
   * @param b The other.
   * @returns `true` if the pair was there already.
   */
  #met(a: object, b: object): boolean {
    if (this.#untracked > 0) {
      this.#untracked -= 1;
      return false;
    }
    this.#partner ??= new Map();
    const partner = this.#partner.get(a);
    if (partner === b) return true;
    if (partner === undefined) {
      this.#partner.set(a, b);
    } else {
      this.#others ??= new Map();
      let others = this.#others.get(a);
      if (others === undefined) {
        others = new Set();
        this.#others.set(a, others);
      } else if (others.has(b)) {
        return true;
      }
      others.add(b);
    }
    this.#added.push(a, b);
    return false;
  }

  /**
   * Runs a comparison that may fail, and forgets the pairs it met if it does.
   * @param compare The comparison.
   * @returns What `compare` returned.
   */
  #attempt(compare: () => boolean): boolean {
    const mark = this.#added.length;
    if (compare()) return true;
    while (this.#added.length > mark) {
      const b = this.#added.pop()!;
      const a = this.#added.pop()!;
      if (this.#partner?.get(a) === b) this.#partner.delete(a);
      else this.#others?.get(a)?.delete(b);
    }
    return false;
  }

  /**
   * Compares the enumerable own properties of two objects.
   * @param a One object.
   * @param b The other.
   * @param elements How many elements both have that were compared already.
   * Their indices are the first keys of an object.
   * @returns `true` if both have the same properties with equal values.
   */
  #sameProperties(a: object, b: object, elements = 0): boolean {
    const aKeys = Object.keys(a);
    const bKeys = Object.keys(b);
    if (aKeys.length !== bKeys.length) return false;
    if (
      Array.isArray(a) &&
      Array.isArray(b) &&
      isDense(a, aKeys) &&
      isDense(b, bKeys)
    ) {
      for (let index = 0; index < a.length; index += 1) {
        if (!this.equal(a[index], b[index])) return false;
      }
    } else if (!this.#sameValues(a, b, aKeys, bKeys, elements)) {
      return false;
    }
    if (
      getOwnPropertySymbols(a).length === 0 &&
      getOwnPropertySymbols(b).length === 0
    ) {
      return true;
    }
    const aSymbols = enumerableOwnSymbols(a);
    const bSymbols = enumerableOwnSymbols(b);
    return (
      aSymbols.length === bSymbols.length &&
      this.#sameValues(a, b, aSymbols, bSymbols, 0)
    );
  }

  /**
   * Compares the values two objects have under as many keys each.
   * @param a One object.
   * @param b The other.
   * @param aKeys The keys of the first.
   * @param bKeys The keys of the second.
   * @param start The first key to compare.
   * @returns `true` if the keys are the same, in any order, with equal values.
   */
  #sameValues<K extends PropertyKey>(
    a: object,
    b: object,
    aKeys: K[],
    bKeys: K[],
    start: number
  ): boolean {
    for (let index = start; index < aKeys.length; index += 1) {
      const key = aKeys[index] as keyof object;
      if (
        // Two objects made alike have their keys in one order.
        (key !== bKeys[index] && !apply(propertyIsEnumerable, b, [key])) ||
        !this.equal(a[key], b[key])
      ) {
        return false;
      }
    }
    return true;
  }

  /**
   * Matches each entry of one collection with an equal one of the other, in any
   * order. Equality is transitive, so whichever equal entry is taken first, the
   * rest still match if they can.
   * @param a The entries of one collection.
   * @param b The entries of the other, as many of them.
   * @param same Whether two entries are equal.
   * @returns `true` if every entry has a match of its own.
   */
  #matchUp<T>(a: T[], b: T[], same: (a: T, b: T) => boolean): boolean {
    const left = new Set(b);
    return a.every((entry) => {
      for (const candidate of left) {
        if (this.#attempt(() => same(entry, candidate))) {
          left.delete(candidate);
          return true;
        }
      }
      return false;
    });
  }

  #sameSet(a: Set<unknown>, b: Set<unknown>): boolean {
    if (setSize(a) !== setSize(b)) return false;
    const objects: unknown[] = [];
    for (const value of setValues(a)) {
      if (isObject(value)) objects.push(value);
      else if (!setHas(b, value)) return false;
    }
    return (
      objects.length === 0 ||
      this.#matchUp(objects, [...setValues(b)].filter(isObject), (x, y) =>
        this.equal(x, y)
      )
    );
  }

  #sameMap(a: AnyMap, b: AnyMap): boolean {
    if (mapSize(a) !== mapSize(b)) return false;
    const objects: [unknown, unknown][] = [];
    for (const entry of mapEntries(a)) {
      const [key, value] = entry;
      if (isObject(key)) objects.push(entry);
      else if (!mapHas(b, key) || !this.equal(value, mapGet(b, key)))
        return false;
    }
    return (
      objects.length === 0 ||
      this.#matchUp(
        objects,
        [...mapEntries(b)].filter(([key]) => isObject(key)),
        ([aKey, aValue], [bKey, bValue]) =>
          this.equal(aKey, bKey) && this.equal(aValue, bValue)
      )
    );
  }

  #sameError(a: Error, b: Error): boolean {
    // An error's own message, cause and errors are not enumerable.
    return (
      a.name === b.name &&
      a.message === b.message &&
      Object.hasOwn(a, 'cause') === Object.hasOwn(b, 'cause') &&
      this.equal(a.cause, b.cause) &&
      this.equal(
        (a as Partial<AggregateError>).errors,
        (b as Partial<AggregateError>).errors
      )
    );
  }

  /**
   * Whether what two objects hold besides their properties is the same. For
   * anything whose contents cannot be read from here, it is not.
   * @param a One object, neither an array nor a plain object.
   * @param b The other, likewise.
   * @returns `true` if only their properties are left to compare.
   */
  #sameContents(a: object, b: object): boolean {
    if (isMap(a)) {
      return isMap(b) && this.#sameMap(a as AnyMap, b as AnyMap);
    }
    if (isSet(a)) {
      return isSet(b) && this.#sameSet(a as Set<unknown>, b as Set<unknown>);
    }
    for (const { is, read } of valued) {
      if (is(a)) {
        return is(b) && sameValueZero(read(a), read(b));
      }
    }
    if (_isRegExp(a)) {
      return _isRegExp(b) && regExpParts.every((read) => read(a) === read(b));
    }
    if (_isError(a))
      return _isError(b) && this.#sameError(a as Error, b as Error);
    if (isView(a)) {
      // Typed arrays never get here, so both are data views.
      return isView(b) && sameBytes(a as DataView, b as DataView, viewedBytes);
    }
    for (const is of isBuffer) {
      if (is(a)) {
        return is(b) && sameBytes(a, b, bufferBytes);
      }
    }
    if (Symbol.toStringTag in a && Symbol.toStringTag in b) {
      const aContents = _temporalContents(a);
      const bContents = aContents && _temporalContents(b);
      // Any other built-in or host object with a tag, such as a Promise, a
      // WeakMap or a URL, keeps its contents out of reach.
      return (
        aContents !== undefined &&
        bContents !== undefined &&
        aContents.every((part, index) => part === bContents[index])
      );
    }
    // What is left is an instance of some class. An object only made to inherit
    // from a built-in is none itself, so it does not equal a real one.
    return (
      getPrototypeOf(a) === getPrototypeOf(b) &&
      !(Symbol.toStringTag in a) &&
      !(Symbol.toStringTag in b) &&
      !holdsContents(b)
    );
  }

  /**
   * Compares two values, whatever they are.
   * @param a One value.
   * @param b The other.
   * @returns `true` if they are deeply equal.
   */
  public equal(a: unknown, b: unknown): boolean {
    if (sameValueZero(a, b)) return true;
    if (!isObject(a) || !isObject(b)) return false;

    const aIsArray = Array.isArray(a);
    if (aIsArray !== Array.isArray(b)) return false;

    if (isView(a) || isView(b)) {
      const typedArray = _typedArrayName(a);
      if (typedArray !== _typedArrayName(b)) return false;
      if (typedArray !== undefined) {
        return (
          this.#met(a, b) ||
          (sameElements(a, b) &&
            this.#sameProperties(a, b, typedArrayLength(a)))
        );
      }
    }

    // `length` is not enumerable, and a hole is not a key, so two arrays of
    // different lengths can present the same key set: `new Array(1)` and
    // `new Array(2)` both enumerate nothing. Length is the only thing that
    // tells them apart.
    if (aIsArray && a.length !== (b as unknown[]).length) return false;

    if (this.#met(a, b)) return true;

    if (!aIsArray) {
      const aIsPlain = isPlainObject(a);
      if (aIsPlain !== isPlainObject(b)) return false;
      if (!aIsPlain && !this.#sameContents(a, b)) return false;
    }
    return this.#sameProperties(a, b);
  }
}

/**
 * Tests if two values are deeply, structurally equal: primitives are compared
 * with
 * [`SameValueZero`](https://mdn.io/Equality_comparisons_and_sameness#same-value-zero_equality),
 * and arrays/plain objects are compared recursively, own-property by
 * own-property. Inherited and non-enumerable members are not compared.
 *
 * Built-in objects are compared by what they hold: a `Date` by its time, a
 * `RegExp` by its source and flags, an `Error` by its name, message and cause,
 * a boxed primitive by its value, a buffer or a view of one by its contents,
 * and a `Map` or a `Set` by its entries, in any order. A
 * [`Temporal`](https://mdn.io/Global_Objects/Temporal) object, a polyfill's
 * included, is compared by its type and its ISO string, so an hour does not
 * equal sixty minutes. Two instances of a class are equal when their properties
 * are, which leaves out private fields. A function equals only itself, and so
 * does an object that keeps its contents out of reach, such as a `Promise`, a
 * `WeakMap` or a `URL`.
 *
 * What is compared is contents, not identity, so an object that holds one
 * array twice equals an object that holds two copies of it.
 * @since 3.0.0
 * @category Testing and Comparison Operations
 * @param a One value.
 * @param b The other.
 * @returns `true` if they are deeply equal; else, `false`.
 * @example
 * ```ts
 * import { isDeepEqual } from '@openinf/assert';
 *
 * isDeepEqual({ a: [1, 2] }, { a: [1, 2] }); // ↪ true
 *
 * isDeepEqual({ a: [1, 2] }, { a: [1, 3] }); // ↪ false
 *
 * isDeepEqual(new Set([{ id: 1 }]), new Set([{ id: 1 }])); // ↪ true
 * ```
 */
export function isDeepEqual(a: unknown, b: unknown): boolean {
  return new Comparison().equal(a, b);
}
