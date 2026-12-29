---
'@openinf/assert': patch
'@openinf/util-core': patch
---

In Firefox, `copyError` now keeps the stack, which was lost. In Firefox and
Safari, an assertion message that shows an error inside another value now gives
the error's name and message, not only its stack. In every browser, such a
message shows the elements of a typed array and the bytes of a buffer, and no
longer takes seconds for a big one. `isDeepEqual` is faster on values that hold
one big typed array many times.
