import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { test } from "node:test";

import { IDFMonitor } from "../lib/index.js";
import { buildElf, bytes, createFakePort, createTerminal, waitFor } from "./support.js";

/** A core file as ESP-IDF writes one. */
const CORE = new Uint8Array(readFileSync(new URL("fixtures/riscv-core.elf", import.meta.url)));
const ELF = readFileSync(new URL("fixtures/riscv.elf", import.meta.url));
const XTENSA_ELF = readFileSync(new URL("fixtures/xtensa.elf", import.meta.url));
const ESP32C3 = 5;
const ESP32 = 0;

/**
 * The core file with the header and checksum ESP-IDF's ELF format version `dump` puts around it.
 * @param {Uint8Array} elf Bare ELF core file.
 * @param {number} dump ELF dump version, low half of the header version word.
 * @param {number} header Header size in bytes.
 * @param {"sha256" | "crc32"} checksum Checksum kind for this version.
 * @returns {Uint8Array} Wrapped dump.
 */
function wrap(elf, dump, header, checksum) {
  const size = checksum === "sha256" ? 32 : 4;
  const out = new Uint8Array(header + elf.length + size);
  const view = new DataView(out.buffer);
  view.setUint32(0, out.length, true);
  view.setUint32(4, (ESP32C3 << 16) | dump, true);
  out.set(elf, header);
  const body = out.subarray(0, header + elf.length);
  if (checksum === "sha256") {
    out.set(createHash("sha256").update(body).digest(), header + elf.length);
  } else {
    view.setUint32(header + elf.length, crc32(body), true);
  }
  return out;
}

/**
 * CRC-32 matching ESP-IDF's `esp_rom_crc32_le`.
 * @param {Uint8Array} data Bytes to hash.
 * @returns {number} Unsigned CRC-32.
 */
function crc32(data) {
  let crc = 0xffffffff;
  for (const byte of data) {
    crc ^= byte;
    for (let k = 0; k < 8; k++) {
      crc = crc & 1 ? 0xedb88320 ^ (crc >>> 1) : crc >>> 1;
    }
  }
  return (crc ^ 0xffffffff) >>> 0;
}

/**
 * The dump as the panic handler prints it: 48 bytes per base64 line.
 * @param {Uint8Array} dump Wrapped dump bytes.
 * @returns {string[]} Base64 lines.
 */
function printedLines(dump) {
  const lines = [];
  for (let at = 0; at < dump.length; at += 48) {
    lines.push(Buffer.from(dump.subarray(at, at + 48)).toString("base64"));
  }
  return lines;
}

/**
 * Start a monitor that does not reset and does not flush partial lines during the test.
 * @param {Uint8Array} [elf] Application ELF. Defaults to the RISC-V fixture.
 * @returns {Promise<{ monitor: IDFMonitor, port: object, terminal: object }>} Running monitor.
 */
async function startMonitor(elf = ELF, extra = {}) {
  const port = createFakePort();
  const terminal = createTerminal();
  const monitor = new IDFMonitor({
    port,
    terminal,
    noReset: true,
    flushIntervalMs: 5000,
    elfFiles: extra.elfFiles ?? [{ name: extra.name ?? "riscv.elf", data: elf }],
    sleep: async () => undefined,
  });
  await monitor.start();
  return { monitor, port, terminal };
}

/**
 * Feed a printed UART dump, including the START and END banners.
 * @param {object} port Fake serial port.
 * @param {string[]} lines Base64 body lines.
 * @returns {void}
 */
function pushDump(port, lines) {
  port.push(bytes("================= CORE DUMP START =================\n"));
  for (const line of lines) {
    port.push(bytes(`${line}\n`));
  }
  port.push(bytes("================= CORE DUMP END =================\n"));
}

test("prints panic details, a SHA warning, and a RISC-V backtrace from a UART core dump", async () => {
  const { monitor, port, terminal } = await startMonitor();
  /** @type {string[]} */
  const dumps = [];
  monitor.on("coredump", (event) => dumps.push(event.base64));
  try {
    const lines = printedLines(wrap(CORE, 0x0104, 12, "sha256"));
    pushDump(port, lines);
    await waitFor(() => dumps.length === 1, "coredump event");
    await waitFor(
      () => terminal.text().includes("Store access fault") || terminal.text().includes(lines[0]),
      "core dump report",
    );
    const shown = terminal.text();
    assert.equal(dumps[0], lines.join(""));
    assert.match(shown, /CORE DUMP START/);
    assert.match(shown, /CORE DUMP END/);
    assert.equal(shown.includes(lines[0]), false);
    assert.match(shown, /Panic details: Store access fault/);
    assert.match(shown, /different firmware/);
    assert.match(shown, /--- Registers:/);
    assert.match(shown, /pc 0x4200000a/);
    assert.match(shown, /--- Threads:/);
    assert.match(shown, /\* 1 TCB 0x3fc8f418 PC 0x4200000a/);
    assert.match(shown, /--- Memory:/);
    assert.match(shown, /0x3fc80000 64 bytes/);
    assert.match(shown, /Crashed task \(TCB 0x3fc8f418\)/);
    assert.match(shown, /--- Backtrace:/);
    assert.match(shown, /--- #0 .*store/);
    assert.match(shown, /--- #5 .*_start/);
  } finally {
    await monitor.stop();
  }
});

test("reprints the muted base64 body when the dump cannot be parsed", async () => {
  const { monitor, port, terminal } = await startMonitor();
  /** @type {string[]} */
  const dumps = [];
  monitor.on("coredump", (event) => dumps.push(event.base64));
  try {
    const body = "QQ==";
    pushDump(port, [body]);
    await waitFor(() => dumps.length === 1, "coredump event");
    await waitFor(() => terminal.text().includes(body), "reprinted base64");
    assert.equal(dumps[0], body);
    assert.match(terminal.text(), /CORE DUMP END/);
    assert.equal(terminal.text().includes("Panic details:"), false);
  } finally {
    await monitor.stop();
  }
});

test("unwinds a RISC-V core dump against a later application ELF", async () => {
  const boot = buildElf({ addr: 0x40080000, symbol: "bootloader_main" });
  const { monitor, port, terminal } = await startMonitor(ELF, {
    elfFiles: [
      { name: "bootloader.elf", data: boot },
      { name: "riscv.elf", data: ELF },
    ],
  });
  try {
    const lines = printedLines(wrap(CORE, 0x0104, 12, "sha256"));
    pushDump(port, lines);
    await waitFor(() => terminal.text().includes("Crashed task") || terminal.text().includes(lines[0]), "core dump report");
    assert.match(terminal.text(), /--- #0 .*store/);
    assert.match(terminal.text(), /--- #5 .*_start/);
  } finally {
    await monitor.stop();
  }
});

test("prints uptime, ISR context, exception cause, and a skipped-task marker", async () => {
  const core = buildXtensaCore({
    skipped: true,
    isr: true,
    uptimeUs: 2_000_000,
    exccause: 28,
    excvaddr: 0x3fc80010,
  });
  const { monitor, port, terminal } = await startMonitor(XTENSA_ELF, { name: "xtensa.elf" });
  try {
    const dump = wrap(core, 0x0104, 12, "sha256");
    const view = new DataView(dump.buffer, dump.byteOffset, dump.byteLength);
    view.setUint32(4, (ESP32 << 16) | 0x0104, true);
    dump.set(createHash("sha256").update(dump.subarray(0, dump.length - 32)).digest(), dump.length - 32);
    pushDump(port, printedLines(dump));
    await waitFor(
      () => terminal.text().includes("Crashed task has been skipped") || terminal.text().includes("IllegalInstruction"),
      "extra core notes",
    );
    const shown = terminal.text();
    assert.match(shown, /Crashed task has been skipped/);
    assert.match(shown, /Crash happened in the interrupt context/);
    assert.match(shown, /Uptime: 2000000 us \(2.000 s\)/);
    assert.match(shown, /exccause 0x1c \(LoadProhibitedCause\)/);
    assert.match(shown, /excvaddr 0x3fc80010/);
  } finally {
    await monitor.stop();
  }
});

test("prints an Xtensa windowed backtrace from a core dump", async () => {
  const core = buildXtensaCore();
  const { monitor, port, terminal } = await startMonitor(XTENSA_ELF, { name: "xtensa.elf" });
  try {
    const dump = wrap(core, 0x0104, 12, "sha256");
    const view = new DataView(dump.buffer, dump.byteOffset, dump.byteLength);
    view.setUint32(4, (ESP32 << 16) | 0x0104, true);
    dump.set(createHash("sha256").update(dump.subarray(0, dump.length - 32)).digest(), dump.length - 32);
    pushDump(port, printedLines(dump));
    await waitFor(() => terminal.text().includes("Crashed task") || terminal.text().includes("IllegalInstruction"), "xtensa report");
    const shown = terminal.text();
    assert.match(shown, /--- Registers:/);
    assert.match(shown, /a0 0x/);
    assert.match(shown, /Crashed task/);
    assert.match(shown, /--- #0 .*fault/);
    assert.match(shown, /--- #1 .*middle/);
  } finally {
    await monitor.stop();
  }
});

test("aborts capture on a non-base64 line and prints that line as ordinary output", async () => {
  const { monitor, port, terminal } = await startMonitor();
  /** @type {string[]} */
  const dumps = [];
  monitor.on("coredump", (event) => dumps.push(event.base64));
  try {
    const lines = printedLines(wrap(CORE, 0x0104, 12, "sha256"));
    port.push(bytes("================= CORE DUMP START =================\n"));
    port.push(bytes(`${lines[0]}\n`));
    port.push(bytes("rst:0xc (RTC_SW_CPU_RST)\n"));
    await waitFor(() => terminal.text().includes("rst:0xc (RTC_SW_CPU_RST)"), "reset line");
    assert.equal(dumps.length, 0);
    assert.equal(terminal.text().includes(lines[0]), false);
    port.push(bytes("after-reset\n"));
    await waitFor(() => terminal.text().includes("after-reset"), "output after abort");
  } finally {
    await monitor.stop();
  }
});

/**
 * Minimal Xtensa ELF core: one task in `fault`, caller `middle`, then stop.
 * @param {{ skipped?: boolean, isr?: boolean, uptimeUs?: number, exccause?: number, excvaddr?: number }} [extra] Optional notes.
 * @returns {Uint8Array} Bare ELF core file.
 */
function buildXtensaCore(extra = {}) {
  const tcb = 0x3fc8f418;
  const sp = 0x3fc80020;
  const pc = 0x42000004;
  const a0 = (0x80000000 | 0x42000020) >>> 0;
  const prstatus = new Uint8Array(72 + (8 + 56 + 64) * 4);
  const preg = new DataView(prstatus.buffer);
  preg.setUint32(24, tcb, true);
  const greg = 72;
  preg.setUint32(greg + 0, pc, true);
  preg.setUint32(greg + 4, 0x00060020, true);
  preg.setUint32(greg + 28, 0, true);
  const ar0 = greg + (8 + 56) * 4;
  preg.setUint32(ar0, a0, true);
  preg.setUint32(ar0 + 4, sp, true);

  const info = new Uint8Array(4 + 9);
  info.set(new TextEncoder().encode("deadbeef"), 4);
  const panic = new TextEncoder().encode("IllegalInstruction\0");

  const extraInfo = new Uint8Array(38 * 4);
  const extraView = new DataView(extraInfo.buffer);
  extraView.setUint32(0, extra.skipped ? 0xdeadbeef : tcb, true);
  extraView.setUint32(8, extra.exccause ?? 0, true);
  extraView.setUint32(16, extra.excvaddr ?? 0, true);
  extraView.setUint32(37 * 4, extra.isr ? 1 : 0, true);
  const uptime = new Uint8Array(8);
  new DataView(uptime.buffer).setUint32(0, extra.uptimeUs ?? 0, true);

  const notes = concatNotes([
    { name: "CORE", type: 1, desc: prstatus },
    { name: "ESP_CORE_DUMP_INFO", type: 8266, desc: info },
    { name: "ESP_PANIC_DETAILS", type: 679, desc: panic },
    ...(extra.uptimeUs !== undefined ? [{ name: "ESP_UPTIME", type: 681, desc: uptime }] : []),
    ...(extra.skipped !== undefined || extra.isr !== undefined || extra.exccause !== undefined
      ? [{ name: "ESP_EXTRA_INFO", type: 677, desc: extraInfo }]
      : []),
  ]);

  const stack = new Uint8Array(64);
  const sview = new DataView(stack.buffer);
  sview.setUint32(0x10, 0, true);
  sview.setUint32(0x14, 0x3fc80030, true);

  const header = 52;
  const phdrs = 64;
  const noteOff = header + phdrs;
  const stackOff = noteOff + notes.length;
  const elf = new Uint8Array(stackOff + stack.length);
  const view = new DataView(elf.buffer);
  elf.set([0x7f, 0x45, 0x4c, 0x46, 1, 1, 1], 0);
  view.setUint16(16, 4, true);
  view.setUint16(18, 94, true);
  view.setUint32(20, 1, true);
  view.setUint32(28, header, true);
  view.setUint16(40, 52, true);
  view.setUint16(42, 32, true);
  view.setUint16(44, 2, true);
  // PT_NOTE
  view.setUint32(header, 4, true);
  view.setUint32(header + 4, noteOff, true);
  view.setUint32(header + 16, notes.length, true);
  view.setUint32(header + 20, notes.length, true);
  // PT_LOAD stack
  const load = header + 32;
  view.setUint32(load, 1, true);
  view.setUint32(load + 4, stackOff, true);
  view.setUint32(load + 8, 0x3fc80000, true);
  view.setUint32(load + 16, stack.length, true);
  view.setUint32(load + 20, stack.length, true);
  elf.set(notes, noteOff);
  elf.set(stack, stackOff);
  return elf;
}

/**
 * Pack ELF notes with 4-byte alignment.
 * @param {Array<{ name: string, type: number, desc: Uint8Array }>} items Notes in order.
 * @returns {Uint8Array} `PT_NOTE` bytes.
 */
function concatNotes(items) {
  const parts = [];
  for (const item of items) {
    const name = new TextEncoder().encode(`${item.name}\0`);
    const namePad = (4 - (name.length % 4)) % 4;
    const descPad = (4 - (item.desc.length % 4)) % 4;
    const note = new Uint8Array(12 + name.length + namePad + item.desc.length + descPad);
    const view = new DataView(note.buffer);
    view.setUint32(0, name.length, true);
    view.setUint32(4, item.desc.length, true);
    view.setUint32(8, item.type, true);
    note.set(name, 12);
    note.set(item.desc, 12 + name.length + namePad);
    parts.push(note);
  }
  const out = new Uint8Array(parts.reduce((n, part) => n + part.length, 0));
  let at = 0;
  for (const part of parts) {
    out.set(part, at);
    at += part.length;
  }
  return out;
}
