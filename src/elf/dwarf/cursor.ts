/**
 * Bounds-checked, endian-aware cursor over one DWARF section or the whole ELF image.
 */
export class Cursor {
  /**
   * @param {Uint8Array} bytes Section or image bytes.
   * @param {boolean} little True when multi-byte values are little-endian.
   * @param {number} offset First byte to read.
   * @param {number} limit Exclusive end.
   */
  constructor(readonly bytes: Uint8Array, readonly little: boolean, public offset: number, public limit: number) {}

  /**
   * @returns {boolean} True when the cursor has reached `limit`.
   */
  get done(): boolean {
    return this.offset >= this.limit;
  }

  /**
   * @returns {number} The next byte, without consuming it.
   */
  peek(): number {
    this.need(1);
    return this.bytes[this.offset];
  }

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
   * @returns {number} The next signed byte.
   */
  s8(): number {
    const value = this.u8();
    return value < 128 ? value : value - 256;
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
   * @returns {number} The next unsigned 24-bit value.
   */
  u24(): number {
    const first = this.u8();
    const second = this.u8();
    const third = this.u8();
    return this.little ? first | (second << 8) | (third << 16) : (first << 16) | (second << 8) | third;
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
      throw new Error("64-bit DWARF value is too large");
    }
    return value;
  }

  /**
   * True when the next 4-byte or 8-byte address is the all-ones base selector used by `.debug_ranges`.
   * @param {number} size Address width in bytes.
   * @returns {boolean} True for a base-selection entry.
   */
  isBaseSelect(size: number): boolean {
    this.need(size);
    for (let index = 0; index < size; index += 1) {
      if (this.bytes[this.offset + index] !== 0xff) {
        return false;
      }
    }
    return true;
  }

  /**
   * @param {number} size Field width in bytes. 1, 2, 3, 4, and 8 are accepted.
   * @returns {number} The unsigned integer.
   */
  sized(size: number): number {
    if (size === 1) {
      return this.u8();
    }
    if (size === 2) {
      return this.u16();
    }
    if (size === 3) {
      return this.u24();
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
   * @param {number} size Address width in bytes. 4 and 8 are accepted.
   * @returns {number} The address.
   */
  address(size: number): number {
    if (size === 4 || size === 8 || size === 2) {
      return this.sized(size);
    }
    throw new Error("unsupported address size");
  }

  /**
   * Read a DWARF offset whose width follows the 32-bit or 64-bit DWARF format.
   * @param {boolean} dwarf64 True for 64-bit DWARF.
   * @returns {number} The offset.
   */
  offsetValue(dwarf64: boolean): number {
    return dwarf64 ? this.u64() : this.u32();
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
    if (!Number.isSafeInteger(value)) {
      throw new Error("ULEB128 is too large");
    }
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
   * @param {number} count Bytes required.
   * @returns {void}
   */
  private need(count: number): void {
    if (this.offset < 0 || count < 0 || this.offset + count > this.limit) {
      throw new Error("DWARF data is truncated");
    }
  }
}

/**
 * Read a DWARF initial length and report whether the unit uses the 64-bit format.
 * @param {Cursor} cursor Positioned at the length field.
 * @returns {{ dwarf64: boolean, length: number, headerSize: number }} Payload length and header width.
 */
export function readInitialLength(cursor: Cursor): { dwarf64: boolean; length: number; headerSize: number } {
  const first = cursor.u32();
  if (first === 0xffffffff) {
    return { dwarf64: true, length: cursor.u64(), headerSize: 12 };
  }
  if (first >= 0xfffffff0) {
    throw new Error("reserved DWARF length");
  }
  return { dwarf64: false, length: first, headerSize: 4 };
}

/**
 * Resolve an offset into a DWARF string section.
 * @param {Uint8Array | undefined} section String section bytes.
 * @param {boolean} little True for a little-endian image.
 * @param {number} relative Offset from the start of the section.
 * @returns {string | undefined} The string, or undefined when the offset is outside the section.
 */
export function stringAt(section: Uint8Array | undefined, little: boolean, relative: number): string | undefined {
  if (!section || relative < 0 || relative >= section.length) {
    return undefined;
  }
  try {
    return new Cursor(section, little, relative, section.length).cstring();
  } catch {
    return undefined;
  }
}
