import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { IDFMonitor, loadElf } from "../lib/index.js";
import { parseRiscvPanic, unwindPanic, unwindRiscv } from "../lib/elf/unwind.js";
import { buildElf, bytes, createFakePort, createTerminal, waitFor } from "./support.js";

const fixtures = join(dirname(fileURLToPath(import.meta.url)), "fixtures");
const PANIC = readFileSync(join(fixtures, "riscv-panic.txt"), "utf8");

/**
 * Load a fixture ELF from `test/fixtures`.
 * @param {string} name Fixture file name.
 * @returns {Promise<import("../lib/types.js").LoadedElf>} Parsed image.
 */
async function loadFixture(name) {
  return loadElf(name, readFileSync(join(fixtures, name)));
}

/**
 * Innermost function name of each unwound frame.
 * @param {import("../lib/elf/unwind.js").UnwindFrame[]} frames Unwound frames.
 * @returns {string[]} Function names, innermost first.
 */
function functions(frames) {
  return frames.flatMap((frame) => frame.locations.map((location) => location.func));
}

/**
 * Start a monitor that does not reset and does not flush partial lines during the test.
 * @param {Uint8Array} elf Application ELF.
 * @returns {Promise<{ monitor: IDFMonitor, port: object, terminal: object }>} Running monitor.
 */
async function startPanicMonitor(elf) {
  const port = createFakePort();
  const terminal = createTerminal();
  const monitor = new IDFMonitor({
    port,
    terminal,
    noReset: true,
    flushIntervalMs: 5000,
    elfFiles: [{ name: "riscv.elf", data: elf }],
    decodePanic: "backtrace",
    sleep: async () => undefined,
  });
  await monitor.start();
  return { monitor, port, terminal };
}

test("parses MEPC, RA, SP, and contiguous stack rows from the RISC-V panic fixture", () => {
  const state = parseRiscvPanic(PANIC);
  assert.ok(state);
  assert.equal(state.pc, 0x4200000a);
  assert.equal(state.registers[1], 0x4200001a);
  assert.equal(state.registers[2], 0x3fc80000);
  assert.equal(state.stackBase, 0x3fc80000);
  assert.equal(state.stack.length, 64);
});

test("unwinds the RISC-V fixture to store, fault, middle, tail, entry, and _start", async () => {
  const elf = await loadFixture("riscv.elf");
  assert.ok(elf.frameTable);
  const frames = unwindPanic(elf, PANIC);
  assert.ok(frames);
  assert.deepEqual(functions(frames), ["store", "fault", "middle", "tail", "entry", "_start"]);
  assert.equal(frames[0].locations[0].line, 6);
  assert.equal(frames[0].locations[1].func, "fault");
  assert.equal(frames[0].locations[1].line, 11);
});

test("unwinds the DWARF 5 RISC-V fixture with the same functions", async () => {
  const elf = await loadFixture("riscv-dwarf5.elf");
  const frames = unwindPanic(elf, PANIC);
  assert.ok(frames);
  assert.deepEqual(functions(frames), ["store", "fault", "middle", "tail", "entry", "_start"]);
});

test("returns no frames when MEPC is not a firmware address", async () => {
  const elf = await loadFixture("riscv.elf");
  const text = PANIC.replace("MEPC    : 0x4200000a", "MEPC    : 0x00000000");
  const state = parseRiscvPanic(text);
  assert.ok(state);
  assert.deepEqual(unwindRiscv(elf, state), []);
  assert.equal(unwindPanic(elf, text), undefined);
});

test("prints a RISC-V backtrace and hides the hex stack", async () => {
  const elf = readFileSync(join(fixtures, "riscv.elf"));
  const { monitor, port, terminal } = await startPanicMonitor(elf);
  const panics = [];
  monitor.on("panic", (event) => panics.push(event));
  try {
    port.push(bytes(PANIC.endsWith("\n") ? PANIC : `${PANIC}\n`));
    await waitFor(() => panics.length === 1, "riscv panic");
    const shown = terminal.text();
    assert.match(shown, /--- Backtrace:/);
    assert.match(shown, /--- #0 .*store/);
    assert.match(shown, /--- #1 .*\(inlined by\) fault/);
    assert.match(shown, /--- #2 .*middle/);
    assert.match(shown, /--- #3 .*tail/);
    assert.match(shown, /--- #4 .*entry/);
    assert.match(shown, /--- #5 .*_start/);
    assert.equal(shown.includes("3fc80000:"), false);
    assert.equal(shown.includes("0xa5a5a5a5"), false);
    assert.deepEqual(
      panics[0].frames.map((frame) => frame.func),
      ["store", "middle", "tail", "entry", "_start"],
    );
  } finally {
    await monitor.stop();
  }
});

test("shows the hex stack and no backtrace when MEPC is invalid", async () => {
  const elf = readFileSync(join(fixtures, "riscv.elf"));
  const { monitor, port, terminal } = await startPanicMonitor(elf);
  const panics = [];
  monitor.on("panic", (event) => panics.push(event));
  try {
    const text = PANIC.replace("MEPC    : 0x4200000a", "MEPC    : 0x00000000");
    port.push(bytes(text.endsWith("\n") ? text : `${text}\n`));
    await waitFor(() => panics.length === 1, "failed unwind");
    const shown = terminal.text();
    assert.equal(shown.includes("--- Backtrace:"), false);
    assert.equal(shown.includes("3fc80000:"), true);
    assert.equal(shown.includes("0xa5a5a5a5"), true);
  } finally {
    await monitor.stop();
  }
});

test("unwinds a RISC-V panic against a later application ELF", async () => {
  const boot = buildElf({ addr: 0x40080000, symbol: "bootloader_main" });
  const elf = readFileSync(join(fixtures, "riscv.elf"));
  const port = createFakePort();
  const terminal = createTerminal();
  const monitor = new IDFMonitor({
    port,
    terminal,
    noReset: true,
    flushIntervalMs: 5000,
    elfFiles: [
      { name: "bootloader.elf", data: boot },
      { name: "riscv.elf", data: elf },
    ],
    decodePanic: "backtrace",
    sleep: async () => undefined,
  });
  await monitor.start();
  const panics = [];
  monitor.on("panic", (event) => panics.push(event));
  try {
    port.push(bytes(PANIC.endsWith("\n") ? PANIC : `${PANIC}\n`));
    await waitFor(() => panics.length === 1, "multi-elf panic");
    assert.match(terminal.text(), /--- #0 .*store/);
    assert.match(terminal.text(), /--- #5 .*_start/);
  } finally {
    await monitor.stop();
  }
});

test("unwinds a RISC-V panic when CRLF is split after MHARTID", async () => {
  const elf = readFileSync(join(fixtures, "riscv.elf"));
  const { monitor, port, terminal } = await startPanicMonitor(elf);
  const panics = [];
  monitor.on("panic", (event) => panics.push(event));
  try {
    const text = (PANIC.endsWith("\n") ? PANIC : `${PANIC}\n`).replace(/\n/g, "\r\n");
    const marker = "MHARTID : 0x00000000  \r\n";
    const split = text.indexOf(marker) + marker.length - 1;
    assert.equal(text[split - 1], "\r");
    assert.equal(text[split], "\n");
    port.push(bytes(text.slice(0, split)));
    port.push(bytes(text.slice(split)));
    await waitFor(() => panics.length === 1, "split CRLF panic");
    const shown = terminal.text();
    assert.match(shown, /--- Backtrace:/);
    assert.match(shown, /--- #0 .*store/);
    assert.equal(shown.includes("3fc80000:"), false);
    assert.equal(shown.includes("Stack memory:"), false);
    assert.equal(panics[0].text.includes("Stack memory:"), true);
  } finally {
    await monitor.stop();
  }
});

test("prints the DWARF 5 RISC-V backtrace", async () => {
  const elf = readFileSync(join(fixtures, "riscv-dwarf5.elf"));
  const { monitor, port, terminal } = await startPanicMonitor(elf);
  const panics = [];
  monitor.on("panic", (event) => panics.push(event));
  try {
    port.push(bytes(PANIC.endsWith("\n") ? PANIC : `${PANIC}\n`));
    await waitFor(() => panics.length === 1, "dwarf5 panic");
    const shown = terminal.text();
    assert.match(shown, /--- Backtrace:/);
    assert.match(shown, /--- #3 .*tail/);
    assert.match(shown, /--- #4 .*entry/);
    assert.equal(shown.includes("3fc80000:"), false);
  } finally {
    await monitor.stop();
  }
});
