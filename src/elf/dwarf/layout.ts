const SHT_NOBITS = 8;
const SHF_COMPRESSED = 0x800;

/** File span of one ELF section. */
export interface SectionSlice {
  /** File offset of the section bytes. */
  offset: number;
  /** Section size in bytes. */
  size: number;
  /** Virtual address of the section. Zero when the section is not allocated. */
  addr: number;
}

/**
 * ELF layout needed to read DWARF: endianness, address width, and named sections.
 */
export interface DwarfLayout {
  /** True when multi-byte values are little-endian. */
  little: boolean;
  /** Address width of the ELF, 4 or 8. */
  addressSize: number;
  /** Named sections that have file bytes. */
  sections: Map<string, SectionSlice>;
}

/**
 * Index ELF32 or ELF64 section headers of either endian.
 * @param {Uint8Array} bytes ELF image.
 * @returns {DwarfLayout | null} Layout, or null when the image is not a usable ELF.
 */
export function readLayout(bytes: Uint8Array): DwarfLayout | null {
  if (bytes.length < 52 || bytes[0] !== 0x7f || bytes[1] !== 0x45 || bytes[2] !== 0x4c || bytes[3] !== 0x46) {
    return null;
  }
  const elf64 = bytes[4] === 2;
  if (bytes[4] !== 1 && !elf64) {
    return null;
  }
  const little = bytes[5] !== 2;
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const readU16 = (offset: number): number => view.getUint16(offset, little);
  const readU32 = (offset: number): number => view.getUint32(offset, little);
  const readAddr = (offset: number): number => {
    if (!elf64) {
      return readU32(offset);
    }
    const low = little ? view.getUint32(offset, true) : view.getUint32(offset + 4, false);
    const high = little ? view.getUint32(offset + 4, true) : view.getUint32(offset, false);
    const value = high * 0x100000000 + low;
    return Number.isSafeInteger(value) ? value : -1;
  };
  const shoff = readAddr(elf64 ? 40 : 32);
  const shentsize = readU16(elf64 ? 58 : 46);
  const shnum = readU16(elf64 ? 60 : 48);
  const shstrndx = readU16(elf64 ? 62 : 50);
  if (shoff <= 0 || shnum === 0 || shstrndx >= shnum || shentsize < (elf64 ? 64 : 40)) {
    return null;
  }
  if (shoff + shnum * shentsize > bytes.length) {
    return null;
  }
  const readSection = (
    index: number,
  ): { name: number; type: number; flags: number; addr: number; offset: number; size: number } => {
    const base = shoff + index * shentsize;
    if (elf64) {
      return {
        name: readU32(base),
        type: readU32(base + 4),
        flags: readAddr(base + 8),
        addr: readAddr(base + 16),
        offset: readAddr(base + 24),
        size: readAddr(base + 32),
      };
    }
    return {
      name: readU32(base),
      type: readU32(base + 4),
      flags: readU32(base + 8),
      addr: readU32(base + 12),
      offset: readU32(base + 16),
      size: readU32(base + 20),
    };
  };
  const names = readSection(shstrndx);
  if (names.offset < 0 || names.size < 0 || names.offset + names.size > bytes.length) {
    return null;
  }
  const sections = new Map<string, SectionSlice>();
  for (let index = 0; index < shnum; index += 1) {
    const section = readSection(index);
    if (section.type === SHT_NOBITS || (section.flags & SHF_COMPRESSED) !== 0) {
      continue;
    }
    if (section.offset < 0 || section.size <= 0 || section.offset + section.size > bytes.length) {
      continue;
    }
    const name = readCString(bytes, names.offset + section.name, names.offset + names.size);
    if (name && !sections.has(name)) {
      sections.set(name, { offset: section.offset, size: section.size, addr: section.addr < 0 ? 0 : section.addr });
    }
  }
  return { little, addressSize: elf64 ? 8 : 4, sections };
}

/**
 * Bytes of a named section.
 * @param {Uint8Array} bytes ELF image.
 * @param {DwarfLayout} layout Indexed layout.
 * @param {string} name Section name.
 * @returns {Uint8Array | undefined} A view of the section, when it is present.
 */
export function sectionBytes(bytes: Uint8Array, layout: DwarfLayout, name: string): Uint8Array | undefined {
  const slice = layout.sections.get(name);
  if (!slice) {
    return undefined;
  }
  return bytes.subarray(slice.offset, slice.offset + slice.size);
}

/**
 * Read a NUL-terminated string that must end inside `end`.
 * @param {Uint8Array} bytes Image bytes.
 * @param {number} offset First byte.
 * @param {number} end Exclusive end.
 * @returns {string} The string, or empty when the offset is outside the section.
 */
function readCString(bytes: Uint8Array, offset: number, end: number): string {
  if (offset < 0 || offset >= end || offset >= bytes.length) {
    return "";
  }
  let stop = offset;
  const last = Math.min(end, bytes.length);
  while (stop < last && bytes[stop] !== 0) {
    stop += 1;
  }
  return new TextDecoder("utf-8").decode(bytes.subarray(offset, stop));
}
