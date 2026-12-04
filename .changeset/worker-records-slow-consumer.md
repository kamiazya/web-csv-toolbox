---
"web-csv-toolbox": patch
---

Fix records going missing when parsing in a worker and awaiting inside the loop.

With worker execution (`engine: { worker: true }` and every worker preset), string, binary, `Blob` and `File` input is parsed in the worker and each record is sent back as a message. A record was only handed to the consumer if the consumer was already waiting for it. When the body of a `for await` loop awaited a timer, I/O or a network call, the records that arrived in the meantime were not kept, so the loop finished early with only part of the data and no error.

Records are now kept in arrival order until the consumer asks for them, so every record is delivered exactly once, however long the loop body takes.

Two related cases behave correctly now as well: a parse error reported by the worker while the consumer is busy is thrown after the records that preceded it (it used to be lost, ending the loop normally), and aborting through `signal` while the consumer is busy rejects with `AbortError` (it also used to end the loop normally).

Stream input (`parseStringStream`, `parseBinaryStream`, `parseResponse`, `parseRequest`) and the `toArray` helpers were not affected.
