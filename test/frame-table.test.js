import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { loadElf } from "../lib/index.js";
import { parseRiscvPanic, unwindPanic } from "../lib/elf/unwind.js";
import { readFrameTable } from "../lib/elf/frame-table.js";

const ELF_PATH = new URL("./fixtures/riscv.elf", import.meta.url);
/** Address inside `middle` after the prologue has saved `ra` and `s0`. */
const MIDDLE_SAVED = 0x42000014;

/**
 * Read a named ELF section. Both ELF32 and ELF64, little or big endian, are accepted.
 * @param {Uint8Array} bytes ELF image.
 * @param {string} name Section name.
 * @returns {{ bytes: Uint8Array, littleEndian: boolean }} Section contents and ELF endianness.
 */
function elfSection(bytes, name) {
  if (bytes.length < 52 || bytes[0] !== 0x7f || bytes[1] !== 0x45 || bytes[2] !== 0x4c || bytes[3] !== 0x46) {
    throw new Error("not an ELF file");
  }
  const elf64 = bytes[4] === 2;
  const littleEndian = bytes[5] !== 2;
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const readU16 = (offset) => view.getUint16(offset, littleEndian);
  const readU32 = (offset) => view.getUint32(offset, littleEndian);
  const readAddr = (offset) => {
    if (!elf64) {
      return readU32(offset);
    }
    const low = littleEndian ? view.getUint32(offset, true) : view.getUint32(offset + 4, false);
    const high = littleEndian ? view.getUint32(offset + 4, true) : view.getUint32(offset, false);
    return high * 0x100000000 + low;
  };
  const shoff = readAddr(elf64 ? 40 : 32);
  const shentsize = readU16(elf64 ? 58 : 46);
  const shnum = readU16(elf64 ? 60 : 48);
  const shstrndx = readU16(elf64 ? 62 : 50);
  const readSection = (index) => {
    const base = shoff + index * shentsize;
    if (elf64) {
      return { name: readU32(base), offset: readAddr(base + 24), size: readAddr(base + 32) };
    }
    return { name: readU32(base), offset: readU32(base + 16), size: readU32(base + 20) };
  };
  const names = readSection(shstrndx);
  /**
   * @param {number} offset File offset of a NUL-terminated name.
   * @returns {string} Section name.
   */
  const sectionName = (offset) => {
    let end = offset;
    while (end < bytes.length && bytes[end] !== 0) {
      end += 1;
    }
    return new TextDecoder("utf-8").decode(bytes.subarray(offset, end));
  };
  for (let index = 0; index < shnum; index += 1) {
    const section = readSection(index);
    if (sectionName(names.offset + section.name) === name) {
      return { bytes: bytes.subarray(section.offset, section.offset + section.size), littleEndian };
    }
  }
  throw new Error(`missing section ${name}`);
}

test("reads CFA rules from the RISC-V fixture .debug_frame", () => {
  const elf = new Uint8Array(readFileSync(ELF_PATH));
  const frame = elfSection(elf, ".debug_frame");
  const table = readFrameTable(frame.bytes, frame.littleEndian);
  assert.ok(table);
  const state = table.stateAt(MIDDLE_SAVED);
  assert.ok(state);
  assert.equal(state.cfaKnown, true);
  assert.equal(state.cfaRegister, 2);
  assert.equal(state.cfaOffset, 16);
  assert.equal(state.returnAddress, 1);
  assert.deepEqual(state.rules.get(1), { kind: "offset", offset: -4 });
  assert.deepEqual(state.rules.get(8), { kind: "offset", offset: -8 });
});

test("soft-fails an empty or truncated .debug_frame section", () => {
  assert.equal(readFrameTable(new Uint8Array()), undefined);
  const elf = new Uint8Array(readFileSync(ELF_PATH));
  const frame = elfSection(elf, ".debug_frame");
  assert.equal(readFrameTable(frame.bytes.subarray(0, 8), frame.littleEndian), undefined);
});

test("reads the same CFA rules from an .eh_frame rewrite of the RISC-V fixture", () => {
  const elf = new Uint8Array(readFileSync(ELF_PATH));
  const frame = elfSection(elf, ".debug_frame");
  const eh = debugFrameToEhFrame(frame.bytes, frame.littleEndian);
  const table = readFrameTable(eh, frame.littleEndian, { ehFrame: true });
  assert.ok(table);
  const state = table.stateAt(MIDDLE_SAVED);
  assert.ok(state);
  assert.equal(state.cfaRegister, 2);
  assert.equal(state.cfaOffset, 16);
  assert.deepEqual(state.rules.get(1), { kind: "offset", offset: -4 });
});

test("unwinds a RISC-V panic from .eh_frame when .debug_frame is missing", async () => {
  const rewritten = renameDebugFrameToEhFrame(new Uint8Array(readFileSync(ELF_PATH)));
  const elf = await loadElf("riscv.elf", rewritten);
  assert.ok(elf.frameTable);
  const panic = readFileSync(new URL("./fixtures/riscv-panic.txt", import.meta.url), "utf8");
  assert.ok(parseRiscvPanic(panic));
  const frames = unwindPanic(elf, panic);
  assert.ok(frames);
  assert.equal(frames[0].locations[0].func, "store");
});

/**
 * Rewrite `.debug_frame` CIE ids and FDE pointers into the `.eh_frame` form.
 * Absolute FDE addresses stay absolute, which is valid when the CIE has no `R`.
 * @param {Uint8Array} section `.debug_frame` bytes.
 * @param {boolean} littleEndian True when the ELF is little-endian.
 * @returns {Uint8Array} `.eh_frame` bytes.
 */
function debugFrameToEhFrame(section, littleEndian) {
  const out = new Uint8Array(section);
  const view = new DataView(out.buffer, out.byteOffset, out.byteLength);
  let at = 0;
  while (at + 8 <= out.length) {
    const length = view.getUint32(at, littleEndian);
    if (length === 0) {
      at += 4;
      continue;
    }
    const idAt = at + 4;
    const id = view.getUint32(idAt, littleEndian);
    if (id === 0xffffffff) {
      view.setUint32(idAt, 0, littleEndian);
    } else {
      view.setUint32(idAt, idAt - id, littleEndian);
    }
    at = idAt + length;
  }
  return out;
}

/**
 * Copy an ELF, rename `.debug_frame` to `.eh_frame`, and rewrite CIE/FDE ids.
 * @param {Uint8Array} elf ELF image that has `.debug_frame`.
 * @returns {Uint8Array} Image whose frame table is `.eh_frame`.
 */
function renameDebugFrameToEhFrame(elf) {
  const out = new Uint8Array(elf);
  const frame = elfSection(out, ".debug_frame");
  const rewritten = debugFrameToEhFrame(frame.bytes, frame.littleEndian);
  out.set(rewritten, frame.bytes.byteOffset - out.byteOffset);
  const needle = new TextEncoder().encode(".debug_frame");
  for (let at = 0; at + needle.length <= out.length; at += 1) {
    if (needle.every((byte, index) => out[at + index] === byte)) {
      out.set(new TextEncoder().encode(".eh_frame\0"), at);
      break;
    }
  }
  return out;
}
