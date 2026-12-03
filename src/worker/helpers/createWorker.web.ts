import { getDefaultWorkerURL } from "@/worker/helpers/defaultWorkerURL.web.ts";

/**
 * Create a Worker instance for browser/Deno environment.
 *
 * @internal
 * @param workerURL Custom worker URL or undefined to use bundled worker
 * @returns Worker instance
 */
/**
 * Build-time constant injected by vite.config.ts: true in dev and tests,
 * false in the published build.
 * @internal
 */
declare const __SOURCE_WORKER_FALLBACK__: boolean;

export async function createWorker(workerURL?: string | URL): Promise<Worker> {
  // The default comes from the entry point the app imported (see
  // defaultWorkerURL.web.ts). Code that reaches this module without going
  // through an entry, as the tests do, falls back to the source worker entry
  // in dev and tests only; the published build has no fallback, so a bundler
  // never emits a worker file the app did not ask for.
  let url: string | URL | undefined = workerURL || getDefaultWorkerURL();
  if (!url && __SOURCE_WORKER_FALLBACK__) {
    url = new URL(/* @vite-ignore */ "../../worker.web.js", import.meta.url);
  }
  if (!url) {
    throw new Error(
      "No default worker URL is registered. Import from 'web-csv-toolbox' or 'web-csv-toolbox/slim', or pass workerURL.",
    );
  }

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
