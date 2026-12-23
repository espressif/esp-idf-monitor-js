const START = "================= CORE DUMP START =================";
const END = "================= CORE DUMP END =================";
const PROMPT = "Press Enter to print core dump to UART...";
/** CSI sequences the UART may wrap around a printed dump line. */
const ANSI = new RegExp(`${String.fromCharCode(27)}\\[[0-9;]*[A-Za-z]`, "g");
/** A printed dump line: base64, possibly empty, matching idfweb-panic serial capture. */
const BASE64_LINE = /^[A-Za-z0-9+/]*={0,2}$/;

/** What a core-dump line asked the monitor to do. */
export type CoredumpStep =
  | { kind: "prompt" }
  | { kind: "start" }
  | { kind: "body"; progress?: number }
  | { kind: "end"; base64: string; lines: string[] };

/**
 * UART core-dump state machine. The body is kept in memory and returned as base64
 * with the line breaks removed. A line that cannot be base64, such as the boot
 * message after a reset in the middle of the dump, ends the capture unread.
 */
export class CoredumpDetector {
  /** True while the body is being captured. The line buffer must not flush a partial line. */
  active = false;
  private body: string[] = [];
  private announced = 0;

  /**
   * Feed one stripped line.
   * @param {string} line Line without its newline.
   * @returns {CoredumpStep | null} The transition, or null when this line is ordinary output.
   */
  push(line: string): CoredumpStep | null {
    if (line.includes(PROMPT)) {
      return { kind: "prompt" };
    }
    if (line.includes(START)) {
      this.active = true;
      this.body = [];
      this.announced = 0;
      return { kind: "start" };
    }
    if (!this.active) {
      return null;
    }
    if (line.includes(END)) {
      this.active = false;
      const lines = this.body;
      const base64 = lines.join("");
      this.body = [];
      return { kind: "end", base64, lines };
    }
    const text = line.replace(ANSI, "").trim();
    if (!BASE64_LINE.test(text)) {
      this.active = false;
      this.body = [];
      return null;
    }
    this.body.push(text);
    const bytes = this.body.join("").length;
    let progress: number | undefined;
    if (bytes >= this.announced + 1024) {
      this.announced = Math.floor(bytes / 1024) * 1024;
      progress = this.announced;
    }
    return { kind: "body", progress };
  }
}
