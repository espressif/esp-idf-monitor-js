import type { Rule } from "./frame-table.js";
import { tailCallFrames } from "./tail-calls.js";
import { SymbolAddressDecoder } from "./address-decoder.js";
import type { AddressFrame, LoadedElf } from "../types.js";

/** ELF `e_machine` for RISC-V. */
export const EM_RISCV = 243;

const RA = 1;
const SP = 2;
const MAX_FRAMES = 64;
const REGISTER = /([A-Z_0-9/-]+)\s*:\s*0x([0-9a-f]+)/gi;
const STACK_LINE = /^([0-9a-f]{8}):((?:\s+0x[0-9a-f]{8})+)\s*$/i;

/** The panic handler's names for the RISC-V registers, in register number order. */
const RISCV_REGISTERS = [
  "X0",
  "RA",
  "SP",
  "GP",
  "TP",
  "T0",
  "T1",
  "T2",
  "S0/FP",
  "S1",
  "A0",
  "A1",
  "A2",
  "A3",
  "A4",
  "A5",
  "A6",
  "A7",
  "S2",
  "S3",
  "S4",
  "S5",
  "S6",
  "S7",
  "S8",
  "S9",
  "S10",
  "S11",
  "T3",
  "T4",
  "T5",
  "T6",
];

/** A register dump and the stack memory the panic handler printed. */
export interface CpuState {
  /** RISC-V registers by number, x0 to x31. */
  registers: (number | undefined)[];
  /** Faulting program counter from `MEPC`. */
  pc: number;
  /** Address of the first stack word. */
  stackBase: number;
  /** Little-endian stack bytes. */
  stack: Uint8Array;
}

/** One frame of an unwound stack, innermost location first. */
export interface UnwindFrame {
  /** Program counter of this frame. */
  pc: number;
  /** Source locations, innermost inlined function first. */
  locations: AddressFrame[];
}

/**
 * Parse `MEPC`, `RA`, `SP`, the other RISC-V registers, and contiguous
 * `Stack memory:` rows from a captured panic dump.
 * @param {string} text Panic text from the register-dump line through the stack.
 * @returns {CpuState | undefined} CPU state, or undefined when `MEPC` or the stack is missing.
 */
export function parseRiscvPanic(text: string): CpuState | undefined {
  const named = new Map<string, number>();
  let inStack = false;
  let stackBase = -1;
  const words: number[] = [];
  for (const raw of text.split("\n")) {
    const line = raw.trim();
    if (!inStack) {
      if (line.includes("Stack memory:")) {
        inStack = true;
        continue;
      }
      for (const match of line.matchAll(REGISTER)) {
        named.set(match[1].toUpperCase(), Number.parseInt(match[2], 16));
      }
      continue;
    }
    const match = STACK_LINE.exec(line);
    if (match === null) {
      if (line.length === 0) {
        continue;
      }
      break;
    }
    const address = Number.parseInt(match[1], 16);
    if (stackBase < 0) {
      stackBase = address;
    }
    if (address !== stackBase + words.length * 4) {
      break;
    }
    for (const word of match[2].trim().split(/\s+/)) {
      words.push(Number.parseInt(word, 16));
    }
  }
  const pc = named.get("MEPC");
  if (pc === undefined || stackBase < 0 || words.length === 0) {
    return undefined;
  }
  const stack = new Uint8Array(words.length * 4);
  const view = new DataView(stack.buffer);
  words.forEach((word, index) => view.setUint32(index * 4, word, true));
  return {
    registers: RISCV_REGISTERS.map((name) => (name === "X0" ? 0 : named.get(name))),
    pc,
    stackBase,
    stack,
  };
}

/**
 * Unwind a RISC-V panic dump with `.debug_frame`.
 * Caller frames are looked up at `pc - 1`, since a return address can be the
 * first byte past the end of the caller's function. Tail-call frames are
 * inserted after each successful step. At most 64 frames are returned.
 * @param {LoadedElf} elf Firmware image with a frame table.
 * @param {CpuState} state Registers and stack from {@link parseRiscvPanic}.
 * @returns {UnwindFrame[]} Frames, innermost first. Empty when the dump cannot be unwound.
 */
export function unwindRiscv(elf: LoadedElf, state: CpuState): UnwindFrame[] {
  const table = elf.frameTable;
  if (elf.machine !== EM_RISCV || table === undefined) {
    return [];
  }
  const decoder = new SymbolAddressDecoder([elf]);
  const frames: UnwindFrame[] = [];
  let registers = state.registers.slice();
  let pc = state.pc;
  for (let depth = 0; depth < MAX_FRAMES; depth += 1) {
    if (pc === 0 || !isExecutable(elf, pc)) {
      break;
    }
    const lookup = depth === 0 ? pc : pc - 1;
    frames.push({ pc, locations: locate(decoder, lookup, pc) });
    const sp = registers[SP];
    const rules = table.stateAt(lookup);
    if (sp === undefined) {
      break;
    }
    if (rules === undefined || !rules.cfaKnown) {
      // Code without CFI, such as assembly: only the innermost frame can
      // be stepped over, by assuming it saved nothing and returns to ra.
      if (depth > 0) {
        break;
      }
      const ra = registers[RA];
      if (ra === undefined || ra === pc) {
        break;
      }
      pc = ra;
      continue;
    }
    const base = registers[rules.cfaRegister];
    if (base === undefined) {
      break;
    }
    const cfa = (base + rules.cfaOffset) >>> 0;
    const next = registers.slice();
    for (const [register, rule] of rules.rules) {
      if (rule.kind !== "same") {
        next[register] = recover(rule, cfa, registers, state);
      }
    }
    next[SP] = cfa;
    const returnAddress = next[rules.returnAddress];
    if (returnAddress === undefined || cfa < sp) {
      break;
    }
    if (cfa === sp && returnAddress === pc) {
      break;
    }
    registers = next;
    for (const tail of tailCallFrames(elf, lookup, returnAddress)) {
      frames.push({ pc: tail.pc, locations: locationsFromTail(decoder, tail.pc, tail.locations) });
    }
    pc = returnAddress;
  }
  return frames;
}

/**
 * Parse a panic dump and unwind it against a RISC-V ELF.
 * @param {LoadedElf} elf Firmware image.
 * @param {string} text Captured panic text.
 * @returns {UnwindFrame[] | undefined} Frames on success, or undefined when unwind fails.
 */
export function unwindPanic(elf: LoadedElf, text: string): UnwindFrame[] | undefined {
  if (elf.rom || elf.machine !== EM_RISCV) {
    return undefined;
  }
  const state = parseRiscvPanic(text);
  if (state === undefined) {
    return undefined;
  }
  const frames = unwindRiscv(elf, state);
  return frames.length > 0 ? frames : undefined;
}

/**
 * Unwind a RISC-V panic against the first application ELF whose ranges cover `MEPC`.
 * @param {LoadedElf[]} elves Application and ROM images, in load order.
 * @param {string} text Captured panic text.
 * @returns {UnwindFrame[] | undefined} Frames on success, or undefined when unwind fails.
 */
export function unwindPanicElves(elves: LoadedElf[], text: string): UnwindFrame[] | undefined {
  const state = parseRiscvPanic(text);
  if (state === undefined) {
    return undefined;
  }
  for (const elf of elves) {
    if (elf.rom || elf.machine !== EM_RISCV) {
      continue;
    }
    if (!elf.ranges.some((range) => state.pc >= range.start && state.pc < range.end)) {
      continue;
    }
    const frames = unwindRiscv(elf, state);
    if (frames.length > 0) {
      return frames;
    }
  }
  return undefined;
}

/**
 * Format unwound frames the way the monitor prints a backtrace.
 * Inline callers are numbered as their own `#N` lines.
 * @param {UnwindFrame[]} frames Frames from {@link unwindRiscv}.
 * @returns {string} `--- Backtrace:` block, including the trailing newline.
 */
export function formatRiscvBacktrace(frames: UnwindFrame[]): string {
  let out = "--- Backtrace:\n";
  let number = 0;
  for (const frame of frames) {
    const pcText = `0x${frame.pc.toString(16).padStart(8, "0")}`;
    if (frame.locations.length === 0) {
      out += `--- #${number}  ${pcText}: ??\n`;
      number += 1;
      continue;
    }
    frame.locations.forEach((location, index) => {
      if (index === 0) {
        out += `--- #${number}  ${formatLocation(pcText, location)}\n`;
      } else {
        out += `--- #${number}  ${formatInlineLocation(location)}\n`;
      }
      number += 1;
    });
  }
  return out;
}

/**
 * True when `address` falls in an executable range of `elf`.
 * @param {LoadedElf} elf Firmware image.
 * @param {number} address Program counter.
 * @returns {boolean} Whether the address is executable.
 */
function isExecutable(elf: LoadedElf, address: number): boolean {
  return elf.ranges.some((range) => address >= range.start && address < range.end);
}

/**
 * Resolve `lookup` to source frames, keeping `pc` as the printed address.
 * @param {SymbolAddressDecoder} decoder Decoder bound to the firmware ELF.
 * @param {number} lookup Address used for DWARF and symbols.
 * @param {number} pc Address stored on each frame.
 * @returns {AddressFrame[]} Innermost-first locations.
 */
function locate(decoder: SymbolAddressDecoder, lookup: number, pc: number): AddressFrame[] {
  const found = decoder.lookup(lookup);
  if (found === null || found.length === 0) {
    return [{ address: pc, func: "??" }];
  }
  return found.map((frame) => ({ ...frame, address: pc }));
}

/**
 * Prefer DWARF locations already recovered for a tail-call frame, otherwise look the PC up.
 * @param {SymbolAddressDecoder} decoder Decoder bound to the firmware ELF.
 * @param {number} pc Tail-call program counter.
 * @param {{ func: string, file?: string, line?: number }[]} locations Locations from {@link tailCallFrames}.
 * @returns {AddressFrame[]} Innermost-first locations.
 */
function locationsFromTail(
  decoder: SymbolAddressDecoder,
  pc: number,
  locations: { func: string; file?: string; line?: number }[],
): AddressFrame[] {
  if (locations.length === 0) {
    return locate(decoder, pc, pc);
  }
  return locations.map((location) => ({
    address: pc,
    func: location.func,
    path: location.file,
    line: location.line,
  }));
}

/**
 * Format one innermost unwind location.
 * @param {string} pcText Zero-padded program counter.
 * @param {AddressFrame} frame Resolved location.
 * @returns {string} Display text without the `---` prefix.
 */
function formatLocation(pcText: string, frame: AddressFrame): string {
  if (frame.path && frame.line !== undefined) {
    return `${pcText}: ${frame.func} at ${frame.path}:${frame.line}`;
  }
  if (frame.path) {
    return `${pcText}: ${frame.func} at ${frame.path}`;
  }
  return `${pcText}: ${frame.func}`;
}

/**
 * Format an outer inline location. The address is already on the innermost line.
 * @param {AddressFrame} frame Caller the address was inlined into.
 * @returns {string} Display text without the `---` prefix.
 */
function formatInlineLocation(frame: AddressFrame): string {
  if (frame.path && frame.line !== undefined) {
    return `(inlined by) ${frame.func} at ${frame.path}:${frame.line}`;
  }
  if (frame.path) {
    return `(inlined by) ${frame.func} at ${frame.path}`;
  }
  return `(inlined by) ${frame.func}`;
}

/**
 * The caller's value of a register; undefined when it was not saved in the dump.
 * @param {Rule} rule How the register is recovered.
 * @param {number} cfa Canonical frame address of this frame.
 * @param {(number | undefined)[]} registers Current register values.
 * @param {CpuState} state Stack dump used for saved words.
 * @returns {number | undefined} Recovered value.
 */
function recover(rule: Rule, cfa: number, registers: (number | undefined)[], state: CpuState): number | undefined {
  switch (rule.kind) {
    case "offset":
      return readWord(state, cfa + rule.offset);
    case "valOffset":
      return (cfa + rule.offset) >>> 0;
    case "register":
      return registers[rule.register];
    default:
      return undefined;
  }
}

/**
 * Read a little-endian word from the panic stack dump.
 * @param {CpuState} state Stack dump.
 * @param {number} address Address of the word.
 * @returns {number | undefined} The word, or undefined when it lies outside the dump.
 */
function readWord(state: CpuState, address: number): number | undefined {
  const at = address - state.stackBase;
  if (at < 0 || at + 4 > state.stack.length) {
    return undefined;
  }
  const stack = state.stack;
  return (stack[at] | (stack[at + 1] << 8) | (stack[at + 2] << 16) | (stack[at + 3] << 24)) >>> 0;
}
