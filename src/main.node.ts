/**
 * Main entry point for web-csv-toolbox with auto-initialization (Node.js version).
 *
 * This version includes base64-inlined WASM for automatic initialization,
 * optimized for Node.js environment.
 *
 * **Architecture:**
 * - Common exports are in `main.shared.ts`
 * - This file only contains Node.js-specific exports
 * - Build-time resolution: Vite plugin resolves `#/wasm/loaders/*` imports based on entry file name
 * - WASM loader selection: `.node.ts` → uses `loadWASM.node.ts` (Buffer.from + fs.readFile)
 *
 * @packageDocumentation
 */
/** biome-ignore-all assist/source/organizeImports: For sort by category */

import { createWorker } from "@/worker/helpers/createWorker.node.ts";
import { setDefaultCreateWorker } from "@/worker/helpers/defaultCreateWorker.ts";

// ============================================================================
// Shared exports (re-export from main.shared.ts)
// ============================================================================
export * from "@/main.shared.ts";

// ============================================================================
// Node.js-specific: WASM functions
// ============================================================================
export * from "@/parser/api/string/parseStringToArraySyncWASM.main.node.ts";
export * from "@/wasm/WasmInstance.main.node.ts";

// ============================================================================
// Node.js-specific: Worker helpers
// ============================================================================
export * from "@/worker/helpers/ReusableWorkerPool.node.ts";

// ============================================================================
// Node.js-specific: workers created without a `workerPool` use worker_threads.
// The registration lives here because shared modules are built once for all
// runtimes. package.json lists this file in "sideEffects" so bundlers keep
// this statement.
// ============================================================================
setDefaultCreateWorker(createWorker);
