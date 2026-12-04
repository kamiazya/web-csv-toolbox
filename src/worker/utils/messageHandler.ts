import type { DEFAULT_DELIMITER, DEFAULT_QUOTATION } from "@/core/constants.ts";
import type {
  CSVBinary,
  ParseBinaryOptions,
  ParseOptions,
} from "@/core/types.ts";
import { addListener, removeListener } from "@/worker/utils/workerUtils.ts";

/**
 * Message to send to worker.
 *
 * @internal
 */
export interface WorkerMessage {
  id: number;
  type: string;
  data: string | CSVBinary | ReadableStream<string>;
  options?: Record<string, unknown> | undefined;
  useWASM?: boolean | undefined;
}

/**
 * Stream response from worker.
 * @internal
 */
interface StreamResponse<T = unknown> {
  id: number;
  type: "record" | "done" | "error";
  record?: T;
  error?: string;
}

/**
 * Send a message to worker and receive streaming response.
 * Handles abort signals, cleanup, and error handling.
 *
 * @internal
 */
export async function* sendWorkerMessage<
  T,
  Header extends ReadonlyArray<string> = readonly string[],
  Delimiter extends string = DEFAULT_DELIMITER,
  Quotation extends string = DEFAULT_QUOTATION,
>(
  worker: Worker,
  message: WorkerMessage,
  options?:
    | ParseOptions<Header, Delimiter, Quotation>
    | ParseBinaryOptions<Header, Delimiter, Quotation>,
  transfer?: Transferable[],
): AsyncIterableIterator<T> {
  // Records are kept here until the consumer asks for them. The consumer may
  // be busy (awaiting a timer, I/O, ...) while the worker keeps posting, so a
  // record must never depend on someone waiting at the moment it arrives.
  let pending: T[] = [];
  let done = false;
  let aborted = false;
  let error: Error | null = null;
  let wake: (() => void) | null = null;

  const notify = () => {
    if (wake) {
      const resolve = wake;
      wake = null;
      resolve();
    }
  };

  const handler = (event: MessageEvent) => {
    const data = event.data as StreamResponse<T>;
    if (data.id === message.id && !aborted) {
      if (data.type === "record" && data.record !== undefined) {
        pending.push(data.record);
      } else if (data.type === "done") {
        done = true;
      } else if (data.type === "error") {
        error = new Error(data.error);
        done = true;
      }
      notify();
    }
  };

  let cleanedUp = false;
  const cleanup = () => {
    if (cleanedUp) return;
    cleanedUp = true;
    removeListener(worker, "message", handler);
    removeListener(worker, "error", errorHandler);
    if (options?.signal) {
      options.signal.removeEventListener("abort", abortHandler);
    }
  };

  const errorHandler = (err: ErrorEvent) => {
    error = new Error(err.message);
    done = true;
    notify();
  };

  const abortHandler = () => {
    try {
      worker.postMessage({ id: message.id, type: "abort" });
    } catch {
      // Ignore errors if worker is already terminated
    }
    // Abort stops delivery at once: records not yet handed out are dropped.
    aborted = true;
    pending = [];
    error = new DOMException("Aborted", "AbortError");
    done = true;
    notify();
  };

  addListener(worker, "message", handler);
  addListener(worker, "error", errorHandler);

  // Wire abort signal if present
  if (options?.signal) {
    if (options.signal.aborted) {
      cleanup();
      throw new DOMException("Aborted", "AbortError");
    }
    options.signal.addEventListener("abort", abortHandler);
  }

  // Send message
  try {
    if (transfer) {
      worker.postMessage(message, transfer);
    } else {
      worker.postMessage(message);
    }
  } catch (err) {
    cleanup();
    throw err;
  }

  // Yield records in arrival order. An error or the end of the stream is
  // reported only after the records received before it have been delivered.
  try {
    while (true) {
      if (pending.length > 0) {
        const batch = pending;
        pending = [];
        for (const record of batch) {
          if (aborted) break;
          yield record;
        }
        continue;
      }
      if (error) {
        throw error;
      }
      if (done) {
        break;
      }
      await new Promise<void>((resolve) => {
        wake = resolve;
      });
    }
  } finally {
    cleanup();
  }
}
