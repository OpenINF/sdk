---
'@openinf/util-types': patch
---

In Firefox before 146, `isFinalizationRegistry` no longer answers `false` for
every `FinalizationRegistry`, and `canBeHeldWeakly` no longer answers `true` for
symbols, which that browser refuses to hold weakly.
