import { Cursor, readInitialLength, stringAt } from "./cursor.js";

const DW_FORM_ADDR = 0x01;
const DW_FORM_BLOCK2 = 0x03;
const DW_FORM_BLOCK4 = 0x04;
const DW_FORM_DATA2 = 0x05;
const DW_FORM_DATA4 = 0x06;
const DW_FORM_DATA8 = 0x07;
const DW_FORM_STRING = 0x08;
const DW_FORM_BLOCK = 0x09;
const DW_FORM_BLOCK1 = 0x0a;
const DW_FORM_DATA1 = 0x0b;
const DW_FORM_FLAG = 0x0c;
const DW_FORM_SDATA = 0x0d;
const DW_FORM_STRP = 0x0e;
const DW_FORM_UDATA = 0x0f;
const DW_FORM_REF_ADDR = 0x10;
const DW_FORM_REF1 = 0x11;
const DW_FORM_REF2 = 0x12;
const DW_FORM_REF4 = 0x13;
const DW_FORM_REF8 = 0x14;
const DW_FORM_REF_UDATA = 0x15;
const DW_FORM_INDIRECT = 0x16;
const DW_FORM_SEC_OFFSET = 0x17;
const DW_FORM_EXPRLOC = 0x18;
const DW_FORM_FLAG_PRESENT = 0x19;
const DW_FORM_STRX = 0x1a;
const DW_FORM_ADDRX = 0x1b;
const DW_FORM_DATA16 = 0x1e;
const DW_FORM_LINE_STRP = 0x1f;
const DW_FORM_IMPLICIT_CONST = 0x21;
const DW_FORM_STRX1 = 0x25;
const DW_FORM_STRX2 = 0x26;
const DW_FORM_STRX3 = 0x27;
const DW_FORM_STRX4 = 0x28;
const DW_LNCT_PATH = 0x1;
const DW_LNCT_DIRECTORY_INDEX = 0x2;
const DW_LNS_COPY = 1;
const DW_LNS_ADVANCE_PC = 2;
const DW_LNS_ADVANCE_LINE = 3;
const DW_LNS_SET_FILE = 4;
const DW_LNS_SET_COLUMN = 5;
const DW_LNS_NEGATE_STMT = 6;
const DW_LNS_SET_BASIC_BLOCK = 7;
const DW_LNS_CONST_ADD_PC = 8;
const DW_LNS_FIXED_ADVANCE_PC = 9;
const DW_LNS_SET_PROLOGUE_END = 10;
const DW_LNS_SET_EPILOGUE_BEGIN = 11;
const DW_LNS_SET_ISA = 12;
const DW_LNE_END_SEQUENCE = 1;
const DW_LNE_SET_ADDRESS = 2;
const DW_LNE_DEFINE_FILE = 3;
const DW_LNE_SET_DISCRIMINATOR = 4;

/** Sections a per-CU line table reads. */
export interface LineSections {
  /** True when multi-byte values are little-endian. */
  little: boolean;
  /** `.debug_line` bytes. */
  line: Uint8Array;
  /** `.debug_str`, when present. */
  str?: Uint8Array;
  /** `.debug_line_str`, when present. */
  lineStr?: Uint8Array;
  /** `.debug_str_offsets`, when present. */
  strOffsets?: Uint8Array;
}

interface SourceFile {
  name: string;
  directory: number;
}

interface Row {
  address: number;
  file: number;
  line: number;
}

interface Sequence {
  start: number;
  end: number;
  rows: Row[];
}

interface ProgramHeader {
  version: number;
  addressSize: number;
  segmentSize: number;
  minInstruction: number;
  maxOperations: number;
  lineBase: number;
  lineRange: number;
  opcodeBase: number;
  operandCounts: number[];
  directories: string[];
  files: SourceFile[];
}

interface Machine {
  address: number;
  opIndex: number;
  file: number;
  line: number;
}

/**
 * One compilation unit's line-number program.
 * File names are stored by the index `DW_AT_call_file` uses, and rows are grouped into sequences.
 */
export class LineTable {
  private readonly files: string[];
  private readonly sequences: Sequence[];

  /**
   * @param {LineSections} sections Line and string sections.
   * @param {number} offset `DW_AT_stmt_list` offset into `.debug_line`.
   * @param {string} compDir Compilation directory for DWARF 4 directory index 0.
   * @param {number} strOffsetsBase DWARF 5 `DW_AT_str_offsets_base`, or the default header size.
   * @param {number} elfAddressSize Address width of the ELF, used by DWARF 2–4 line units.
   */
  constructor(sections: LineSections, offset: number, compDir: string, strOffsetsBase = 8, elfAddressSize = 4) {
    const cursor = new Cursor(sections.line, sections.little, offset, sections.line.length);
    const initial = readInitialLength(cursor);
    const end = cursor.offset + initial.length;
    if (end > cursor.limit) {
      throw new Error("line unit overruns .debug_line");
    }
    cursor.limit = end;
    const version = cursor.u16();
    let addressSize = elfAddressSize;
    let segmentSize = 0;
    if (version === 5) {
      addressSize = cursor.u8();
      segmentSize = cursor.u8();
    } else if (version !== 4 && version !== 3 && version !== 2) {
      throw new Error("unsupported line-table version");
    }
    const headerLength = cursor.offsetValue(initial.dwarf64);
    const programStart = cursor.offset + headerLength;
    if (programStart > cursor.limit) {
      throw new Error("line header overruns its unit");
    }
    const minInstruction = cursor.u8() || 1;
    const maxOperations = version >= 4 ? cursor.u8() || 1 : 1;
    cursor.u8();
    const lineBase = cursor.s8();
    const lineRange = cursor.u8();
    const opcodeBase = cursor.u8();
    if (lineRange === 0 || opcodeBase < 1) {
      throw new Error("line header is not usable");
    }
    const operandCounts: number[] = [];
    for (let index = 1; index < opcodeBase; index += 1) {
      operandCounts.push(cursor.u8());
    }

    const directories: string[] = [];
    const entries: SourceFile[] = [];
    if (version >= 5) {
      for (const entry of readEntries(cursor, sections, addressSize, initial.dwarf64, strOffsetsBase)) {
        directories.push(entry.path);
      }
      for (const entry of readEntries(cursor, sections, addressSize, initial.dwarf64, strOffsetsBase)) {
        entries.push({ name: entry.path, directory: entry.directory });
      }
    } else {
      directories.push(compDir);
      while (cursor.offset < programStart && cursor.peek() !== 0) {
        directories.push(cursor.cstring());
      }
      cursor.u8();
      entries.push({ name: "", directory: 0 });
      while (cursor.offset < programStart && cursor.peek() !== 0) {
        const name = cursor.cstring();
        const directory = cursor.uleb();
        cursor.uleb();
        cursor.uleb();
        entries.push({ name, directory });
      }
      cursor.u8();
    }
    if (cursor.offset > programStart) {
      throw new Error("line header does not match its length");
    }
    this.files = entries.map((file) => sourcePath(directories, file));
    cursor.offset = programStart;
    this.sequences = runProgram(cursor, {
      version,
      addressSize,
      segmentSize,
      minInstruction,
      maxOperations,
      lineBase,
      lineRange,
      opcodeBase,
      operandCounts,
      directories,
      files: entries,
    });
  }

  /**
   * File identified by index, as referenced by `DW_AT_call_file` and line rows.
   * @param {number} index File register or `DW_AT_call_file` value.
   * @returns {string | undefined} The path, when the index is in the table.
   */
  file(index: number): string | undefined {
    const path = this.files[index];
    return path ? path : undefined;
  }

  /**
   * The source line an address comes from.
   * @param {number} address Program counter.
   * @returns {{ file: string | undefined, line: number } | undefined} Covering row, when one exists.
   */
  find(address: number): { file: string | undefined; line: number } | undefined {
    for (const sequence of this.sequences) {
      if (address < sequence.start || address >= sequence.end) {
        continue;
      }
      const rows = sequence.rows;
      let low = 0;
      let high = rows.length;
      while (low < high) {
        const mid = (low + high) >>> 1;
        if (rows[mid].address <= address) {
          low = mid + 1;
        } else {
          high = mid;
        }
      }
      const row = rows[low - 1];
      if (row) {
        return { file: this.file(row.file), line: row.line };
      }
    }
    return undefined;
  }
}

/**
 * Execute a line-number program and collect address-ordered sequences.
 * @param {Cursor} cursor Start of the opcode stream.
 * @param {ProgramHeader} header Registers and file table for this unit.
 * @returns {Sequence[]} Sequences ordered by start address.
 */
function runProgram(cursor: Cursor, header: ProgramHeader): Sequence[] {
  const reset = (): Machine => ({
    address: 0,
    opIndex: 0,
    file: header.version >= 5 ? 0 : 1,
    line: 1,
  });
  let state = reset();
  let rows: Row[] = [];
  const sequences: Sequence[] = [];

  const advance = (operationAdvance: number): void => {
    state.address += header.minInstruction * Math.floor((state.opIndex + operationAdvance) / header.maxOperations);
    state.opIndex = (state.opIndex + operationAdvance) % header.maxOperations;
  };
  const emit = (): void => {
    rows.push({ address: state.address, file: state.file, line: state.line });
  };

  while (cursor.offset < cursor.limit) {
    const opcode = cursor.u8();
    if (opcode === 0) {
      const length = cursor.uleb();
      const extendedEnd = cursor.offset + length;
      if (extendedEnd > cursor.limit) {
        throw new Error("extended opcode overruns its unit");
      }
      const extended = cursor.u8();
      if (extended === DW_LNE_END_SEQUENCE) {
        emit();
        if (rows.length > 0) {
          sequences.push({ start: rows[0].address, end: state.address, rows });
        }
        rows = [];
        state = reset();
      } else if (extended === DW_LNE_SET_ADDRESS) {
        if (header.segmentSize) {
          cursor.skip(header.segmentSize);
        }
        state.address = cursor.address(header.addressSize);
        state.opIndex = 0;
      } else if (extended === DW_LNE_DEFINE_FILE) {
        const name = cursor.cstring();
        const directory = cursor.uleb();
        cursor.uleb();
        cursor.uleb();
        header.files.push({ name, directory });
      } else if (extended === DW_LNE_SET_DISCRIMINATOR) {
        cursor.uleb();
      }
      cursor.offset = extendedEnd;
      continue;
    }
    if (opcode < header.opcodeBase) {
      switch (opcode) {
        case DW_LNS_COPY:
          emit();
          break;
        case DW_LNS_ADVANCE_PC:
          advance(cursor.uleb());
          break;
        case DW_LNS_ADVANCE_LINE:
          state.line += cursor.sleb();
          break;
        case DW_LNS_SET_FILE:
          state.file = cursor.uleb();
          break;
        case DW_LNS_SET_COLUMN:
          cursor.uleb();
          break;
        case DW_LNS_NEGATE_STMT:
        case DW_LNS_SET_BASIC_BLOCK:
        case DW_LNS_SET_PROLOGUE_END:
        case DW_LNS_SET_EPILOGUE_BEGIN:
          break;
        case DW_LNS_CONST_ADD_PC:
          advance(Math.floor((255 - header.opcodeBase) / header.lineRange));
          break;
        case DW_LNS_FIXED_ADVANCE_PC:
          state.address += cursor.u16();
          state.opIndex = 0;
          break;
        case DW_LNS_SET_ISA:
          cursor.uleb();
          break;
        default: {
          const count = header.operandCounts[opcode - 1] ?? 0;
          for (let index = 0; index < count; index += 1) {
            cursor.uleb();
          }
        }
      }
      continue;
    }
    const adjusted = opcode - header.opcodeBase;
    advance(Math.floor(adjusted / header.lineRange));
    state.line += header.lineBase + (adjusted % header.lineRange);
    emit();
  }
  return sequences.sort((left, right) => left.start - right.start);
}

/**
 * Read a DWARF 5 directory or file table.
 * @param {Cursor} cursor Header cursor.
 * @param {LineSections} sections String sections.
 * @param {number} addressSize Address width used by `DW_FORM_addr` entries.
 * @param {boolean} dwarf64 True for 64-bit DWARF.
 * @param {number} strOffsetsBase Offset of this unit's contributions in `.debug_str_offsets`.
 * @returns {Array<{ path: string, directory: number }>} Table entries.
 */
function readEntries(
  cursor: Cursor,
  sections: LineSections,
  addressSize: number,
  dwarf64: boolean,
  strOffsetsBase: number,
): Array<{ path: string; directory: number }> {
  const formats: Array<{ content: number; form: number }> = [];
  const formatCount = cursor.u8();
  for (let index = 0; index < formatCount; index += 1) {
    formats.push({ content: cursor.uleb(), form: cursor.uleb() });
  }
  const count = cursor.uleb();
  const entries: Array<{ path: string; directory: number }> = [];
  for (let index = 0; index < count; index += 1) {
    let path = "";
    let directory = 0;
    for (const format of formats) {
      const value = readLineForm(cursor, format.form, sections, addressSize, dwarf64, strOffsetsBase);
      if (format.content === DW_LNCT_PATH && typeof value === "string") {
        path = value;
      } else if (format.content === DW_LNCT_DIRECTORY_INDEX && typeof value === "number") {
        directory = value;
      }
    }
    entries.push({ path, directory });
  }
  return entries;
}

/**
 * Consume one line-table header form.
 * @param {Cursor} cursor Header cursor.
 * @param {number} form DWARF form code.
 * @param {LineSections} sections String sections.
 * @param {number} addressSize Width of a `DW_FORM_addr` value.
 * @param {boolean} dwarf64 True for 64-bit DWARF.
 * @param {number} strOffsetsBase Offset of this unit's contributions in `.debug_str_offsets`.
 * @returns {string | number | undefined} A string, a number, or nothing for forms with no scalar.
 */
function readLineForm(
  cursor: Cursor,
  form: number,
  sections: LineSections,
  addressSize: number,
  dwarf64: boolean,
  strOffsetsBase: number,
): string | number | undefined {
  switch (form) {
    case DW_FORM_STRING:
      return cursor.cstring();
    case DW_FORM_STRP:
      return stringAt(sections.str, sections.little, cursor.offsetValue(dwarf64)) ?? "";
    case DW_FORM_LINE_STRP:
      return stringAt(sections.lineStr, sections.little, cursor.offsetValue(dwarf64)) ?? "";
    case DW_FORM_DATA1:
    case DW_FORM_FLAG:
      return cursor.u8();
    case DW_FORM_DATA2:
      return cursor.u16();
    case DW_FORM_DATA4:
    case DW_FORM_SEC_OFFSET:
      return form === DW_FORM_SEC_OFFSET ? cursor.offsetValue(dwarf64) : cursor.u32();
    case DW_FORM_DATA8:
      return cursor.u64();
    case DW_FORM_UDATA:
    case DW_FORM_STRX:
      return resolveStrx(cursor.uleb(), form, sections, dwarf64, strOffsetsBase);
    case DW_FORM_STRX1:
      return resolveStrx(cursor.u8(), form, sections, dwarf64, strOffsetsBase);
    case DW_FORM_STRX2:
      return resolveStrx(cursor.u16(), form, sections, dwarf64, strOffsetsBase);
    case DW_FORM_STRX3:
      return resolveStrx(cursor.u24(), form, sections, dwarf64, strOffsetsBase);
    case DW_FORM_STRX4:
      return resolveStrx(cursor.u32(), form, sections, dwarf64, strOffsetsBase);
    case DW_FORM_DATA16:
      cursor.skip(16);
      return undefined;
    case DW_FORM_BLOCK:
    case DW_FORM_EXPRLOC:
      cursor.skip(cursor.uleb());
      return undefined;
    case DW_FORM_BLOCK1:
      cursor.skip(cursor.u8());
      return undefined;
    case DW_FORM_BLOCK2:
      cursor.skip(cursor.u16());
      return undefined;
    case DW_FORM_BLOCK4:
      cursor.skip(cursor.u32());
      return undefined;
    case DW_FORM_ADDR:
      return cursor.address(addressSize);
    case DW_FORM_SDATA:
      return cursor.sleb();
    case DW_FORM_REF1:
      return cursor.u8();
    case DW_FORM_REF2:
      return cursor.u16();
    case DW_FORM_REF4:
      return cursor.u32();
    case DW_FORM_REF8:
    case DW_FORM_REF_ADDR:
      return form === DW_FORM_REF_ADDR ? cursor.offsetValue(dwarf64) : cursor.u64();
    case DW_FORM_REF_UDATA:
    case DW_FORM_ADDRX:
      return cursor.uleb();
    case DW_FORM_INDIRECT:
      return readLineForm(cursor, cursor.uleb(), sections, addressSize, dwarf64, strOffsetsBase);
    case DW_FORM_FLAG_PRESENT:
    case DW_FORM_IMPLICIT_CONST:
      return undefined;
    default:
      throw new Error("unsupported form in a line table header");
  }
}

/**
 * Resolve a `DW_FORM_strx` index through `.debug_str_offsets`.
 * @param {number} index Index into the unit's offset contribution.
 * @param {number} form Form that produced `index`. `DW_FORM_udata` is returned as a number.
 * @param {LineSections} sections String sections.
 * @param {boolean} dwarf64 True for 64-bit DWARF.
 * @param {number} strOffsetsBase Offset of this unit's contributions in `.debug_str_offsets`.
 * @returns {string | number} The string, or the raw index for `DW_FORM_udata`.
 */
function resolveStrx(
  index: number,
  form: number,
  sections: LineSections,
  dwarf64: boolean,
  strOffsetsBase: number,
): string | number {
  if (form === DW_FORM_UDATA) {
    return index;
  }
  if (!sections.strOffsets || !sections.str) {
    return "";
  }
  const width = dwarf64 ? 8 : 4;
  const at = strOffsetsBase + index * width;
  if (at + width > sections.strOffsets.length) {
    return "";
  }
  const cursor = new Cursor(sections.strOffsets, sections.little, at, sections.strOffsets.length);
  return stringAt(sections.str, sections.little, cursor.offsetValue(dwarf64)) ?? "";
}

/**
 * Join a file entry with its directory the way addr2line prints it.
 * An absolute file name is kept. Relative names are not normalized.
 * @param {string[]} directories Directory paths.
 * @param {SourceFile} file File table entry.
 * @returns {string} The path, or empty when the file has no name.
 */
function sourcePath(directories: string[], file: SourceFile): string {
  if (!file.name) {
    return "";
  }
  if (file.name.startsWith("/") || /^[A-Za-z]:[\\/]/.test(file.name)) {
    return file.name;
  }
  const directory = directories[file.directory] ?? "";
  if (!directory) {
    return file.name;
  }
  const separator = directory.endsWith("/") || directory.endsWith("\\") ? "" : "/";
  return `${directory}${separator}${file.name}`;
}
