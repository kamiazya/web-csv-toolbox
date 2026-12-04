import { describe, expect, it } from "vitest";

/**
 * Runs against the built Node.js entry points (dist/node/*.node.js), because
 * which worker implementation an entry ends up with is decided by the build:
 * the source tree resolves it through test aliases and cannot show a wrong
 * choice. Requires `pnpm build:js`.
 */
const entries = {
  "web-csv-toolbox": "../dist/node/main.node.js",
  "web-csv-toolbox/slim": "../dist/node/slim.node.js",
};

const csv = "name,age\nAlice,42\nBob,69\n";
const expected = [
  { name: "Alice", age: "42" },
  { name: "Bob", age: "69" },
];

describe.each(Object.entries(entries))(
  "built Node.js entry %s",
  (_name, path) => {
    const load = (): Promise<typeof import("@/main.node.ts")> =>
      import(/* @vite-ignore */ new URL(path, import.meta.url).href);

    it("parses a string in a worker without a workerPool", async () => {
      const { parseString } = await load();
      const records = [];
      for await (const record of parseString(csv, {
        engine: { worker: true },
      })) {
        records.push(record);
      }
      expect(records).toEqual(expected);
    });

    it("parses binary input in a worker without a workerPool", async () => {
      const { parseBinary } = await load();
      const records = [];
      for await (const record of parseBinary(new TextEncoder().encode(csv), {
        engine: { worker: true },
      })) {
        records.push(record);
      }
      expect(records).toEqual(expected);
    });

    it("parses in a worker taken from a ReusableWorkerPool", async () => {
      const { parseString, ReusableWorkerPool } = await load();
      using pool = new ReusableWorkerPool({ maxWorkers: 1 });
      const records = [];
      for await (const record of parseString(csv, {
        engine: { worker: true, workerPool: pool },
      })) {
        records.push(record);
      }
      expect(records).toEqual(expected);
    });
  },
);
