/** How the caller's value of a register is found, relative to the CFA. */
export type Rule =
  | { kind: "undefined" }
  | { kind: "same" }
  | { kind: "offset"; offset: number }
  | { kind: "valOffset"; offset: number }
  | { kind: "register"; register: number }
  | { kind: "unsupported" };

/** The unwind rules in effect at one address. */
export interface FrameState {
  cfaRegister: number;
  cfaOffset: number;
  /** False when the CFA is a DWARF expression, which this reader does not evaluate. */
  cfaKnown: boolean;
  returnAddress: number;
  rules: Map<number, Rule>;
}

interface Cie {
  codeAlign: number;
  dataAlign: number;
  returnAddress: number;
  addressSize: number;
  segmentSize: number;
  /** `DW_EH_PE_*` encoding of FDE addresses. Absolute pointers when the CIE has no `R`. */
  fdeEncoding: number;
  /** True when the CIE augmentation starts with `z` and each FDE has a length-prefixed block. */
  augData: boolean;
  instructions: Uint8Array;
}

/** How a frame section identifies CIEs and encodes FDE addresses. */
export interface FrameTableOptions {
  /** True for `.eh_frame`: CIE id 0 and a relative CIE pointer. */
  ehFrame?: boolean;
  /** Virtual address of the section, used by PC-relative `.eh_frame` encodings. */
  sectionAddr?: number;
}

interface Fde {
  start: number;
  end: number;
  cie: Cie;
  instructions: Uint8Array;
}

interface SavedState {
  rules: Map<number, Rule>;
  cfaRegister: number;
  cfaOffset: number;
}

const DWARF64_MARK = 0xffffffff;
const CIE_ID_32 = 0xffffffff;
const DW_EH_PE_absptr = 0x00;
const DW_EH_PE_uleb128 = 0x01;
const DW_EH_PE_udata2 = 0x02;
const DW_EH_PE_udata4 = 0x03;
const DW_EH_PE_udata8 = 0x04;
const DW_EH_PE_sleb128 = 0x09;
const DW_EH_PE_sdata2 = 0x0a;
const DW_EH_PE_sdata4 = 0x0b;
const DW_EH_PE_sdata8 = 0x0c;
const DW_EH_PE_pcrel = 0x10;
const DW_EH_PE_aligned = 0x50;
const DW_EH_PE_omit = 0xff;

/**
 * Parse `.debug_frame` or `.eh_frame` bytes. A truncated, empty, or otherwise
 * unreadable section returns `undefined` instead of throwing.
 * @param {Uint8Array} bytes `.debug_frame` or `.eh_frame` section contents.
 * @param {boolean} [littleEndian] True when the ELF is little-endian. Defaults to true.
 * @param {FrameTableOptions} [options] `.eh_frame` layout, when the bytes are not `.debug_frame`.
 * @returns {FrameTable | undefined} The table, or undefined when the section cannot be read.
 */
export function readFrameTable(
  bytes: Uint8Array,
  littleEndian = true,
  options: FrameTableOptions = {},
): FrameTable | undefined {
  try {
    if (bytes.length === 0) {
      return undefined;
    }
    return FrameTable.fromSection(bytes, littleEndian, options);
  } catch {
    return undefined;
  }
}

/**
 * The call frame information in `.debug_frame` or `.eh_frame`: for any code
 * address, where the caller's registers were saved. This is what GDB unwinds
 * a RISC-V stack dump with.
 */
export class FrameTable {
  /**
   * @param {Fde[]} fdes Frame description entries, ordered by start address.
   * @param {boolean} littleEndian True when CFA operands are little-endian.
   */
  private constructor(private readonly fdes: Fde[], private readonly littleEndian: boolean) {}

  /**
   * Build a table from `.debug_frame` bytes. Throws when the section is truncated.
   * @param {Uint8Array} bytes `.debug_frame` or `.eh_frame` section contents.
   * @param {boolean} littleEndian True when the ELF is little-endian.
   * @param {FrameTableOptions} [options] `.eh_frame` layout, when the bytes are not `.debug_frame`.
   * @returns {FrameTable} Parsed table.
   */
  static fromSection(bytes: Uint8Array, littleEndian: boolean, options: FrameTableOptions = {}): FrameTable {
    return new FrameTable(parseFrameSection(bytes, littleEndian, options), littleEndian);
  }

  /**
   * The rules at an address, or undefined if no FDE covers it.
   * @param {number} address Code address.
   * @returns {FrameState | undefined} CFA and register rules, or undefined.
   */
  stateAt(address: number): FrameState | undefined {
    const fde = this.find(address);
    if (fde === undefined) {
      return undefined;
    }
    const cie = fde.cie;
    const state: FrameState = {
      cfaRegister: 0,
      cfaOffset: 0,
      cfaKnown: true,
      returnAddress: cie.returnAddress,
      rules: new Map(),
    };
    execute(cie.instructions, cie, state, undefined, Infinity, 0, this.littleEndian);
    const initial = new Map(state.rules);
    execute(fde.instructions, cie, state, initial, address, fde.start, this.littleEndian);
    return state;
  }

  /**
   * Binary-search the FDE whose half-open range covers `address`.
   * @param {number} address Code address.
   * @returns {Fde | undefined} The covering entry, if any.
   */
  private find(address: number): Fde | undefined {
    const fdes = this.fdes;
    let low = 0;
    let high = fdes.length;
    while (low < high) {
      const mid = (low + high) >>> 1;
      if (fdes[mid].start <= address) {
        low = mid + 1;
      } else {
        high = mid;
      }
    }
    const fde = fdes[low - 1];
    return fde !== undefined && address < fde.end ? fde : undefined;
  }
}

/**
 * Walk CIE and FDE records in a `.debug_frame` or `.eh_frame` section.
 * @param {Uint8Array} section Section bytes.
 * @param {boolean} littleEndian True for a little-endian ELF.
 * @param {FrameTableOptions} options `.eh_frame` layout, when the bytes are not `.debug_frame`.
 * @returns {Fde[]} Entries ordered by start address.
 */
function parseFrameSection(section: Uint8Array, littleEndian: boolean, options: FrameTableOptions): Fde[] {
  const ehFrame = options.ehFrame === true;
  const sectionAddr = options.sectionAddr ?? 0;
  const cies = new Map<number, Cie>();
  const fdes: Fde[] = [];
  const cursor = new Cursor(section, littleEndian, 0, section.length);
  while (cursor.offset + 4 <= section.length) {
    const offset = cursor.offset;
    const header = readInitialLength(cursor);
    if (header.length === 0) {
      continue;
    }
    const end = cursor.offset + header.length;
    if (end > section.length || header.length < header.idSize) {
      throw new Error("frame entry overruns the section");
    }
    const cieField = cursor.offset;
    const cieId = readCieId(cursor, header.dwarf64, littleEndian, ehFrame, cieField);
    if (cieId === undefined) {
      const cie = readCie(cursor, end, ehFrame, sectionAddr, offset);
      if (cie !== undefined) {
        cies.set(offset, cie);
      }
    } else {
      const cie = cies.get(cieId);
      if (cie !== undefined) {
        if (cie.segmentSize) {
          cursor.skip(cie.segmentSize);
        }
        const start = ehFrame
          ? readEncoded(cursor, cie.fdeEncoding, cie.addressSize, sectionAddr)
          : cursor.sized(cie.addressSize);
        const rangeEncoding = ehFrame ? cie.fdeEncoding & 0x0f : cie.addressSize;
        const range = ehFrame
          ? readEncoded(cursor, rangeEncoding, cie.addressSize, sectionAddr)
          : cursor.sized(cie.addressSize);
        if (cie.augData) {
          const length = cursor.uleb();
          cursor.skip(length);
        }
        fdes.push({ start, end: start + range, cie, instructions: section.subarray(cursor.offset, end) });
      }
    }
    cursor.offset = end;
  }
  return fdes.sort((left, right) => left.start - right.start);
}

/**
 * Read a DWARF initial length, including the 64-bit form marked by `0xffffffff`.
 * @param {Cursor} cursor Positioned at the start of a CIE or FDE.
 * @returns {{ length: number, dwarf64: boolean, idSize: number }} Payload length and CIE-id width.
 */
function readInitialLength(cursor: Cursor): { length: number; dwarf64: boolean; idSize: number } {
  const length = cursor.u32();
  if (length !== DWARF64_MARK) {
    return { length, dwarf64: false, idSize: 4 };
  }
  const wide = cursor.u64();
  if (!Number.isSafeInteger(wide) || wide < 0) {
    throw new Error("64-bit DWARF length is not usable");
  }
  return { length: wide, dwarf64: true, idSize: 8 };
}

/**
 * Read the CIE identifier. A CIE is marked by all-ones; an FDE stores the
 * section offset of its CIE. In 64-bit DWARF the all-ones value is eight
 * `0xff` bytes, which is not a safe integer.
 * @param {Cursor} cursor Positioned at the CIE id field.
 * @param {boolean} dwarf64 True for the 64-bit DWARF format.
 * @param {boolean} littleEndian True when the 64-bit pointer is little-endian.
 * @param {boolean} ehFrame True when a CIE is marked by 0 and an FDE pointer is relative.
 * @param {number} cieField Section offset of the CIE id field.
 * @returns {number | undefined} CIE section offset for an FDE, or undefined for a CIE.
 */
function readCieId(
  cursor: Cursor,
  dwarf64: boolean,
  littleEndian: boolean,
  ehFrame: boolean,
  cieField: number,
): number | undefined {
  if (!dwarf64) {
    const id = cursor.u32();
    if (ehFrame) {
      return id === 0 ? undefined : cieField - id;
    }
    return id === CIE_ID_32 ? undefined : id;
  }
  const first = cursor.u32();
  const second = cursor.u32();
  if (ehFrame) {
    if (first === 0 && second === 0) {
      return undefined;
    }
    const value = littleEndian ? second * 0x100000000 + first : first * 0x100000000 + second;
    if (!Number.isSafeInteger(value)) {
      throw new Error("CIE pointer is not a safe integer");
    }
    return cieField - value;
  }
  if (first === CIE_ID_32 && second === CIE_ID_32) {
    return undefined;
  }
  const value = littleEndian ? second * 0x100000000 + first : first * 0x100000000 + second;
  if (!Number.isSafeInteger(value)) {
    throw new Error("CIE pointer is not a safe integer");
  }
  return value;
}

/**
 * Read a CIE. Empty augmentation keeps absolute FDE addresses. `.eh_frame`
 * augmentations `z`, `L`, `P`, `R`, and `S` are accepted; any other letter
 * skips the CIE.
 * @param {Cursor} cursor Positioned after the CIE identifier.
 * @param {number} end Exclusive end of this CIE.
 * @param {boolean} ehFrame True when encoded pointers and `z` augmentation data may appear.
 * @param {number} sectionAddr Virtual address of the section.
 * @param {number} cieOffset Section offset of this CIE.
 * @returns {Cie | undefined} The CIE, or undefined when the augmentation is not usable.
 */
function readCie(
  cursor: Cursor,
  end: number,
  ehFrame: boolean,
  sectionAddr: number,
  cieOffset: number,
): Cie | undefined {
  const version = cursor.u8();
  const augmentation = cursor.cstring();
  let addressSize = 4;
  let segmentSize = 0;
  if (version >= 4) {
    addressSize = cursor.u8();
    segmentSize = cursor.u8();
  }
  const codeAlign = cursor.uleb();
  const dataAlign = cursor.sleb();
  const returnAddress = version === 1 ? cursor.u8() : cursor.uleb();
  let fdeEncoding = DW_EH_PE_absptr;
  let augData = false;
  if (augmentation !== "") {
    if (!ehFrame && augmentation[0] !== "z") {
      return undefined;
    }
    const parsed = readCieAugmentation(cursor, augmentation, addressSize, sectionAddr, cieOffset);
    if (parsed === undefined) {
      return undefined;
    }
    fdeEncoding = parsed;
    augData = augmentation[0] === "z";
  }
  if (cursor.offset > end) {
    throw new Error("CIE header overruns its entry");
  }
  return {
    codeAlign,
    dataAlign,
    returnAddress,
    addressSize,
    segmentSize,
    fdeEncoding,
    augData,
    instructions: cursor.bytes.subarray(cursor.offset, end),
  };
}

/**
 * Read CIE augmentation data and return the FDE pointer encoding.
 * @param {Cursor} cursor Positioned after the return-address register.
 * @param {string} augmentation Augmentation string.
 * @param {number} addressSize Pointer width of the ELF.
 * @param {number} sectionAddr Virtual address of the section.
 * @param {number} cieOffset Section offset of this CIE, unused except to keep encodings aligned.
 * @returns {number | undefined} FDE encoding, or undefined when a letter is unknown.
 */
function readCieAugmentation(
  cursor: Cursor,
  augmentation: string,
  addressSize: number,
  sectionAddr: number,
  cieOffset: number,
): number | undefined {
  void cieOffset;
  let encoding = addressSize === 8 ? DW_EH_PE_udata8 : DW_EH_PE_udata4;
  let index = 0;
  let dataEnd = cursor.limit;
  if (augmentation[0] === "z") {
    const length = cursor.uleb();
    dataEnd = cursor.offset + length;
    index = 1;
  }
  for (; index < augmentation.length; index += 1) {
    const letter = augmentation[index];
    if (letter === "z") {
      continue;
    }
    if (letter === "L") {
      cursor.u8();
      continue;
    }
    if (letter === "P") {
      const personality = cursor.u8();
      readEncoded(cursor, personality, addressSize, sectionAddr);
      continue;
    }
    if (letter === "R") {
      encoding = cursor.u8();
      continue;
    }
    if (letter === "S") {
      continue;
    }
    return undefined;
  }
  if (augmentation[0] === "z") {
    if (cursor.offset > dataEnd) {
      throw new Error("CIE augmentation overruns its length");
    }
    cursor.offset = dataEnd;
  }
  return encoding;
}

/**
 * Read one `DW_EH_PE_*` encoded pointer.
 * @param {Cursor} cursor Positioned at the encoded value.
 * @param {number} encoding `DW_EH_PE_*` byte.
 * @param {number} addressSize Pointer width used by `absptr` and `aligned`.
 * @param {number} sectionAddr Virtual address of the section.
 * @returns {number} Decoded address or length.
 */
function readEncoded(cursor: Cursor, encoding: number, addressSize: number, sectionAddr: number): number {
  if (encoding === DW_EH_PE_omit) {
    return 0;
  }
  const format = encoding & 0x0f;
  const application = encoding & 0x70;
  if (application === DW_EH_PE_aligned) {
    const align = addressSize;
    const pad = (align - ((sectionAddr + cursor.offset) % align)) % align;
    cursor.skip(pad);
  }
  const field = cursor.offset;
  let value = 0;
  switch (format) {
    case DW_EH_PE_absptr:
      value = cursor.sized(addressSize);
      break;
    case DW_EH_PE_uleb128:
      value = cursor.uleb();
      break;
    case DW_EH_PE_udata2:
      value = cursor.u16();
      break;
    case DW_EH_PE_udata4:
      value = cursor.u32();
      break;
    case DW_EH_PE_udata8:
      value = cursor.u64();
      break;
    case DW_EH_PE_sleb128:
      value = cursor.sleb();
      break;
    case DW_EH_PE_sdata2:
      value = cursor.s16();
      break;
    case DW_EH_PE_sdata4:
      value = cursor.s32();
      break;
    case DW_EH_PE_sdata8:
      value = cursor.s64();
      break;
    default:
      throw new Error("unsupported pointer encoding");
  }
  if (application === DW_EH_PE_pcrel) {
    value += sectionAddr + field;
  }
  return value >>> 0;
}

/**
 * Run CFA instructions until the location passes `target`.
 * @param {Uint8Array} instructions CIE or FDE opcode stream.
 * @param {Cie} cie CIE that owns the stream.
 * @param {FrameState} state Rules updated in place.
 * @param {Map<number, Rule> | undefined} initial CIE rules used by restore opcodes.
 * @param {number} target Address to stop after.
 * @param {number} start Location at the first opcode.
 * @param {boolean} littleEndian True when multi-byte operands are little-endian.
 * @returns {void}
 */
function execute(
  instructions: Uint8Array,
  cie: Cie,
  state: FrameState,
  initial: Map<number, Rule> | undefined,
  target: number,
  start: number,
  littleEndian: boolean,
): void {
  const cursor = new Cursor(instructions, littleEndian, 0, instructions.length);
  const saved: SavedState[] = [];
  let location = start;
  /**
   * Advance the location by `delta` code units.
   * @param {number} delta Code-alignment units.
   * @returns {boolean} False when the new location is past `target`.
   */
  const advance = (delta: number): boolean => {
    location += delta * cie.codeAlign;
    return location <= target;
  };
  /**
   * Restore one register to the CIE initial rule.
   * @param {number} register DWARF register number.
   * @returns {void}
   */
  const restore = (register: number): void => {
    const rule = initial?.get(register);
    if (rule === undefined) {
      state.rules.delete(register);
    } else {
      state.rules.set(register, rule);
    }
  };
  while (cursor.offset < cursor.limit) {
    const byte = cursor.u8();
    const high = byte & 0xc0;
    const low = byte & 0x3f;
    if (high === 0x40) {
      if (!advance(low)) {
        return;
      }
      continue;
    }
    if (high === 0x80) {
      state.rules.set(low, { kind: "offset", offset: cursor.uleb() * cie.dataAlign });
      continue;
    }
    if (high === 0xc0) {
      restore(low);
      continue;
    }
    switch (byte) {
      case 0x00: // nop
        break;
      case 0x01: // set_loc
        if (cie.segmentSize) {
          cursor.skip(cie.segmentSize);
        }
        location = cursor.sized(cie.addressSize);
        if (location > target) {
          return;
        }
        break;
      case 0x02:
        if (!advance(cursor.u8())) {
          return;
        }
        break;
      case 0x03:
        if (!advance(cursor.u16())) {
          return;
        }
        break;
      case 0x04:
        if (!advance(cursor.u32())) {
          return;
        }
        break;
      case 0x05: // offset_extended
        state.rules.set(cursor.uleb(), { kind: "offset", offset: cursor.uleb() * cie.dataAlign });
        break;
      case 0x06: // restore_extended
        restore(cursor.uleb());
        break;
      case 0x07: // undefined
        state.rules.set(cursor.uleb(), { kind: "undefined" });
        break;
      case 0x08: // same_value
        state.rules.set(cursor.uleb(), { kind: "same" });
        break;
      case 0x09: // register
        state.rules.set(cursor.uleb(), { kind: "register", register: cursor.uleb() });
        break;
      case 0x0a: // remember_state
        saved.push({
          rules: new Map(state.rules),
          cfaRegister: state.cfaRegister,
          cfaOffset: state.cfaOffset,
        });
        break;
      case 0x0b: {
        // restore_state
        const top = saved.pop();
        if (top !== undefined) {
          state.rules = top.rules;
          state.cfaRegister = top.cfaRegister;
          state.cfaOffset = top.cfaOffset;
        }
        break;
      }
      case 0x0c: // def_cfa
        state.cfaRegister = cursor.uleb();
        state.cfaOffset = cursor.uleb();
        state.cfaKnown = true;
        break;
      case 0x0d: // def_cfa_register
        state.cfaRegister = cursor.uleb();
        break;
      case 0x0e: // def_cfa_offset
        state.cfaOffset = cursor.uleb();
        break;
      case 0x0f: // def_cfa_expression
        cursor.skip(cursor.uleb());
        state.cfaKnown = false;
        break;
      case 0x10: // expression
      case 0x16: // val_expression
        state.rules.set(cursor.uleb(), { kind: "unsupported" });
        cursor.skip(cursor.uleb());
        break;
      case 0x11: // offset_extended_sf
        state.rules.set(cursor.uleb(), { kind: "offset", offset: cursor.sleb() * cie.dataAlign });
        break;
      case 0x12: // def_cfa_sf
        state.cfaRegister = cursor.uleb();
        state.cfaOffset = cursor.sleb() * cie.dataAlign;
        state.cfaKnown = true;
        break;
      case 0x13: // def_cfa_offset_sf
        state.cfaOffset = cursor.sleb() * cie.dataAlign;
        break;
      case 0x14: // val_offset
        state.rules.set(cursor.uleb(), { kind: "valOffset", offset: cursor.uleb() * cie.dataAlign });
        break;
      case 0x15: // val_offset_sf
        state.rules.set(cursor.uleb(), { kind: "valOffset", offset: cursor.sleb() * cie.dataAlign });
        break;
      case 0x2e: // GNU_args_size
        cursor.uleb();
        break;
      case 0x2f: // GNU_negative_offset_extended
        state.rules.set(cursor.uleb(), { kind: "offset", offset: -cursor.uleb() * cie.dataAlign });
        break;
      default:
        return;
    }
  }
}

/**
 * Bounds-checked, endian-aware cursor over one DWARF section.
 */
class Cursor {
  /**
   * @param {Uint8Array} bytes Section bytes.
   * @param {boolean} little True when multi-byte values are little-endian.
   * @param {number} offset First byte to read.
   * @param {number} limit Exclusive end.
   */
  constructor(
    public readonly bytes: Uint8Array,
    private readonly little: boolean,
    public offset: number,
    public limit: number,
  ) {}

  /**
   * @returns {number} The next unsigned byte.
   */
  u8(): number {
    this.need(1);
    const value = this.bytes[this.offset];
    this.offset += 1;
    return value;
  }

  /**
   * @returns {number} The next unsigned 16-bit value.
   */
  u16(): number {
    this.need(2);
    const view = new DataView(this.bytes.buffer, this.bytes.byteOffset, this.bytes.byteLength);
    const value = view.getUint16(this.offset, this.little);
    this.offset += 2;
    return value;
  }

  /**
   * @returns {number} The next signed 16-bit value.
   */
  s16(): number {
    this.need(2);
    const view = new DataView(this.bytes.buffer, this.bytes.byteOffset, this.bytes.byteLength);
    const value = view.getInt16(this.offset, this.little);
    this.offset += 2;
    return value;
  }

  /**
   * @returns {number} The next signed 32-bit value.
   */
  s32(): number {
    this.need(4);
    const view = new DataView(this.bytes.buffer, this.bytes.byteOffset, this.bytes.byteLength);
    const value = view.getInt32(this.offset, this.little);
    this.offset += 4;
    return value;
  }

  /**
   * @returns {number} The next signed 64-bit value, when it fits in a safe integer.
   */
  s64(): number {
    const value = this.u64();
    return value >= 0x8000000000000000 ? value - 0x10000000000000000 : value;
  }

  /**
   * @returns {number} The next unsigned 32-bit value.
   */
  u32(): number {
    this.need(4);
    const view = new DataView(this.bytes.buffer, this.bytes.byteOffset, this.bytes.byteLength);
    const value = view.getUint32(this.offset, this.little);
    this.offset += 4;
    return value;
  }

  /**
   * @returns {number} The next unsigned 64-bit value, when it fits in a safe integer.
   */
  u64(): number {
    const first = this.u32();
    const second = this.u32();
    const value = this.little ? second * 0x100000000 + first : first * 0x100000000 + second;
    if (!Number.isSafeInteger(value)) {
      throw new Error("64-bit value is not a safe integer");
    }
    return value;
  }

  /**
   * An unsigned integer of `size` bytes: an address or a range.
   * @param {number} size Field width in bytes.
   * @returns {number} The value.
   */
  sized(size: number): number {
    if (size === 1) {
      return this.u8();
    }
    if (size === 2) {
      return this.u16();
    }
    if (size === 4) {
      return this.u32();
    }
    if (size === 8) {
      return this.u64();
    }
    throw new Error("unsupported field size");
  }

  /**
   * @returns {number} An unsigned LEB128.
   */
  uleb(): number {
    let value = 0;
    let factor = 1;
    let byte = 0;
    do {
      byte = this.u8();
      value += (byte & 0x7f) * factor;
      factor *= 128;
    } while (byte >= 0x80);
    return value;
  }

  /**
   * @returns {number} A signed LEB128.
   */
  sleb(): number {
    let value = 0;
    let factor = 1;
    let byte = 0;
    do {
      byte = this.u8();
      value += (byte & 0x7f) * factor;
      factor *= 128;
    } while (byte >= 0x80);
    if ((byte & 0x40) !== 0) {
      value -= factor;
    }
    return value;
  }

  /**
   * @returns {string} A NUL-terminated string.
   */
  cstring(): string {
    const start = this.offset;
    while (this.offset < this.limit && this.bytes[this.offset] !== 0) {
      this.offset += 1;
    }
    if (this.offset >= this.limit) {
      throw new Error("string is truncated");
    }
    const value = new TextDecoder("utf-8").decode(this.bytes.subarray(start, this.offset));
    this.offset += 1;
    return value;
  }

  /**
   * @param {number} count Bytes to move past.
   * @returns {void}
   */
  skip(count: number): void {
    this.need(count);
    this.offset += count;
  }

  /**
   * @param {number} count Bytes required.
   * @returns {void}
   */
  private need(count: number): void {
    if (this.offset < 0 || count < 0 || this.offset + count > this.limit) {
      throw new Error("DWARF data is truncated");
    }
  }
}
