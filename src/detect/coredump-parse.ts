/** The header's dump versions of the ELF format, with the header and checksum sizes they use. */
const ELF_VERSIONS = new Map<number, { header: number; checksum: number }>([
  [0x0100, { header: 20, checksum: 4 }],
  [0x0101, { header: 20, checksum: 32 }],
  [0x0102, { header: 24, checksum: 4 }],
  [0x0103, { header: 24, checksum: 32 }],
  [0x0104, { header: 12, checksum: 32 }],
]);

/** ESP-IDF's chip IDs (`esp_chip_id_t`), which the header's version holds, by chip. */
const CHIP_IDS = new Map<number, string>([
  [0, "esp32"],
  [2, "esp32s2"],
  [9, "esp32s3"],
  [5, "esp32c3"],
  [12, "esp32c2"],
  [13, "esp32c6"],
  [16, "esp32h2"],
  [18, "esp32p4"],
  [20, "esp32c61"],
  [23, "esp32c5"],
  [25, "esp32h21"],
  [28, "esp32h4"],
  [32, "esp32s31"],
]);

const PT_NOTE = 4;
const NT_PRSTATUS = 1;
const INFO_TYPE = 8266;
const PANIC_DETAILS_TYPE = 679;
const EXTRA_INFO_TYPE = 677;
const UPTIME_TYPE = 681;
const CURR_TASK_MARKER = 0xdeadbeef;
const EM_XTENSA = 94;
const EM_RISCV = 243;
/** Xtensa extra-info word index of `isr_context`. */
const XTENSA_ISR_CTX = 37;
/** RISC-V extra-info word index of `isr_context`. */
const RISCV_ISR_CTX = 1;
/** Where `pr_pid` is in a 32-bit `elf_prstatus`. */
const PRSTATUS_PID = 24;
const ELF32_HEADER = 52;
const ELF32_PHDR = 32;
/** CSI sequences the UART may wrap around a printed dump line. */
const ANSI = new RegExp(`${String.fromCharCode(27)}\\[[0-9;]*[A-Za-z]`, "g");

/** An ESP-IDF core dump in ELF format, without the header ESP-IDF writes before it. */
export interface CoreDump {
  /** The ELF core file, as GDB reads it. */
  elf: Uint8Array;
  /** The chip ID from the header (`esp_chip_id_t`), or undefined for a bare ELF file. */
  chip: number | undefined;
}

/** What the notes of an ESP-IDF core file say. */
export interface CoreNotes {
  /**
   * The TCB address of each task, which GDB shows as the thread's process ID,
   * in the order of the threads GDB numbers from 1. The first is the task that
   * was running when the core dump was taken.
   */
  tasks: number[];
  /** The app ELF file's SHA256 in hex, or as many digits of it as the firmware keeps. */
  appSha256: string | undefined;
  /** The text of the panic or abort that led to the dump. */
  panicDetails: string | undefined;
  /** Uptime in microseconds from the `ESP_UPTIME` note, when the firmware wrote one. */
  uptimeUs: number | undefined;
  /** True when the crashed task was skipped because its stack was unusable. */
  crashedTaskSkipped: boolean;
  /** True when the crash happened in interrupt context. Undefined when extra info is missing. */
  isrContext: boolean | undefined;
  /** Xtensa `exccause`, or RISC-V `mcause` when the caller fills it later. */
  exceptionCause: number | undefined;
  /** Xtensa `excvaddr`, when extra info holds it. */
  exceptionAddr: number | undefined;
}

/**
 * The chip a core dump header's chip ID names, or undefined for an ID this list lacks.
 * @param {number} id Chip ID from the high half of the dump version (`esp_chip_id_t`).
 * @returns {string | undefined} The chip name, or undefined when the ID is unknown.
 */
export function coreDumpChip(id: number): string | undefined {
  return CHIP_IDS.get(id);
}

/**
 * Reads a core dump as ESP-IDF writes it to the core dump partition or prints
 * it in base64, or as a bare ELF core file. Throws if the data is no core dump,
 * is in the binary format, or does not match its checksum.
 * @param {Uint8Array} data Dump bytes, wrapped or a bare ELF core file.
 * @returns {Promise<CoreDump>} The ELF core file and the chip ID when the dump was wrapped.
 */
export async function readCoreDump(data: Uint8Array): Promise<CoreDump> {
  if (isElf(data)) {
    return { elf: data, chip: undefined };
  }
  if (data.length < 12) {
    throw new Error("the core dump is too short");
  }
  const view = new DataView(data.buffer, data.byteOffset, data.byteLength);
  const total = view.getUint32(0, true);
  const version = view.getUint32(4, true);
  const format = ELF_VERSIONS.get(version & 0xffff);
  if (format === undefined) {
    throw new Error(`core dump version 0x${(version & 0xffff).toString(16)} is not the ELF format`);
  }
  if (total > data.length || total < format.header + format.checksum) {
    throw new Error(`the core dump has ${data.length} bytes, its header says ${total}`);
  }
  const body = data.subarray(0, total - format.checksum);
  const checksum = data.subarray(total - format.checksum, total);
  const expected = format.checksum === 4 ? crc32Bytes(body) : await sha256(body);
  if (!equal(checksum, expected)) {
    throw new Error("the core dump does not match its checksum");
  }
  const elf = data.subarray(format.header, total - format.checksum);
  if (!isElf(elf)) {
    throw new Error("the core dump holds no ELF file");
  }
  return { elf, chip: version >>> 16 };
}

/**
 * The panic handler's lines between START and END, each base64 on its own, as bytes.
 * Empty lines are skipped. A line that is not base64 throws.
 * @param {string[]} lines Printed dump lines, without the START and END markers.
 * @returns {Uint8Array} The decoded dump bytes.
 */
export function decodeBase64Lines(lines: string[]): Uint8Array {
  const parts: Uint8Array[] = [];
  for (const line of lines) {
    const text = line.replace(ANSI, "").trim();
    if (text === "") {
      continue;
    }
    if (!/^[A-Za-z0-9+/]+={0,2}$/.test(text) || text.length % 4 !== 0) {
      throw new Error(`not a base64 line in the core dump: ${text}`);
    }
    let binary: string;
    try {
      binary = atob(text);
    } catch {
      throw new Error(`not a base64 line in the core dump: ${text}`);
    }
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    parts.push(bytes);
  }
  const out = new Uint8Array(parts.reduce((n, part) => n + part.length, 0));
  let at = 0;
  for (const part of parts) {
    out.set(part, at);
    at += part.length;
  }
  return out;
}

/**
 * Reads the notes ESP-IDF writes in a core file: tasks, SHA256, panic text, uptime, and extra info.
 * ELF32 is required. Multi-byte fields follow the image endianness.
 * @param {Uint8Array} elf ELF core file bytes.
 * @returns {CoreNotes} Tasks, SHA256, panic text, uptime, and extra-info fields.
 */
export function coreNotes(elf: Uint8Array): CoreNotes {
  if (!isElf(elf) || elf.length < ELF32_HEADER) {
    throw new Error("the core dump holds no ELF file");
  }
  if (elf[4] !== 1) {
    throw new Error("the core dump ELF is not 32-bit");
  }
  const little = elf[5] !== 2;
  const view = new DataView(elf.buffer, elf.byteOffset, elf.byteLength);
  const text = new TextDecoder();
  const notes: CoreNotes = {
    tasks: [],
    appSha256: undefined,
    panicDetails: undefined,
    uptimeUs: undefined,
    crashedTaskSkipped: false,
    isrContext: undefined,
    exceptionCause: undefined,
    exceptionAddr: undefined,
  };
  const machine = view.getUint16(18, little);
  const phoff = view.getUint32(28, little);
  const phentsize = view.getUint16(42, little);
  const phnum = view.getUint16(44, little);
  if (phentsize < ELF32_PHDR) {
    return notes;
  }
  for (let i = 0; i < phnum; i++) {
    const ph = phoff + i * phentsize;
    if (ph + ELF32_PHDR > elf.length) {
      break;
    }
    if (view.getUint32(ph, little) !== PT_NOTE) {
      continue;
    }
    const offset = view.getUint32(ph + 4, little);
    const end = Math.min(offset + view.getUint32(ph + 16, little), elf.length);
    for (let at = offset; at + 12 <= end; ) {
      const nameSize = view.getUint32(at, little);
      const descSize = view.getUint32(at + 4, little);
      const type = view.getUint32(at + 8, little);
      const name = text.decode(elf.subarray(at + 12, at + 12 + nameSize)).replace(/\0+$/, "");
      const desc = at + 12 + align4(nameSize);
      if (desc + descSize > elf.length) {
        break;
      }
      if (name === "CORE" && type === NT_PRSTATUS && descSize >= PRSTATUS_PID + 4) {
        notes.tasks.push(view.getUint32(desc + PRSTATUS_PID, little));
      } else if (name === "ESP_CORE_DUMP_INFO" && type === INFO_TYPE) {
        notes.appSha256 = cString(elf.subarray(desc + 4, desc + descSize));
      } else if (name === "ESP_PANIC_DETAILS" && type === PANIC_DETAILS_TYPE) {
        notes.panicDetails = cString(elf.subarray(desc, desc + descSize));
      } else if (name === "ESP_UPTIME" && type === UPTIME_TYPE && descSize >= 8) {
        notes.uptimeUs = readI64(elf, desc, little);
      } else if (name === "ESP_EXTRA_INFO" && type === EXTRA_INFO_TYPE && descSize >= 8) {
        readExtraInfo(notes, elf.subarray(desc, desc + descSize), little, machine);
      }
      at = desc + align4(descSize);
    }
  }
  return notes;
}

/**
 * Fill extra-info fields from the architecture note.
 * RISC-V stores `crashed_task_tcb` then `isr_context`. Xtensa stores a register-pair array
 * and `isr_context` at word 37.
 * @param {CoreNotes} notes Notes being filled.
 * @param {Uint8Array} desc Extra-info bytes.
 * @param {boolean} little True when the core is little-endian.
 * @param {number} machine Core `e_machine`.
 * @returns {void}
 */
function readExtraInfo(notes: CoreNotes, desc: Uint8Array, little: boolean, machine: number): void {
  const view = new DataView(desc.buffer, desc.byteOffset, desc.byteLength);
  const words = Math.floor(desc.length / 4);
  if (words < 1) {
    return;
  }
  const marker = view.getUint32(0, little);
  notes.crashedTaskSkipped = marker === CURR_TASK_MARKER;
  if (machine === EM_RISCV && words > RISCV_ISR_CTX) {
    notes.isrContext = view.getUint32(RISCV_ISR_CTX * 4, little) !== 0;
    return;
  }
  if (machine === EM_XTENSA) {
    if (words > 2) {
      notes.exceptionCause = view.getUint32(8, little);
    }
    if (words > 4) {
      notes.exceptionAddr = view.getUint32(16, little);
    }
    if (words > XTENSA_ISR_CTX) {
      notes.isrContext = view.getUint32(XTENSA_ISR_CTX * 4, little) !== 0;
    }
  }
}

/**
 * Read a signed 64-bit uptime when it fits in a safe integer.
 * @param {Uint8Array} bytes Core file bytes.
 * @param {number} offset First byte of the value.
 * @param {boolean} little True when the core is little-endian.
 * @returns {number | undefined} Microseconds, or undefined when the value is not safe.
 */
function readI64(bytes: Uint8Array, offset: number, little: boolean): number | undefined {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const low = little ? view.getUint32(offset, true) : view.getUint32(offset + 4, false);
  const high = little ? view.getInt32(offset + 4, true) : view.getInt32(offset, false);
  const value = high * 0x100000000 + low;
  return Number.isSafeInteger(value) ? value : undefined;
}

/**
 * Round a note field size up to a 4-byte boundary.
 * @param {number} n Size in bytes.
 * @returns {number} The aligned size.
 */
function align4(n: number): number {
  return (n + 3) & ~3;
}

/**
 * Decode a NUL-terminated string from note bytes.
 * @param {Uint8Array} bytes Note descriptor bytes.
 * @returns {string} The string, stopping at the first NUL.
 */
function cString(bytes: Uint8Array): string {
  const nul = bytes.indexOf(0);
  return new TextDecoder().decode(nul < 0 ? bytes : bytes.subarray(0, nul));
}

/**
 * Whether the bytes start with the ELF magic.
 * @param {Uint8Array} data Candidate dump or core file.
 * @returns {boolean} True when the first four bytes are `\x7fELF`.
 */
function isElf(data: Uint8Array): boolean {
  return data.length >= 4 && data[0] === 0x7f && data[1] === 0x45 && data[2] === 0x4c && data[3] === 0x46;
}

/**
 * SHA-256 of the dump body, for versions that store a 32-byte checksum.
 * @param {Uint8Array} data Header and ELF bytes before the checksum.
 * @returns {Promise<Uint8Array>} The 32-byte digest.
 */
async function sha256(data: Uint8Array): Promise<Uint8Array> {
  const copy = new Uint8Array(data.byteLength);
  copy.set(data);
  return new Uint8Array(await crypto.subtle.digest("SHA-256", copy));
}

let crcTable: Uint32Array | undefined;

/**
 * The CRC-32 ESP-IDF's core dump uses (the ROM's `esp_rom_crc32_le`), little-endian.
 * @param {Uint8Array} data Header and ELF bytes before the checksum.
 * @returns {Uint8Array} The 4-byte CRC, little-endian.
 */
function crc32Bytes(data: Uint8Array): Uint8Array {
  if (crcTable === undefined) {
    crcTable = new Uint32Array(256);
    for (let n = 0; n < 256; n++) {
      let c = n;
      for (let k = 0; k < 8; k++) {
        c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
      }
      crcTable[n] = c >>> 0;
    }
  }
  let crc = 0xffffffff;
  for (const byte of data) {
    crc = crcTable[(crc ^ byte) & 0xff]! ^ (crc >>> 8);
  }
  const out = new Uint8Array(4);
  new DataView(out.buffer).setUint32(0, (crc ^ 0xffffffff) >>> 0, true);
  return out;
}

/**
 * Whether two byte arrays are the same length and contents.
 * @param {Uint8Array} a First array.
 * @param {Uint8Array} b Second array.
 * @returns {boolean} True when every byte matches.
 */
function equal(a: Uint8Array, b: Uint8Array): boolean {
  return a.length === b.length && a.every((byte, i) => byte === b[i]);
}
