import assert from "node:assert/strict";
import { test } from "node:test";
import { LineBuffer } from "../lib/output/pipeline.js";
import { bytes } from "./support.js";

/**
 * Collect fragments emitted by a line buffer.
 * @param {number} flushIntervalMs Quiet time before a partial line is shown.
 * @returns {{ buffer: LineBuffer, lines: Array<{ fragment: string, newline: boolean }> }} Buffer and its output.
 */
function collect(flushIntervalMs = 5000) {
  /** @type {Array<{ fragment: string, newline: boolean }>} */
  const lines = [];
  const buffer = new LineBuffer(
    {
      push(fragment, newline) {
        lines.push({ fragment, newline });
      },
      decodeWarning() {},
    },
    flushIntervalMs,
    () => false,
  );
  return { buffer, lines };
}

test("joins a CRLF split across two reads into one line", () => {
  const { buffer, lines } = collect();
  try {
    buffer.push(bytes("MHARTID : 0x00000000  \r"));
    assert.deepEqual(lines, []);
    buffer.push(bytes("\n\r\nStack memory:\r\n"));
    assert.deepEqual(lines, [
      { fragment: "MHARTID : 0x00000000  \r\n", newline: true },
      { fragment: "\r\n", newline: true },
      { fragment: "Stack memory:\r\n", newline: true },
    ]);
  } finally {
    buffer.dispose();
  }
});

test("still splits a lone CR that is followed by more text", () => {
  const { buffer, lines } = collect();
  try {
    buffer.push(bytes("first\rsecond\n"));
    assert.deepEqual(lines, [
      { fragment: "first\r", newline: true },
      { fragment: "second\n", newline: true },
    ]);
  } finally {
    buffer.dispose();
  }
});

test("flushes a trailing CR as a partial line after the quiet interval", async () => {
  const { buffer, lines } = collect(40);
  try {
    buffer.push(bytes("prompt\r"));
    assert.deepEqual(lines, []);
    await new Promise((resolve) => setTimeout(resolve, 80));
    assert.deepEqual(lines, [{ fragment: "prompt\r", newline: false }]);
  } finally {
    buffer.dispose();
  }
});
