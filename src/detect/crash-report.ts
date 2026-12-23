import type { SymbolAddressDecoder } from "../elf/address-decoder.js";
import type { UnwindFrame } from "../elf/unwind.js";
import type { AddressFrame, CrashReportEvent, CrashReset } from "../types.js";
import { compareSha256, flashedSha256 } from "./sha256.js";

const LEGACY_GURU = /Guru Meditation Error of type\s+(.+?)(?:\s+occurred on core\s+(\d+))?/i;
const GURU = /Guru Meditation Error:\s*Core\s+(\d+)\s+panic'ed\s+\(([^)]+)\)/i;
const GURU_OPEN = /Guru Meditation Error/i;
const ABORT = /abort\(\) was called at PC\s+(0x[0-9a-fA-F]{8})(?:\s+on core\s+(\d+))?/i;
const MEPC = /\bMEPC\s*:\s*(0x[0-9a-fA-F]+)/i;
const PC_REG = /(?:^|[\s])PC\s*:\s*(0x[0-9a-fA-F]+)/i;
const RA_REG = /\bRA\s*:\s*(0x[0-9a-fA-F]+)/i;
const BACKTRACE = /Backtrace:/i;
const HEX_ADDR = /0x[0-9a-fA-F]{8}/g;
const REBOOTING = /Rebooting\.\.\./i;
const CPU_HALTED = /CPU halted\./i;
const GDB_PACKET = /\$T[0-9a-fA-F]{2}#[0-9a-fA-F]{2}/;
const RST_LINE = /rst:(0x[0-9a-fA-F]+)(?:\s*\(([^)]*)\))?/i;
const BOOT_FIELD = /boot:(0x[0-9a-fA-F]+)(?:\s*\(([^)]*)\))?/i;
/** Quiet time after `Rebooting...` before an unfinished crash is emitted. */
const REBOOT_TIMEOUT_MS = 500;

/** Values the collector reads from the running monitor. */
export interface CrashReportHost {
  /** Chip name passed to the monitor. */
  target: string;
  /**
   * Application ELF name, when one was loaded.
   * @returns {string | undefined} Program name.
   */
  progName(): string | undefined;
  /**
   * Decoder bound to the loaded ELFs.
   * @returns {SymbolAddressDecoder | null} Decoder, or null before images load.
   */
  decoder(): SymbolAddressDecoder | null;
  /**
   * Whether panic decode is `backtrace`.
   * @returns {boolean} True when RISC-V unwind should be attempted.
   */
  decodePanic(): boolean;
  /**
   * SHA-256 hex digests of the loaded ELF files.
   * @returns {string[]} Digests used to compare the flashed banner.
   */
  digests(): string[];
  /**
   * Unwind a captured RISC-V dump.
   * @param {string} text Lines collected in this crash session.
   * @returns {UnwindFrame[] | undefined} Frames when unwind succeeds.
   */
  unwind(text: string): UnwindFrame[] | undefined;
}

/** One open or recently finished crash. */
interface CrashSession {
  id: number;
  reason: CrashReportEvent["reason"];
  pc?: number;
  ra?: number;
  backtrace: number[];
  lines: string[];
  sha?: string;
  reset?: CrashReset;
  emitted: boolean;
  report?: CrashReportEvent;
}

/**
 * Build a compact crash report from chip lines.
 * Independent of {@link import("./panic.js").PanicDecoder}: a session stays open
 * through `Backtrace:` and `ELF file SHA256:`. A boot-only SHA line is ignored.
 */
export class CrashReportCollector {
  private nextId = 1;
  private session: CrashSession | null = null;
  private last: CrashSession | null = null;
  private rebootTimer: ReturnType<typeof setTimeout> | null = null;

  /**
   * @param {CrashReportHost} host Monitor fields used while a report is built.
   * @param {function(CrashReportEvent): void} emit Called for the first complete report and for a later reset follow-up.
   */
  constructor(private readonly host: CrashReportHost, private readonly emit: (report: CrashReportEvent) => void) {}

  /**
   * Feed one stripped chip line.
   * @param {string} line Line without its newline.
   * @returns {void}
   */
  push(line: string): void {
    const reset = parseReset(line);
    if (reset) {
      this.attachReset(reset);
      if (this.session !== null && !this.session.emitted) {
        this.finish(this.session.sha === undefined ? "reset before SHA256" : undefined, this.session.sha !== undefined);
        return;
      }
    }

    const opener = openReason(line);
    if (opener && this.session === null) {
      this.open(opener, line);
    } else if (opener && this.session !== null && this.session.emitted) {
      this.finish("new crash", false);
      this.open(opener, line);
    }

    if (this.session === null) {
      return;
    }

    this.session.lines.push(line);
    this.collectPc(line);
    this.collectBacktrace(line);
    this.maybeUpgradeReason(line);

    const sha = flashedSha256(line);
    if (sha) {
      this.session.sha = sha;
      this.finish(undefined, true);
      return;
    }
    if (CPU_HALTED.test(line) || GDB_PACKET.test(line)) {
      this.finish(CPU_HALTED.test(line) ? "CPU halted" : "gdbstub", this.session.sha !== undefined);
      return;
    }
    if (REBOOTING.test(line) && !this.session.emitted) {
      this.armRebootTimer();
    }
  }

  /**
   * Drop a pending reboot timer. Called when the monitor stops.
   * @returns {void}
   */
  dispose(): void {
    this.clearRebootTimer();
  }

  /**
   * Start a session from a Guru, legacy Guru, or abort line.
   * @param {CrashReportEvent["reason"]} reason Parsed opener.
   * @param {string} line Opening line, used for the abort PC.
   * @returns {void}
   */
  private open(reason: CrashReportEvent["reason"], line: string): void {
    this.clearRebootTimer();
    this.session = {
      id: this.nextId,
      reason,
      backtrace: [],
      lines: [],
      emitted: false,
    };
    this.nextId += 1;
    this.collectPc(line);
  }

  /**
   * Record MEPC, PC, RA, or the abort address.
   * @param {string} line Chip line.
   * @returns {void}
   */
  private collectPc(line: string): void {
    if (this.session === null) {
      return;
    }
    const abort = ABORT.exec(line);
    if (abort && this.session.pc === undefined) {
      this.session.pc = Number.parseInt(abort[1], 16);
    }
    const mepc = MEPC.exec(line);
    if (mepc && this.session.pc === undefined) {
      this.session.pc = Number.parseInt(mepc[1], 16);
    }
    const pc = PC_REG.exec(line);
    if (pc && this.session.pc === undefined) {
      this.session.pc = Number.parseInt(pc[1], 16);
    }
    const ra = RA_REG.exec(line);
    if (ra && this.session.ra === undefined) {
      this.session.ra = Number.parseInt(ra[1], 16);
    }
  }

  /**
   * Collect program counters from a `Backtrace:` line.
   * Xtensa prints `0xPC:0xSP` pairs. Bare `0x` addresses on that line are kept too.
   * @param {string} line Chip line.
   * @returns {void}
   */
  private collectBacktrace(line: string): void {
    if (this.session === null || !BACKTRACE.test(line)) {
      return;
    }
    const pairs = [...line.matchAll(/0x([0-9a-fA-F]{8}):0x[0-9a-fA-F]{8}/g)];
    if (pairs.length > 0) {
      for (const pair of pairs) {
        this.session.backtrace.push(Number.parseInt(pair[1], 16));
      }
      return;
    }
    for (const match of line.matchAll(HEX_ADDR)) {
      this.session.backtrace.push(Number.parseInt(match[0], 16));
    }
  }

  /**
   * Prefer a Guru reason when abort opened the session and Guru follows.
   * @param {string} line Chip line.
   * @returns {void}
   */
  private maybeUpgradeReason(line: string): void {
    if (this.session === null || this.session.reason.kind !== "abort") {
      return;
    }
    const guru = openReason(line);
    if (guru && guru.kind !== "abort") {
      this.session.reason = guru;
    }
  }

  /**
   * Emit the first report, or remember reset for a follow-up.
   * @param {CrashReset} reset Parsed `rst:` / `boot:` fields.
   * @returns {void}
   */
  private attachReset(reset: CrashReset): void {
    if (this.session !== null && !this.session.emitted) {
      this.session.reset = reset;
      return;
    }
    const target = this.session?.emitted ? this.session : this.last;
    if (target === null || target.report === undefined || target.report.reset !== undefined) {
      return;
    }
    target.reset = reset;
    const follow = this.build(target, target.report.complete, target.report.incompleteReason);
    target.report = follow;
    this.emit(follow);
  }

  /**
   * Close the session and emit once. Reset is attached only when it is already known.
   * @param {string | undefined} incompleteReason Why the report is incomplete, when it is.
   * @param {boolean} complete True when the SHA line arrived in this session.
   * @returns {void}
   */
  private finish(incompleteReason: string | undefined, complete: boolean): void {
    if (this.session === null || this.session.emitted) {
      return;
    }
    this.clearRebootTimer();
    const report = this.build(
      this.session,
      complete,
      complete ? undefined : incompleteReason ?? missingSha(this.session),
    );
    this.session.emitted = true;
    this.session.report = report;
    this.last = this.session;
    this.session = null;
    this.emit(report);
  }

  /**
   * Assemble the event payload and the compact Chat text.
   * @param {CrashSession} session Session being reported.
   * @param {boolean} complete Whether the SHA line closed the session.
   * @param {string | undefined} incompleteReason Set when `complete` is false.
   * @returns {CrashReportEvent} Payload for the `crash-report` event.
   */
  private build(session: CrashSession, complete: boolean, incompleteReason: string | undefined): CrashReportEvent {
    const decoder = this.host.decoder();
    const frames = this.resolveFrames(session, decoder);
    const pcAddress = session.pc ?? frames[0]?.[0]?.address ?? 0;
    const pcTrace = decoder?.lookup(pcAddress) ?? frames[0] ?? null;
    const pcFrame = pcTrace?.[0];
    const flashed = session.sha ?? "";
    const compared = flashed ? compareSha256(flashed, this.host.digests()) : { match: false };
    const report: CrashReportEvent = {
      id: session.id,
      target: this.host.target,
      progName: this.host.progName(),
      reason: session.reason,
      pc: {
        address: pcAddress,
        hex: hexAddr(pcAddress),
        frame: pcFrame,
      },
      frames,
      elfSha256: {
        flashed,
        match: compared.match,
        built: compared.built,
      },
      reset: session.reset,
      text: "",
      complete,
      incompleteReason,
    };
    report.text = formatCrashText(report);
    return report;
  }

  /**
   * Prefer RISC-V unwind, then `Backtrace:` PCs, then MEPC / PC / RA lookups.
   * @param {CrashSession} session Session being reported.
   * @param {SymbolAddressDecoder | null} decoder Address decoder, when images are loaded.
   * @returns {AddressFrame[][]} Inline traces, innermost call first.
   */
  private resolveFrames(session: CrashSession, decoder: SymbolAddressDecoder | null): AddressFrame[][] {
    if (this.host.decodePanic()) {
      const unwound = this.host.unwind(session.lines.join("\n"));
      if (unwound !== undefined && unwound.length > 0) {
        return unwound.map((frame) =>
          frame.locations.length > 0 ? frame.locations : [{ address: frame.pc, func: "??" }],
        );
      }
    }
    const addresses =
      session.backtrace.length > 0
        ? session.backtrace
        : [session.pc, session.ra].filter((address): address is number => address !== undefined);
    return addresses.map((address) => decoder?.lookup(address) ?? [{ address, func: "??" }]);
  }

  /**
   * Wait briefly after `Rebooting...` when the SHA line has not arrived.
   * @returns {void}
   */
  private armRebootTimer(): void {
    this.clearRebootTimer();
    this.rebootTimer = setTimeout(() => {
      this.rebootTimer = null;
      this.finish("timeout after Rebooting", false);
    }, REBOOT_TIMEOUT_MS);
  }

  /**
   * Cancel a pending reboot timeout.
   * @returns {void}
   */
  private clearRebootTimer(): void {
    if (this.rebootTimer !== null) {
      clearTimeout(this.rebootTimer);
      this.rebootTimer = null;
    }
  }
}

/**
 * Parse a session opener.
 * @param {string} line Chip line.
 * @returns {CrashReportEvent["reason"] | null} Reason, or null when the line does not open a crash.
 */
function openReason(line: string): CrashReportEvent["reason"] | null {
  const legacy = LEGACY_GURU.exec(line);
  if (legacy) {
    return {
      summary: line.trim(),
      kind: "legacy-guru",
      exception: legacy[1]?.trim(),
      core: legacy[2] !== undefined ? Number.parseInt(legacy[2], 10) : undefined,
    };
  }
  if (GURU_OPEN.test(line)) {
    const guru = GURU.exec(line);
    return {
      summary: line.trim(),
      kind: "guru",
      core: guru ? Number.parseInt(guru[1], 10) : undefined,
      exception: guru?.[2],
    };
  }
  const abort = ABORT.exec(line);
  if (abort) {
    return {
      summary: line.trim(),
      kind: "abort",
      core: abort[2] !== undefined ? Number.parseInt(abort[2], 10) : undefined,
    };
  }
  return null;
}

/**
 * Parse `rst:0x…` and optional `boot:…` from a boot line.
 * @param {string} line Chip line.
 * @returns {CrashReset | null} Reset fields, or null when the line is not a reset banner.
 */
function parseReset(line: string): CrashReset | null {
  const rst = RST_LINE.exec(line);
  if (!rst) {
    return null;
  }
  const boot = BOOT_FIELD.exec(line);
  return {
    rst: rst[2] ? `${rst[1]} (${rst[2]})` : rst[1],
    boot: boot ? (boot[2] ? `${boot[1]} (${boot[2]})` : boot[1]) : undefined,
  };
}

/**
 * Why a report closed without `ELF file SHA256:`.
 * @param {CrashSession} session Session being closed.
 * @returns {string} Incomplete reason.
 */
function missingSha(session: CrashSession): string {
  return session.sha === undefined ? "missing ELF SHA256" : "incomplete crash";
}

/**
 * Format an address as `0x` plus eight hex digits.
 * @param {number} address Program counter.
 * @returns {string} Lower-case hex address.
 */
function hexAddr(address: number): string {
  return `0x${address.toString(16).padStart(8, "0")}`;
}

/**
 * One compact function location for the Chat block.
 * @param {AddressFrame} frame Resolved address.
 * @returns {string} `func`, `func (path)`, or `func (path:line)`.
 */
function formatFrame(frame: AddressFrame): string {
  if (frame.path && frame.line !== undefined) {
    return `${frame.func} (${frame.path}:${frame.line})`;
  }
  if (frame.path) {
    return `${frame.func} (${frame.path})`;
  }
  return frame.func;
}

/**
 * Compact crash block for Chat / MCP.
 * @param {CrashReportEvent} report Built payload.
 * @returns {string} Multi-line text without a trailing newline.
 */
function formatCrashText(report: CrashReportEvent): string {
  const prog = report.progName ?? "";
  const lines = [`[ESP-IDF crash] target=${report.target} prog=${prog}`, `Reason: ${report.reason.summary}`];
  const pcLabel = report.pc.frame ? ` ${formatFrame(report.pc.frame)}` : "";
  lines.push(`PC: ${report.pc.hex}${pcLabel}`);
  if (report.frames.length > 0) {
    lines.push("Backtrace:");
    let index = 0;
    for (const trace of report.frames) {
      const [inner, ...outers] = trace;
      if (inner) {
        lines.push(`  #${index} ${formatFrame(inner)}`);
        index += 1;
      }
      for (const outer of outers) {
        lines.push(`  #${index} ${formatFrame(outer)}`);
        index += 1;
      }
    }
  }
  if (report.elfSha256.flashed) {
    lines.push(`ELF SHA256: ${report.elfSha256.flashed} (${report.elfSha256.match ? "match" : "mismatch"})`);
  }
  if (report.reset) {
    const boot = report.reset.boot ? ` boot:${report.reset.boot}` : "";
    lines.push(`Reset: rst:${report.reset.rst}${boot}`);
  }
  if (!report.complete && report.incompleteReason) {
    lines.push(`Incomplete: ${report.incompleteReason}`);
  }
  return lines.join("\n");
}
