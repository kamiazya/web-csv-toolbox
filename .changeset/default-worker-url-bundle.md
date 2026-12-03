---
"web-csv-toolbox": patch
---

Fix the browser worker failing to start in bundlers when no `workerURL` is given.

Without `workerURL`, the browser worker loaded `dist/worker.web.js`, an unbundled module with relative imports. Bundlers such as webpack copy the file such a URL names on its own, so the worker could not load `./worker/helpers/worker.shared.js` and parsing failed with "An error occurred while parsing the CSV data." The default now points at the self-contained `dist/worker.web.bundle.js`.
