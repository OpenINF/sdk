import assert from 'assert';

const { strict } = assert;

export default strict;
export const {
  deepStrictEqual,
  doesNotThrow,
  fail,
  match,
  notStrictEqual,
  ok,
  rejects,
  strictEqual,
  throws,
} = strict;
