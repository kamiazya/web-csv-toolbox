/**
 * The worker factory used when a caller passes no `workerPool`.
 *
 * Shared modules are built once and serve every runtime, so they cannot pick
 * a runtime-specific `createWorker` at build time. The Node.js entry points
 * register theirs here; without a registration the build-time default (the
 * browser implementation) is used.
 *
 * @internal
 */
export type CreateWorker = (workerURL?: string | URL) => Promise<Worker>;

let defaultCreateWorker: CreateWorker | undefined;

/** @internal */
export function setDefaultCreateWorker(createWorker: CreateWorker): void {
  defaultCreateWorker = createWorker;
}

/** @internal */
export function getDefaultCreateWorker(): CreateWorker | undefined {
  return defaultCreateWorker;
}
