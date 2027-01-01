# @openinf/util-md-table

## 3.2.0

No changes in this release.

## 3.1.0

No changes in this release.

## 3.0.0

### Major Changes

- a13c5a2: First release from the OpenINF SDK repository.

  **Breaking changes:**

  - Node.js 22.12.0 or newer is required, and the package can only be imported
    from its root. Both `import` and `require` work.
  - A row with fewer cells than the header leaves the remaining properties out,
    rather than setting them to `undefined`.

  **Fixed:**

  - An empty cell is an empty string in its own column. It was dropped, which
    moved every cell after it one column to the left.
  - A pipe escaped as `\|` no longer ends the cell, and is returned as `|`.
