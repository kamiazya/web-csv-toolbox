// Fails when a built worker bundle imports a path that only exists in the
// source tree. The bundles are single files: a dynamic import of a `.ts` path
// survives the build unresolved, throws at runtime, and the worker silently
// falls back to the JavaScript parser. The main-variant bundles must instead
// carry the WASM parser inline.
import { readFileSync } from "node:fs";

const bundles = {
  "dist/worker.web.bundle.js": { inlinesWasm: true },
  "dist/node/worker.node.bundle.js": { inlinesWasm: true },
  "dist/worker.slim.web.bundle.js": { inlinesWasm: false },
  "dist/node/worker.slim.node.bundle.js": { inlinesWasm: false },
};

const problems = [];
for (const [file, { inlinesWasm }] of Object.entries(bundles)) {
  const source = readFileSync(file, "utf8");
  // The slim variant imports its WASM parser at runtime on purpose (slim
  // never auto-initializes WASM), so only the main bundles are held to this.
  if (inlinesWasm) {
    for (const [path] of source.matchAll(/"[^"\n]*\.ts"/g)) {
      problems.push(`${file}: references a source path ${path}`);
    }
    if (!source.includes("parseStringToArraySyncWASM:function")) {
      problems.push(`${file}: does not inline parseStringToArraySyncWASM`);
    }
  }
}

if (problems.length > 0) {
  console.error("Worker bundle check failed:");
  for (const problem of problems) console.error(`  ${problem}`);
  process.exit(1);
}
console.log(`Checked ${Object.keys(bundles).length} worker bundles.`);
