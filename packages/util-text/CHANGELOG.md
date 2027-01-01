# @openinf/util-text

## 3.2.0

### Patch Changes

- Updated dependencies
  - @openinf/util-core@3.2.0
  - @openinf/util-object@3.2.0

## 3.1.0

### Patch Changes

- Updated dependencies
  - @openinf/util-object@3.1.0
  - @openinf/util-core@3.1.0

## 3.0.0

### Major Changes

- a13c5a2: First release from the OpenINF SDK repository.

  **Breaking changes:**

  - Node.js 22.12.0 or newer is required, and the package can only be imported
    from its root. Both `import` and `require` work.

  **Security:**

  - `mdCodeSpans2html` escapes HTML inside a code span, and takes time in
    proportion to its input. Crafted backticks could stall it for seconds.

  **Fixed:**

  - `mdCodeSpans2html` converts each code span to its own text. It repeated the
    text of the first one in every other, and threw where there was none.

  **Added:**

  - The package can be bundled for a browser, where `curlyQuote` and `ellipsify`
    use Unicode characters.
  - `blueify`, `italicize`, `redden`, `underline` and `yellow` style text in the
    console of Chromium browsers. Text for a page should not go through them.
  - `stringify`, a short, readable representation of any value.

  The package no longer depends on `cli-color`, `has-unicode` or
  `supports-ansi`.

### Patch Changes

- Updated dependencies [a13c5a2]
  - @openinf/util-core@3.0.0
  - @openinf/util-object@3.0.0
