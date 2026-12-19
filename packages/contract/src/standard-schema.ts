// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.

// The shape of version 1 of the Standard Schema interface
// (https://standardschema.dev), declared here so that a contract can be handed
// to any library that accepts a Standard Schema without this package depending
// on one. Only the members a contract fills in are declared.

/**
 * A problem found by a Standard Schema's `validate`.
 * @category Testing and Comparison Operations
 */
export interface StandardSchemaIssue {
  /**
   * What is wrong, as a sentence.
   */
  readonly message: string;
  /**
   * Where the problem is, as property keys from the validated value.
   */
  readonly path?: readonly PropertyKey[];
}

/**
 * The result of a Standard Schema's `validate`: the value when it passed, or
 * the issues found when it did not.
 * @category Testing and Comparison Operations
 */
export type StandardSchemaResult<Output> =
  | { readonly value: Output; readonly issues?: undefined }
  | { readonly issues: readonly StandardSchemaIssue[] };

/**
 * A value that implements version 1 of the Standard Schema interface.
 * @category Testing and Comparison Operations
 */
export interface StandardSchemaV1<Input = unknown, Output = Input> {
  /**
   * The Standard Schema properties.
   */
  readonly '~standard': {
    /**
     * The version of the interface, always 1.
     */
    readonly version: 1;
    /**
     * The library that made the schema.
     */
    readonly vendor: string;
    /**
     * Validates an unknown value.
     * @param value The value to validate.
     * @returns The value, or the issues found.
     */
    readonly validate: (value: unknown) => StandardSchemaResult<Output>;
    /**
     * The input and output types, for type inference only.
     */
    readonly types?: { readonly input: Input; readonly output: Output };
  };
}
