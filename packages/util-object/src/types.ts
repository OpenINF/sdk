// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.

import {
  isObjectLike,
  type AnyFunction,
  type AnyObject,
  type Guard,
  type Tagged,
} from '@openinf/util-core';

import { _toString } from './_internal/_to-string';

// Defined once, in @openinf/util-core, and re-exported for the consumers of
// this package that already import them from here.
export type {
  AnyConstructor,
  AnyFunction,
  AnyObject,
  Primitive,
} from '@openinf/util-core';

/**
 * An object indexed by string keys, mapping to values of type `T`.
 * @since 3.0.0
 * @category Fundamental Objects
 */
export interface MapLike<T> {
  [index: string]: T;
}

////////////////////////////////////////////////////////////////////////////////
// Adapted from TypeScript
////////////////////////////////////////////////////////////////////////////////

// PropertyDescriptor, PropertyDescriptorMap, ObjectConstructor and Object
// follow the declarations of the same names in TypeScript's standard library.
// Object lists the properties of the Object prototype object, section 20.1.3
// of the ECMAScript specification.
// https://github.com/microsoft/TypeScript/blob/38da7c600c83e7b31193a62495239a0fe478cb67/src/lib/es5.d.ts

/**
 * The attributes of a property, as `Object.getOwnPropertyDescriptor`
 * returns them and `Object.defineProperty` accepts them.
 * @since 3.0.0
 * @category Fundamental Objects
 */
export interface PropertyDescriptor {
  configurable?: boolean;
  enumerable?: boolean;
  value?: any;
  writable?: boolean;
  get?(): any;
  set?(v: any): void;
}

/**
 * A {@link PropertyDescriptor} for a property that is read and written through
 * functions, as `isAccessorDescriptor` detects.
 * @since 3.0.0
 * @category Fundamental Objects
 */
export interface AccessorDescriptor extends PropertyDescriptor {
  value?: never;
  writable?: never;
}

/**
 * A {@link PropertyDescriptor} for a property that holds a value, as
 * `isDataDescriptor` detects.
 * @since 3.0.0
 * @category Fundamental Objects
 */
export interface DataDescriptor extends PropertyDescriptor {
  get?: never;
  set?: never;
}

/**
 * Property descriptors keyed by property name, as `Object.defineProperties`
 * and `Object.create` accept them.
 * @since 3.0.0
 * @category Fundamental Objects
 */
export interface PropertyDescriptorMap {
  [s: string]: PropertyDescriptor;
}

/**
 * The type of the global `Object` constructor and its static methods.
 * @since 3.0.0
 * @category Fundamental Objects
 */
export interface ObjectConstructor {
  (): any;
  (value: any): any;

  /** A reference to the prototype for a class of objects. */
  readonly prototype: AnyObject;

  new (value?: any): AnyObject;

  /**
   * Returns the prototype of an object.
   * @param o The object that references the prototype.
   */
  getPrototypeOf(o: any): any;

  /**
   * Gets the own property descriptor of the specified object.
   * An own property descriptor is one that is defined directly on the object and is not inherited from the object's prototype.
   * @param o Object that contains the property.
   * @param p Name of the property.
   */
  getOwnPropertyDescriptor(
    o: any,
    p: PropertyKey
  ): PropertyDescriptor | undefined;

  /**
   * Returns the names of the own properties of an object. The own properties of an object are those that are defined directly
   * on that object, and are not inherited from the object's prototype. The properties of an object include both fields (objects) and functions.
   * @param o Object that contains the own properties.
   */
  getOwnPropertyNames(o: any): string[];

  /**
   * Creates an object that has the specified prototype or that has null prototype.
   * @param o Object to use as a prototype. May be null.
   */
  create(o: AnyObject | null): any;

  /**
   * Creates an object that has the specified prototype, and that optionally contains specified properties.
   * @param o Object to use as a prototype. May be null
   * @param properties JavaScript object that contains one or more property descriptors.
   */
  create(
    o: AnyObject | null,
    properties: PropertyDescriptorMap & ThisType<any>
  ): any;

  /**
   * Adds a property to an object, or modifies attributes of an existing property.
   * @param o Object on which to add or modify the property. This can be a native JavaScript object (that is, a user-defined object or a built in object) or a DOM object.
   * @param p The property name.
   * @param attributes Descriptor for the property. It can be for a data property or an accessor property.
   */
  defineProperty(
    o: any,
    p: PropertyKey,
    attributes: PropertyDescriptor & ThisType<any>
  ): any;

  /**
   * Adds one or more properties to an object, and/or modifies attributes of existing properties.
   * @param o Object on which to add or modify the properties. This can be a native JavaScript object or a DOM object.
   * @param properties JavaScript object that contains one or more descriptor objects. Each descriptor object describes a data property or an accessor property.
   */
  defineProperties(
    o: any,
    properties: PropertyDescriptorMap & ThisType<any>
  ): any;

  /**
   * Prevents the modification of attributes of existing properties, and prevents the addition of new properties.
   * @param o Object on which to lock the attributes.
   */
  seal<T>(o: T): T;

  /**
   * Prevents the modification of existing property attributes and values, and prevents the addition of new properties.
   * @param a Array on which to lock the attributes.
   */
  freeze<T>(a: T[]): readonly T[];

  /**
   * Prevents the modification of existing property attributes and values, and prevents the addition of new properties.
   * @param f Function on which to lock the attributes.
   */
  freeze<T extends AnyFunction>(f: T): T;

  /**
   * Prevents the modification of existing property attributes and values, and prevents the addition of new properties.
   * @param o Object on which to lock the attributes.
   */
  freeze<T>(o: T): Readonly<T>;

  /**
   * Prevents the addition of new properties to an object.
   * @param o Object to make non-extensible.
   */
  preventExtensions<T>(o: T): T;

  /**
   * Returns true if existing property attributes cannot be modified in an object and new properties cannot be added to the object.
   * @param o Object to test.
   */
  isSealed(o: any): boolean;

  /**
   * Returns true if existing property attributes and values cannot be modified in an object, and new properties cannot be added to the object.
   * @param o Object to test.
   */
  isFrozen(o: any): boolean;

  /**
   * Returns a value that indicates whether new properties can be added to an object.
   * @param o Object to test.
   */
  isExtensible(o: any): boolean;

  /**
   * Returns the names of the enumerable string properties and methods of an object.
   * @param o Object that contains the properties and methods. This can be an object that you created or an existing Document Object Model (DOM) object.
   */
  keys(o: AnyObject): string[];
}

/**
 * The members every object inherits from `Object.prototype`.
 * @since 2.0.0
 * @category Fundamental Objects
 */
export interface Object {
  /** The initial value of Object.prototype.constructor is the standard built-in Object constructor. */
  constructor: AnyFunction;

  /** Returns a string representation of an object. */
  toString(): string;

  /** Returns a string representation of an object, using the current locale. */
  toLocaleString(): string;

  /** Returns the primitive value of the specified object. */
  valueOf(): AnyObject;

  /**
   * Determines whether an object has a property with the specified name.
   * @param v A property name.
   */
  hasOwnProperty(v: PropertyKey): boolean;

  /**
   * Determines whether an object exists in another object's prototype chain.
   * @param v Another object whose prototype chain is to be checked.
   */
  isPrototypeOf(v: AnyObject): boolean;

  /**
   * Determines whether a specified property is enumerable.
   * @param v A property name.
   */
  propertyIsEnumerable(v: PropertyKey): boolean;
}

////////////////////////////////////////////////////////////////////////////////
// Adapted from is
////////////////////////////////////////////////////////////////////////////////

/**
 * The names of the typed array constructors, in the order of the TypedArray
 * constructors table in section 23.2 of the ECMAScript specification.
 * @since 3.0.0
 * @category Data Types and Values
 * @example
 * ```ts
 * import { typedArrayTypeNames } from '@openinf/util-object';
 *
 * typedArrayTypeNames[0]; // ↪ 'Int8Array'
 * typedArrayTypeNames.length; // ↪ 12
 * ```
 */
export const typedArrayTypeNames = [
  'Int8Array',
  'Uint8Array',
  'Uint8ClampedArray',
  'Int16Array',
  'Uint16Array',
  'Int32Array',
  'Uint32Array',
  'BigInt64Array',
  'BigUint64Array',
  'Float16Array',
  'Float32Array',
  'Float64Array',
] as const;

/**
 * The name of a typed array constructor, such as `'Uint8Array'`.
 * @since 3.0.0
 * @category Data Types and Values
 */
export type TypedArrayTypeName = (typeof typedArrayTypeNames)[number];

/**
 * Detects whether `name` is the name of a typed array constructor.
 * @since 3.0.0
 * @category Data Types and Values
 * @param name The value to identify.
 * @returns `true` if `name` is a typed array constructor name; else, `false`.
 * @example
 * ```ts
 * import { isTypedArrayName } from '@openinf/util-object';
 *
 * isTypedArrayName('Uint8Array'); // ↪ true
 * isTypedArrayName('Array'); // ↪ false
 * ```
 */
export function isTypedArrayName(name: unknown): name is TypedArrayTypeName {
  return typedArrayTypeNames.includes(name as TypedArrayTypeName);
}
isTypedArrayName.expectation = 'be a typed array type name';
isTypedArrayName.jsonSchema = { type: 'string', enum: typedArrayTypeNames };

/**
 * The tags `Object.prototype.toString` reports for the objects the ECMAScript
 * specification defines, which `getObjectType` recognizes.
 *
 * Section 20.1.3.6 gives an object with one of certain internal slots a tag of
 * its own, `Array` through `RegExp`, and every other object `Object`, unless it
 * has a `Symbol.toStringTag` property. The rest are the values the
 * specification gives that property: on the prototypes of its classes, on its
 * namespace objects such as `Math`, and, with `Temporal`, on the objects that
 * proposal added for ES2027.
 * @since 3.0.0
 * @category Data Types and Values
 * @example
 * ```ts
 * import { objectTypeNames } from '@openinf/util-object';
 *
 * objectTypeNames.includes('Promise'); // ↪ true
 * ```
 */
export const objectTypeNames = [
  // Section 20.1.3.6, from an object's internal slots.
  'Array',
  'Arguments',
  'Function',
  'Error',
  'Boolean',
  'Number',
  'String',
  'Date',
  'RegExp',
  'Object',

  // The Symbol.toStringTag values, in the order of the specification.
  'Symbol',
  'BigInt',
  'Math',
  'String Iterator',
  'RegExp String Iterator',
  'Array Iterator',
  ...typedArrayTypeNames,
  'Map',
  'Map Iterator',
  'Set',
  'Set Iterator',
  'WeakMap',
  'WeakSet',
  'ArrayBuffer',
  'SharedArrayBuffer',
  'DataView',
  'Atomics',
  'JSON',
  'WeakRef',
  'FinalizationRegistry',
  'Iterator Helper',
  'Iterator',
  'DisposableStack',
  'AsyncDisposableStack',
  'Promise',
  'GeneratorFunction',
  'AsyncGeneratorFunction',
  'Generator',
  'AsyncGenerator',
  'AsyncFunction',
  'Reflect',
  'Module',

  // Temporal, finished for ES2027.
  'Temporal',
  'Temporal.Now',
  'Temporal.PlainDate',
  'Temporal.PlainTime',
  'Temporal.PlainDateTime',
  'Temporal.ZonedDateTime',
  'Temporal.Duration',
  'Temporal.Instant',
  'Temporal.PlainYearMonth',
  'Temporal.PlainMonthDay',
] as const;

/**
 * A tag `getObjectType` can report, such as `'Date'` or `'Map Iterator'`.
 * @since 3.0.0
 * @category Data Types and Values
 */
export type ObjectTypeName = (typeof objectTypeNames)[number];

/**
 * Detects whether `name` is one of the `objectTypeNames`.
 * @since 3.0.0
 * @category Data Types and Values
 * @param name The value to identify.
 * @returns `true` if `name` is an object type name; else, `false`.
 * @example
 * ```ts
 * import { isObjectTypeName } from '@openinf/util-object';
 *
 * isObjectTypeName('Map Iterator'); // ↪ true
 * isObjectTypeName('map'); // ↪ false
 * ```
 */
export function isObjectTypeName(name: unknown): name is ObjectTypeName {
  return objectTypeNames.includes(name as ObjectTypeName);
}
isObjectTypeName.expectation = 'be an object type name';
isObjectTypeName.jsonSchema = { type: 'string', enum: objectTypeNames };

/**
 * The names of the primitive types.
 * @since 3.0.0
 * @category Data Types and Values
 * @example
 * ```ts
 * import { primitiveTypeNames } from '@openinf/util-object';
 *
 * primitiveTypeNames.includes('symbol'); // ↪ true
 * ```
 */
export const primitiveTypeNames = [
  'null',
  'undefined',
  'string',
  'number',
  'bigint',
  'boolean',
  'symbol',
] as const;

/**
 * The name of a primitive type, such as `'string'`.
 * @since 3.0.0
 * @category Data Types and Values
 */
export type PrimitiveTypeName = (typeof primitiveTypeNames)[number];

/**
 * Detects whether `name` is one of the `primitiveTypeNames`.
 * @since 3.0.0
 * @category Data Types and Values
 * @param name The value to identify.
 * @returns `true` if `name` is a primitive type name; else, `false`.
 * @example
 * ```ts
 * import { isPrimitiveTypeName } from '@openinf/util-object';
 *
 * isPrimitiveTypeName('bigint'); // ↪ true
 * isPrimitiveTypeName('object'); // ↪ false
 * ```
 */
export function isPrimitiveTypeName(name: unknown): name is PrimitiveTypeName {
  return primitiveTypeNames.includes(name as PrimitiveTypeName);
}
isPrimitiveTypeName.expectation = 'be a primitive type name';
isPrimitiveTypeName.jsonSchema = { type: 'string', enum: primitiveTypeNames };

/**
 * The name of a built-in object type or of a primitive type.
 * @since 3.0.0
 * @category Data Types and Values
 */
export type TypeName = ObjectTypeName | PrimitiveTypeName;

interface TypeOfNameMap {
  bigint: bigint;
  boolean: boolean;
  function: AnyFunction;
  number: number;
  string: string;
  symbol: symbol;
  undefined: undefined;
}

type TypeOfName = keyof TypeOfNameMap;

/**
 * Creates a guard that tests whether `typeof value` is `type`.
 *
 * `'null'` is not accepted, because no value has it as its `typeof`: `typeof
 * null` is `'object'`, a quirk the specification keeps for compatibility. Use
 * `isNull` for `null`.
 * @since 3.0.0
 * @category Data Types and Values
 * @param type The `typeof` result to test for.
 * @returns A guard for values of that type.
 * @example
 * ```ts
 * import { isOfType } from '@openinf/util-object';
 *
 * const isBigInt = isOfType('bigint');
 *
 * isBigInt(10n); // ↪ true
 * isBigInt(10); // ↪ false
 * ```
 */
export function isOfType<T extends TypeOfName>(
  type: T
): Guard<TypeOfNameMap[T]> {
  const guard: Guard<TypeOfNameMap[T]> = (
    value: unknown
  ): value is TypeOfNameMap[T] => typeof value === type;
  guard.expectation = `be of type '${type}'`;
  if (type === 'boolean' || type === 'number' || type === 'string') {
    guard.jsonSchema = { type };
  }
  return guard;
}

/**
 * Gets the tag `Object.prototype.toString` reports for an object, when it is one
 * of the `objectTypeNames`.
 *
 * The tag is what the object says it is, not proof of it. Any object can set
 * `Symbol.toStringTag`, so `getObjectType({ [Symbol.toStringTag]: 'Date' })` is
 * `'Date'`. To know that a value really is a `Date` or a `Map`, use a guard that
 * checks the internal slot instead, such as `isDate` or `isMap`.
 * @since 3.0.0
 * @category Data Types and Values
 * @param value The value to inspect.
 * @returns The tag, or `undefined` for a value that is not an object or whose tag
 * is not one of the `objectTypeNames`.
 * @example
 * ```ts
 * import { getObjectType } from '@openinf/util-object';
 *
 * getObjectType(new Map()); // ↪ 'Map'
 * getObjectType([].values()); // ↪ 'Array Iterator'
 * getObjectType('text'); // ↪ undefined
 * ```
 */
export const getObjectType = (value: unknown): ObjectTypeName | undefined => {
  if (!isObjectLike(value)) {
    return undefined;
  }

  const objectTypeName = String(_toString(value)).slice(8, -1);

  if (isObjectTypeName(objectTypeName)) {
    return objectTypeName;
  }

  return undefined;
};

/**
 * An object whose tag, as `getObjectType` reports it, is `T`.
 * @since 3.0.0
 * @category Data Types and Values
 * @template T The type name.
 */
export type ObjectOfType<T extends ObjectTypeName> =
  // One brand per name, so that a union says "one of these", not "all".
  T extends ObjectTypeName ? Tagged<object, `__${T}__`> : never;

/**
 * Creates a guard that tests whether `getObjectType` reports `type` for a
 * value.
 *
 * A failed check can still be an object, so the guard refines to
 * {@link ObjectOfType} rather than excluding all objects.
 * @since 3.0.0
 * @category Data Types and Values
 * @param type The type name to test for.
 * @returns A guard for values of that type.
 * @example
 * ```ts
 * import { isObjectOfType } from '@openinf/util-object';
 *
 * const isSetLike = isObjectOfType('Set');
 *
 * isSetLike(new Set()); // ↪ true
 * isSetLike([]); // ↪ false
 * ```
 */
export function isObjectOfType<T extends ObjectTypeName>(
  type: T
): Guard<ObjectOfType<T>> {
  const guard: Guard<ObjectOfType<T>> = (
    value: unknown
  ): value is ObjectOfType<T> => getObjectType(value) === type;
  guard.expectation = `be an object of type '${type}'`;
  if (type === 'Array' || type === 'Object') {
    guard.jsonSchema = { type: type.toLowerCase() };
  }
  return guard;
}
