import { AddressFrame, LineInterval, LoadedElf } from "../types.js";
import { demangle } from "./demangle.js";

const ADDRESS = /0x[0-9a-fA-F]{8}/g;

/**
 * One executable address and the frames that produced it.
 * The chain is innermost first: the function that ran, then each caller it was inlined into.
 */
export interface AddressHit {
  /** Program counter. */
  address: number;
  /** Frames for this address, innermost first. */
  trace: AddressFrame[];
}

/**
 * Resolve a program counter against loaded ELFs.
 * The built-in decoder prefers DWARF inline locations and otherwise reads the symbol table
 * and, for an application ELF, the DWARF line table.
 * The monitor only needs {@link AddressDecoder.addressesIn}.
 */
export interface AddressDecoder {
  /**
   * Every executable address in a finished piece of text.
   * @param {string} text Chip text.
   * @returns {AddressHit[]} Hits, in order. Data addresses are omitted.
   */
  addressesIn(text: string): AddressHit[];
}

/**
 * Nearest-symbol decoder. The first ELF whose executable range contains the address wins.
 * An application hit prefers {@link LoadedElf.dwarf} locations, including inlined callers.
 * When DWARF has no chain, the hit is one frame from the symbol table and line table.
 * The ROM ELF is last and is labeled `ROM` with no line. A 9-character tail is held back
 * while a fragment is unfinished so an address split across reads is not decoded twice.
 */
export class SymbolAddressDecoder implements AddressDecoder {
  private tail = "";

  /**
   * @param {LoadedElf[]} elves Application ELFs followed by the ROM ELF, if any.
   */
  constructor(private readonly elves: LoadedElf[]) {}

  /**
   * Scan text, optionally keeping the last 9 characters for the next unfinished fragment.
   * @param {string} text New text.
   * @param {boolean} finished When true, the tail is included and then cleared.
   * @returns {AddressHit[]} Resolved addresses in the portion that is safe to scan.
   */
  push(text: string, finished: boolean): AddressHit[] {
    const combined = this.tail + text;
    if (!finished) {
      const limit = Math.max(0, combined.length - 9);
      this.tail = combined.slice(limit);
      return this.addressesIn(combined.slice(0, limit));
    }
    this.tail = "";
    return this.addressesIn(combined);
  }

  /**
   * Resolve every `0x` word of exactly 8 hex digits.
   * @param {string} text Chip text.
   * @returns {AddressHit[]} Hits whose address landed in an executable section.
   */
  addressesIn(text: string): AddressHit[] {
    const hits: AddressHit[] = [];
    for (const match of text.matchAll(ADDRESS)) {
      const address = Number.parseInt(match[0], 16);
      const trace = this.lookup(address);
      if (trace) {
        hits.push({ address, trace });
      }
    }
    return hits;
  }

  /**
   * Look up one address.
   * @param {number} address Program counter.
   * @returns {AddressFrame[] | null} Innermost-first frames, or null when no executable section contains it.
   */
  lookup(address: number): AddressFrame[] | null {
    for (const elf of this.elves) {
      const hit = elf.ranges.some((range) => address >= range.start && address < range.end);
      if (!hit) {
        continue;
      }
      const symbol = symbolAt(elf, address);
      if (!elf.rom && elf.dwarf) {
        const locations = elf.dwarf.locate(address);
        if (locations.length > 0) {
          return locations.map((location, index) => ({
            address,
            func: index === 0 && location.func === "??" && symbol ? demangle(symbol.name) : location.func,
            path: location.file,
            line: location.line,
          }));
        }
      }
      if (symbol) {
        const location = elf.rom ? undefined : lineAt(elf.lines, address);
        return [
          {
            address,
            func: demangle(symbol.name),
            path: elf.rom ? "ROM" : location?.path,
            line: location?.line,
          },
        ];
      }
      if (elf.rom) {
        return [{ address, func: "??", path: "ROM" }];
      }
      return null;
    }
    return null;
  }
}

/**
 * Nearest function symbol that covers or precedes an address.
 * @param {LoadedElf} elf Image whose symbols are searched.
 * @param {number} address Program counter.
 * @returns {{ name: string, value: number, size: number } | undefined} The chosen symbol.
 */
function symbolAt(elf: LoadedElf, address: number): { name: string; value: number; size: number } | undefined {
  const containing = elf.symbols
    .filter((symbol) => symbol.size > 0 && address >= symbol.value && address < symbol.value + symbol.size)
    .sort((left, right) => right.value - left.value)[0];
  const nearest = elf.symbols
    .filter((symbol) => symbol.value <= address)
    .sort((left, right) => right.value - left.value)[0];
  return containing ?? nearest;
}

/**
 * Find the line-table row that covers an address.
 * @param {LineInterval[]} lines Intervals ordered by start address.
 * @param {number} address Program counter.
 * @returns {LineInterval | undefined} The covering row, when the address falls in one.
 */
function lineAt(lines: LineInterval[], address: number): LineInterval | undefined {
  let low = 0;
  let high = lines.length - 1;
  let found: LineInterval | undefined;
  while (low <= high) {
    const mid = Math.floor((low + high) / 2);
    const row = lines[mid];
    if (row.start <= address) {
      found = row;
      low = mid + 1;
    } else {
      high = mid - 1;
    }
  }
  if (found && address < found.end) {
    return found;
  }
  return undefined;
}

/**
 * Format one frame the way the monitor writes it under the chip line.
 * @param {AddressFrame} frame Resolved address.
 * @returns {string} A single display line without the `--- ` prefix.
 */
export function formatAddress(frame: AddressFrame): string {
  const address = `0x${frame.address.toString(16).padStart(8, "0")}`;
  if (frame.path && frame.line !== undefined) {
    return `${address}: ${frame.func} at ${frame.path}:${frame.line}`;
  }
  if (frame.path === "ROM") {
    return `${address}: ${frame.func} in ROM`;
  }
  if (frame.path) {
    return `${address}: ${frame.func} at ${frame.path}`;
  }
  return `${address}: ${frame.func}`;
}

/**
 * Format an outer inline frame. The address is already on the innermost line.
 * @param {AddressFrame} frame Caller the address was inlined into.
 * @returns {string} A single display line without the `--- ` prefix.
 */
export function formatInline(frame: AddressFrame): string {
  if (frame.path && frame.line !== undefined) {
    return `(inlined by) ${frame.func} at ${frame.path}:${frame.line}`;
  }
  if (frame.path) {
    return `(inlined by) ${frame.func} at ${frame.path}`;
  }
  return `(inlined by) ${frame.func}`;
}
