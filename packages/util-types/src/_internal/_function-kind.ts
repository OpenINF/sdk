// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.

import { _getPropertyDescriptor, _tagTester } from '@openinf/util-core';

const { getPrototypeOf, hasOwn } = Object;
const { apply } = Reflect;
const { toStringTag } = Symbol;
// oxlint-disable-next-line typescript/unbound-method -- invoked with captured Reflect.apply.
const functionToString = Function.prototype.toString;
// oxlint-disable-next-line typescript/unbound-method -- invoked with captured Reflect.apply.
const regExpExec = RegExp.prototype.exec;
// A block comment ends at its first `*/` and can match no other way. The
// lazy `[\s\S]*?` it replaces could also run on through that `*/` into the
// next comment, so a run of adjacent comments could be split every possible
// way, and an async function with a few dozen of them before its name took
// seconds to classify.
const blockComment = String.raw`\/\*[^*]*\*+(?:[^/*][^*]*\*+)*\/`;
// A line comment runs to the end of its line and leaves the line break to the
// whitespace around it. Taking the break along let a CRLF end one either way,
// as `\r\n` or as `\r` with the `\n` left over, so each such comment doubled
// the ways to split the source.
const lineComment = String.raw`\/\/[^\r\n\u2028\u2029]*(?=[\r\n\u2028\u2029])`;
const comment = String.raw`(?:${blockComment}|${lineComment})`;
const gap = String.raw`(?:\s|${comment})+`;
const optionalGap = String.raw`(?:\s|${comment})*`;
const asyncGeneratorFunctionSource = new RegExp(
  String.raw`^async(?:${gap}function${optionalGap}\*|${optionalGap}\*)`
);
const generatorFunctionSource = new RegExp(
  String.raw`^(?:function${optionalGap})?\*`
);

const asyncFunctionSource = /^async/;

function matches(expression: RegExp, value: string): boolean {
  return apply(regExpExec, expression, [value]) !== null;
}

function hasFunctionPrototypeTag(value: object, tag: string): boolean {
  const prototype = getPrototypeOf(value) as object | null;
  if (prototype === null) return false;
  const descriptor = _getPropertyDescriptor(prototype, toStringTag);
  return (
    descriptor !== undefined &&
    hasOwn(descriptor, 'value') &&
    descriptor.value === tag &&
    !descriptor.enumerable &&
    !descriptor.writable
  );
}

/**
 * Creates a check for one of the special kinds of function: by its tag, the tag
 * of its prototype, and its source. A native or bound function shows no source,
 * so it is refused.
 * @private
 * @param tag The kind's tag.
 * @returns The check.
 */
export function _functionKind(
  tag: 'AsyncFunction' | 'GeneratorFunction' | 'AsyncGeneratorFunction'
): (value: unknown) => boolean {
  return _tagTester(tag, (value) => {
    if (typeof value !== 'function' || !hasFunctionPrototypeTag(value, tag)) {
      return false;
    }
    const source = apply(functionToString, value, []);
    if (tag === 'GeneratorFunction') {
      return matches(generatorFunctionSource, source);
    }
    return tag === 'AsyncFunction'
      ? matches(asyncFunctionSource, source) &&
          !matches(asyncGeneratorFunctionSource, source)
      : matches(asyncGeneratorFunctionSource, source);
  });
}
