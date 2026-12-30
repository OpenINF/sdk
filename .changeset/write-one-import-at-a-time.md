---
'@openinf/gh-file-importer': patch
---

Two imports written to the same file at the same time no longer leave a mixture
of both. Importing two URLs that both end in `README.md` with `Promise.all`
could do that. The file now holds one of them whole. Give each a `destPath` to
keep both.
