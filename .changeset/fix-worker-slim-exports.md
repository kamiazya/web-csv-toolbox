---
"web-csv-toolbox": patch
---

Fix `web-csv-toolbox/worker/slim` export targets that pointed to files not included in the package

The non-`import` conditions of `./worker/slim` (`bundler`, `deno`, `node`, `browser`, `default`) referenced `dist/worker.slim.web.js`, `dist/node/worker.slim.node.js`, and `dist/worker.slim*.d.ts`, which the build never emits. As a result, resolving `web-csv-toolbox/worker/slim` without the `import` condition failed, for example `new URL('web-csv-toolbox/worker/slim', import.meta.url)` in Webpack 5 and `require.resolve('web-csv-toolbox/worker/slim')`, and TypeScript could not find its types.

- Point every `./worker/slim` condition at the slim worker bundles (`dist/worker.slim.web.bundle.js`, `dist/node/worker.slim.node.bundle.js`), which are the only slim worker builds
- Point `./worker/slim` types at the existing worker declarations (`dist/worker.web.d.ts`, `dist/worker.node.d.ts`)
- Point `./worker` `import.types` at `dist/worker.web.d.ts` instead of the missing `dist/worker.d.ts`
