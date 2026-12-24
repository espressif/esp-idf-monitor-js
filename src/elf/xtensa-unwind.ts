import { SymbolAddressDecoder } from "./address-decoder.js";
import type { AddressFrame, LoadedElf } from "../types.js";
import type { UnwindFrame } from "./unwind.js";

/** ELF `e_machine` for Xtensa. */
export const EM_XTENSA = 94;

const MAX_FRAMES = 64;

/** Registers needed to walk a windowed Xtensa stack. */
export interface XtensaCpuState {
  /** Program counter of the innermost frame. */
  pc: number;
  /** Return address, possibly with window-increment bits in the top two bits. */
  a0: number;
  /** Stack pointer. */
  sp: number;
  /** Address of the first stack word. */
  stackBase: number;
  /** Little-endian stack bytes. */
  stack: Uint8Array;
}

/**
 * Restore a windowed return address to an executable PC.
 * The top bit marks a windowed return; ESP-IDF maps those values into `0x4xxxxxxx`.
 * @param {number} pc Raw PC or `a0`.
 * @returns {number} Address that can be looked up in the ELF.
 */
export function xtensaExecutablePc(pc: number): number {
  const value = pc >>> 0;
  if ((value & 0x80000000) !== 0) {
    return ((value & 0x3fffffff) | 0x40000000) >>> 0;
  }
  return value;
}

/**
 * Unwind a windowed Xtensa stack the way `esp_backtrace_get_next_frame` does.
 * Each caller frame reads the previous `a0` and `sp` from the 16-byte base-save
 * area below the current stack pointer. Caller locations are looked up at the
 * restored return address.
 * @param {LoadedElf} elf Firmware image.
 * @param {XtensaCpuState} state Innermost PC, `a0`, `sp`, and stack bytes.
 * @returns {UnwindFrame[]} Frames, innermost first. Empty when the PC is not executable.
 */
export function unwindXtensa(elf: LoadedElf, state: XtensaCpuState): UnwindFrame[] {
  if (elf.rom || elf.machine !== EM_XTENSA) {
    return [];
  }
  const decoder = new SymbolAddressDecoder([elf]);
  const frames: UnwindFrame[] = [];
  let pc = xtensaExecutablePc(state.pc);
  let nextPc = state.a0 >>> 0;
  let sp = state.sp >>> 0;
  for (let depth = 0; depth < MAX_FRAMES; depth += 1) {
    if (pc === 0 || !isExecutable(elf, pc)) {
      break;
    }
    frames.push({ pc, locations: locate(decoder, pc, pc) });
    if (nextPc === 0) {
      break;
    }
    const savedA0 = readWord(state, sp - 16);
    const savedSp = readWord(state, sp - 12);
    if (savedA0 === undefined || savedSp === undefined) {
      break;
    }
    const caller = xtensaExecutablePc(nextPc);
    if (caller === pc && savedSp === sp) {
      break;
    }
    pc = caller;
    nextPc = savedA0;
    sp = savedSp;
  }
  return frames;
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
 * Read a little-endian word from the core-dump stack.
 * @param {XtensaCpuState} state Stack dump.
 * @param {number} address Address of the word.
 * @returns {number | undefined} The word, or undefined when it lies outside the dump.
 */
function readWord(state: XtensaCpuState, address: number): number | undefined {
  const at = address - state.stackBase;
  if (at < 0 || at + 4 > state.stack.length) {
    return undefined;
  }
  const stack = state.stack;
  return (stack[at] | (stack[at + 1] << 8) | (stack[at + 2] << 16) | (stack[at + 3] << 24)) >>> 0;
}
