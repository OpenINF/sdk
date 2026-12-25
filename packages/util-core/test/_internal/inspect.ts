// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';
import { inspect as inspectHost } from 'node:util';
import { createContext, runInContext, runInNewContext } from 'node:vm';

type Inspect = (value: unknown, options?: { depth?: number }) => string;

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
            const entries = all[Symbol.iterator].bind(all);
            Object.defineProperty(all, Symbol.iterator, {
              value: function* () {
                for (const one of entries()) { read += 1; yield one; }
              },
            });
            return all;
          })()`)
      );
      assert.match(shown, expected);
      assert.strictEqual(run('read'), 100, name);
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

  it('stops at the depth it is given', () => {
    assert.strictEqual(inspect(run('({ a: 1 })'), { depth: -1 }), '[Object]');
    assert.strictEqual(inspect(run('[1]'), { depth: -1 }), '[Array]');
  });

  it('ends at a cycle, and at an object that refuses to be read', () => {
    assert.match(inspect(run('const a = {}; a.a = a; a')), /Circular/);
    assert.strictEqual(
      inspect(run('({ get a() { throw new Error("no"); } })')),
      '[Object]'
    );
  });
});
