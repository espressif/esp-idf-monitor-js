const PANIC_START = /Core\s*\d+ register dump:/;
/** A later crash, or the boot line after reset, opens a new dump session. */
const PANIC_SESSION = /Guru Meditation Error|abort\(\) was called|rst:0x/i;
const STACK_LINE = /^[0-9a-f]{8}:((?:\s+0x[0-9a-f]{8})+)\s*$/i;

/**
 * Capture a panic from `Core N register dump:` through the blank line that ends it.
 * A blank line between the registers and `Stack memory:` is kept, because RISC-V
 * dumps print one there. Output is muted once `Stack memory:` is seen. Guru
 * Meditation text is not a trigger. Dual-core firmware prints the faulting core
 * first, then the other core. Only the first dump in a session is captured.
 */
export class PanicDecoder {
  /** True while stack-dump lines should be hidden. */
  suppressing = false;
  /** Stack dump lines held back until unwind decides whether to show them. */
  stackLines: string[] = [];
  private reading = false;
  private captured = false;
  private sawStack = false;
  private pendingBlank = false;
  private lines: string[] = [];

  /**
   * Feed one stripped line.
   * @param {string} line Line without its newline.
   * @returns {"start" | "done" | null} `start` on the register-dump line, `done` when the dump ends.
   */
  push(line: string): "start" | "done" | null {
    if (PANIC_SESSION.test(line)) {
      this.captured = false;
    }
    if (!this.reading) {
      if (this.captured || !PANIC_START.test(line)) {
        return null;
      }
      this.reading = true;
      this.suppressing = false;
      this.sawStack = false;
      this.pendingBlank = false;
      this.stackLines = [];
      this.lines = [line];
      return "start";
    }
    if (this.pendingBlank) {
      this.pendingBlank = false;
      if (line.includes("Stack memory:") || STACK_LINE.test(line.trim())) {
        this.beginStack(line);
        return null;
      }
      this.reading = false;
      this.suppressing = false;
      this.captured = true;
      return "done";
    }
    if (line.length === 0) {
      if (!this.sawStack) {
        this.pendingBlank = true;
        this.lines.push(line);
        return null;
      }
      this.reading = false;
      this.suppressing = false;
      this.captured = true;
      return "done";
    }
    if (line.includes("Stack memory:")) {
      this.beginStack(line);
      return null;
    }
    if (this.sawStack) {
      this.stackLines.push(line);
    }
    this.lines.push(line);
    return null;
  }

  /**
   * Text captured since the register dump, not including the terminating blank line.
   * @returns {string} Joined lines.
   */
  text(): string {
    return this.lines.join("\n");
  }

  /**
   * Start holding stack-dump lines, including the `Stack memory:` header.
   * @param {string} line First stack line.
   * @returns {void}
   */
  private beginStack(line: string): void {
    this.sawStack = true;
    this.suppressing = true;
    this.stackLines.push(line);
    this.lines.push(line);
  }
}
