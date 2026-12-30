---
'@openinf/assert': patch
'@openinf/util-core': patch
---

Assertion messages no longer go by the tag that an object gives itself. An
object whose `Symbol.toStringTag` throws when it is read is shown by the text
its `toString` gives, and in a browser a `Date` tagged `Object` is shown with
its time.
