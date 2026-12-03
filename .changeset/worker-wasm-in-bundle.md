---
"web-csv-toolbox": patch
---

Fix the WASM engine in workers silently falling back to JavaScript.

The worker bundles loaded the WASM parser from a source path (`../../parser/api/string/parseStringToArraySyncWASM.main.node.ts`) that does not exist in the published package, so the import failed and the worker used the JavaScript parser. The main worker bundles now include the WASM parser. The slim worker bundles are unchanged: slim never auto-initializes WASM, so they still use the JavaScript parser in a worker.
