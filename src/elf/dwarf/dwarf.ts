import { demangle } from "../demangle.js";
import { Abbrev, readAbbreviations } from "./abbrev.js";
import { Cursor, readInitialLength, stringAt } from "./cursor.js";
import { DwarfLayout, readLayout, sectionBytes } from "./layout.js";
import { LineTable } from "./line.js";

const DW_TAG_CLASS_TYPE = 0x02;
const DW_TAG_LEXICAL_BLOCK = 0x0b;
const DW_TAG_COMPILE_UNIT = 0x11;
const DW_TAG_STRUCTURE_TYPE = 0x13;
const DW_TAG_UNION_TYPE = 0x17;
const DW_TAG_INLINED_SUBROUTINE = 0x1d;
const DW_TAG_SUBPROGRAM = 0x2e;
const DW_TAG_NAMESPACE = 0x39;
const DW_TAG_PARTIAL_UNIT = 0x3c;
const DW_TAG_CALL_SITE = 0x48;
const DW_TAG_GNU_CALL_SITE = 0x4109;

const DW_AT_NAME = 0x03;
const DW_AT_STMT_LIST = 0x10;
const DW_AT_LOW_PC = 0x11;
const DW_AT_HIGH_PC = 0x12;
const DW_AT_COMP_DIR = 0x1b;
const DW_AT_ABSTRACT_ORIGIN = 0x31;
const DW_AT_SPECIFICATION = 0x47;
const DW_AT_RANGES = 0x55;
const DW_AT_CALL_FILE = 0x58;
const DW_AT_CALL_LINE = 0x59;
const DW_AT_STR_OFFSETS_BASE = 0x72;
const DW_AT_ADDR_BASE = 0x73;
const DW_AT_RNGLISTS_BASE = 0x74;
const DW_AT_CALL_RETURN_PC = 0x7d;
const DW_AT_CALL_ORIGIN = 0x7f;
const DW_AT_CALL_PC = 0x81;
const DW_AT_CALL_TAIL_CALL = 0x82;
const DW_AT_GNU_TAIL_CALL = 0x2115;

const DW_UT_COMPILE = 0x01;
const DW_UT_TYPE = 0x02;
const DW_UT_SKELETON = 0x04;
const DW_UT_SPLIT_COMPILE = 0x05;
const DW_UT_SPLIT_TYPE = 0x06;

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
const DW_FORM_REF_SUP4 = 0x1c;
const DW_FORM_STRP_SUP = 0x1d;
const DW_FORM_DATA16 = 0x1e;
const DW_FORM_LINE_STRP = 0x1f;
const DW_FORM_REF_SIG8 = 0x20;
const DW_FORM_IMPLICIT_CONST = 0x21;
const DW_FORM_LOCLISTX = 0x22;
const DW_FORM_RNGLISTX = 0x23;
const DW_FORM_REF_SUP8 = 0x24;
const DW_FORM_STRX1 = 0x25;
const DW_FORM_STRX2 = 0x26;
const DW_FORM_STRX3 = 0x27;
const DW_FORM_STRX4 = 0x28;
const DW_FORM_ADDRX1 = 0x29;
const DW_FORM_ADDRX2 = 0x2a;
const DW_FORM_ADDRX3 = 0x2b;
const DW_FORM_ADDRX4 = 0x2c;

/** A form whose value is a CU-relative reference to another entry. */
const LOCAL_REFS = new Set([DW_FORM_REF1, DW_FORM_REF2, DW_FORM_REF4, DW_FORM_REF8, DW_FORM_REF_UDATA]);
/** Forms whose value indexes `.debug_str_offsets`. */
const STRX = new Set([DW_FORM_STRX, DW_FORM_STRX1, DW_FORM_STRX2, DW_FORM_STRX3, DW_FORM_STRX4]);
/** Forms whose value indexes `.debug_addr`. */
const ADDRX = new Set([DW_FORM_ADDRX, DW_FORM_ADDRX1, DW_FORM_ADDRX2, DW_FORM_ADDRX3, DW_FORM_ADDRX4]);
/** Forms of the constant class, which make `DW_AT_high_pc` a length. */
const CONSTANTS = new Set([
  DW_FORM_DATA1,
  DW_FORM_DATA2,
  DW_FORM_DATA4,
  DW_FORM_DATA8,
  DW_FORM_SDATA,
  DW_FORM_UDATA,
  DW_FORM_IMPLICIT_CONST,
]);

/** One source location of an address; several when functions were inlined. */
export interface Location {
  /** Function name, qualified as `ns::Class::func` when DWARF records those scopes. */
  func: string;
  /** Source path, when the line table or `DW_AT_call_file` names one. */
  file?: string;
  /** 1-based source line, when known. */
  line?: number;
}

/** A call a function makes, for reconstructing frames that tail calls removed. */
export interface CallSite {
  /** The address after the call, which is what a return address holds. */
  returnPc?: number;
  /** The address of the call instruction, recorded for tail calls in DWARF 5. */
  callPc?: number;
  /** Name of the callee, when `DW_AT_call_origin` or `DW_AT_abstract_origin` resolves. */
  origin?: string;
  /** True when the call is a tail call. */
  tail: boolean;
}

interface Attribute {
  form: number;
  value: number | string;
}

interface Die {
  offset: number;
  tag: number;
  attrs: Map<number, Attribute>;
  parent: Die | undefined;
  children: Die[];
  hasChildren: boolean;
}

/** Sections the DWARF reader needs. */
export interface DwarfSections {
  little: boolean;
  info: Uint8Array;
  abbrev: Uint8Array;
  line?: Uint8Array;
  str?: Uint8Array;
  lineStr?: Uint8Array;
  strOffsets?: Uint8Array;
  addr?: Uint8Array;
  ranges?: Uint8Array;
  rnglists?: Uint8Array;
}

/**
 * A compilation unit of `.debug_info`. Only its first entry is read up front;
 * the entry tree and the line table are read the first time an address in
 * the unit is looked up.
 */
class Unit {
  readonly offset: number;
  readonly end: number;
  readonly version: number;
  readonly addressSize: number;
  readonly dwarf64: boolean;
  readonly root: Die;
  readonly ranges: Array<[number, number]>;
  private readonly firstDie: number;
  private readonly abbrevs: Map<number, Abbrev>;
  private dies: Map<number, Die> | undefined;
  private lines: LineTable | null | undefined;

  /**
   * @param {Dwarf} dwarf Owning reader.
   * @param {number} offset Start of this unit in `.debug_info`.
   */
  constructor(private readonly dwarf: Dwarf, offset: number) {
    this.offset = offset;
    const cursor = new Cursor(dwarf.sections.info, dwarf.sections.little, offset, dwarf.sections.info.length);
    const initial = readInitialLength(cursor);
    this.dwarf64 = initial.dwarf64;
    this.end = cursor.offset + initial.length;
    if (this.end > dwarf.sections.info.length) {
      throw new Error("compile unit overruns .debug_info");
    }
    cursor.limit = this.end;
    this.version = cursor.u16();
    let unitType = DW_UT_COMPILE;
    let abbrevOffset: number;
    if (this.version >= 5) {
      unitType = cursor.u8();
      this.addressSize = cursor.u8();
      abbrevOffset = cursor.offsetValue(this.dwarf64);
      this.skipUnitHeader(cursor, unitType);
    } else {
      abbrevOffset = cursor.offsetValue(this.dwarf64);
      this.addressSize = cursor.u8();
    }
    this.firstDie = cursor.offset;
    this.abbrevs = dwarf.abbrevs(abbrevOffset);
    this.root = this.readDie(cursor, undefined) ?? {
      offset: this.firstDie,
      tag: 0,
      attrs: new Map(),
      parent: undefined,
      children: [],
      hasChildren: false,
    };
    const isCode = this.root.tag === DW_TAG_COMPILE_UNIT || this.root.tag === DW_TAG_PARTIAL_UNIT;
    this.ranges = isCode ? this.rangesOf(this.root) : [];
  }

  /**
   * The entry at a `.debug_info` offset inside this unit.
   * @param {number} offset DIE offset.
   * @returns {Die | undefined} The DIE, when it belongs to this unit.
   */
  die(offset: number): Die | undefined {
    return this.treeMap().get(offset);
  }

  /**
   * The root DIE, after the rest of the unit has been read.
   * @returns {Die} Compilation-unit root.
   */
  tree(): Die {
    this.treeMap();
    return this.root;
  }

  /**
   * Line table for this unit, parsed on first use.
   * @returns {LineTable | undefined} The table, when `DW_AT_stmt_list` is present and readable.
   */
  lineTable(): LineTable | undefined {
    if (this.lines === undefined) {
      const stmtList = this.number(this.root, DW_AT_STMT_LIST);
      const line = this.dwarf.sections.line;
      if (stmtList === undefined || line === undefined) {
        this.lines = null;
      } else {
        try {
          this.lines = new LineTable(
            {
              little: this.dwarf.sections.little,
              line,
              str: this.dwarf.sections.str,
              lineStr: this.dwarf.sections.lineStr,
              strOffsets: this.dwarf.sections.strOffsets,
            },
            stmtList,
            this.string(this.root, DW_AT_COMP_DIR) ?? "",
            this.number(this.root, DW_AT_STR_OFFSETS_BASE) ?? (this.dwarf64 ? 16 : 8),
            this.addressSize,
          );
        } catch {
          this.lines = null;
        }
      }
    }
    return this.lines ?? undefined;
  }

  /**
   * String attribute, resolving `strp`, `line_strp`, and DWARF 5 `strx` forms.
   * @param {Die} die DIE that holds the attribute.
   * @param {number} name Attribute name.
   * @returns {string | undefined} The string, when the attribute is a string.
   */
  string(die: Die, name: number): string | undefined {
    const attr = die.attrs.get(name);
    if (attr === undefined) {
      return undefined;
    }
    if (typeof attr.value === "string") {
      return attr.value;
    }
    const sections = this.dwarf.sections;
    if (STRX.has(attr.form)) {
      const base = this.number(this.root, DW_AT_STR_OFFSETS_BASE) ?? (this.dwarf64 ? 16 : 8);
      if (sections.strOffsets === undefined || sections.str === undefined) {
        return undefined;
      }
      const width = this.dwarf64 ? 8 : 4;
      const at = base + attr.value * width;
      if (at + width > sections.strOffsets.length) {
        return undefined;
      }
      const cursor = new Cursor(sections.strOffsets, sections.little, at, sections.strOffsets.length);
      return stringAt(sections.str, sections.little, cursor.offsetValue(this.dwarf64));
    }
    if (attr.form === DW_FORM_STRP) {
      return stringAt(sections.str, sections.little, attr.value);
    }
    if (attr.form === DW_FORM_LINE_STRP) {
      return stringAt(sections.lineStr, sections.little, attr.value);
    }
    return undefined;
  }

  /**
   * The `.debug_info` offset an attribute of reference class points at.
   * @param {Die} die DIE that holds the attribute.
   * @param {number} name Attribute name.
   * @returns {number | undefined} Absolute `.debug_info` offset.
   */
  reference(die: Die, name: number): number | undefined {
    const attr = die.attrs.get(name);
    if (attr === undefined || typeof attr.value !== "number") {
      return undefined;
    }
    if (LOCAL_REFS.has(attr.form)) {
      return this.offset + attr.value;
    }
    if (attr.form === DW_FORM_REF_ADDR) {
      return attr.value;
    }
    return undefined;
  }

  /**
   * Numeric attribute value.
   * @param {Die} die DIE that holds the attribute.
   * @param {number} name Attribute name.
   * @returns {number | undefined} The number, when the attribute is numeric.
   */
  number(die: Die, name: number): number | undefined {
    const value = die.attrs.get(name)?.value;
    return typeof value === "number" ? value : undefined;
  }

  /**
   * Address attribute, resolving DWARF 5 `addrx` forms.
   * @param {Die} die DIE that holds the attribute.
   * @param {number} name Attribute name.
   * @returns {number | undefined} The address.
   */
  address(die: Die, name: number): number | undefined {
    const attr = die.attrs.get(name);
    return attr === undefined ? undefined : this.resolveAddress(attr);
  }

  /**
   * The address ranges an entry covers, from low/high pc or `DW_AT_ranges`.
   * @param {Die} die DIE whose ranges are needed.
   * @returns {Array<[number, number]>} Half-open `[start, end)` pairs.
   */
  rangesOf(die: Die): Array<[number, number]> {
    const low = this.address(die, DW_AT_LOW_PC);
    const high = die.attrs.get(DW_AT_HIGH_PC);
    if (low !== undefined && high !== undefined && typeof high.value === "number") {
      const end = CONSTANTS.has(high.form) ? low + high.value : this.resolveAddress(high);
      return end === undefined ? [] : [[low, end]];
    }
    const ranges = die.attrs.get(DW_AT_RANGES);
    if (ranges === undefined || typeof ranges.value !== "number") {
      return [];
    }
    const base = this.address(this.root, DW_AT_LOW_PC) ?? 0;
    if (this.version >= 5) {
      return this.rnglist(ranges, base);
    }
    return this.debugRanges(ranges.value, base);
  }

  /**
   * Skip DWARF 5 unit-header fields that follow `debug_abbrev_offset`.
   * @param {Cursor} cursor Header cursor.
   * @param {number} unitType `DW_UT_*` value.
   * @returns {void}
   */
  private skipUnitHeader(cursor: Cursor, unitType: number): void {
    if (unitType === DW_UT_TYPE || unitType === DW_UT_SPLIT_TYPE) {
      cursor.skip(8);
      cursor.offsetValue(this.dwarf64);
      return;
    }
    if (unitType === DW_UT_SKELETON || unitType === DW_UT_SPLIT_COMPILE) {
      cursor.skip(8);
    }
  }

  /**
   * Parse every DIE in the unit and index them by `.debug_info` offset.
   * @returns {Map<number, Die>} Offset to DIE.
   */
  private treeMap(): Map<number, Die> {
    if (this.dies !== undefined) {
      return this.dies;
    }
    const dies = new Map<number, Die>([[this.root.offset, this.root]]);
    const cursor = new Cursor(this.dwarf.sections.info, this.dwarf.sections.little, this.firstDie, this.end);
    this.readDie(cursor, undefined);
    const stack: Die[] = [];
    let parent: Die | undefined = this.root.hasChildren ? this.root : undefined;
    while (parent !== undefined && cursor.offset < this.end) {
      const die = this.readDie(cursor, parent);
      if (die === undefined) {
        parent = stack.pop();
        continue;
      }
      dies.set(die.offset, die);
      parent.children.push(die);
      if (die.hasChildren) {
        stack.push(parent);
        parent = die;
      }
    }
    this.dies = dies;
    return dies;
  }

  /**
   * Read one DIE, or a null terminator.
   * @param {Cursor} cursor Positioned at the abbreviation code.
   * @param {Die | undefined} parent Parent DIE.
   * @returns {Die | undefined} The DIE, or undefined for a null entry.
   */
  private readDie(cursor: Cursor, parent: Die | undefined): Die | undefined {
    const offset = cursor.offset;
    const code = cursor.uleb();
    if (code === 0) {
      return undefined;
    }
    const abbrev = this.abbrevs.get(code);
    if (abbrev === undefined) {
      throw new Error("unknown abbreviation");
    }
    const attrs = new Map<number, Attribute>();
    for (const spec of abbrev.attributes) {
      const value = this.readForm(cursor, spec.form, spec.implicit);
      if (value !== undefined) {
        attrs.set(spec.name, value);
      }
    }
    return { offset, tag: abbrev.tag, attrs, parent, children: [], hasChildren: abbrev.children };
  }

  /**
   * Read one attribute form from a DIE.
   * `DW_FORM_ref_addr` is address-sized in DWARF 2 and offset-sized in DWARF 3 and later.
   * @param {Cursor} cursor DIE cursor.
   * @param {number} form DWARF form.
   * @param {number} implicit Constant of `DW_FORM_implicit_const`.
   * @returns {Attribute | undefined} The attribute, or undefined for forms with no scalar.
   */
  private readForm(cursor: Cursor, form: number, implicit: number): Attribute | undefined {
    const value = (payload: number | string): Attribute => ({ form, value: payload });
    switch (form) {
      case DW_FORM_ADDR:
        return value(cursor.sized(this.addressSize));
      case DW_FORM_BLOCK2:
        cursor.skip(cursor.u16());
        return undefined;
      case DW_FORM_BLOCK4:
        cursor.skip(cursor.u32());
        return undefined;
      case DW_FORM_BLOCK:
      case DW_FORM_EXPRLOC:
        cursor.skip(cursor.uleb());
        return undefined;
      case DW_FORM_BLOCK1:
        cursor.skip(cursor.u8());
        return undefined;
      case DW_FORM_DATA2:
      case DW_FORM_REF2:
      case DW_FORM_STRX2:
      case DW_FORM_ADDRX2:
        return value(cursor.u16());
      case DW_FORM_DATA4:
      case DW_FORM_REF4:
      case DW_FORM_REF_SUP4:
      case DW_FORM_STRX4:
      case DW_FORM_ADDRX4:
        return value(cursor.u32());
      case DW_FORM_STRP:
      case DW_FORM_LINE_STRP:
      case DW_FORM_STRP_SUP:
      case DW_FORM_SEC_OFFSET:
        return value(cursor.offsetValue(this.dwarf64));
      case DW_FORM_DATA8:
      case DW_FORM_REF8:
      case DW_FORM_REF_SIG8:
      case DW_FORM_REF_SUP8:
        return value(cursor.u64());
      case DW_FORM_DATA16:
        cursor.skip(16);
        return undefined;
      case DW_FORM_STRING:
        return value(cursor.cstring());
      case DW_FORM_DATA1:
      case DW_FORM_FLAG:
      case DW_FORM_REF1:
      case DW_FORM_STRX1:
      case DW_FORM_ADDRX1:
        return value(cursor.u8());
      case DW_FORM_FLAG_PRESENT:
        return value(1);
      case DW_FORM_SDATA:
        return value(cursor.sleb());
      case DW_FORM_UDATA:
      case DW_FORM_REF_UDATA:
      case DW_FORM_STRX:
      case DW_FORM_ADDRX:
      case DW_FORM_LOCLISTX:
      case DW_FORM_RNGLISTX:
        return value(cursor.uleb());
      case DW_FORM_REF_ADDR:
        return value(this.version <= 2 ? cursor.sized(this.addressSize) : cursor.offsetValue(this.dwarf64));
      case DW_FORM_INDIRECT:
        return this.readForm(cursor, cursor.uleb(), implicit);
      case DW_FORM_IMPLICIT_CONST:
        return value(implicit);
      case DW_FORM_STRX3:
      case DW_FORM_ADDRX3:
        return value(cursor.u24());
      default:
        throw new Error("unsupported DWARF form");
    }
  }

  /**
   * Resolve an address-class attribute.
   * @param {Attribute} attr Attribute value.
   * @returns {number | undefined} The address.
   */
  private resolveAddress(attr: Attribute): number | undefined {
    if (typeof attr.value !== "number") {
      return undefined;
    }
    if (ADDRX.has(attr.form)) {
      return this.indexedAddress(attr.value);
    }
    return attr.value;
  }

  /**
   * Look up an address in `.debug_addr`.
   * @param {number} index Address index.
   * @returns {number | undefined} The address, when the table covers the index.
   */
  private indexedAddress(index: number): number | undefined {
    const addr = this.dwarf.sections.addr;
    const base = this.number(this.root, DW_AT_ADDR_BASE) ?? (this.dwarf64 ? 16 : 8);
    if (addr === undefined) {
      return undefined;
    }
    const at = base + index * this.addressSize;
    if (at + this.addressSize > addr.length) {
      return undefined;
    }
    return new Cursor(addr, this.dwarf.sections.little, at, addr.length).sized(this.addressSize);
  }

  /**
   * DWARF 4 `.debug_ranges` pairs, including base-selection entries.
   * @param {number} offset Offset into `.debug_ranges`.
   * @param {number} cuBase Compilation-unit base address.
   * @returns {Array<[number, number]>} Half-open ranges.
   */
  private debugRanges(offset: number, cuBase: number): Array<[number, number]> {
    const section = this.dwarf.sections.ranges;
    if (section === undefined || offset < 0 || offset >= section.length) {
      return [];
    }
    const cursor = new Cursor(section, this.dwarf.sections.little, offset, section.length);
    const out: Array<[number, number]> = [];
    let base = cuBase;
    while (!cursor.done) {
      const select = cursor.isBaseSelect(this.addressSize);
      const start = cursor.sized(this.addressSize);
      const end = cursor.sized(this.addressSize);
      if (start === 0 && end === 0) {
        break;
      }
      if (select) {
        base = end;
      } else if (start !== end) {
        out.push([base + start, base + end]);
      }
    }
    return out;
  }

  /**
   * DWARF 5 range list, either a direct offset or a `DW_FORM_rnglistx` index.
   * @param {Attribute} attr `DW_AT_ranges` value.
   * @param {number} cuBase Compilation-unit base address.
   * @returns {Array<[number, number]>} Half-open ranges.
   */
  private rnglist(attr: Attribute, cuBase: number): Array<[number, number]> {
    const section = this.dwarf.sections.rnglists;
    if (section === undefined || typeof attr.value !== "number") {
      return [];
    }
    let offset = attr.value;
    if (attr.form === DW_FORM_RNGLISTX) {
      const base = this.number(this.root, DW_AT_RNGLISTS_BASE) ?? (this.dwarf64 ? 20 : 12);
      const width = this.dwarf64 ? 8 : 4;
      const at = base + attr.value * width;
      if (at + width > section.length) {
        return [];
      }
      offset = base + new Cursor(section, this.dwarf.sections.little, at, section.length).offsetValue(this.dwarf64);
    }
    if (offset < 0 || offset >= section.length) {
      return [];
    }
    const cursor = new Cursor(section, this.dwarf.sections.little, offset, section.length);
    const out: Array<[number, number]> = [];
    const push = (start: number | undefined, end: number | undefined): void => {
      if (start !== undefined && end !== undefined && start !== end) {
        out.push([start, end]);
      }
    };
    let base: number | undefined = cuBase;
    while (!cursor.done) {
      const kind = cursor.u8();
      if (kind === 0) {
        break;
      }
      if (kind === 1) {
        base = this.indexedAddress(cursor.uleb());
      } else if (kind === 2) {
        push(this.indexedAddress(cursor.uleb()), this.indexedAddress(cursor.uleb()));
      } else if (kind === 3) {
        const start = this.indexedAddress(cursor.uleb());
        const length = cursor.uleb();
        push(start, start === undefined ? undefined : start + length);
      } else if (kind === 4) {
        const start = cursor.uleb();
        const end = cursor.uleb();
        if (base !== undefined) {
          push(base + start, base + end);
        }
      } else if (kind === 5) {
        base = cursor.sized(this.addressSize);
      } else if (kind === 6) {
        push(cursor.sized(this.addressSize), cursor.sized(this.addressSize));
      } else if (kind === 7) {
        const start = cursor.sized(this.addressSize);
        push(start, start + cursor.uleb());
      } else {
        break;
      }
    }
    return out;
  }
}

/**
 * The debug info of an ELF file, answering what `addr2line -fi` answers: the
 * function and source line of an address, and the functions it was inlined into.
 */
export class Dwarf {
  readonly sections: DwarfSections;
  private readonly units: Unit[] = [];
  private readonly abbrevCache = new Map<number, Map<number, Abbrev>>();

  /**
   * @param {Uint8Array} bytes ELF image.
   */
  constructor(bytes: Uint8Array) {
    const layout = readLayout(bytes);
    if (!layout) {
      throw new Error("the ELF file has no debug info");
    }
    const sections = collectSections(bytes, layout);
    if (!sections) {
      throw new Error("the ELF file has no debug info");
    }
    this.sections = sections;
    const cursor = new Cursor(sections.info, sections.little, 0, sections.info.length);
    while (cursor.offset + 4 <= cursor.limit) {
      const start = cursor.offset;
      try {
        const unit = new Unit(this, start);
        this.units.push(unit);
        cursor.offset = unit.end;
      } catch {
        break;
      }
    }
  }

  /**
   * Abbreviation table at an offset in `.debug_abbrev`.
   * @param {number} offset Table offset.
   * @returns {Map<number, Abbrev>} Abbreviation code to declaration.
   */
  abbrevs(offset: number): Map<number, Abbrev> {
    const cached = this.abbrevCache.get(offset);
    if (cached !== undefined) {
      return cached;
    }
    const table = readAbbreviations(this.sections.abbrev, this.sections.little, offset);
    this.abbrevCache.set(offset, table);
    return table;
  }

  /**
   * Innermost location first; empty if no unit covers the address.
   * @param {number} address Program counter.
   * @returns {Location[]} Inline chain, innermost first.
   */
  locate(address: number): Location[] {
    const found = this.chain(address);
    if (found === undefined) {
      return [];
    }
    const { unit, chain } = found;
    const lines = unit.lineTable();
    const here = lines?.find(address);
    if (chain.length === 0) {
      return here === undefined ? [] : [{ func: "??", file: here.file, line: here.line }];
    }
    const out: Location[] = [];
    let file = here?.file;
    let line = here?.line;
    for (let index = chain.length - 1; index >= 0; index -= 1) {
      const die = chain[index];
      out.push({ func: this.name(unit, die) ?? "??", file, line });
      const callFile = unit.number(die, DW_AT_CALL_FILE);
      file = callFile === undefined ? undefined : lines?.file(callFile);
      line = unit.number(die, DW_AT_CALL_LINE);
    }
    return out;
  }

  /**
   * The name of the function whose code the address is in, inlining aside.
   * @param {number} address Program counter.
   * @returns {string | undefined} Qualified function name.
   */
  functionAt(address: number): string | undefined {
    const found = this.chain(address);
    const die = found?.chain[0];
    return die === undefined || found === undefined ? undefined : this.name(found.unit, die);
  }

  /**
   * The calls the function containing the address makes, as `DW_TAG_call_site` records them.
   * @param {number} address Program counter.
   * @returns {CallSite[]} Call sites of the containing function.
   */
  callSites(address: number): CallSite[] {
    const found = this.chain(address);
    const die = found?.chain[0];
    if (die === undefined || found === undefined) {
      return [];
    }
    const sites: CallSite[] = [];
    const visit = (parent: Die): void => {
      for (const child of parent.children) {
        if (child.tag === DW_TAG_CALL_SITE || child.tag === DW_TAG_GNU_CALL_SITE) {
          sites.push(this.callSite(found.unit, child));
        } else if (child.children.length > 0) {
          visit(child);
        }
      }
    };
    visit(die);
    return sites;
  }

  /**
   * Decode one call-site DIE.
   * @param {Unit} unit Compilation unit that owns the DIE.
   * @param {Die} die Call-site DIE.
   * @returns {CallSite} Addresses and callee name.
   */
  private callSite(unit: Unit, die: Die): CallSite {
    const gnu = die.tag === DW_TAG_GNU_CALL_SITE;
    const origin = unit.reference(die, gnu ? DW_AT_ABSTRACT_ORIGIN : DW_AT_CALL_ORIGIN);
    const target = origin === undefined ? undefined : this.dieAt(origin);
    return {
      returnPc: unit.address(die, gnu ? DW_AT_LOW_PC : DW_AT_CALL_RETURN_PC),
      callPc: gnu ? undefined : unit.address(die, DW_AT_CALL_PC),
      origin: target === undefined ? undefined : this.name(target.unit, target.die),
      tail: die.attrs.has(gnu ? DW_AT_GNU_TAIL_CALL : DW_AT_CALL_TAIL_CALL),
    };
  }

  /**
   * Find the compilation unit and inline chain that cover an address.
   * @param {number} address Program counter.
   * @returns {{ unit: Unit, chain: Die[] } | undefined} Covering unit and DIEs, outermost first.
   */
  private chain(address: number): { unit: Unit; chain: Die[] } | undefined {
    const unit = this.units.find((candidate) =>
      candidate.ranges.some(([start, end]) => address >= start && address < end),
    );
    if (unit === undefined) {
      return undefined;
    }
    const chain: Die[] = [];
    this.descend(unit, unit.tree(), address, chain);
    return { unit, chain };
  }

  /**
   * Collect the subprogram and the inlined subroutines that cover the address.
   * @param {Unit} unit Compilation unit.
   * @param {Die} die DIE whose children are searched.
   * @param {number} address Program counter.
   * @param {Die[]} chain Outermost-first chain, appended in place.
   * @returns {void}
   */
  private descend(unit: Unit, die: Die, address: number, chain: Die[]): void {
    const depth = chain.length;
    for (const child of die.children) {
      const tag = child.tag;
      if (tag === DW_TAG_SUBPROGRAM || tag === DW_TAG_INLINED_SUBROUTINE) {
        if (!this.covers(unit, child, address)) {
          continue;
        }
        chain.push(child);
        this.descend(unit, child, address, chain);
        return;
      }
      if (tag === DW_TAG_LEXICAL_BLOCK) {
        const ranges = unit.rangesOf(child);
        if (ranges.length > 0 && !this.covers(unit, child, address)) {
          continue;
        }
        this.descend(unit, child, address, chain);
      } else if (isScope(tag)) {
        this.descend(unit, child, address, chain);
      }
      if (chain.length > depth) {
        return;
      }
    }
  }

  /**
   * True when a DIE's ranges cover the address.
   * @param {Unit} unit Compilation unit.
   * @param {Die} die Subprogram, inlined subroutine, or lexical block.
   * @param {number} address Program counter.
   * @returns {boolean} True when the address is in a range of `die`.
   */
  private covers(unit: Unit, die: Die, address: number): boolean {
    return unit.rangesOf(die).some(([start, end]) => address >= start && address < end);
  }

  /**
   * A function's name, qualified by the namespaces and classes around its declaration.
   * @param {Unit} unit Compilation unit that owns `die`.
   * @param {Die} die Subprogram or inlined subroutine.
   * @returns {string | undefined} Qualified name.
   */
  private name(unit: Unit, die: Die): string | undefined {
    let current: { unit: Unit; die: Die } = { unit, die };
    for (let hops = 0; hops < 8; hops += 1) {
      const found = current.unit.string(current.die, DW_AT_NAME);
      if (found !== undefined) {
        const qualified = found.startsWith("_Z") ? demangle(found) : this.qualify(current.unit, current.die, found);
        return qualified.startsWith("_Z") ? demangle(qualified) : qualified;
      }
      const next =
        current.unit.reference(current.die, DW_AT_ABSTRACT_ORIGIN) ??
        current.unit.reference(current.die, DW_AT_SPECIFICATION);
      if (next === undefined) {
        return undefined;
      }
      const resolved = this.dieAt(next);
      if (resolved === undefined) {
        return undefined;
      }
      current = resolved;
    }
    return undefined;
  }

  /**
   * Prefix a name with enclosing namespaces and types.
   * @param {Unit} unit Compilation unit that owns `die`.
   * @param {Die} die Named DIE.
   * @param {string} name Unqualified name.
   * @returns {string} `ns::Class::func` when those scopes are present.
   */
  private qualify(unit: Unit, die: Die, name: string): string {
    const parts = [name];
    for (let scope = die.parent; scope !== undefined; scope = scope.parent) {
      if (!isScope(scope.tag)) {
        continue;
      }
      parts.unshift(
        unit.string(scope, DW_AT_NAME) ?? (scope.tag === DW_TAG_NAMESPACE ? "(anonymous namespace)" : "(anonymous)"),
      );
    }
    return parts.join("::");
  }

  /**
   * DIE at an absolute `.debug_info` offset.
   * @param {number} offset Absolute offset.
   * @returns {{ unit: Unit, die: Die } | undefined} The DIE and its unit.
   */
  private dieAt(offset: number): { unit: Unit; die: Die } | undefined {
    const unit = this.units.find((candidate) => offset >= candidate.offset && offset < candidate.end);
    const die = unit?.die(offset);
    return unit === undefined || die === undefined ? undefined : { unit, die };
  }
}

/**
 * Build a DWARF reader, or return undefined when the image has no usable debug info.
 * @param {Uint8Array} bytes ELF image.
 * @returns {Dwarf | undefined} The reader, or undefined on missing or corrupt debug info.
 */
export function readDwarf(bytes: Uint8Array): Dwarf | undefined {
  try {
    return new Dwarf(bytes);
  } catch {
    return undefined;
  }
}

/**
 * Collect the DWARF sections a locate lookup needs.
 * @param {Uint8Array} bytes ELF image.
 * @param {DwarfLayout} layout Indexed layout.
 * @returns {DwarfSections | undefined} Sections, or undefined when `.debug_info` or `.debug_abbrev` is missing.
 */
function collectSections(bytes: Uint8Array, layout: DwarfLayout): DwarfSections | undefined {
  const info = sectionBytes(bytes, layout, ".debug_info");
  const abbrev = sectionBytes(bytes, layout, ".debug_abbrev");
  if (info === undefined || abbrev === undefined) {
    return undefined;
  }
  return {
    little: layout.little,
    info,
    abbrev,
    line: sectionBytes(bytes, layout, ".debug_line"),
    str: sectionBytes(bytes, layout, ".debug_str"),
    lineStr: sectionBytes(bytes, layout, ".debug_line_str"),
    strOffsets: sectionBytes(bytes, layout, ".debug_str_offsets"),
    addr: sectionBytes(bytes, layout, ".debug_addr"),
    ranges: sectionBytes(bytes, layout, ".debug_ranges"),
    rnglists: sectionBytes(bytes, layout, ".debug_rnglists"),
  };
}

/**
 * True for a namespace or type that qualifies a nested function name.
 * @param {number} tag DWARF tag.
 * @returns {boolean} True when the tag contributes a `::` prefix.
 */
function isScope(tag: number): boolean {
  return (
    tag === DW_TAG_NAMESPACE || tag === DW_TAG_CLASS_TYPE || tag === DW_TAG_STRUCTURE_TYPE || tag === DW_TAG_UNION_TYPE
  );
}
