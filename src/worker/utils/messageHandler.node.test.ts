import { describe, expect, it } from "vitest";
import { EnginePresets } from "@/engine/config/EnginePresets.ts";
import { parseBinary } from "@/parser/api/binary/parseBinary.ts";
import { parseBlob } from "@/parser/api/file/parseBlob.ts";
import { parseString } from "@/parser/api/string/parseString.ts";
import { ReusableWorkerPool } from "@/worker/helpers/ReusableWorkerPool.node.ts";

/**
 * Records parsed in a worker arrive on the main thread as individual
 * messages. A consumer that waits for a timer, I/O or the network between
 * records is not listening while most of them arrive, so every record has to
 * be kept until the consumer asks for it.
 *
 * These tests run against a real worker thread (the built
 * dist/node/worker.node.js) with the main-thread code loaded from source.
 */

const ROWS = 500;
const csv = `id,value\n${Array.from({ length: ROWS }, (_, i) => `${i},v${i}`).join("\n")}\n`;
const expected = Array.from({ length: ROWS }, (_, i) => ({
  id: String(i),
  value: `v${i}`,
}));

const nextMacrotask = () => new Promise<void>((r) => setTimeout(r, 0));

/** Collect records, yielding to the event loop after each one. */
async function collectSlowly<T>(records: AsyncIterable<T>): Promise<T[]> {
  const collected: T[] = [];
  for await (const record of records) {
    await nextMacrotask();
    collected.push(record);
  }
  return collected;
}

const engines = {
  "worker: true": () => ({ worker: true }) as const,
  "responsive preset": () => EnginePresets.responsive(),
  "balanced preset (stream-transfer)": () => EnginePresets.balanced(),
  "memoryEfficient preset": () => EnginePresets.memoryEfficient(),
  "responsiveFast preset (worker + WASM)": () => EnginePresets.responsiveFast(),
};

describe("worker execution with a consumer that awaits between records", () => {
  describe.each(Object.entries(engines))("%s", (_name, engine) => {
    it("delivers every record of a string in order", async () => {
      const records = await collectSlowly(
        parseString(csv, { engine: engine() }),
      );
      expect(records).toEqual(expected);
    });

    it("delivers every record of a Uint8Array in order", async () => {
      const records = await collectSlowly(
        parseBinary(new TextEncoder().encode(csv), { engine: engine() }),
      );
      expect(records).toEqual(expected);
    });

    it("delivers every record of an ArrayBuffer in order", async () => {
      const records = await collectSlowly(
        parseBinary(new TextEncoder().encode(csv).buffer, {
          engine: engine(),
        }),
      );
      expect(records).toEqual(expected);
    });

    it("delivers every record of a Blob in order", async () => {
      const records = await collectSlowly(
        parseBlob(new Blob([csv], { type: "text/csv" }), {
          engine: engine(),
        }),
      );
      expect(records).toEqual(expected);
    });
  });

  it("delivers every record when the worker comes from a pool", async () => {
    using pool = new ReusableWorkerPool({ maxWorkers: 1 });
    const records = await collectSlowly(
      parseString(csv, { engine: { worker: true, workerPool: pool } }),
    );
    expect(records).toEqual(expected);
  });

  it("delivers the records before a parse error, then throws the error", async () => {
    // The last row has more fields than the header allows.
    const broken = `${csv}${ROWS},v${ROWS},extra,extra\n`;
    const collected: unknown[] = [];
    await expect(
      (async () => {
        for await (const record of parseString(broken, {
          engine: { worker: true },
          maxFieldCount: 2,
        })) {
          await nextMacrotask();
          collected.push(record);
        }
      })(),
    ).rejects.toThrow();
    expect(collected).toEqual(expected);
  });

  it("throws AbortError when aborted while the consumer is busy", async () => {
    const controller = new AbortController();
    const collected: unknown[] = [];
    await expect(
      (async () => {
        for await (const record of parseString(csv, {
          engine: { worker: true },
          signal: controller.signal,
        })) {
          collected.push(record);
          if (collected.length === 3) {
            controller.abort();
          }
          await nextMacrotask();
        }
      })(),
    ).rejects.toMatchObject({ name: "AbortError" });
    expect(collected).toEqual(expected.slice(0, 3));
  });

  it("keeps a pooled worker usable after the consumer breaks out early", async () => {
    using pool = new ReusableWorkerPool({ maxWorkers: 1 });
    const engine = { worker: true, workerPool: pool } as const;
    const first: unknown[] = [];
    for await (const record of parseString(csv, { engine })) {
      await nextMacrotask();
      first.push(record);
      if (first.length === 3) break;
    }
    expect(first).toEqual(expected.slice(0, 3));

    const second = await collectSlowly(parseString(csv, { engine }));
    expect(second).toEqual(expected);
  });
});
