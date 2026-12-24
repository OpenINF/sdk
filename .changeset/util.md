---
'@openinf/util': minor
---

First release: everything in `@openinf/util-core`, `@openinf/util-number`,
`@openinf/util-date` and `@openinf/util-string` under one name, together with
validators for function arguments, such as `validateString` and `validateOneOf`,
and `isTruthy` and `isBrowser`. A validator throws one of the errors in
`@openinf/util-errors`, and narrows the argument when it passes.
