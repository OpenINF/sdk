// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.

// guards
export * from './guards/and';
export * from './guards/has-interface';
export * from './guards/is-any';
export * from './guards/is-array';
export * from './guards/is-array-of';
export * from './guards/is-big-int';
export * from './guards/is-boolean';
export * from './guards/is-defined';
export * from './guards/is-function';
export * from './guards/is-non-nullish';
export * from './guards/is-null';
export * from './guards/is-nullish';
export * from './guards/is-number';
export * from './guards/is-object';
export * from './guards/is-object-like';
export * from './guards/is-one-of';
export * from './guards/is-primitive';
export * from './guards/is-property-key';
export * from './guards/is-record-of';
export * from './guards/is-string';
export * from './guards/is-symbol';
export * from './guards/is-tuple-of';
export * from './guards/is-undefined';
export * from './guards/is-unknown';
export * from './guards/not';
export * from './guards/optional';
export * from './guards/or';

// The brand-check machinery the guards for built-in objects are made from. It
// is shared with the other @openinf packages rather than published for general
// use, which is why its declarations are marked private and left out of the
// API reference.
export { _getPropertyDescriptor } from './_internal/_get-property-descriptor';
export {
  _globals,
  _hostCheck,
  _slotCheck,
  _slotReader,
} from './_internal/_slot-check';
export { _hasMethod } from './_internal/_has-method';
export { _tagTester } from './_internal/_tag-tester';
export { _issuesOf } from './_internal/_issues-of';
export { _isArguments } from './_internal/_is-arguments';
export { _isDataObject } from './_internal/_is-data-object';
export { _isError } from './_internal/_is-error';
export { _isModule } from './_internal/_is-module';
export { _isRegExp } from './_internal/_is-reg-exp';
export { _hostModule } from './_internal/_host-module';
export { _inspect } from './_internal/_inspect';
export { _inside, type Composite } from './_internal/_parts';
export { _objectSchema } from './_internal/_object-schema';
export { _isPlainObject } from './_internal/_is-plain-object';
export { _typedArrayName } from './_internal/_typed-array-name';

// helpers
export * from './helpers/clean';
export * from './helpers/from-json-schema';
export * from './helpers/from-text';
export * from './helpers/to-standard-schema';
export * from './helpers/with-conversion';
export * from './helpers/with-default';
export * from './helpers/with-description';

export * from './types';
