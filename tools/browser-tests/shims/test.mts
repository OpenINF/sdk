type Body = (context: Context) => unknown;
type Options = { skip?: boolean | string };
type Arguments = [Body] | [string, Body] | [string, Options, Body];
type Hook = 'after' | 'afterEach' | 'before' | 'beforeEach';

interface Context {
  diagnostic(message: string): void;
  mock: typeof mock;
  skip(): void;
  test(...args: Arguments): Promise<void>;
}

interface Suite extends Record<Hook, (() => unknown)[]> {
  name: string;
  entries: ({ name: string; options: Options; body: Body } | Suite)[];
}

/** What became of one test. An `error` of `null` stands for a skipped test. */
export interface Result {
  error?: string | null;
  name: string;
}

function newSuite(name: string): Suite {
  return {
    after: [],
    afterEach: [],
    before: [],
    beforeEach: [],
    entries: [],
    name,
  };
}

let current = newSuite('');
const root = current;

function read(args: Arguments): { name: string; options: Options; body: Body } {
  const body = args.at(-1) as Body;
  const [name] = args;
  return {
    body,
    name: typeof name === 'string' ? name : body.name,
    options: args.length === 3 ? args[1] : {},
  };
}

export function describe(...args: Arguments): void {
  const { name, options, body } = read(args);
  if (options.skip) return;

  const parent = current;
  current = newSuite(name);
  parent.entries.push(current);
  (body as () => void)();
  current = parent;
}

export function it(...args: Arguments): void {
  current.entries.push(read(args));
}

export { describe as suite, it as test };

const hook = (kind: Hook) => (run: () => unknown) => current[kind].push(run);
export const after = hook('after');
export const afterEach = hook('afterEach');
export const before = hook('before');
export const beforeEach = hook('beforeEach');

type AnyFunction = (this: unknown, ...args: unknown[]) => unknown;

const restores: (() => void)[] = [];

function mockFunction(implementation: AnyFunction = () => {}) {
  const calls: { arguments: unknown[]; result?: unknown; error?: unknown }[] =
    [];
  let run = implementation;
  const mocked = function (this: unknown, ...args: unknown[]): unknown {
    const call: (typeof calls)[number] = { arguments: args };
    calls.push(call);
    try {
      call.result = new.target
        ? Reflect.construct(run, args, new.target)
        : run.apply(this, args);
      return call.result;
    } catch (error) {
      call.error = error;
      throw error;
    }
  };
  return Object.assign(mocked, {
    mock: {
      callCount: () => calls.length,
      calls,
      mockImplementation: (next: AnyFunction) => {
        run = next;
      },
      resetCalls: () => {
        calls.length = 0;
      },
      restore: () => {
        run = implementation;
      },
    },
  });
}

export const mock = {
  fn: mockFunction,
  method(
    holder: Record<string, AnyFunction>,
    key: string,
    implementation?: AnyFunction
  ) {
    const original = Object.getOwnPropertyDescriptor(holder, key);
    const mocked = mockFunction(implementation ?? holder[key]);
    Object.defineProperty(holder, key, {
      configurable: true,
      enumerable: original?.enumerable ?? true,
      value: mocked,
      writable: true,
    });
    mocked.mock.restore = () => {
      if (original) Object.defineProperty(holder, key, original);
      else delete holder[key];
    };
    restores.push(mocked.mock.restore);
    return mocked;
  },
  reset(): void {
    for (const restore of restores.splice(0).reverse()) restore();
  },
  restoreAll(): void {
    mock.reset();
  },
};

/**
 * Runs every test that was registered.
 * @returns What became of each.
 */
async function runTests(): Promise<Result[]> {
  const results: Result[] = [];

  async function runSuite(
    suite: Suite,
    path: string[],
    outerBefore: Suite['before'],
    outerAfter: Suite['after']
  ): Promise<void> {
    const beforeEach = [...outerBefore, ...suite.beforeEach];
    const afterEach = [...suite.afterEach, ...outerAfter];

    for (const step of suite.before) await step();
    for (const entry of suite.entries) {
      const entryPath = [...path, entry.name];
      if ('entries' in entry) {
        await runSuite(entry, entryPath, beforeEach, afterEach);
        continue;
      }

      const result: Result = { name: entryPath.join(' > ') };
      results.push(result);
      const skip = (): void => {
        result.error = null;
      };
      if (entry.options.skip) {
        skip();
        continue;
      }
      const context: Context = {
        diagnostic() {},
        mock,
        skip,
        async test(...args) {
          await read(args).body(context);
        },
      };
      try {
        for (const step of beforeEach) await step();
        await entry.body(context);
      } catch (error) {
        result.error = String(error);
      }
      for (const step of afterEach) await step();
    }
    for (const step of suite.after) await step();
  }

  await runSuite(root, [], [], []);
  return results;
}

Object.assign(globalThis, { runTests });
