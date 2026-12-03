/**
 * Main entry point for web-csv-toolbox with auto-initialization (Browser/Web version).
 *
 * This version includes base64-inlined WASM for automatic initialization.
 *
 * **Architecture:**
 * - Common exports are in `main.shared.ts`
 * - This file only contains Web-specific exports
 * - Build-time resolution: Vite plugin resolves `#/wasm/loaders/*` imports based on entry file name
 * - WASM loader selection: `.web.ts` → uses `loadWASM.web.ts` (Uint8Array.fromBase64 + fetch)
 *
 * @packageDocumentation
 */
/** biome-ignore-all assist/source/organizeImports: For sort by category */

import { setDefaultWorkerURL } from "@/worker/helpers/defaultWorkerURL.web.ts";

// ============================================================================
// Shared exports (re-export from main.shared.ts)
// ============================================================================
export * from "@/main.shared.ts";

// ============================================================================
// Web-specific: WASM functions
// ============================================================================
export * from "@/parser/api/string/parseStringToArraySyncWASM.main.web.ts";
export * from "@/wasm/WasmInstance.main.web.ts";

// ============================================================================
// Web-specific: Worker helpers
// ============================================================================
export * from "@/worker/helpers/ReusableWorkerPool.web.ts";

// ============================================================================
// Default worker for this entry: the main worker bundle, which runs the WASM parser.
// The `new URL()` lives here, not in shared code, so a bundler only emits the
// worker file of the entry an app imports. package.json lists this file in
// "sideEffects" so bundlers keep this statement.
// ============================================================================
declare const __MAIN_WEB_WORKER_PATH__: string;
setDefaultWorkerURL(
  new URL(/* @vite-ignore */ __MAIN_WEB_WORKER_PATH__, import.meta.url),
);
