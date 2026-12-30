// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.

import {
  _globals,
  _hostCheck,
  _slotCheck,
  _slotReader,
} from '@openinf/util-core';

/**
 * How many properties a value may show, counted every time a shared object is
 * reached, before describing it in full is no longer worth it. Far more than a
 * message can usefully hold, and still quick to count.
 */
export const DISPLAY_BUDGET = 100_000;

const { getOwnPropertyDescriptor, getPrototypeOf } = Object;
const { ownKeys } = Reflect;

const SharedBuffer = _globals['SharedArrayBuffer'];

// By internal slot, because a built-in of another realm, such as an iframe, is
// not an instance of this realm's classes.
const isMap = _slotCheck(Map, 'has', 'value', 'isMap');
const isSet = _slotCheck(Set, 'has', 'value', 'isSet');
const isBuffer = _slotCheck(ArrayBuffer, 'byteLength', 'get', 'isArrayBuffer');
const isSharedBuffer = _slotCheck(
  SharedBuffer,
  'byteLength',
  'get',
  'isSharedArrayBuffer'
);
const isDataView = _slotCheck(DataView, 'byteLength', 'get', 'isDataView');

const bufferLength = _slotReader<number>(ArrayBuffer.prototype, 'byteLength');
const sharedBufferLength = _slotReader<number>(
  SharedBuffer?.prototype,
  'byteLength'
);
const viewedBuffer = _slotReader<object>(DataView.prototype, 'buffer');
const mapSize = _slotReader<number>(Map.prototype, 'size');
const setSize = _slotReader<number>(Set.prototype, 'size');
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
const typedArrayLength = _slotReader<number>(
  getPrototypeOf(Uint8Array.prototype) as object,
  'length'
);

/**
 * How many bytes a description shows for a buffer, or for the buffer of a
 * `DataView`.
 * @param node The object about to be described.
 * @returns The number of bytes, or 0 for anything else.
 */
function shownBytes(node: object): number {
  if (isBuffer(node)) return bufferLength(node);
  if (isSharedBuffer(node)) return sharedBufferLength(node);
  return isDataView(node) ? shownBytes(viewedBuffer(node)) : 0;
}

/** What a built-in shows from its internal slots, besides its properties. */
interface Contents {
  /** How many bytes a description shows. */
  readonly bytes: number;
  /** How many entries or elements it holds. */
  readonly size: number;
  /** Reads the entries that may hold objects. */
  readonly entries?: () => unknown[];
}

/**
 * Reads what an object holds in its internal slots.
 * @param node The object about to be enumerated.
 * @returns What it holds, which is nothing for an object without such slots.
 */
function contentsOf(node: object): Contents {
  if (isMap(node)) {
    return {
      bytes: 0,
      size: 2 * mapSize(node),
      entries: () => [...mapEntries(node)].flat(),
    };
  }
  if (isSet(node)) {
    return {
      bytes: 0,
      size: setSize(node),
      entries: () => [...setValues(node)],
    };
  }
  if (ArrayBuffer.isView(node) && !isDataView(node)) {
    return { bytes: 0, size: typedArrayLength(node) };
  }
  return { bytes: shownBytes(node), size: 0 };
}

/**
 * Whether `util.inspect` shows a property that is not enumerable: any element
 * of an array, and what an error was caused by or holds.
 * @param node The object the property is on.
 * @param key Its name.
 * @returns `true` if it does.
 */
function isShownHidden(node: object, key: string | symbol): boolean {
  return Array.isArray(node)
    ? key !== 'length'
    : key === 'cause' || key === 'errors';
}

const hasHostChecks = _hostCheck('isMap') !== undefined;

/**
 * Whether an object may be one of the built-ins read here. Where the host has
 * no checks of its own, finding that an object lacks a slot takes several
 * exceptions, which is too slow for each of many objects. Only one with a name
 * that the prototype of each built-in gives it is then looked into, and
 * `_inspect` shows no entries of a built-in without that name.
 * @param node The object about to be enumerated.
 * @returns `false` if there are no slots worth looking for.
 */
function mayHaveSlots(node: object): boolean {
  return (
    hasHostChecks ||
    ArrayBuffer.isView(node) ||
    'size' in node ||
    'byteLength' in node
  );
}

/**
 * Whether describing `value` in full would show more than `budget` properties.
 * `JSON.stringify` and `util.inspect` each show a shared object again
 * wherever it is reached, so a small graph that reaches one object along many
 * paths describes as a string exponentially larger than itself. This counts
 * the way they show it, stopping as soon as the budget is spent, so the count
 * itself costs no more than the budget. A cycle is counted once, since both
 * stop at one. Getters are not run.
 * @private
 * @param value The value about to be described.
 * @param budget The most properties a full description may show.
 * @param runsGetters Whether the description would run getters, as `String`
 * and `JSON.stringify` do. A getter can answer with anything, so then an
 * enumerable one anywhere in the value puts it over the budget at once.
 * @returns `true` if the description would show more than `budget`.
 */
export function _exceedsDisplayBudget(
  value: unknown,
  budget: number = DISPLAY_BUDGET,
  runsGetters = false
): boolean {
  let remaining = budget;
  const ancestors = new Set<object>();
  // Looking into a built-in is slow without a host, and one object may be
  // reached along many paths.
  const looked = new Map<object, Contents>();

  // Returns false once the budget is spent, so the walk unwinds at once.
  const visit = (node: unknown): boolean => {
    if (
      (typeof node !== 'object' && typeof node !== 'function') ||
      node === null ||
      ancestors.has(node)
    ) {
      return true;
    }
    ancestors.add(node);
    try {
      const children: unknown[] = [];
      try {
        let contents = looked.get(node);
        if (contents === undefined && mayHaveSlots(node)) {
          contents = contentsOf(node);
          looked.set(node, contents);
        }
        if (contents !== undefined) {
          // A Map, Set, or typed array too wide for what is left is refused
          // before its entries are collected, so a large one costs nothing to
          // refuse. Bytes are not collected, so they are counted here.
          const { bytes, size, entries } = contents;
          if (Math.max(bytes, size) > remaining) return false;
          remaining -= bytes;
          for (const entry of entries?.() ?? []) children.push(entry);
        }
      } catch {
        // A proxy that refuses to be asked still has its properties counted.
      }
      try {
        for (const key of ownKeys(node)) {
          const descriptor = getOwnPropertyDescriptor(node, key);
          if (
            descriptor === undefined ||
            !(descriptor.enumerable === true || isShownHidden(node, key))
          ) {
            continue;
          }
          if ('value' in descriptor) children.push(descriptor.value);
          else if (runsGetters) return false;
        }
      } catch {
        // A node that refuses to be read (a revoked proxy) is counted with what
        // could be read of it, and the rest of the graph is still counted:
        // giving up on the whole value would describe it in full.
      }
      for (const child of children) {
        remaining -= 1;
        if (remaining < 0 || !visit(child)) return false;
      }
      return true;
    } finally {
      ancestors.delete(node);
    }
  };

  try {
    return !visit(value);
  } catch {
    // A proxy or an exotic object that refuses to be read is described by
    // whatever the caller falls back to, not counted here.
    return false;
  }
}
