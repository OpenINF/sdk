/**
 * @file Tests for writing API reference types as one piece of code.
 * @author The OpenINF Authors & Friends
 * @license MIT OR Apache-2.0 OR BlueOak-1.0.0
 * @module {type ES6Module} tools/type-code.test
 */
import { strictEqual } from 'node:assert/strict';
import { describe, test } from 'node:test';

import { joinTypeCode } from './type-code.mjs';

// The header every generated table starts with; without it, rows are text.
const HEAD = '| Name | Type | Description |\n| ------ | ------ | ------ |\n';

describe('joinTypeCode', () => {
  test('joins a generic type into one element and keeps its links', () => {
    strictEqual(
      joinTypeCode('### guard1\n\n[`Guard`](../Guard.md)\\<`T1`\\>\n'),
      '### guard1\n\n<code class="sdk-type">[Guard](../Guard.md)\\<T1\\></code>\n'
    );
  });

  test('joins a type parameter constraint', () => {
    strictEqual(
      joinTypeCode('`P` *extends* `PropertyKey`'),
      '<code class="sdk-type">P extends PropertyKey</code>'
    );
  });

  test('joins a union that runs over several lines', () => {
    strictEqual(
      joinTypeCode('\\| `"a"`\n\\| `"b"`\n\nNext.'),
      '<code class="sdk-type">\\| "a"\n\\| "b"</code>\n\nNext.'
    );
  });

  test('escapes what Markdown would read inside the element', () => {
    strictEqual(
      joinTypeCode('`Map`\\<`__proto__`, `a<b`\\>'),
      '<code class="sdk-type">Map\\<\\_\\_proto\\_\\_, a&lt;b\\></code>'
    );
  });

  test('leaves a lone code span alone', () => {
    strictEqual(joinTypeCode('`unknown`'), '`unknown`');
  });

  test('leaves prose that starts with code alone', () => {
    const prose = '`__proto__`, `constructor` and `prototype` are skipped.';
    strictEqual(joinTypeCode(prose), prose);
  });

  test('leaves fenced examples alone', () => {
    const fenced = '```ts\n`a` \\| `b`\n```';
    strictEqual(joinTypeCode(fenced), fenced);
  });
});

describe('joinTypeCode in tables', () => {
  test('joins a type cell and keeps the anchor and the escaped pipes', () => {
    strictEqual(
      joinTypeCode(
        HEAD +
          '| `obj` | `Record`\\<`P`, `T`\\> \\| `null` | An object. |\n' +
          '| <a id="type-parameter-p"></a> `P` *extends* `PropertyKey` | | |'
      ),
      HEAD +
        '| `obj` | <code class="sdk-type">Record\\<P, T\\> \\| null</code> | An object. |\n' +
        '| <a id="type-parameter-p"></a> <code class="sdk-type">P extends PropertyKey</code> | | |'
    );
  });
});

describe('joinTypeCode on prose and fences', () => {
  test('leaves a sentence of code spans and type keywords alone', () => {
    strictEqual(joinTypeCode('`Foo` is `Bar`.'), '`Foo` is `Bar`.');
    strictEqual(joinTypeCode('`Foo` is `Bar`'), '`Foo` is `Bar`');
    strictEqual(
      joinTypeCode('`Foo` is [`Bar`](Bar.md)'),
      '`Foo` is [`Bar`](Bar.md)'
    );
  });

  test('still joins a type predicate', () => {
    strictEqual(
      joinTypeCode('(`value`) => `value` is `object`'),
      '<code class="sdk-type">(value) => value is object</code>'
    );
  });

  test('closes a fence only at a run as long as its opener', () => {
    const nested = '````md\n```\n`A` \\| `B`\n```\n````';
    strictEqual(joinTypeCode(nested), nested);
  });

  test('reads a fence indented four spaces as example content', () => {
    const indented = '```md\n    ```\n`A` \\| `B`\n```';
    strictEqual(joinTypeCode(indented), indented);
  });

  test('does not open a fence on a line of inline code', () => {
    strictEqual(
      joinTypeCode('``` `value` ```\n\n`A` \\| `B`'),
      '``` `value` ```\n\n<code class="sdk-type">A \\| B</code>'
    );
  });

  test('keeps a pipe inside a code span escaped in a table cell', () => {
    strictEqual(
      joinTypeCode(HEAD + '| `mode` | `Map`\\<`"a\\|b"`, `T`\\> | |'),
      HEAD + '| `mode` | <code class="sdk-type">Map\\<"a\\|b", T\\></code> | |'
    );
  });
  test('reads a fence inside a list item', () => {
    strictEqual(
      joinTypeCode('- ```md\n  `A` \\| `B`\n  ```\n\n`C` \\| `D`'),
      '- ```md\n  `A` \\| `B`\n  ```\n\n<code class="sdk-type">C \\| D</code>'
    );
  });

  test('leaves an indented code block alone', () => {
    const block = '    `A` \\| `B`\n\n`C` \\| `D`';
    strictEqual(
      joinTypeCode(block),
      '    `A` \\| `B`\n\n<code class="sdk-type">C \\| D</code>'
    );
  });

  test('still joins a type that hangs under its first line', () => {
    strictEqual(
      joinTypeCode('\\| `"a"`\n    \\| `"b"`'),
      '<code class="sdk-type">\\| "a"\n\\| "b"</code>'
    );
  });
  test('keeps a type paragraph inside its list item', () => {
    strictEqual(
      joinTypeCode('- item\n\n  `A` \\| `B`\n    \\| `C`'),
      '- item\n\n  <code class="sdk-type">A \\| B\n  \\| C</code>'
    );
  });

  test('keeps every backslash of a code span outside a table', () => {
    strictEqual(
      joinTypeCode('`Record`\\<`"a\\\\|b"`, `T`\\>'),
      '<code class="sdk-type">Record\\<"a\\\\\\\\|b", T\\></code>'
    );
  });
  test('leaves an HTML block alone, blank lines and all', () => {
    const block = '<pre>\n\n`A` \\| `B`\n\n</pre>';
    strictEqual(joinTypeCode(block), block);
  });

  test('ends a fence in a list item where the item ends', () => {
    strictEqual(
      joinTypeCode('- ```ts\n  example\n\n`A` \\| `B`'),
      '- ```ts\n  example\n\n<code class="sdk-type">A \\| B</code>'
    );
  });
  test('keeps a type paragraph inside its footnote', () => {
    strictEqual(
      joinTypeCode(
        'Note[^t]\n\n[^t]: Explanation.\n\n    `A` \\| `B`\n    \\| `C`'
      ),
      'Note[^t]\n\n[^t]: Explanation.\n\n    <code class="sdk-type">A \\| B\n    \\| C</code>'
    );
  });

  test('keeps tildes literal', () => {
    strictEqual(
      joinTypeCode('`Map`\\<`"~~x~~"`, `T`\\>'),
      '<code class="sdk-type">Map\\<"\\~\\~x\\~\\~", T\\></code>'
    );
    strictEqual(
      joinTypeCode(HEAD + '| `m` | `Map`\\<`"~~x~~"`, `T`\\> | |'),
      HEAD +
        '| `m` | <code class="sdk-type">Map\\<"\\~\\~x\\~\\~", T\\></code> | |'
    );
  });
});
