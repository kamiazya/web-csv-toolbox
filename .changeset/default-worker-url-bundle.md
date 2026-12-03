---
"web-csv-toolbox": patch
---

Fix the browser worker failing to start in bundlers when no `workerURL` is given, and give each entry its own default worker.

Without `workerURL`, the browser worker loaded `dist/worker.web.js`, an unbundled module with relative imports. Bundlers such as webpack copy the file such a URL names on its own, so the worker could not load `./worker/helpers/worker.shared.js` and parsing failed with "An error occurred while parsing the CSV data."

In browsers and Deno, the default is now a self-contained bundle chosen by the entry you import: `web-csv-toolbox` uses the main worker bundle (with WASM), and `web-csv-toolbox/slim` uses the slim worker bundle, which parses with JavaScript. A bundler emits only that one file. With slim, pass `workerURL` from `web-csv-toolbox/worker` to use WASM inside a worker, as before. Node.js is unchanged: both entries use `dist/node/worker.node.js`.
