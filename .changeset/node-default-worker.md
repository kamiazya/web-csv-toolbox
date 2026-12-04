---
"web-csv-toolbox": patch
---

Fix worker execution in Node.js failing when no `workerPool` is passed.

In Node.js, `engine: { worker: true }` without a `workerPool` always failed with "An error occurred while parsing the CSV data." (cause: "No default worker URL is registered"), because the shared code that creates a one-off worker was built with the browser implementation. Only workers taken from a `ReusableWorkerPool` worked.

The Node.js entries of `web-csv-toolbox` and `web-csv-toolbox/slim` now create one-off workers with `node:worker_threads`, using `dist/node/worker.node.js` by default, as the documentation describes. Browsers are unchanged.
