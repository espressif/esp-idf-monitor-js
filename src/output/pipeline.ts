/** Where a finished or flushed fragment goes. */
export interface LineSink {
  /**
   * Receive one piece of chip text.
   * @param {string} fragment Text, including its newline when it has one.
   * @param {boolean} newline True when `fragment` ends a log line. False for a partial or interactive fragment.
   * @returns {void}
   */
  push(fragment: string, newline: boolean): void;
  /**
   * Three UTF-8 failures in a row.
   * @returns {void}
   */
  decodeWarning(): void;
}

/**
 * Assemble serial bytes into lines. A partial line is flushed after `flushIntervalMs`
 * unless a core dump is in progress, because espcoredump treats a blank line as the end.
 * A trailing CR is held until LF arrives, so a CRLF split across serial reads stays one line.
 * Backspace, DEL, CSI sequences, and a CR that is already followed by more text are
 * cursor-editing output, so they are shown immediately and are not treated as log lines.
 */
export class LineBuffer {
  private decoder = new TextDecoder("utf-8", { fatal: true });
  private pending = "";
  private failures = 0;
  private timer: ReturnType<typeof setTimeout> | null = null;

  /**
   * @param {LineSink} sink Consumer of complete lines.
   * @param {number} flushIntervalMs Quiet time before a partial line is shown.
   * @param {function(): boolean} coredumpActive When true, the partial-line flush is held back.
   */
  constructor(
    private readonly sink: LineSink,
    private readonly flushIntervalMs: number,
    private readonly coredumpActive: () => boolean,
  ) {}

  /**
   * Append a serial chunk.
   * @param {Uint8Array} bytes Raw bytes.
   * @returns {void}
   */
  push(bytes: Uint8Array): void {
    let text: string;
    try {
      text = this.decoder.decode(bytes, { stream: true });
      this.failures = 0;
    } catch {
      this.failures += 1;
      if (this.failures >= 3) {
        this.sink.decodeWarning();
        this.failures = 0;
      }
      this.decoder = new TextDecoder("utf-8", { fatal: true });
      text = new TextDecoder("utf-8").decode(bytes);
    }
    if (text.length === 0) {
      return;
    }
    this.pending += text;
    this.drain();
    this.emitInteractive();
    this.armTimer();
  }

  /**
   * Drop a pending flush. Called when the monitor stops.
   * @returns {void}
   */
  dispose(): void {
    this.clearTimer();
  }

  /**
   * Emit every complete line, keeping a trailing fragment that has no newline.
   * A trailing CR is kept as well, because the matching LF may arrive in the next read.
   * A CR followed by more text is cursor motion, not a line ending.
   * @returns {void}
   */
  private drain(): void {
    while (this.pending.length > 0) {
      const match = /\r\n|\n/.exec(this.pending);
      if (!match) {
        return;
      }
      const end = match.index + match[0].length;
      const line = this.pending.slice(0, end);
      this.pending = this.pending.slice(end);
      this.sink.push(line, true);
    }
    this.clearTimer();
  }

  /**
   * Show prompt editing and terminal queries without waiting for a newline.
   * A trailing CR is left in place so a split CRLF can still join.
   * @returns {void}
   */
  private emitInteractive(): void {
    if (this.pending.length === 0 || this.coredumpActive() || !this.isInteractive(this.pending)) {
      return;
    }
    const line = this.pending;
    this.pending = "";
    this.clearTimer();
    this.sink.push(line, false);
  }

  /**
   * Whether `text` is cursor editing or a terminal query rather than a log line.
   * @param {string} text Pending chip text.
   * @returns {boolean} True when the text should be shown immediately.
   */
  private isInteractive(text: string): boolean {
    if (text.includes("\b") || text.includes("\x7f") || text.includes("\u001b[")) {
      return true;
    }
    const cr = text.indexOf("\r");
    return cr !== -1 && cr < text.length - 1;
  }

  /**
   * Schedule a flush of the current partial line.
   * @returns {void}
   */
  private armTimer(): void {
    this.clearTimer();
    if (this.pending.length === 0 || this.coredumpActive()) {
      return;
    }
    this.timer = setTimeout(() => {
      this.timer = null;
      if (this.pending.length === 0 || this.coredumpActive()) {
        return;
      }
      const line = this.pending;
      this.pending = "";
      this.sink.push(line, false);
    }, this.flushIntervalMs);
  }

  /**
   * Cancel the partial-line timer.
   * @returns {void}
   */
  private clearTimer(): void {
    if (this.timer !== null) {
      clearTimeout(this.timer);
      this.timer = null;
    }
  }
}
