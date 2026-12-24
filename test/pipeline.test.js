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

test("keeps a CR that is followed by more text inside the same log line", () => {
  const { buffer, lines } = collect();
  try {
    buffer.push(bytes("first\rsecond\n"));
    assert.deepEqual(lines, [{ fragment: "first\rsecond\n", newline: true }]);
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

test("shows a linenoise redraw immediately instead of splitting on CR", () => {
  const { buffer, lines } = collect();
  try {
    buffer.push(bytes("\resp> hell\x1b[0K\r\x1b[8C"));
    assert.deepEqual(lines, [{ fragment: "\resp> hell\x1b[0K\r\x1b[8C", newline: false }]);
  } finally {
    buffer.dispose();
  }
});

test("shows a dumb-mode backspace erase immediately", () => {
  const { buffer, lines } = collect();
  try {
    buffer.push(bytes("\b "));
    assert.deepEqual(lines, [{ fragment: "\b ", newline: false }]);
  } finally {
    buffer.dispose();
  }
});

test("shows a cursor-position query immediately", () => {
  const { buffer, lines } = collect();
  try {
    buffer.push(bytes("\x1b[6n"));
    assert.deepEqual(lines, [{ fragment: "\x1b[6n", newline: false }]);
  } finally {
    buffer.dispose();
  }
});
