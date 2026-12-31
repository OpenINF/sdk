---
'@openinf/util-core': patch
---

Guards from `hasInterface` answer several times faster. A guard now reads its
validators once, when it is first used, so adding one to the object afterwards
has no effect.
