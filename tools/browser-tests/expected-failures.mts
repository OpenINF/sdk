interface ExpectedFailure {
  /** The compiled file, without its extension. */
  file: string;
  tests: string[];
  /** Code that says whether a page is one where they fail. All, if left out. */
  where?: string;
  /** Why a failure says nothing about the package. */
  why: string;
}

const inTests = (name: string, path: string): string =>
  `packages/${name}/test-dist/test/${path}`;

/**
 * The tests that browsers fail for a reason other than a bug. Each has to go on
 * failing, so that the list never hides one that has begun to work.
 */
export const expectedFailures: ExpectedFailure[] = [
  {
    file: inTests('assert', '_internal/_exceeds-display-budget'),
    tests: [
      'describing a graph that shares one object along many paths > should show a getter that returns a big graph only to the top level',
      'describing a graph that shares one object along many paths > should still build an AssertionError message promptly',
    ],
    why: 'It expects the words of `util.inspect`.',
  },
  {
    file: inTests('assert', '_internal/_stringify-value'),
    tests: [
      '_stringifyValue > should show every element of a long array or collection',
    ],
    why: 'It makes a Buffer.',
  },
  {
    file: inTests('assert', 'fuzz'),
    tests: [
      'generated built-in objects > should include every class the language has',
    ],
    why: 'It would need a row for every class a page has.',
  },
  {
    file: inTests('assert', 'guards/is-equal-to'),
    tests: [
      'isEqualTo > should refuse a value that the equals method cannot take',
    ],
    why: 'It makes a Buffer.',
  },
  {
    file: inTests('assert', 'helpers/copy-error'),
    tests: [
      'copyError > should carry a non-string stack a prepareStackTrace hook produced',
    ],
    where: `(() => {
      Error.prepareStackTrace = () => 1;
      try {
        return new Error().stack !== 1;
      } finally {
        delete Error.prepareStackTrace;
      }
    })()`,
    why: 'Only V8 has the hook.',
  },
  {
    file: inTests('assert', 'helpers/copy-error'),
    tests: ['copyError > should preserve every own property descriptor'],
    where: `!Object.hasOwn(new Error(), 'stack')`,
    why: 'The stack is inherited here, and a copy gets one of its own to keep it.',
  },
  {
    file: inTests('util-array', 'helpers/copy-array'),
    tests: [
      'copyArray prototype pollution > should not run or be refused by inherited properties',
    ],
    why: 'The stand-in for `node:assert` cannot work with a polluted prototype.',
  },
  {
    file: inTests('util-errors', 'exceptions/invalid-arg-type-error'),
    tests: [
      'InvalidArgTypeError > should keep terminal escape codes out of the message',
    ],
    why: 'It changes `process`.',
  },
  {
    file: inTests('util-text', '_internal/has-unicode'),
    tests: [
      'hasUnicode > should go by the locale in a terminal',
      'hasUnicode > should say false on Windows',
      'hasUnicode > should say true for the process a bundler puts in',
      'hasUnicode > should say true in a browser, which has no process',
    ],
    why: 'They change `process`.',
  },
  {
    file: inTests('util-types', 'guards/brand-fallbacks'),
    tests: [
      'documented tag fallback boundary > asks the host about opaque objects, where it can say for sure',
    ],
    why: 'Only Node.js can say for sure.',
  },
  {
    file: inTests('util-types', 'guards/brand-spoofing'),
    tests: [
      'portable internal-slot checks > ignores custom error tags on every supported Node.js line',
    ],
    where: `!('isError' in Error)`,
    why: 'Nothing else tells an error from an object that has its tag.',
  },
  {
    file: inTests('util-types', 'guards/can-be-held-weakly'),
    tests: [
      'canBeHeldWeakly > should accept a symbol the global registry does not hold',
    ],
    where: `(() => {
      try {
        new WeakSet([Symbol()]);
        return false;
      } catch {
        return true;
      }
    })()`,
    why: 'No symbol can be held weakly here.',
  },
  {
    file: inTests('util-types', 'guards/is-html-element'),
    tests: [
      'isHTMLElement > should find the class when the page has one, or gets one later',
    ],
    why: 'It makes a class of its own, and a page already has one.',
  },
  {
    file: inTests('util-types', 'guards/is-proxy'),
    tests: ['isProxy > should detect live proxies and refuse ordinary values'],
    why: 'Only Node.js can tell a proxy.',
  },
  {
    file: inTests('util', 'guards/is-buffer'),
    tests: ['isBuffer > should detect Buffers'],
    why: 'It makes a Buffer.',
  },
  {
    file: inTests('util', 'helpers/is-node'),
    tests: ['isNode > should be true when running under Node.js'],
    why: 'It does not run under Node.js.',
  },
  {
    file: inTests('util', 'validators/validate-buffer'),
    tests: [
      'validateBuffer > should accept every ArrayBuffer view named by its contract',
    ],
    why: 'It makes a Buffer.',
  },
  {
    file: inTests('util', 'validators/validate-one-of'),
    tests: [
      'validateOneOf > should describe the allowed values as they are in source',
    ],
    why: 'It expects the words of `util.inspect`.',
  },
];
