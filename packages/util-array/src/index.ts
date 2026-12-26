// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.

// guards
export * from './guards/is-array-like';
export * from './guards/is-big-int64-array';
export * from './guards/is-big-uint64-array';
export * from './guards/is-empty-array';
export * from './guards/is-float16-array';
export * from './guards/is-float32-array';
export * from './guards/is-float64-array';
export * from './guards/is-homogeneous-array';
export * from './guards/is-int16-array';
export * from './guards/is-int32-array';
export * from './guards/is-int8-array';
export * from './guards/is-non-empty-array';
export * from './guards/is-typed-array';
export * from './guards/is-uint16-array';
export * from './guards/is-uint32-array';
export * from './guards/is-uint8-array';
export * from './guards/is-uint8-clamped-array';

// helpers
export * from './helpers/array-of';
export * from './helpers/arrays-equal';
export * from './helpers/assoc-index-of';
export * from './helpers/contains';
export * from './helpers/copy-array';
export * from './helpers/grep';
export * from './helpers/index-in-array';
export * from './helpers/join';
export * from './helpers/map';
export * from './helpers/merge';
export * from './helpers/push-if-unique';
export * from './helpers/splice-one';
export * from './helpers/to-array';

// The recursive copy that `copyArray` is made from. It is shared with the
// other @openinf packages rather than published for general use, which is why
// its declaration is marked private and left out of the API reference.
export { _copyDeep } from './_internal/_copy-deep';

export * from './types';
