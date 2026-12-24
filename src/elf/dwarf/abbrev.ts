import { Cursor } from "./cursor.js";

const DW_FORM_IMPLICIT_CONST = 0x21;

/** One attribute in an abbreviation declaration. */
export interface AbbrevAttribute {
  /** DWARF attribute name. */
  name: number;
  /** DWARF form. */
  form: number;
  /** Constant payload of `DW_FORM_implicit_const`. */
  implicit: number;
}

/** One abbreviation: a DIE tag, whether children follow, and the attribute forms. */
export interface Abbrev {
  /** DWARF tag. */
  tag: number;
  /** True when a child sibling chain follows the DIE. */
  children: boolean;
  /** Attribute specifications, in DIE order. */
  attributes: AbbrevAttribute[];
}

/**
 * Read one abbreviation table, ending at the zero code.
 * @param {Uint8Array} bytes `.debug_abbrev` bytes.
 * @param {boolean} little True for a little-endian image.
 * @param {number} offset Offset of the first abbreviation in the section.
 * @returns {Map<number, Abbrev>} Abbreviation code to declaration.
 */
export function readAbbreviations(bytes: Uint8Array, little: boolean, offset: number): Map<number, Abbrev> {
  const cursor = new Cursor(bytes, little, offset, bytes.length);
  const table = new Map<number, Abbrev>();
  let code = cursor.uleb();
  while (code !== 0) {
    const tag = cursor.uleb();
    const children = cursor.u8() !== 0;
    const attributes: AbbrevAttribute[] = [];
    let name = cursor.uleb();
    let form = cursor.uleb();
    while (name !== 0 || form !== 0) {
      attributes.push({
        name,
        form,
        implicit: form === DW_FORM_IMPLICIT_CONST ? cursor.sleb() : 0,
      });
      name = cursor.uleb();
      form = cursor.uleb();
    }
    table.set(code, { tag, children, attributes });
    code = cursor.uleb();
  }
  return table;
}
