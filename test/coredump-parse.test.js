import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { test } from "node:test";

import { coreDumpChip, coreNotes, decodeBase64Lines, readCoreDump } from "../lib/detect/coredump-parse.js";

/** A core file as ESP-IDF writes one. */
const CORE = new Uint8Array(readFileSync(new URL("fixtures/riscv-core.elf", import.meta.url)));
const ESP32C3 = 5;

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

test("reads the core file out of each ELF format version", async () => {
  for (const [dump, header, checksum] of [
    [0x0104, 12, "sha256"],
    [0x0103, 24, "sha256"],
    [0x0102, 24, "crc32"],
    [0x0101, 20, "sha256"],
    [0x0100, 20, "crc32"],
  ]) {
    const read = await readCoreDump(wrap(CORE, dump, header, checksum));
    assert.deepEqual(read.elf, CORE, `version 0x${dump.toString(16)}`);
    assert.equal(read.chip, ESP32C3);
  }
  assert.equal(coreDumpChip(ESP32C3), "esp32c3");
});

test("takes a bare core file as it is", async () => {
  const read = await readCoreDump(CORE);
  assert.equal(read.elf, CORE);
  assert.equal(read.chip, undefined);
});

test("refuses a dump that does not match its checksum or is in the binary format", async () => {
  const dump = wrap(CORE, 0x0104, 12, "sha256");
  dump[100] ^= 1;
  await assert.rejects(readCoreDump(dump), /checksum/);
  const binary = wrap(CORE, 0x0002, 20, "crc32");
  await assert.rejects(readCoreDump(binary), /not the ELF format/);
});

test("decodes printed base64 lines and throws on a line that is not base64", () => {
  const dump = wrap(CORE, 0x0104, 12, "sha256");
  assert.deepEqual(decodeBase64Lines(printedLines(dump)), dump);
  assert.throws(() => decodeBase64Lines(["not base64!"]), /not a base64 line/);
});

test("reads the tasks and the notes ESP-IDF adds", () => {
  assert.deepEqual(coreNotes(CORE), {
    tasks: [0x3fc8f418],
    appSha256: "0123456789",
    panicDetails: "Store access fault",
    uptimeUs: undefined,
    crashedTaskSkipped: false,
    isrContext: undefined,
    exceptionCause: undefined,
    exceptionAddr: undefined,
  });
});

test("reads uptime, extra info, and the skipped-task marker", () => {
  const xtensa = noteCore(94, [
    { name: "ESP_UPTIME", type: 681, desc: u64(1_500_000) },
    {
      name: "ESP_EXTRA_INFO",
      type: 677,
      desc: words([
        0x3fc8f418,
        0,
        28,
        0,
        0x3fc80010,
        ...Array.from({ length: 32 }, () => 0),
        1,
      ]),
    },
  ]);
  assert.deepEqual(coreNotes(xtensa), {
    tasks: [],
    appSha256: undefined,
    panicDetails: undefined,
    uptimeUs: 1_500_000,
    crashedTaskSkipped: false,
    isrContext: true,
    exceptionCause: 28,
    exceptionAddr: 0x3fc80010,
  });

  const skipped = noteCore(243, [
    { name: "ESP_EXTRA_INFO", type: 677, desc: words([0xdeadbeef, 0]) },
  ]);
  const notes = coreNotes(skipped);
  assert.equal(notes.crashedTaskSkipped, true);
  assert.equal(notes.isrContext, false);
  assert.equal(notes.exceptionCause, undefined);
});

/**
 * Minimal ELF32 core that holds only the given notes.
 * @param {number} machine `e_machine`.
 * @param {Array<{ name: string, type: number, desc: Uint8Array }>} items Notes.
 * @returns {Uint8Array} Bare ELF core file.
 */
function noteCore(machine, items) {
  const notes = concatNotes(items);
  const header = 52;
  const elf = new Uint8Array(header + 32 + notes.length);
  const view = new DataView(elf.buffer);
  elf.set([0x7f, 0x45, 0x4c, 0x46, 1, 1, 1], 0);
  view.setUint16(16, 4, true);
  view.setUint16(18, machine, true);
  view.setUint32(20, 1, true);
  view.setUint32(28, header, true);
  view.setUint16(40, 52, true);
  view.setUint16(42, 32, true);
  view.setUint16(44, 1, true);
  view.setUint32(header, 4, true);
  view.setUint32(header + 4, header + 32, true);
  view.setUint32(header + 16, notes.length, true);
  view.setUint32(header + 20, notes.length, true);
  elf.set(notes, header + 32);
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

/**
 * Little-endian 32-bit words.
 * @param {number[]} values Word values.
 * @returns {Uint8Array} Packed bytes.
 */
function words(values) {
  const out = new Uint8Array(values.length * 4);
  const view = new DataView(out.buffer);
  values.forEach((value, index) => view.setUint32(index * 4, value >>> 0, true));
  return out;
}

/**
 * Little-endian signed 64-bit integer.
 * @param {number} value Integer that fits in a safe integer.
 * @returns {Uint8Array} Eight bytes.
 */
function u64(value) {
  const out = new Uint8Array(8);
  const view = new DataView(out.buffer);
  view.setUint32(0, value >>> 0, true);
  view.setInt32(4, Math.floor(value / 0x100000000), true);
  return out;
}
