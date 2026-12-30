// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.

import { _isPlainObject, _slotReader } from '@openinf/util-core';

import { _temporalContents } from './_temporal-contents';

const {
  defineProperty,
  getOwnPropertyDescriptor,
  getPrototypeOf,
  setPrototypeOf,
} = Object;

const mapEntries = _slotReader<Iterable<[unknown, unknown]>>(
  Map.prototype,
  'entries',
  'value'
);
const setValues = _slotReader<Iterable<unknown>>(
  Set.prototype,
  'values',
  'value'
);

// How many objects to look into. A message cannot usefully hold more.
const LIMIT = 1000;

/**
 * Makes an object that is shown under a name of its own, with the properties
 * it is given after that. It does not inherit from `Object`, so that a property
 * called `constructor` cannot pass for its class.
 * @param name The name.
 * @returns The object.
 */
function named(name: string): object {
  // oxlint-disable-next-line typescript/no-extraneous-class -- only its name counts.
  const Named = class {};
  defineProperty(Named, 'name', { value: name });
  setPrototypeOf(Named.prototype, null);
  return new Named();
}

/**
 * Whether an object has properties of its own that are shown.
 * @param value The object.
 * @returns `true` if it does, under a string or a symbol.
 */
function hasShownProperties(value: object): boolean {
  return Reflect.ownKeys(value).some(
    (key) => getOwnPropertyDescriptor(value, key)?.enumerable === true
  );
}

/** Copies a value with a stand-in for each Temporal object. */
class Copier {
  /** The descriptions of the Temporal objects that a symbol stands for. */
  public readonly shown = new Set<string>();
  /** Whether there was a Temporal object. */
  public found = false;
  readonly #copies = new Map<object, object>();
  readonly #mark: string;

  /**
   * Creates a copier.
   * @param mark What the description of each symbol begins with.
   */
  public constructor(mark: string) {
    this.#mark = mark;
  }

  /**
   * Gives a copy the own properties of what it was made from. A property that
   * is not enumerable is not shown, so its value is not looked into.
   * @param target The copy.
   * @param source What it was made from.
   * @returns The copy.
   */
  #withProperties(target: object, source: object): object {
    for (const key of Reflect.ownKeys(source)) {
      const descriptor = getOwnPropertyDescriptor(source, key);
      if (descriptor === undefined) continue;
      if (descriptor.enumerable === true && 'value' in descriptor) {
        descriptor.value = this.copy(descriptor.value);
      }
      defineProperty(target, key, descriptor);
    }
    return target;
  }

  /**
   * Copies a value. Only arrays, plain objects, maps and sets are looked into.
   * @param node The value.
   * @returns The copy, or the value where there is nothing to copy.
   */
  public copy(node: unknown): unknown {
    if (typeof node !== 'object' || node === null) return node;
    const known = this.#copies.get(node);
    if (known !== undefined) return known;
    if (this.#copies.size === LIMIT) return node;

    const contents = _temporalContents(node);
    if (contents !== undefined) {
      this.found = true;
      const description = `${contents[0]} <${contents[1]}>`;
      if (hasShownProperties(node)) {
        const target = named(description);
        this.#copies.set(node, target);
        return this.#withProperties(target, node);
      }
      this.shown.add(description);
      return Symbol(this.#mark + description);
    }

    const prototype = getPrototypeOf(node) as object | null;
    if (prototype === Map.prototype && node instanceof Map) {
      const map = new Map<unknown, unknown>();
      this.#copies.set(node, map);
      for (const [key, entry] of mapEntries(node)) {
        map.set(this.copy(key), this.copy(entry));
      }
      return this.#withProperties(map, node);
    }
    if (prototype === Set.prototype && node instanceof Set) {
      const set = new Set<unknown>();
      this.#copies.set(node, set);
      for (const entry of setValues(node)) set.add(this.copy(entry));
      return this.#withProperties(set, node);
    }
    if (prototype === Array.prototype || _isPlainObject(node)) {
      const target = Array.isArray(node)
        ? []
        : (Object.create(prototype) as object);
      this.#copies.set(node, target);
      return this.#withProperties(target, node);
    }
    return node;
  }
}

/**
 * Describes a value with its Temporal objects written out, as in
 * `Temporal.PlainDate <2026-12-31>`. `util.inspect` shows each as an empty
 * object, so a message would leave out the very part that differs.
 * @private
 * @param value The value to describe.
 * @param inspect Describes it.
 * @returns The description.
 */
export function _showTemporal(
  value: unknown,
  inspect: (value: unknown) => string
): string {
  let mark = '@openinf/assert:';
  try {
    let copier = new Copier(mark);
    let copy = copier.copy(value);
    if (copier.found) {
      // A string in the value could hold the mark, and is to stay as it is.
      const original = inspect(value);
      if (original.includes(mark)) {
        while (original.includes(mark)) mark += ':';
        copier = new Copier(mark);
        copy = copier.copy(value);
      }
      let text = inspect(copy);
      for (const description of copier.shown) {
        text = text.replaceAll(
          `Symbol(${mark}${description})`,
          () => description
        );
      }
      return text;
    }
  } catch {
    // A proxy that refuses to be read is described as it is.
  }
  return inspect(value);
}
