/// <reference lib="dom" />

/**
 * Runs code in another realm, as `node:vm` does. A frame's realm also holds
 * everything a page has, which an empty `node:vm` context does not.
 * @param code The code to run.
 * @param globals What to add to the realm's globals first.
 * @returns What the code evaluates to.
 */
export function runInNewContext(code: string, globals: object = {}): unknown {
  const frame = document.createElement('iframe');
  document.body.append(frame);
  const realm = frame.contentWindow as unknown as {
    eval(code: string): unknown;
  };
  Object.assign(realm, globals);
  return realm.eval(code);
}

/**
 * Runs code in this realm, outside of any scope.
 * @param code The code to run.
 * @returns What the code evaluates to.
 */
export function runInThisContext(code: string): unknown {
  // oxlint-disable-next-line no-eval -- Only the tests' own code gets here.
  return globalThis.eval(code);
}

export default { runInNewContext, runInThisContext };
