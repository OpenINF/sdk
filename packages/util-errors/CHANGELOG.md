# @openinf/util-errors

## 3.0.0

### Major Changes

- a13c5a2: First release from the OpenINF SDK repository.

  **Breaking changes:**

  - Node.js 22.12.0 or newer is required, and the package can only be imported
    from its root. Both `import` and `require` work.
  - The stack and `toString()` include the code, as Node.js errors do:
    `InvalidArgTypeError [ERR_INVALID_ARG_TYPE]: ...`.
  - `InvalidArgValueError` begins `The argument "x"`, the wording Node.js uses,
    rather than `The "x" argument`.
  - `InvalidReturnTypeError` and `InvalidReturnValueError` no longer take an
    unused first argument. The name of the function comes first.

  **Fixed:**

  - Messages no longer cut the first and last characters off the value received,
    which reported `1` as an empty string. A string, bigint or symbol longer
    than 25 characters is still shortened.

  **Added:**

  - The package can be bundled for a browser.
  - `OutOfRangeError`, for a value outside the accepted range.
  - `MissingArgsError` accepts an array of alternatives for an argument.

### Patch Changes

- Updated dependencies [a13c5a2]
- Updated dependencies [a13c5a2]
- Updated dependencies [a13c5a2]
- Updated dependencies [a13c5a2]
  - @openinf/assert@3.0.0
  - @openinf/util-core@3.0.0
  - @openinf/util-object@3.0.0
  - @openinf/util-text@3.0.0
