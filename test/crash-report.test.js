import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { IDFMonitor } from "../lib/index.js";
import { bytes, createFakePort, createTerminal, waitFor } from "./support.js";

const fixtures = join(dirname(fileURLToPath(import.meta.url)), "fixtures");
const PANIC = readFileSync(join(fixtures, "riscv-panic.txt"), "utf8");
const ELF = readFileSync(join(fixtures, "riscv.elf"));

/**
 * Start a monitor that does not reset and does not flush partial lines during the test.
 * @param {object} [options] Extra monitor options.
 * @returns {Promise<{ monitor: IDFMonitor, port: object, terminal: object }>} Running monitor.
 */
async function startMonitor(options = {}) {
  const port = createFakePort();
  const terminal = createTerminal();
  const monitor = new IDFMonitor({
    port,
    terminal,
    noReset: true,
    flushIntervalMs: 5000,
    target: "esp32c3",
    elfFiles: [{ name: "riscv.elf", data: ELF }],
    sleep: async () => undefined,
    ...options,
  });
  await monitor.start();
  return { monitor, port, terminal };
}

/**
 * Function names from every inline location in a crash backtrace.
 * @param {Array<Array<{ func: string }>>} frames Crash-report frames.
 * @returns {string[]} Function names, in report order.
 */
function frameFunctions(frames) {
  return frames.flatMap((trace) => trace.map((frame) => frame.func));
}

test("emits crash-report from the RISC-V fixture even when decodePanic is disable", async () => {
  const { monitor, port } = await startMonitor();
  /** @type {import("../lib/types.js").CrashReportEvent[]} */
  const reports = [];
  monitor.on("crash-report", (event) => reports.push(event));
  try {
    port.push(bytes(PANIC.endsWith("\n") ? PANIC : `${PANIC}\n`));
    await waitFor(() => reports.length === 1, "crash-report");
    const report = reports[0];
    assert.equal(report.reason.kind, "guru");
    assert.match(report.reason.summary, /Store access fault/);
    assert.equal(report.pc.hex, "0x4200000a");
    assert.equal(report.elfSha256.flashed, "0123456789");
    assert.equal(report.complete, true);
    assert.match(report.text, /PC: 0x4200000a/);
    assert.match(report.text, /Store access fault/);
    assert.match(report.text, /ELF SHA256: 0123456789/);
    assert.equal(report.reset, undefined);
  } finally {
    await monitor.stop();
  }
});

test("fills RISC-V frames with store and fault when decodePanic is backtrace", async () => {
  const { monitor, port } = await startMonitor({ decodePanic: "backtrace" });
  /** @type {import("../lib/types.js").CrashReportEvent[]} */
  const reports = [];
  monitor.on("crash-report", (event) => reports.push(event));
  try {
    port.push(bytes(PANIC.endsWith("\n") ? PANIC : `${PANIC}\n`));
    await waitFor(() => reports.length === 1, "unwound crash-report");
    const names = frameFunctions(reports[0].frames);
    assert.equal(names.includes("store"), true);
    assert.equal(names.includes("fault"), true);
    assert.match(reports[0].text, /store/);
    assert.match(reports[0].text, /fault/);
  } finally {
    await monitor.stop();
  }
});

test("does not emit crash-report for a boot SHA line with no Guru session", async () => {
  const { monitor, port } = await startMonitor();
  /** @type {import("../lib/types.js").CrashReportEvent[]} */
  const reports = [];
  const hashes = [];
  monitor.on("crash-report", (event) => reports.push(event));
  monitor.on("elf-sha256", (event) => hashes.push(event));
  try {
    port.push(bytes("rst:0x1 (POWERON),boot:0x8 (SPI_FAST_FLASH_BOOT)\n"));
    port.push(bytes("ELF file SHA256: 0123456789\n"));
    await waitFor(() => hashes.length === 1, "boot sha");
    assert.equal(reports.length, 0);
  } finally {
    await monitor.stop();
  }
});

test("attaches rst:0x after the crash-report when the boot line arrives", async () => {
  const { monitor, port } = await startMonitor();
  /** @type {import("../lib/types.js").CrashReportEvent[]} */
  const reports = [];
  monitor.on("crash-report", (event) => reports.push(event));
  try {
    port.push(bytes(PANIC.endsWith("\n") ? PANIC : `${PANIC}\n`));
    await waitFor(() => reports.length === 1, "first crash-report");
    assert.equal(reports[0].reset, undefined);
    port.push(bytes("rst:0xc (RTC_SW_CPU_RST),boot:0x8 (SPI_FAST_FLASH_BOOT)\n"));
    await waitFor(() => reports.length === 2, "crash-report with reset");
    assert.equal(reports[1].id, reports[0].id);
    assert.match(reports[1].reset.rst, /0xc/);
    assert.match(reports[1].reset.boot, /0x8/);
    assert.match(reports[1].text, /Reset:/);
  } finally {
    await monitor.stop();
  }
});

test("opens a crash session on abort() was called at PC", async () => {
  const { monitor, port } = await startMonitor();
  /** @type {import("../lib/types.js").CrashReportEvent[]} */
  const reports = [];
  monitor.on("crash-report", (event) => reports.push(event));
  try {
    port.push(bytes("abort() was called at PC 0x4200000a on core 0\n"));
    port.push(bytes("ELF file SHA256: 0123456789\n"));
    await waitFor(() => reports.length === 1, "abort crash-report");
    assert.equal(reports[0].reason.kind, "abort");
    assert.equal(reports[0].pc.hex, "0x4200000a");
    assert.match(reports[0].text, /abort\(\) was called at PC 0x4200000a/);
    assert.match(reports[0].text, /ELF SHA256: 0123456789/);
  } finally {
    await monitor.stop();
  }
});
