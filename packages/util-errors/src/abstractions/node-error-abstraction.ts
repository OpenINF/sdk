// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.

// Adapted from Deno.
// https://github.com/denoland/deno_std/blob/main/node/_errors.ts

const { defineProperty, getOwnPropertyDescriptor } = Object;

/**
 * Puts an error's code in the header of its stack trace, as Node.js does. An
 * engine without a header, which writes the frames alone, is left as it is.
 * @param error The error, with its name and code set.
 */
function addCodeToStack(error: NodeErrorAbstraction): void {
  const descriptor = getOwnPropertyDescriptor(error, 'stack');
  if (descriptor === undefined) return;

  const withCode = (stack: unknown, name: string): unknown => {
    // The header leaves out the colon when the name or the message is empty.
    const header = [name, error.message].filter(Boolean).join(': ');
    if (typeof stack !== 'string' || !stack.startsWith(header)) return stack;
    const coded = `${error.name} [${error.code}]`;
    return (
      (error.message === '' ? coded : `${coded}: ${error.message}`) +
      stack.slice(header.length)
    );
  };

  // oxlint-disable-next-line typescript/unbound-method -- invoked with Reflect.apply.
  const { get } = descriptor;
  if (get === undefined) {
    descriptor.value = withCode(descriptor.value, 'Error');
    defineProperty(error, 'stack', descriptor);
    return;
  }

  // V8 writes the trace out when it is first read, which takes several times as
  // long as making the error does, and most errors are caught without anyone
  // reading it. So this waits for that too.
  let stack: unknown;
  let isRead = false;
  defineProperty(error, 'stack', {
    configurable: true,
    enumerable: false,
    get() {
      if (!isRead) {
        stack = withCode(Reflect.apply(get, error, []), error.name);
        isRead = true;
      }
      return stack;
    },
    set(value: unknown) {
      stack = value;
      isRead = true;
    },
  });
}

/**
 * The base of this package's errors, which carry a `code` property and render
 * as `Name [CODE]: message`, as Node.js errors do. The name goes in before the
 * stack is rewritten, so the stack, the `name` property and `toString` agree.
 */
export class NodeErrorAbstraction extends Error {
  public code: string;
  public override name: string;

  public constructor(name: string, code: string, message: string) {
    super(message);
    this.code = code;
    this.name = name;
    addCodeToStack(this);
  }

  public override toString(): string {
    return `${this.name} [${this.code}]: ${this.message}`;
  }
}
