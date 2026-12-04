import { describe, expect, it } from "vitest";
import { EnginePresets } from "@/engine/config/EnginePresets.ts";
import { parseBinary } from "@/parser/api/binary/parseBinary.ts";
import { parseBlob } from "@/parser/api/file/parseBlob.ts";
import { parseString } from "@/parser/api/string/parseString.ts";

/**
 * Browser counterpart of messageHandler.node.test.ts: a consumer that waits
 * for a macrotask between records must still receive every record parsed in
 * a Web Worker, in order.
 */

const ROWS = 500;
const csv = `id,value\n${Array.from({ length: ROWS }, (_, i) => `${i},v${i}`).join("\n")}\n`;
const expected = Array.from({ length: ROWS }, (_, i) => ({
  id: String(i),
  value: `v${i}`,
}));

const nextMacrotask = () => new Promise<void>((r) => setTimeout(r, 0));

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
  "balanced preset (stream-transfer)": () => EnginePresets.balanced(),
};

describe.skipIf(typeof window === "undefined")(
  "worker execution with a consumer that awaits between records",
  () => {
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
  },
);
