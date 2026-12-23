/**
 * @file Tests for laying out the signatures in the API reference.
 * @author The OpenINF Authors & Friends
 * @license MIT OR Apache-2.0 OR BlueOak-1.0.0
 * @module {type ES6Module} tools/signature-layout.test
 */
import { strictEqual } from 'node:assert/strict';
import { describe, test } from 'node:test';

import { layOutSignature, layOutSignatures } from './signature-layout.mjs';

describe('layOutSignature', () => {
  test('joins a short signature that was split', async () => {
    strictEqual(
      await layOutSignature(
        'function f(\n   a: string, \n   b: number\n): void;'
      ),
      'function f(a: string, b: number): void;'
    );
  });

  test('breaks a long signature up', async () => {
    strictEqual(
      await layOutSignature(
        'function isTypedArrayName(name: unknown): name is "Int8Array" | "Uint8Array" | "Int16Array";'
      ),
      'function isTypedArrayName(\n  name: unknown,\n): ' +
        "name is 'Int8Array' | 'Uint8Array' | 'Int16Array';"
    );
  });

  test('keeps a constructor as a reader calls it', async () => {
    strictEqual(
      await layOutSignature(
        'new OddError<T>(\n   name: T, \n   n: 1\n): OddError;'
      ),
      'new OddError<T>(name: T, n: 1): OddError;'
    );
  });

  test('lays out the members of a class or an interface', async () => {
    strictEqual(await layOutSignature('get?(): any;'), 'get?(): any;');
    strictEqual(
      await layOutSignature('readonly code: "a";'),
      "readonly code: 'a';"
    );
  });

  test('only trims what it cannot read', async () => {
    strictEqual(await layOutSignature('[[ x, \n   y'), '[[ x,\n   y');
  });
});

describe('layOutSignatures', () => {
  test('changes a signature and leaves an example alone', async () => {
    const example = '```ts\nf( "a" )\n```\n';
    strictEqual(
      await layOutSignatures(
        `\`\`\`ts\nfunction f(\n   a: 1\n): void;\n\`\`\`\n\nDefined in: x\n\n${example}`
      ),
      `\`\`\`ts\nfunction f(a: 1): void;\n\`\`\`\n\nDefined in: x\n\n${example}`
    );
  });

  test('reads past the backticks of a template literal type', async () => {
    const example = '```ts\nf( "a" )\n```\n';
    const type = (space: string) =>
      `type Holding<S extends string>${space}=${space}\`\${string}\${S}\${string}\`;`;
    strictEqual(
      await layOutSignatures(
        `${example}\n\`\`\`ts\n${type('  ')}\n\`\`\`\n\nDefined in: x\n\n${example}`
      ),
      `${example}\n\`\`\`ts\n${type(' ')}\n\`\`\`\n\nDefined in: x\n\n${example}`
    );
  });
});
