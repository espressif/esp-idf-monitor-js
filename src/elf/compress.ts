const SHT_NOBITS = 8;
const SHF_COMPRESSED = 0x800;
const ELFCOMPRESS_ZLIB = 1;

/**
 * Copy an ELF and replace every `SHF_COMPRESSED` section with its zlib payload.
 * Sections that are not zlib, or that fail to inflate, stay compressed so later
 * readers can skip them. The original image is returned when nothing is compressed.
 * @param {Uint8Array} bytes ELF image.
 * @returns {Promise<Uint8Array>} Image whose compressed sections have been inflated, or the original bytes.
 */
export async function inflateCompressedSections(bytes: Uint8Array): Promise<Uint8Array> {
  if (bytes.length < 52 || bytes[0] !== 0x7f || bytes[1] !== 0x45 || bytes[2] !== 0x4c || bytes[3] !== 0x46) {
    return bytes;
  }
  const elf64 = bytes[4] === 2;
  if (bytes[4] !== 1 && !elf64) {
    return bytes;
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
  if (shoff <= 0 || shnum === 0 || shentsize < (elf64 ? 64 : 40) || shoff + shnum * shentsize > bytes.length) {
    return bytes;
  }

  const compressed: Array<{ index: number; inflated: Uint8Array }> = [];
  for (let index = 0; index < shnum; index += 1) {
    const base = shoff + index * shentsize;
    const type = readU32(base + 4);
    const flags = elf64 ? readAddr(base + 8) : readU32(base + 8);
    const offset = elf64 ? readAddr(base + 24) : readU32(base + 16);
    const size = elf64 ? readAddr(base + 32) : readU32(base + 20);
    if (type === SHT_NOBITS || (flags & SHF_COMPRESSED) === 0) {
      continue;
    }
    const inflated = await inflateSection(bytes, offset, size, elf64, little);
    if (inflated !== undefined) {
      compressed.push({ index, inflated });
    }
  }
  if (compressed.length === 0) {
    return bytes;
  }

  let extra = 0;
  for (const section of compressed) {
    extra += section.inflated.length;
  }
  const out = new Uint8Array(bytes.length + extra);
  out.set(bytes);
  const outView = new DataView(out.buffer);
  let cursor = bytes.length;
  for (const section of compressed) {
    const base = shoff + section.index * shentsize;
    const flags = elf64 ? readAddr(base + 8) : readU32(base + 8);
    if (elf64) {
      writeAddr64(outView, base + 8, flags & ~SHF_COMPRESSED, little);
      writeAddr64(outView, base + 24, cursor, little);
      writeAddr64(outView, base + 32, section.inflated.length, little);
    } else {
      outView.setUint32(base + 8, (flags & ~SHF_COMPRESSED) >>> 0, little);
      outView.setUint32(base + 16, cursor, little);
      outView.setUint32(base + 20, section.inflated.length, little);
    }
    out.set(section.inflated, cursor);
    cursor += section.inflated.length;
  }
  return out;
}

/**
 * Inflate one `SHF_COMPRESSED` section. The payload starts with `Elf32_Chdr` or `Elf64_Chdr`.
 * @param {Uint8Array} bytes ELF image.
 * @param {number} offset File offset of the compressed section.
 * @param {number} size Compressed section size, including the compression header.
 * @param {boolean} elf64 True for ELF64.
 * @param {boolean} little True when the ELF is little-endian.
 * @returns {Promise<Uint8Array | undefined>} Inflated bytes, or undefined when the section cannot be read.
 */
async function inflateSection(
  bytes: Uint8Array,
  offset: number,
  size: number,
  elf64: boolean,
  little: boolean,
): Promise<Uint8Array | undefined> {
  const header = elf64 ? 24 : 12;
  if (offset < 0 || size < header || offset + size > bytes.length) {
    return undefined;
  }
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const type = view.getUint32(offset, little);
  if (type !== ELFCOMPRESS_ZLIB) {
    return undefined;
  }
  const expected = elf64 ? readU64(view, offset + 8, little) : view.getUint32(offset + 4, little);
  try {
    const inflated = await inflateZlib(bytes.subarray(offset + header, offset + size));
    if (expected > 0 && inflated.length !== expected) {
      return undefined;
    }
    return inflated;
  } catch {
    return undefined;
  }
}

/**
 * Inflate a zlib stream with `DecompressionStream`, which browsers and Node both provide.
 * @param {Uint8Array} data zlib-wrapped deflate bytes.
 * @returns {Promise<Uint8Array>} Inflated bytes.
 */
async function inflateZlib(data: Uint8Array): Promise<Uint8Array> {
  const copy = new Uint8Array(data.byteLength);
  copy.set(data);
  const stream = new Blob([copy]).stream().pipeThrough(new DecompressionStream("deflate"));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}

/**
 * Read a 64-bit little- or big-endian value when it is a safe integer.
 * @param {DataView} view Image view.
 * @param {number} offset Byte offset.
 * @param {boolean} little True for little-endian.
 * @returns {number} The value, or -1 when it is not a safe integer.
 */
function readU64(view: DataView, offset: number, little: boolean): number {
  const low = little ? view.getUint32(offset, true) : view.getUint32(offset + 4, false);
  const high = little ? view.getUint32(offset + 4, true) : view.getUint32(offset, false);
  const value = high * 0x100000000 + low;
  return Number.isSafeInteger(value) ? value : -1;
}

/**
 * Write a 64-bit address into an ELF64 section header.
 * @param {DataView} view Output image view.
 * @param {number} offset Byte offset.
 * @param {number} value Address or size.
 * @param {boolean} little True for little-endian.
 * @returns {void}
 */
function writeAddr64(view: DataView, offset: number, value: number, little: boolean): void {
  const low = value >>> 0;
  const high = Math.floor(value / 0x100000000);
  if (little) {
    view.setUint32(offset, low, true);
    view.setUint32(offset + 4, high, true);
  } else {
    view.setUint32(offset, high, false);
    view.setUint32(offset + 4, low, false);
  }
}
