// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';
import { inspect as inspectHost } from 'node:util';
import { createContext, runInContext, runInNewContext } from 'node:vm';

import { _inspect } from '../../src/_internal/_inspect';

type Inspect = (
  value: unknown,
  options?: { depth?: number; maxArrayLength?: number }
) => string;

/** Loads `_inspect` in a realm that has no `process`, as a browser does. */
function loadWithoutHost(): { inspect: Inspect; run(code: string): unknown } {
  const context = createContext({});
  const load = (name: string): Record<string, unknown> => {
    const file = require.resolve(`../../src/_internal/${name.slice(2)}`);
    const exports: Record<string, unknown> = {};
    const evaluate = runInContext(
      `(function(exports, require) {\n${readFileSync(file, 'utf8')}\n})`,
      context
    ) as (exports: Record<string, unknown>, require: typeof load) => void;
    evaluate(exports, load);
    return exports;
  };
  return {
    inspect: load('./_inspect')['_inspect'] as Inspect,
    run: (code) => runInContext(code, context),
  };
}

describe('_inspect without a host', () => {
  const { inspect, run } = loadWithoutHost();

  it('describes values in the style of util.inspect', () => {
    const cases: [string, string][] = [
      [`'it'`, `'it'`],
      [`"it's"`, `"it's"`],
      [`'say "hi"'`, `'say "hi"'`],
      ['-0', '-0'],
      ['4n', '4n'],
      ['undefined', 'undefined'],
      ['Symbol("s")', 'Symbol(s)'],
      ['(function named() {})', '[Function: named]'],
      ['() => {}', '[Function (anonymous)]'],
      ['[]', '[]'],
      ['({})', '{}'],
      ['[1, "a"]', `[ 1, 'a' ]`],
      ['Array(1)', '[ <1 empty item> ]'],
      ['[1, , , 2, ,]', '[ 1, <2 empty items>, 2, <1 empty item> ]'],
      ['({ a: 1, "b-c": [true] })', `{ a: 1, 'b-c': [ true ] }`],
      ['({ a: 1, [Symbol.for("id")]: 2 })', '{ a: 1, Symbol(id): 2 }'],
      [
        'Object.assign([1], { note: 2, [Symbol.for("id")]: 3 })',
        '[ 1, note: 2, Symbol(id): 3 ]',
      ],
      [
        'Object.assign(new Map([[1, 2]]), { [Symbol.for("id")]: 3 })',
        'Map(1) { 1 => 2, Symbol(id): 3 }',
      ],
      [
        'Object.assign(new Set([1]), { [Symbol.for("id")]: 3 })',
        'Set(1) { 1, Symbol(id): 3 }',
      ],
      ['new Map([["a", 1]])', `Map(1) { 'a' => 1 }`],
      ['new Set([1])', 'Set(1) { 1 }'],
      ['new Date(0)', '1970-01-01T00:00:00.000Z'],
      ['new Date(NaN)', 'Invalid Date'],
      ['/a/g', '/a/g'],
      ['new (class Point { x = 1 })()', 'Point { x: 1 }'],
      [
        'Object.assign(new (class Point {})(), { constructor: Object })',
        'Point { constructor: [Function: Object] }',
      ],
      ['({ a: { b: { c: { d: 1 } } } })', '{ a: { b: { c: [Object] } } }'],
    ];
    for (const [code, expected] of cases) {
      assert.strictEqual(inspect(run(code)), expected, code);
    }
  });

  it('shows as much of a sparse array as util.inspect does', () => {
    for (const code of [
      'Array(1000)',
      'const s = Array(1000); s[5] = 1; s[999] = 2; s',
      'Array.from({ length: 100 }, (_, i) => i)',
    ]) {
      const host = inspectHost(runInNewContext(code), {
        breakLength: Infinity,
        compact: true,
      });
      assert.strictEqual(inspect(run(`{ ${code} }`)), host, code);
    }
    const dense = 'Array.from({ length: 101 }, (_, i) => i)';
    assert.match(inspect(run(dense)), /^\[ 0, .* 99, \.\.\. \]$/);
    const gaps = 'const g = []; for (let i = 1; i < 400; i += 2) g[i] = i; g';
    const shown = inspect(run(`{ ${gaps} }`));
    assert.match(shown, /^\[ <1 empty item>, 1, .* 99, \.\.\. \]$/);
    const late = 'const l = Array.from({ length: 99 }, () => 0); l[100] = 1; l';
    assert.match(
      inspect(run(`{ ${late} }`)),
      /^\[ (?:0, ){99}<1 empty item>, \.\.\. \]$/
    );
  });

  it('shows as many elements as it is told to', () => {
    const all = { maxArrayLength: Infinity };
    for (const code of [
      'Array.from({ length: 101 }, (_, i) => i)',
      'new Set(Array.from({ length: 101 }, (_, i) => i))',
    ]) {
      assert.match(inspect(run(code), all), / 99, 100 [\]}]$/, code);
    }
  });

  it('shows no entries when it is told to show none', () => {
    const cases: [string, string][] = [
      ['new Map([[1, 2], [3, 4]])', 'Map(2) { ... }'],
      ['new Set([1, 2])', 'Set(2) { ... }'],
      ['new Set()', 'Set(0) {}'],
      ['[1, 2]', '[ ... ]'],
      ['new Uint8Array(2)', 'Uint8Array(2) [ ... ]'],
    ];
    for (const [code, expected] of cases) {
      for (const maxArrayLength of [0, -1]) {
        assert.strictEqual(inspect(run(code), { maxArrayLength }), expected);
      }
    }
  });

  it('describes a boxed primitive', () => {
    for (const value of [1, 'a', false, 1n, Symbol('s')]) {
      const boxed: unknown = Object(value);
      assert.strictEqual(inspect(boxed), inspectHost(boxed));
    }
  });

  it('shows the properties a boxed primitive, date or regular expression has', () => {
    for (const value of [Object('ab'), Object(1), new Date(0), /a/g]) {
      const given: unknown = Object.assign(value as object, {
        extra: { b: 1 },
      });
      assert.strictEqual(
        inspect(given),
        inspectHost(given, { compact: true, breakLength: Infinity }).replace(
          /^\{ (.*?) extra/,
          '$1 { extra'
        )
      );
      assert.doesNotMatch(inspect(given, { depth: -1 }), /extra/);
    }
    assert.strictEqual(
      inspect(Object.assign(Object(1) as object, { 0: 2 })),
      "[Number: 1] { '0': 2 }"
    );
    assert.strictEqual(
      inspect(Object.assign(Object('ab') as object, { 5: 2 })),
      "[String: 'ab'] { '5': 2 }"
    );
  });

  it('shows an element that is not enumerable', () => {
    const code = "Object.defineProperty([1], '0', { enumerable: false })";
    assert.strictEqual(inspect(run(code)), '[ 1 ]');
  });

  it('describes a built-in of another realm', () => {
    const cases: [unknown, string][] = [
      [new Date(0), '1970-01-01T00:00:00.000Z'],
      [/a/g, '/a/g'],
      [new Map([['a', 1]]), "Map(1) { 'a' => 1 }"],
      [new Set([1]), 'Set(1) { 1 }'],
    ];
    for (const [value, expected] of cases) {
      assert.strictEqual(inspect(value), expected);
    }
    const error = new TypeError('x');
    assert.strictEqual(inspect(error), error.stack);
  });

  it('reads no more of a collection than it shows', () => {
    const cases: [string, string, RegExp][] = [
      ['Set', '(_, i) => i', /^Set\(1000\) \{ 0, 1, .* 99, \.\.\. \}$/],
      [
        'Map',
        '(_, i) => [i, i]',
        /^Map\(1000\) \{ 0 => 0, .* 99 => 99, \.\.\. \}$/,
      ],
    ];
    for (const [name, entry, expected] of cases) {
      const shown = inspect(
        run(`globalThis.read = 0;
          (() => {
            const all = new ${name}(Array.from({ length: 1000 }, ${entry}));
            const iterator = Object.getPrototypeOf(all[Symbol.iterator]());
            const { next } = iterator;
            iterator.next = function () { read += 1; return next.call(this); };
            return all;
          })()`)
      );
      assert.match(shown, expected);
      assert.strictEqual(run('read'), 100, name);
    }
  });

  it('shows every property of an object that has very many', () => {
    const shown = inspect(
      run(
        'Object.fromEntries(Array.from({ length: 200_000 }, (_, i) => [`p${i}`, i]))'
      ),
      { maxArrayLength: Infinity }
    );
    assert.ok(shown.startsWith('{ p0: 0, '));
    assert.ok(shown.endsWith(', p199999: 199999 }'));
  });

  it('reads a built-in by what it holds, not by its own properties', () => {
    const cases: [string, string, string][] = [
      ['new Uint8Array([1])', 'length', 'Uint8Array(1) [ 1 ]'],
      ['new Map([[1, 2]])', 'size', 'Map(1) { 1 => 2 }'],
      ['new Set([1])', 'size', 'Set(1) { 1 }'],
      ['new Set([1])', '[Symbol.iterator]', 'Set(1) { 1 }'],
      [
        'new ArrayBuffer(1)',
        'byteLength',
        'ArrayBuffer { [Uint8Contents]: <00>, [byteLength]: 1 }',
      ],
      ['new Date(0)', 'getTime', '1970-01-01T00:00:00.000Z'],
      ['new Date(0)', 'toISOString', '1970-01-01T00:00:00.000Z'],
    ];
    for (const [code, key, expected] of cases) {
      const value = run(
        `Object.defineProperties(${code}, { ${key}: { value: Infinity } })`
      );
      assert.strictEqual(
        inspect(value, { maxArrayLength: Infinity }),
        expected,
        `${code} ${key}`
      );
    }
  });

  it('writes a string as a literal that means the same', () => {
    for (const text of ["it's", `'"`, `'"\``, `'"\${a}`, `\\'"\``]) {
      const shown = inspect(text);
      assert.strictEqual(run(shown), text, shown);
      assert.strictEqual(shown, inspectHost(text));
    }
  });

  it('shows a property whose name is past the last index', () => {
    assert.strictEqual(
      inspect(run("Object.assign([], { '4294967295': 1 })")),
      "[ '4294967295': 1 ]"
    );
  });

  it('describes an error whose stack is not a string', () => {
    assert.strictEqual(
      inspect(run("Object.assign(new Error('x'), { stack: 42 })")),
      'Error: x'
    );
  });

  it('names an error whose stack holds only where it was made', () => {
    const made = 'make@https://example.com/a.js:1:2';
    assert.strictEqual(
      inspect(run(`Object.assign(new TypeError('x'), { stack: '${made}' })`)),
      `TypeError: x\n${made}`
    );
    const frame = '    at run (file.js:1:1)';
    assert.strictEqual(
      inspect(run(`Object.assign(new TypeError('x'), { stack: '${frame}' })`)),
      `TypeError: x\n${frame}`
    );
    const captured = `Error: before\n${frame}`;
    assert.strictEqual(
      inspect(
        run(
          `Object.assign(new Error('after'), { stack: ${JSON.stringify(captured)} })`
        )
      ),
      captured
    );
    assert.strictEqual(
      inspect(run(`Object.assign(new TypeError('x'), { stack: '' })`)),
      'TypeError: x'
    );
    assert.match(inspect(run(`new TypeError('x')`)), /^TypeError: x\n +at /);
    assert.strictEqual(
      inspect(
        run(
          `Object.assign(new Error('x'), { name: Symbol(), stack: '${made}' })`
        )
      ),
      made
    );
    assert.strictEqual(
      inspect(
        run(`Object.assign(new Error('x'), { name: Symbol(), stack: '' })`)
      ),
      '[object Error]'
    );
  });

  it('shows the elements of a typed array and the bytes of a buffer', () => {
    const cases: [string, string][] = [
      ['new Uint8Array([1, 2])', 'Uint8Array(2) [ 1, 2 ]'],
      ['new Float64Array([-0, NaN])', 'Float64Array(2) [ -0, NaN ]'],
      ['new BigInt64Array(1)', 'BigInt64Array(1) [ 0n ]'],
      ['new Uint8Array()', 'Uint8Array(0) []'],
      [
        'Object.assign(new Uint8Array(1), { a: 1 })',
        'Uint8Array(1) [ 0, a: 1 ]',
      ],
      [
        'new Uint8Array([1, 255]).buffer',
        'ArrayBuffer { [Uint8Contents]: <01 ff>, [byteLength]: 2 }',
      ],
      [
        'new SharedArrayBuffer(1)',
        'SharedArrayBuffer { [Uint8Contents]: <00>, [byteLength]: 1 }',
      ],
      [
        'new DataView(new ArrayBuffer(2), 1)',
        'DataView { [byteLength]: 1, [byteOffset]: 1, [buffer]: ArrayBuffer { [Uint8Contents]: <00 00>, [byteLength]: 2 } }',
      ],
    ];
    for (const [code, expected] of cases) {
      assert.strictEqual(inspect(run(code)), expected);
    }

    const detached = new ArrayBuffer(2);
    structuredClone(detached, { transfer: [detached] });
    assert.strictEqual(
      inspect(detached),
      'ArrayBuffer { (detached), [byteLength]: 0 }'
    );
  });

  it('cuts a big typed array or buffer short at once', () => {
    const started = performance.now();
    assert.match(inspect(run('new Uint8Array(5e7)')), /0, \.\.\. \]$/);
    assert.match(inspect(run('new ArrayBuffer(5e7)')), /00 \.\.\.>/);
    assert.ok(performance.now() - started < 500);
  });

  it('stops at the depth it is given', () => {
    assert.strictEqual(inspect(run('({ a: 1 })'), { depth: -1 }), '[Object]');
    assert.strictEqual(inspect(run('[1]'), { depth: -1 }), '[Array]');
  });

  it('shows no entries of a built-in that has lost its prototype', () => {
    for (const code of [
      'new Map([[1, 2]])',
      'new Set([1])',
      'new ArrayBuffer(1)',
      'new SharedArrayBuffer(1)',
    ]) {
      const orphan = run(`Object.setPrototypeOf(${code}, null)`);
      assert.strictEqual(inspect(orphan), '{}');
    }
  });

  it('shows the time of a date that has another tag', () => {
    const date = run(
      "Object.defineProperty(new Date(5), Symbol.toStringTag, { value: 'Object' })"
    );
    assert.match(inspect(date), /1970-01-01T00:00:00\.005Z/);
  });

  it('ends at a cycle, and at an object that refuses to be read', () => {
    assert.match(inspect(run('const a = {}; a.a = a; a')), /Circular/);
    assert.strictEqual(
      inspect(run('({ get a() { throw new Error("no"); } })')),
      '[Object]'
    );
  });
});

describe('_inspect with a host', () => {
  it('describes a value whose own description throws', () => {
    const value = {
      a: 1,
      [inspectHost.custom](): never {
        throw new Error('no description');
      },
    };
    assert.match(_inspect(value), /a: 1/);
    assert.match(_inspect([value], { compact: true }), /a: 1/);
  });

  it('has an answer for a value that cannot be described', () => {
    const fails = {
      get(): never {
        throw new Error('no name');
      },
    };
    assert.strictEqual(
      _inspect(Object.defineProperty(new Map([[1, 2]]), 'size', fails)),
      '[Object]'
    );
    assert.strictEqual(
      _inspect(Object.defineProperty(() => {}, 'name', fails)),
      '[Function]'
    );
  });
});
