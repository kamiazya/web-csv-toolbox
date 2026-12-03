/**
 * The worker URL used when a caller passes no `workerURL` (browser/Deno).
 *
 * Each entry point registers its own default: `web-csv-toolbox` the main
 * worker bundle (with WASM), `web-csv-toolbox/slim` the slim one. Keeping the
 * `new URL()` in the entry, rather than in shared code, means a bundler only
 * emits the worker file of the entry an app actually imports.
 *
 * @internal
 */
let defaultWorkerURL: URL | undefined;

/** @internal */
export function setDefaultWorkerURL(url: URL): void {
  defaultWorkerURL = url;
}

/** @internal */
export function getDefaultWorkerURL(): URL | undefined {
  return defaultWorkerURL;
}
