import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { deflateSync } from "node:zlib";
import { loadElf } from "../lib/index.js";
import { parseRiscvPanic, unwindPanic } from "../lib/elf/unwind.js";
import { buildElf } from "./support.js";

const fixtures = join(dirname(fileURLToPath(import.meta.url)), "fixtures");

/**
 * Load a fixture ELF from `test/fixtures`.
 * @param {string} name Fixture file name.
 * @returns {Promise<import("../lib/types.js").LoadedElf>} Parsed image.
 */
async function loadFixture(name) {
  return loadElf(name, readFileSync(join(fixtures, name)));
}

test("locates an inlined store in the xtensa fixture", async () => {
  const loaded = await loadFixture("xtensa.elf");
  assert.ok(loaded.dwarf);
  const locations = loaded.dwarf.locate(0x42000017);
  assert.equal(locations.length >= 2, true);
  assert.equal(locations[0].func, "store");
  assert.equal(locations[0].file, "/src/panic.c");
  assert.equal(locations[0].line, 6);
  assert.equal(locations[1].func, "fault");
  assert.equal(locations[1].file, "/src/panic.c");
  assert.equal(locations[1].line, 11);
});

test("locates DWARF 4 and DWARF 5 RISC-V fixtures", async () => {
  for (const name of ["riscv.elf", "riscv-dwarf5.elf"]) {
    const loaded = await loadFixture(name);
    assert.ok(loaded.dwarf, name);
    const locations = loaded.dwarf.locate(0x42000000);
    assert.equal(locations[0].func, "store", name);
    assert.equal(locations[0].file, "/src/panic.c", name);
    assert.equal(locations[0].line, 6, name);
    assert.equal(locations[1].func, "fault", name);
    assert.equal(locations[1].line, 11, name);
  }
});

test("does not throw when a fixture has no debug info", async () => {
  const loaded = await loadFixture("riscv-nodebug.elf");
  assert.equal(loaded.dwarf, undefined);
  assert.deepEqual(loaded.dwarf?.locate(0x42000000) ?? [], []);
});

test("loads a tiny ELF that has no debug info", async () => {
  const loaded = await loadElf("app.elf", buildElf());
  assert.equal(loaded.symbols[0].name, "app_main");
  assert.equal(loaded.dwarf, undefined);
  assert.equal(loaded.lines.length, 0);
});

test("reads DWARF and unwinds after zlib SHF_COMPRESSED sections are inflated", async () => {
  const compressed = compressDebugSections(new Uint8Array(readFileSync(join(fixtures, "riscv.elf"))));
  const loaded = await loadElf("riscv.elf", compressed);
  assert.ok(loaded.dwarf);
  const locations = loaded.dwarf.locate(0x42000000);
  assert.equal(locations[0].func, "store");
  assert.equal(locations[0].line, 6);
  assert.ok(loaded.frameTable);
  const panic = readFileSync(join(fixtures, "riscv-panic.txt"), "utf8");
  assert.ok(parseRiscvPanic(panic));
  const frames = unwindPanic(loaded, panic);
  assert.ok(frames);
  assert.equal(frames[0].locations[0].func, "store");
});

/**
 * Rewrite `.debug_*` sections as `SHF_COMPRESSED` zlib payloads.
 * @param {Uint8Array} elf ELF image.
 * @returns {Uint8Array} Image with compressed debug sections appended.
 */
function compressDebugSections(elf) {
  const view = new DataView(elf.buffer, elf.byteOffset, elf.byteLength);
  const shoff = view.getUint32(32, true);
  const shentsize = view.getUint16(46, true);
  const shnum = view.getUint16(48, true);
  const shstrndx = view.getUint16(50, true);
  const shstrOff = view.getUint32(shoff + shstrndx * shentsize + 16, true);
  const names = [];
  for (let index = 0; index < shnum; index += 1) {
    const base = shoff + index * shentsize;
    const nameOff = shstrOff + view.getUint32(base, true);
    let end = nameOff;
    while (end < elf.length && elf[end] !== 0) {
      end += 1;
    }
    names.push(new TextDecoder().decode(elf.subarray(nameOff, end)));
  }
  const replacements = [];
  for (let index = 0; index < shnum; index += 1) {
    if (!names[index].startsWith(".debug_")) {
      continue;
    }
    const base = shoff + index * shentsize;
    const offset = view.getUint32(base + 16, true);
    const size = view.getUint32(base + 20, true);
    const raw = elf.subarray(offset, offset + size);
    const deflated = deflateSync(raw);
    const payload = new Uint8Array(12 + deflated.length);
    const header = new DataView(payload.buffer);
    header.setUint32(0, 1, true);
    header.setUint32(4, raw.length, true);
    header.setUint32(8, 1, true);
    payload.set(deflated, 12);
    replacements.push({ index, payload });
  }
  let extra = 0;
  for (const item of replacements) {
    extra += item.payload.length;
  }
  const out = new Uint8Array(elf.length + extra);
  out.set(elf);
  const outView = new DataView(out.buffer);
  let cursor = elf.length;
  for (const item of replacements) {
    const base = shoff + item.index * shentsize;
    const flags = outView.getUint32(base + 8, true);
    outView.setUint32(base + 8, flags | 0x800, true);
    outView.setUint32(base + 16, cursor, true);
    outView.setUint32(base + 20, item.payload.length, true);
    out.set(item.payload, cursor);
    cursor += item.payload.length;
  }
  return out;
}
