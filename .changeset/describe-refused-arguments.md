---
'@openinf/util-errors': patch
'@openinf/util': patch
---

An error about an argument describes it better. A web stream, such as the `body`
of a `Response`, was said to be `undefined`, and a long string with line breaks
was spread over several lines. `validateOneOf` tells the allowed values apart,
where `[]` was shown as nothing, `1n` as `1`, and an object without a prototype
made it throw another error.
