import type { CallSite, Location } from "./dwarf/index.js";
import type { LoadedElf } from "../types.js";

/** Longest unique tail-call chain reconstructed from DWARF call sites. */
const MAX_HOPS = 4;

/** One frame a tail call removed from the stack. */
export interface TailCallFrame {
  /** Return address, or the tail-call instruction when DWARF 5 records only `DW_AT_call_pc`. */
  pc: number;
  /** Source locations at that call, innermost inlined function first. */
  locations: Location[];
}

/**
 * Frames of functions that tail-called their way from the caller at
 * `returnAddress` to the callee at `calleePc`, as GDB rebuilds them from
 * the call sites in the debug info. Only a path that is unique counts.
 * At most four hops are followed. DWARF 5 may record a tail call by
 * `DW_AT_call_pc` alone.
 * @param {LoadedElf} elf Firmware image with symbols and optional DWARF.
 * @param {number} calleePc Address in the function that is currently executing.
 * @param {number} returnAddress Return address recovered for that callee.
 * @returns {TailCallFrame[]} Inserted frames, innermost first; empty when the path is missing or ambiguous.
 */
export function tailCallFrames(elf: LoadedElf, calleePc: number, returnAddress: number): TailCallFrame[] {
  const dwarf = elf.dwarf;
  const callee = dwarf?.functionAt(calleePc);
  if (dwarf === undefined || callee === undefined) {
    return [];
  }
  const site = dwarf.callSites(returnAddress - 1).find((candidate) => candidate.returnPc === returnAddress);
  if (site?.origin === undefined || site.origin === callee) {
    return [];
  }
  const path: TailCallFrame[] = [];
  let current = site.origin;
  for (let hops = 0; hops < MAX_HOPS; hops += 1) {
    const start = addressOf(elf, current);
    if (start === undefined) {
      return [];
    }
    const tails: CallSite[] = dwarf
      .callSites(start)
      .filter((candidate) => candidate.tail && candidate.origin !== undefined);
    const direct: CallSite[] = tails.filter((candidate) => candidate.origin === callee);
    const next: CallSite | undefined = direct.length > 0 ? direct[0] : tails[0];
    if (next === undefined || direct.length > 1 || (direct.length === 0 && tails.length > 1)) {
      return [];
    }
    const pc = next.returnPc ?? next.callPc;
    if (pc === undefined) {
      return [];
    }
    path.push({ pc, locations: locate(elf, next.returnPc === undefined ? pc : pc - 1) });
    if (next.origin === callee) {
      return path.reverse();
    }
    if (next.origin === undefined) {
      return [];
    }
    current = next.origin;
  }
  return [];
}

/**
 * Where a function starts, by exact symbol name.
 * @param {LoadedElf} elf Firmware image.
 * @param {string} name Symbol name.
 * @returns {number | undefined} The symbol value, when a symbol has that name.
 */
function addressOf(elf: LoadedElf, name: string): number | undefined {
  return elf.symbols.find((symbol) => symbol.name === name)?.value;
}

/**
 * Where an address is in the source, innermost inlined function first.
 * Falls back to the symbol table for code without debug info.
 * @param {LoadedElf} elf Firmware image.
 * @param {number} address Program counter.
 * @returns {Location[]} Locations, or empty when nothing names the address.
 */
function locate(elf: LoadedElf, address: number): Location[] {
  const found = elf.dwarf?.locate(address) ?? [];
  const symbol = functionAt(elf, address);
  if (found.length === 0) {
    return symbol === undefined ? [] : [{ func: symbol }];
  }
  const first = found[0];
  if (first !== undefined && first.func === "??" && symbol !== undefined) {
    found[0] = { ...first, func: symbol };
  }
  return found;
}

/**
 * The function symbol covering an address.
 * @param {LoadedElf} elf Firmware image.
 * @param {number} address Program counter.
 * @returns {string | undefined} Symbol name, when a sized symbol covers the address.
 */
function functionAt(elf: LoadedElf, address: number): string | undefined {
  const symbol = elf.symbols.find(
    (candidate) => candidate.size > 0 && address >= candidate.value && address < candidate.value + candidate.size,
  );
  return symbol?.name;
}
