import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { loadElf } from "../lib/index.js";
import { tailCallFrames } from "../lib/elf/tail-calls.js";

const fixtures = join(dirname(fileURLToPath(import.meta.url)), "fixtures");

/** Address inside `middle` after it has called `fault`. */
const MIDDLE_PC = 0x42000014;
/** Return address `_start` holds after calling `entry`. */
const START_RETURN = 0x4200003c;

/**
 * Load a fixture ELF from `test/fixtures`.
 * @param {string} name Fixture file name.
 * @returns {Promise<import("../lib/types.js").LoadedElf>} Parsed image.
 */
async function loadFixture(name) {
  return loadElf(name, readFileSync(join(fixtures, name)));
}

/**
 * Call sites of a named function in the fixture.
 * @param {import("../lib/types.js").LoadedElf} elf Loaded image.
 * @param {string} name Function symbol.
 * @returns {import("../lib/elf/dwarf/index.js").CallSite[]} Call sites.
 */
function sitesOf(elf, name) {
  const symbol = elf.symbols.find((candidate) => candidate.name === name);
  assert.ok(symbol, name);
  assert.ok(elf.dwarf, name);
  return elf.dwarf.callSites(symbol.value);
}

test("records tail calls in the DWARF 4 RISC-V fixture", async () => {
  const elf = await loadFixture("riscv.elf");
  const tail = sitesOf(elf, "tail");
  const entry = sitesOf(elf, "entry");
  assert.equal(
    tail.some((site) => site.tail && site.origin === "middle"),
    true,
  );
  assert.equal(
    entry.some((site) => site.tail && site.origin === "tail"),
    true,
  );
  assert.equal(
    sitesOf(elf, "middle").some((site) => site.tail),
    false,
  );
});

test("records tail calls by callPc in the DWARF 5 RISC-V fixture", async () => {
  const elf = await loadFixture("riscv-dwarf5.elf");
  const tail = sitesOf(elf, "tail").find((site) => site.tail);
  const entry = sitesOf(elf, "entry").find((site) => site.tail);
  assert.ok(tail);
  assert.ok(entry);
  assert.equal(tail.origin, "middle");
  assert.equal(entry.origin, "tail");
  assert.equal(tail.returnPc, undefined);
  assert.equal(entry.returnPc, undefined);
  assert.equal(tail.callPc, 0x42000028);
  assert.equal(entry.callPc, 0x42000034);
});

test("rebuilds tail and entry from a known callee and return pair", async () => {
  const elf = await loadFixture("riscv.elf");
  const frames = tailCallFrames(elf, MIDDLE_PC, START_RETURN);
  assert.deepEqual(
    frames.map((frame) => ({ pc: frame.pc, func: frame.locations[0]?.func, line: frame.locations[0]?.line })),
    [
      { pc: 0x4200002a, func: "tail", line: 22 },
      { pc: 0x42000036, func: "entry", line: 28 },
    ],
  );
});

test("rebuilds DWARF 5 tail-call frames from callPc", async () => {
  const elf = await loadFixture("riscv-dwarf5.elf");
  const frames = tailCallFrames(elf, MIDDLE_PC, START_RETURN);
  assert.deepEqual(
    frames.map((frame) => ({ pc: frame.pc, func: frame.locations[0]?.func, line: frame.locations[0]?.line })),
    [
      { pc: 0x42000028, func: "tail", line: 22 },
      { pc: 0x42000034, func: "entry", line: 28 },
    ],
  );
});

test("inserts no frames when the caller invoked the callee directly", async () => {
  const elf = await loadFixture("riscv.elf");
  assert.deepEqual(tailCallFrames(elf, 0x4200000a, 0x4200001a), []);
});

test("inserts no frames when the ELF has no DWARF", async () => {
  const elf = await loadFixture("riscv-nodebug.elf");
  assert.deepEqual(tailCallFrames(elf, MIDDLE_PC, START_RETURN), []);
});
