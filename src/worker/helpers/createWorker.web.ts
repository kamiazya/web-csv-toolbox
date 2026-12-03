/**
 * Create a Worker instance for browser/Deno environment.
 *
 * @internal
 * @param workerURL Custom worker URL or undefined to use bundled worker
 * @returns Worker instance
 */
/**
 * Build-time constant injected by vite.config.ts.
 * @internal
 */
declare const __DEFAULT_WEB_WORKER_PATH__: string;

export async function createWorker(workerURL?: string | URL): Promise<Worker> {
  // Use @vite-ignore to prevent Vite from inlining the worker as a data URL.
  // In the published package, import.meta.url points to
  // dist/worker/helpers/createWorker.web.js and the path is the single-file
  // dist/worker.web.bundle.js: a bundler copies the file this URL names as an
  // asset on its own, and the unbundled dist/worker.web.js cannot resolve its
  // relative imports from there. Dev and tests use the source entry
  // (see __DEFAULT_WEB_WORKER_PATH__ in vite.config.ts).
  const url =
    workerURL ||
    new URL(/* @vite-ignore */ __DEFAULT_WEB_WORKER_PATH__, import.meta.url);

  try {
    return new Worker(url, { type: "module" });
  } catch (error) {
    const message = [
      "Failed to create Worker.",
      "",
      "In bundled environments (Vite, webpack, etc.), you must explicitly provide workerURL:",
      "",
      "Option 1: Create a worker entry file (recommended)",
      "  // csv-worker.ts",
      '  export * from "web-csv-toolbox/worker";',
      "",
      "  // vite.config.ts",
      "  build: {",
      "    rollupOptions: {",
      "      input: {",
      '        main: "index.html",',
      '        worker: "csv-worker.ts"',
      "      }",
      "    }",
      "  }",
      "",
      "  // Usage",
      '  new ReusableWorkerPool({ workerURL: "./worker.js" })',
      "",
      "Option 2: Copy worker files and dependencies to dist/",
      "  See: https://github.com/kamiazya/web-csv-toolbox/tree/main/examples/vite-bundle-worker-main",
      "",
      `Original error: ${error}`,
    ].join("\n");

    throw new Error(message);
  }
}
