// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire, isBuiltin } from 'node:module';
import { describe, it } from 'node:test';
import { createContext, runInContext } from 'node:vm';

type Guards = typeof import('../../src');

const context = createContext({});

function evaluate<T>(source: string): T {
  return runInContext(source, context) as T;
}

/**
 * Loads a module and what it imports into the context, which is a fresh realm
 * with no `process`, no `Buffer` and no module loader of the host's.
 * @param file The compiled module's path.
 * @param loaded The modules loaded so far.
 * @returns What the module exports.
 */
function load(
  file: string,
  loaded = new Map<string, Record<string, unknown>>()
): Record<string, unknown> {
  const known = loaded.get(file);
  if (known !== undefined) return known;
  const exports: Record<string, unknown> = {};
  loaded.set(file, exports);
  const { resolve } = createRequire(file);
  const run = evaluate<
    (exports: object, require: (id: string) => unknown) => void
  >(`(function (exports, require) {${readFileSync(file, 'utf8')}\n})`);
  run(exports, (id) => {
    assert.strictEqual(isBuiltin(id), false, `${file} imports ${id}`);
    return load(resolve(id), loaded);
  });
  return exports;
}

evaluate(
  'globalThis.WebAssembly = undefined;' +
    'globalThis.SharedArrayBuffer = undefined;' +
    'Error.isError = undefined;'
);
const guards = load(require.resolve('../../src')) as unknown as Guards;
const localError = evaluate<Error>('new Error()');
const replaced = [
  'Function.prototype.call',
  'Function.prototype.toString',
  'Reflect.apply',
  'Reflect.ownKeys',
  'Object.hasOwn',
  'Object.getOwnPropertyDescriptor',
  'Object.getPrototypeOf',
  'Object.isExtensible',
  'Number.isSafeInteger',
  'ArrayBuffer.isView',
  'Map.prototype.get',
  'Map.prototype.has',
  'Date.prototype.getTime',
  'RegExp.prototype.exec',
];
evaluate(
  replaced
    .map((name) => `${name} = function () { throw new Error('replaced'); };`)
    .join('')
);

function withTag<T extends object>(value: T, tag: string): T {
  return Object.defineProperty(value, Symbol.toStringTag, {
    configurable: true,
    value: tag,
  });
}

describe('guards where the host has no util.types', () => {
  it('accepts genuine built-ins, with the intrinsics replaced since', () => {
    assert.strictEqual(guards.isMap(new Map()), true);
    assert.strictEqual(guards.isSet(new Set()), true);
    assert.strictEqual(guards.isWeakMap(new WeakMap()), true);
    assert.strictEqual(guards.isDate(new Date()), true);
    assert.strictEqual(guards.isRegExp(/a/), true);
    assert.strictEqual(guards.isUint8Array(new Uint8Array()), true);
    assert.strictEqual(guards.isArrayBuffer(new ArrayBuffer(0)), true);
    assert.strictEqual(
      guards.isDataView(new DataView(new ArrayBuffer(0))),
      true
    );
    assert.strictEqual(guards.isNumberObject(Object(1)), true);
    assert.strictEqual(guards.isPromise(Promise.resolve()), true);
    assert.strictEqual(guards.isMapIterator(new Map().keys()), true);
    assert.strictEqual(
      guards.isAsyncFunction(async () => {}),
      true
    );
  });

  it('refuses forged tags and prototypes', () => {
    assert.strictEqual(guards.isRegExp(evaluate('RegExp.prototype')), false);
    for (const [guard, constructor] of [
      [guards.isMap, Map],
      [guards.isSet, Set],
      [guards.isWeakMap, WeakMap],
      [guards.isDate, Date],
      [guards.isRegExp, RegExp],
      [guards.isUint8Array, Uint8Array],
      [guards.isArrayBuffer, ArrayBuffer],
      [guards.isDataView, DataView],
      [guards.isNumberObject, Number],
    ] as const) {
      assert.strictEqual(guard(withTag({}, constructor.name)), false);
      assert.strictEqual(guard(Object.create(constructor.prototype)), false);
      assert.strictEqual(guard(1), false);
    }
  });

  it('says false for a built-in the host does not have', () => {
    for (const [guard, tag] of [
      [guards.isSharedArrayBuffer, 'SharedArrayBuffer'],
      [guards.isWebAssemblyCompiledModule, 'WebAssembly.Module'],
    ] as const) {
      assert.strictEqual(guard(withTag({}, tag)), false);
    }
  });

  it('detects only revoked proxies, and no external value', () => {
    const { proxy, revoke } = Proxy.revocable({}, {});
    assert.strictEqual(guards.isProxy(proxy), false);
    revoke();
    assert.strictEqual(guards.isProxy(proxy), true);
    assert.strictEqual(guards.isExternal({}), false);
  });

  it('classifies errors without Error.isError', () => {
    const { isNativeError } = guards;
    assert.strictEqual(isNativeError(localError), true);
    assert.strictEqual(isNativeError(new TypeError()), true);
    assert.strictEqual(
      isNativeError(evaluate('Object.create(Error.prototype)')),
      false
    );
    assert.strictEqual(isNativeError(new Proxy(localError, {})), false);
    assert.strictEqual(isNativeError(withTag({}, 'Error')), false);
    assert.strictEqual(isNativeError(withTag(new Error(), 'Error')), false);
    const { proxy, revoke } = Proxy.revocable({}, {});
    revoke();
    assert.strictEqual(isNativeError(proxy), false);
  });

  it('still treats carefully shaped opaque objects as best-effort matches', () => {
    const args = withTag({}, 'Arguments');
    Object.defineProperties(args, {
      [Symbol.iterator]: { value() {} },
      callee: { value() {} },
      length: { value: 0 },
    });

    const promise = withTag({ catch() {}, finally() {}, then() {} }, 'Promise');
    const generator = withTag(
      {
        [Symbol.iterator]() {
          return this;
        },
        next() {},
        return() {},
        throw() {},
      },
      'Generator'
    );
    const asyncGenerator = withTag(
      {
        [Symbol.asyncIterator]() {
          return this;
        },
        next() {},
        return() {},
        throw() {},
      },
      'AsyncGenerator'
    );
    const mapIterator = withTag(
      {
        [Symbol.iterator]() {
          return this;
        },
        next() {},
      },
      'Map Iterator'
    );
    const setIterator = withTag(
      {
        [Symbol.iterator]() {
          return this;
        },
        next() {},
      },
      'Set Iterator'
    );
    const namespace = Object.create(null) as Record<PropertyKey, unknown>;
    Object.defineProperties(namespace, {
      [Symbol.toStringTag]: { value: 'Module' },
      answer: { enumerable: true, value: 42, writable: true },
    });
    Object.preventExtensions(namespace);
    const bunPrototype = Object.create(null) as Record<PropertyKey, unknown>;
    Object.defineProperty(bunPrototype, '__esModule', {
      configurable: false,
      enumerable: false,
      get() {
        return true;
      },
      set() {},
    });
    const bunNamespace = Object.create(bunPrototype) as Record<
      PropertyKey,
      unknown
    >;
    Object.defineProperties(bunNamespace, {
      [Symbol.toStringTag]: { value: 'Module' },
      answer: { enumerable: true, value: 42, writable: true },
    });
    Object.preventExtensions(bunNamespace);

    assert.strictEqual(guards.isArgumentsObject(args), true);
    assert.strictEqual(guards.isPromise(promise), true);
    assert.strictEqual(guards.isGeneratorObject(generator), true);
    assert.strictEqual(guards.isAsyncGenerator(asyncGenerator), true);
    assert.strictEqual(guards.isMapIterator(mapIterator), true);
    assert.strictEqual(guards.isSetIterator(setIterator), true);
    assert.strictEqual(guards.isModuleNamespaceObject(namespace), true);
    assert.strictEqual(guards.isModuleNamespaceObject(bunNamespace), true);
  });
});
