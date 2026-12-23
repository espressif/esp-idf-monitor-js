import { coreNotes, decodeBase64Lines, readCoreDump, type CoreNotes } from "./coredump-parse.js";
import { compareSha256 } from "./sha256.js";
import { EM_RISCV, formatRiscvBacktrace, unwindRiscv, type CpuState, type UnwindFrame } from "../elf/unwind.js";
import { EM_XTENSA, unwindXtensa, xtensaExecutablePc, type XtensaCpuState } from "../elf/xtensa-unwind.js";
import type { LoadedElf } from "../types.js";

const PT_LOAD = 1;
const PT_NOTE = 4;
const NT_PRSTATUS = 1;
const ELF32_HEADER = 52;
const ELF32_PHDR = 32;
/** Where `pr_pid` is in a 32-bit `elf_prstatus`. */
const PRSTATUS_PID = 24;
/** Where the RISC-V gregset starts: PC, then x1 to x31. */
const PRSTATUS_REG = 72;
const RISCV_REG_BYTES = 32 * 4;
/** Xtensa gregset: PC, PS, LBEG, LEND, LCOUNT, SAR, WINDOWSTART, WINDOWBASE, 56 reserved, then AR. */
const XTENSA_WINDOWBASE = 7;
const XTENSA_AR0 = 8 + 56;
const RISCV_NAMES = [
  "pc",
  "ra",
  "sp",
  "gp",
  "tp",
  "t0",
  "t1",
  "t2",
  "s0",
  "s1",
  "a0",
  "a1",
  "a2",
  "a3",
  "a4",
  "a5",
  "a6",
  "a7",
  "s2",
  "s3",
  "s4",
  "s5",
  "s6",
  "s7",
  "s8",
  "s9",
  "s10",
  "s11",
  "t3",
  "t4",
  "t5",
  "t6",
];

/** One `PT_LOAD` span from a core file. */
interface CoreLoad {
  /** Virtual address of the first byte. */
  address: number;
  /** File bytes mapped at {@link CoreLoad.address}. */
  bytes: Uint8Array;
}

/** Registers of one task, as `NT_PRSTATUS` stores them. */
interface CoreTask {
  /** TCB address, which GDB shows as the thread's process ID. */
  tcb: number;
  /** Program counter. */
  pc: number;
  /** RISC-V registers by number, x0 to x31. Empty for Xtensa. */
  registers: number[];
  /** Xtensa `a0`, when the gregset is present. */
  a0?: number;
  /** Xtensa stack pointer, when the gregset is present. */
  sp?: number;
  /** Xtensa `ps`, when the gregset is present. */
  ps?: number;
  /** Xtensa `windowbase`, when the gregset is present. */
  windowbase?: number;
  /** Named register dump for the report. */
  named: Array<{ name: string; value: number }>;
}

/**
 * Decode a finished UART dump and format the GDB-less report.
 * Throws when the base64, wrapper, checksum, or ELF cannot be read.
 * @param {string[]} lines Printed dump lines, without the START and END markers.
 * @param {LoadedElf[]} elves Loaded application and ROM images.
 * @param {string[]} digests SHA-256 hex digests of the loaded ELF files.
 * @returns {Promise<string>} Report text, with each line prefixed `--- `.
 */
export async function reportCoreDump(lines: string[], elves: LoadedElf[], digests: string[]): Promise<string> {
  const dump = await readCoreDump(decodeBase64Lines(lines));
  return formatCoreDumpReport(dump.elf, elves, digests);
}

/**
 * Format extra-info notes, panic details, registers, threads, a memory map, and per-task backtraces.
 * RISC-V tasks are unwound from `NT_PRSTATUS` and `PT_LOAD`. Xtensa tasks use
 * the windowed base-save area. Each task is unwound against the application
 * ELF whose ranges cover that task's PC.
 * @param {Uint8Array} core ELF core file bytes.
 * @param {LoadedElf[]} elves Loaded application and ROM images.
 * @param {string[]} digests SHA-256 hex digests of the loaded ELF files.
 * @returns {string} Report text, with each line prefixed `--- `.
 */
export function formatCoreDumpReport(core: Uint8Array, elves: LoadedElf[], digests: string[]): string {
  const notes = coreNotes(core);
  const lines: string[] = [];
  if (shaMismatch(notes.appSha256, digests)) {
    lines.push(
      "Warning: the core dump is from a different firmware than the ELF file, so the backtraces may be wrong.",
    );
    lines.push("");
  }
  if (notes.crashedTaskSkipped) {
    lines.push("Crashed task has been skipped.");
    lines.push("");
  }
  if (notes.isrContext === true) {
    lines.push("Crash happened in the interrupt context");
    lines.push("");
  } else if (notes.isrContext === false) {
    lines.push("Crashed task is not in the interrupt context");
    lines.push("");
  }
  if (notes.panicDetails !== undefined && notes.panicDetails !== "") {
    lines.push(`Panic details: ${notes.panicDetails}`);
    lines.push("");
  }
  if (notes.uptimeUs !== undefined) {
    lines.push(`Uptime: ${notes.uptimeUs} us (${(notes.uptimeUs / 1e6).toFixed(3)} s)`);
    lines.push("");
  }
  const machine = coreMachine(core);
  const tasks = coreTasks(core, machine);
  const loads = coreLoads(core);
  const cause = exceptionCauseLine(machine, notes, tasks[0], loads);
  if (cause !== undefined) {
    lines.push(cause);
    lines.push("");
  }
  if (tasks.length > 0) {
    lines.push("Registers:");
    for (const row of registerRows(tasks[0].named)) {
      lines.push(row);
    }
    lines.push("");
    lines.push("Threads:");
    tasks.forEach((task, index) => {
      const mark = index === 0 ? "*" : " ";
      lines.push(`${mark} ${index + 1} TCB ${hex(task.tcb)} PC ${hex(task.pc)}`);
    });
    lines.push("");
  }
  if (loads.length > 0) {
    lines.push("Memory:");
    for (const load of loads) {
      lines.push(`${hex(load.address)} ${load.bytes.length} bytes`);
    }
    lines.push("");
  }
  if (tasks.length === 0) {
    lines.push("The core dump has no tasks.");
  }
  tasks.forEach((task, index) => {
    lines.push(`${index === 0 ? "Crashed task" : "Task"} (TCB ${hex(task.tcb)}):`);
    const frames = unwindTask(elves, machine, task, loads);
    if (frames.length === 0) {
      lines.push("(no backtrace)");
    } else {
      lines.push(...formatRiscvBacktrace(frames).trimEnd().split("\n").map(stripPrefix));
    }
    lines.push("");
  });
  return lines.map((line) => (line === "" ? "\n" : `--- ${line}\n`)).join("");
}

const XTENSA_CAUSES = new Map<number, string>([
  [0, "IllegalInstructionCause"],
  [1, "SyscallCause"],
  [2, "InstructionFetchErrorCause"],
  [3, "LoadStoreErrorCause"],
  [4, "Level1InterruptCause"],
  [5, "AllocaCause"],
  [6, "IntegerDivideByZeroCause"],
  [8, "PrivilegedCause"],
  [9, "LoadStoreAlignmentCause"],
  [12, "InstrPIFDataErrorCause"],
  [13, "LoadStorePIFDataErrorCause"],
  [14, "InstrPIFAddrErrorCause"],
  [15, "LoadStorePIFAddrErrorCause"],
  [16, "InstTLBMissCause"],
  [17, "InstTLBMultiHitCause"],
  [18, "InstFetchPrivilegeCause"],
  [20, "InstFetchProhibitedCause"],
  [24, "LoadStoreTLBMissCause"],
  [25, "LoadStoreTLBMultiHitCause"],
  [26, "LoadStorePrivilegeCause"],
  [28, "LoadProhibitedCause"],
  [29, "StoreProhibitedCause"],
  [0xffff, "InvalidCauseRegister"],
]);

const RISCV_CAUSES = new Map<number, string>([
  [0, "Instruction address misaligned"],
  [1, "Instruction access fault"],
  [2, "Illegal instruction"],
  [3, "Breakpoint"],
  [4, "Load address misaligned"],
  [5, "Load access fault"],
  [6, "Store address misaligned"],
  [7, "Store access fault"],
  [8, "Environment call from U-mode"],
  [9, "Environment call from S-mode"],
  [11, "Environment call from M-mode"],
  [12, "Instruction page fault"],
  [13, "Load page fault"],
  [15, "Store page fault"],
]);

/**
 * One exception-cause line from extra info or the RISC-V exception frame.
 * @param {number} machine Core `e_machine`.
 * @param {CoreNotes} notes Parsed notes.
 * @param {CoreTask | undefined} task Crashed task, when one exists.
 * @param {CoreLoad[]} loads `PT_LOAD` spans.
 * @returns {string | undefined} Display line, or undefined when the cause is unknown.
 */
function exceptionCauseLine(
  machine: number,
  notes: CoreNotes,
  task: CoreTask | undefined,
  loads: CoreLoad[],
): string | undefined {
  if (machine === EM_XTENSA && notes.exceptionCause !== undefined) {
    const name = XTENSA_CAUSES.get(notes.exceptionCause) ?? "Invalid EXCCAUSE code";
    const addr = notes.exceptionAddr !== undefined ? ` excvaddr ${hex(notes.exceptionAddr)}` : "";
    return `exccause 0x${notes.exceptionCause.toString(16)} (${name})${addr}`;
  }
  if (machine === EM_RISCV && task !== undefined) {
    const mcause = riscvMcause(task, loads);
    if (mcause === undefined) {
      return undefined;
    }
    const code = mcause & 0x7fffffff;
    const name = (mcause & 0x80000000) !== 0 ? `Interrupt ${code}` : RISCV_CAUSES.get(code);
    return name ? `mcause 0x${mcause.toString(16)} (${name})` : `mcause 0x${mcause.toString(16)}`;
  }
  return undefined;
}

/**
 * Find `mcause` in the crashed task's `RvExcFrame`: 32 GPRs followed by CSRs.
 * @param {CoreTask} task Crashed task registers.
 * @param {CoreLoad[]} loads `PT_LOAD` spans.
 * @returns {number | undefined} `mcause`, when the frame is found once.
 */
function riscvMcause(task: CoreTask, loads: CoreLoad[]): number | undefined {
  if (task.registers.length < 32 || task.pc === 0x70000000) {
    return undefined;
  }
  const head = new Uint8Array(128);
  const view = new DataView(head.buffer);
  const gregset = [task.pc, ...task.registers.slice(1)];
  for (let i = 0; i < 32; i += 1) {
    view.setUint32(i * 4, gregset[i] ?? 0, true);
  }
  const found: number[] = [];
  for (const load of loads) {
    let at = indexOfBytes(load.bytes, head);
    while (at >= 0) {
      if (at + 128 + 20 <= load.bytes.length) {
        const csr = new DataView(load.bytes.buffer, load.bytes.byteOffset + at + 128, 20);
        found.push(csr.getUint32(8, true));
      }
      at = indexOfBytes(load.bytes, head, at + 4);
    }
  }
  return found.length === 1 ? found[0] : undefined;
}

/**
 * First index of `needle` in `haystack`, or -1.
 * @param {Uint8Array} haystack Bytes to search.
 * @param {Uint8Array} needle Bytes to find.
 * @param {number} [from] Start index.
 * @returns {number} Match index, or -1.
 */
function indexOfBytes(haystack: Uint8Array, needle: Uint8Array, from = 0): number {
  outer: for (let i = from; i + needle.length <= haystack.length; i += 1) {
    for (let j = 0; j < needle.length; j += 1) {
      if (haystack[i + j] !== needle[j]) {
        continue outer;
      }
    }
    return i;
  }
  return -1;
}

/**
 * Whether the dump's recorded SHA256 is missing from every loaded ELF digest.
 * The firmware often keeps only a prefix of the digest.
 * @param {string | undefined} recorded Digest stored in the core notes.
 * @param {string[]} digests SHA-256 hex digests of the loaded ELF files.
 * @returns {boolean} True when a comparison is possible and none of the digests match.
 */
function shaMismatch(recorded: string | undefined, digests: string[]): boolean {
  if (recorded === undefined || recorded === "" || digests.length === 0) {
    return false;
  }
  return !compareSha256(recorded, digests).match;
}

/**
 * Unwind one task against the application ELF that covers its PC.
 * @param {LoadedElf[]} elves Loaded images.
 * @param {number} machine Core `e_machine`.
 * @param {CoreTask} task Registers from `NT_PRSTATUS`.
 * @param {CoreLoad[]} loads `PT_LOAD` spans from the core file.
 * @returns {UnwindFrame[]} Frames, innermost first. Empty when unwind fails.
 */
function unwindTask(elves: LoadedElf[], machine: number, task: CoreTask, loads: CoreLoad[]): UnwindFrame[] {
  const elf = elfForPc(elves, machine, task.pc);
  if (elf === undefined) {
    return [];
  }
  if (machine === EM_RISCV) {
    return unwindRiscvTask(elf, task, loads);
  }
  if (machine === EM_XTENSA) {
    return unwindXtensaTask(elf, task, loads);
  }
  return [];
}

/**
 * Pick the application ELF whose executable ranges contain `pc`.
 * Falls back to the first application ELF of the same machine.
 * @param {LoadedElf[]} elves Loaded images.
 * @param {number} machine Core `e_machine`.
 * @param {number} pc Task program counter.
 * @returns {LoadedElf | undefined} Matching firmware image.
 */
function elfForPc(elves: LoadedElf[], machine: number, pc: number): LoadedElf | undefined {
  const apps = elves.filter((elf) => !elf.rom && elf.machine === machine);
  return apps.find((elf) => elf.ranges.some((range) => pc >= range.start && pc < range.end)) ?? apps[0];
}

/**
 * Unwind one RISC-V task with the firmware frame table and the core stack bytes.
 * @param {LoadedElf} elf Firmware image.
 * @param {CoreTask} task Registers from `NT_PRSTATUS`.
 * @param {CoreLoad[]} loads `PT_LOAD` spans from the core file.
 * @returns {UnwindFrame[]} Frames, innermost first. Empty when unwind fails.
 */
function unwindRiscvTask(elf: LoadedElf, task: CoreTask, loads: CoreLoad[]): UnwindFrame[] {
  const sp = task.registers[2];
  if (sp === undefined) {
    return [];
  }
  const stack = loads.find((load) => sp >= load.address && sp < load.address + load.bytes.length);
  if (stack === undefined) {
    return [];
  }
  const state: CpuState = {
    registers: task.registers,
    pc: task.pc,
    stackBase: stack.address,
    stack: stack.bytes,
  };
  return unwindRiscv(elf, state);
}

/**
 * Unwind one Xtensa task from windowed `a0`/`a1` and the core stack bytes.
 * @param {LoadedElf} elf Firmware image.
 * @param {CoreTask} task Registers from `NT_PRSTATUS`.
 * @param {CoreLoad[]} loads `PT_LOAD` spans from the core file.
 * @returns {UnwindFrame[]} Frames, innermost first. Empty when unwind fails.
 */
function unwindXtensaTask(elf: LoadedElf, task: CoreTask, loads: CoreLoad[]): UnwindFrame[] {
  if (task.a0 === undefined || task.sp === undefined) {
    return [];
  }
  const sp = task.sp;
  const stack = loads.find((load) => sp >= load.address && sp < load.address + load.bytes.length);
  if (stack === undefined) {
    return [];
  }
  const state: XtensaCpuState = {
    pc: task.pc,
    a0: task.a0,
    sp,
    stackBase: stack.address,
    stack: stack.bytes,
  };
  return unwindXtensa(elf, state);
}

/**
 * Read each `NT_PRSTATUS` note: TCB address and the architecture gregset.
 * Tasks whose note is too short to hold registers are still listed, with PC 0.
 * @param {Uint8Array} elf ELF core file bytes.
 * @param {number} machine Core `e_machine`.
 * @returns {CoreTask[]} Tasks in note order. The first is the crashed task.
 */
function coreTasks(elf: Uint8Array, machine: number): CoreTask[] {
  const tasks: CoreTask[] = [];
  walkNotes(elf, (name, type, desc) => {
    if (name !== "CORE" || type !== NT_PRSTATUS || desc.length < PRSTATUS_PID + 4) {
      return;
    }
    const view = new DataView(desc.buffer, desc.byteOffset, desc.byteLength);
    const little = elf[5] !== 2;
    const tcb = view.getUint32(PRSTATUS_PID, little);
    if (machine === EM_XTENSA) {
      tasks.push(readXtensaTask(desc, view, little, tcb));
      return;
    }
    tasks.push(readRiscvTask(desc, view, little, tcb));
  });
  return tasks;
}

/**
 * Read a RISC-V `NT_PRSTATUS` gregset.
 * @param {Uint8Array} desc Note descriptor.
 * @param {DataView} view View of {@link desc}.
 * @param {boolean} little True when the core is little-endian.
 * @param {number} tcb Task control block address.
 * @returns {CoreTask} Parsed task.
 */
function readRiscvTask(desc: Uint8Array, view: DataView, little: boolean, tcb: number): CoreTask {
  if (desc.length < PRSTATUS_REG + RISCV_REG_BYTES) {
    return { tcb, pc: 0, registers: Array.from({ length: 32 }, () => 0), named: [] };
  }
  const gregset = Array.from({ length: 32 }, (_, index) => view.getUint32(PRSTATUS_REG + index * 4, little));
  const registers = gregset.slice();
  registers[0] = 0;
  return {
    tcb,
    pc: gregset[0] ?? 0,
    registers,
    named: RISCV_NAMES.map((name, index) => ({ name, value: gregset[index] ?? 0 })),
  };
}

/**
 * Read an Xtensa `NT_PRSTATUS` gregset and rotate `ar` by `windowbase`.
 * @param {Uint8Array} desc Note descriptor.
 * @param {DataView} view View of {@link desc}.
 * @param {boolean} little True when the core is little-endian.
 * @param {number} tcb Task control block address.
 * @returns {CoreTask} Parsed task.
 */
function readXtensaTask(desc: Uint8Array, view: DataView, little: boolean, tcb: number): CoreTask {
  const gregsetAt = PRSTATUS_REG;
  if (desc.length < gregsetAt + (XTENSA_AR0 + 2) * 4) {
    return { tcb, pc: 0, registers: [], named: [] };
  }
  const word = (index: number): number => view.getUint32(gregsetAt + index * 4, little);
  const pc = xtensaExecutablePc(word(0));
  const ps = word(1);
  const windowbase = word(XTENSA_WINDOWBASE);
  const arCount = Math.floor((desc.length - gregsetAt) / 4) - XTENSA_AR0;
  const ar = (n: number): number => word(XTENSA_AR0 + ((((windowbase * 4 + n) % arCount) + arCount) % arCount));
  const a0 = arCount > 0 ? ar(0) : 0;
  const sp = arCount > 1 ? ar(1) : 0;
  return {
    tcb,
    pc,
    registers: [],
    a0,
    sp,
    ps,
    windowbase,
    named: [
      { name: "pc", value: pc },
      { name: "ps", value: ps },
      { name: "a0", value: a0 },
      { name: "a1", value: sp },
      { name: "windowbase", value: windowbase },
    ],
  };
}

/**
 * Format named registers four to a line.
 * @param {Array<{ name: string, value: number }>} named Register dump.
 * @returns {string[]} Display rows.
 */
function registerRows(named: Array<{ name: string; value: number }>): string[] {
  const rows: string[] = [];
  for (let at = 0; at < named.length; at += 4) {
    rows.push(
      named
        .slice(at, at + 4)
        .map((reg) => `${reg.name} ${hex(reg.value)}`)
        .join("  "),
    );
  }
  return rows;
}

/**
 * Collect every `PT_LOAD` span that has file bytes.
 * @param {Uint8Array} elf ELF core file bytes.
 * @returns {CoreLoad[]} Loadable memory, in program-header order.
 */
function coreLoads(elf: Uint8Array): CoreLoad[] {
  const loads: CoreLoad[] = [];
  walkPrograms(elf, (type, offset, vaddr, filesz) => {
    if (type !== PT_LOAD || filesz <= 0 || offset + filesz > elf.length) {
      return;
    }
    loads.push({ address: vaddr, bytes: elf.subarray(offset, offset + filesz) });
  });
  return loads;
}

/**
 * ELF `e_machine` of a 32-bit core file.
 * @param {Uint8Array} elf ELF core file bytes.
 * @returns {number} Machine id, or 0 when the header cannot be read.
 */
function coreMachine(elf: Uint8Array): number {
  if (elf.length < ELF32_HEADER || elf[4] !== 1) {
    return 0;
  }
  const little = elf[5] !== 2;
  return new DataView(elf.buffer, elf.byteOffset, elf.byteLength).getUint16(18, little);
}

/**
 * Walk ELF32 program headers.
 * @param {Uint8Array} elf ELF core file bytes.
 * @param {function(number, number, number, number): void} visit `p_type`, `p_offset`, `p_vaddr`, `p_filesz`.
 * @returns {void}
 */
function walkPrograms(
  elf: Uint8Array,
  visit: (type: number, offset: number, vaddr: number, filesz: number) => void,
): void {
  if (elf.length < ELF32_HEADER || elf[4] !== 1) {
    return;
  }
  const little = elf[5] !== 2;
  const view = new DataView(elf.buffer, elf.byteOffset, elf.byteLength);
  const phoff = view.getUint32(28, little);
  const phentsize = view.getUint16(42, little);
  const phnum = view.getUint16(44, little);
  if (phentsize < ELF32_PHDR) {
    return;
  }
  for (let i = 0; i < phnum; i++) {
    const ph = phoff + i * phentsize;
    if (ph + ELF32_PHDR > elf.length) {
      break;
    }
    visit(
      view.getUint32(ph, little),
      view.getUint32(ph + 4, little),
      view.getUint32(ph + 8, little),
      view.getUint32(ph + 16, little),
    );
  }
}

/**
 * Walk notes in every `PT_NOTE` segment.
 * @param {Uint8Array} elf ELF core file bytes.
 * @param {function(string, number, Uint8Array): void} visit Name, type, and descriptor of each note.
 * @returns {void}
 */
function walkNotes(elf: Uint8Array, visit: (name: string, type: number, desc: Uint8Array) => void): void {
  const little = elf[5] !== 2;
  const view = new DataView(elf.buffer, elf.byteOffset, elf.byteLength);
  const text = new TextDecoder();
  walkPrograms(elf, (type, offset, _vaddr, filesz) => {
    if (type !== PT_NOTE) {
      return;
    }
    const end = Math.min(offset + filesz, elf.length);
    for (let at = offset; at + 12 <= end; ) {
      const nameSize = view.getUint32(at, little);
      const descSize = view.getUint32(at + 4, little);
      const noteType = view.getUint32(at + 8, little);
      const name = text.decode(elf.subarray(at + 12, at + 12 + nameSize)).replace(/\0+$/, "");
      const descAt = at + 12 + align4(nameSize);
      if (descAt + descSize > elf.length) {
        break;
      }
      visit(name, noteType, elf.subarray(descAt, descAt + descSize));
      at = descAt + align4(descSize);
    }
  });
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
 * Format a 32-bit address the way the core-dump report prints a TCB.
 * @param {number} n Address.
 * @returns {string} `0x` plus eight hex digits.
 */
function hex(n: number): string {
  return `0x${n.toString(16).padStart(8, "0")}`;
}

/**
 * Drop the `--- ` prefix so {@link formatCoreDumpReport} can add it once.
 * @param {string} line Backtrace line from {@link formatRiscvBacktrace}.
 * @returns {string} The line without the monitor prefix.
 */
function stripPrefix(line: string): string {
  return line.startsWith("--- ") ? line.slice(4) : line;
}
