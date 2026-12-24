# esp-idf-monitor-js

Browser serial console for ESP-IDF. It speaks the same keyboard commands as [esp-idf-monitor](https://github.com/espressif/esp-idf-monitor) and reports gdbstub, core dump, and flash requests as events instead of a WebSocket.

The page grants a [Web Serial](https://developer.mozilla.org/en-US/docs/Web/API/Web_Serial_API) or [WebUSB](https://developer.mozilla.org/en-US/docs/Web/API/WebUSB_API) port.

## Install

```bash
npm install @espressif/esp-idf-monitor-js
```

## Use

```ts
import { IDFMonitor } from "@espressif/esp-idf-monitor-js";

const port = await navigator.serial.requestPort();
const term = new Terminal(); // xterm.js: write() and onData()
term.open(document.getElementById("terminal"));

const monitor = new IDFMonitor({
  port,
  terminal: term,
  baudRate: 115200,
  target: "esp32c3",
  elfFiles: [{ name: "app.elf", data: await file.arrayBuffer() }],
  decodePanic: "backtrace",
});

monitor.on("gdb_stub", async ({ packet }) => {
  console.log("gdb stub", packet);
  // The read loop is released. Hand the port to a debugger, then:
  await monitor.continueStub();
});

monitor.on("coredump", ({ base64, progName }) => {
  console.log("core dump", progName, base64.length);
});

monitor.on("flash", async ({ target, full }) => {
  await monitor.stop();
  // Run esptool-js on the same port, then construct a new monitor.
  console.log(target, full);
});

monitor.on("line", ({ text, printed }) => {
  if (!printed) console.log("hidden", text);
});

await monitor.start();
```

Ctrl+] exits. Ctrl+T opens the menu (reset, bootloader, flash, output, timestamps, log capture, help). Ctrl+C is sent to the chip and does not exit.

`reset()`, `bootloader()`, `flash()`, `appFlash()`, `flashAll()`, `send(text)`, `expect(pattern, timeoutSeconds)`, and `sleep(seconds)` are the command-stream equivalents of the Python tool. `flash()`, `appFlash()`, and `flashAll()` emit the same `flash` event as the menu. `revision` selects the ESP32 bootloader delays: revision 0 uses 1300 ms and 450 ms, revision 100 and later use 100 ms and 50 ms. `saveLog` starts the in-memory capture when `start()` runs.

## What the library does not do

It does not launch `gdb`, `addr2line`, `idf.py`, or `espefuse`. Decoding runs in the page process from the loaded ELF.

Address decoration uses the ELF symbol table, the DWARF line table, and DWARF inline frames, so a program counter prints as a function, source file, and line. An inlined call also prints each caller as `(inlined by)`. C++ names are demangled. A ROM address prints as `func in ROM`. `SHF_COMPRESSED` DWARF sections are inflated with zlib. Unwind reads `.debug_frame`, and `.eh_frame` when `.debug_frame` is missing.

A RISC-V panic dump is unwound from the captured registers and stack when `decodePanic` is `backtrace`. Each loaded application ELF is tried until `MEPC` lands in one of them. The hex stack is shown when unwind cannot run.

A UART core dump is parsed in the page. The report prints a skipped-task marker, interrupt context, panic details, uptime, exception cause, a SHA warning when the dump is from a different firmware, crashed-task registers, the thread list, the memory map, and task backtraces. RISC-V tasks unwind from `.debug_frame` or `.eh_frame`. Xtensa tasks unwind from the windowed base-save area. Each task uses the application ELF whose ranges cover that task's PC. When `start()` runs with no application ELF, the monitor emits `elf-missing`. When the boot SHA line arrives and no ELF is loaded, the monitor prints that the ELF file was not found.

A panic session emits `crash-report` with a compact `text` block. The page subscribes to `crash-report`. The library does not include an MCP server.

Binary logs (`CONFIG_LOG_MODE_BINARY` and `CONFIG_BOOTLOADER_LOG_MODE_BINARY`) are decoded when an ELF is loaded. Format strings are read from that ELF, including its `.noload` section. A bootloader frame uses the ELF whose name ends with `bootloader.elf`. An application frame uses the first ELF.

On `flash`, close the monitor and flash with [esptool-js](https://github.com/espressif/esptool-js) on the same port. Opening the port twice at once will fail.

## Example

[examples/typescript](examples/typescript) is a page that grants a Web Serial or WebUSB port, loads an ELF, and starts a monitor. Build this package, then run `npm install` and `npm run dev` in that directory.

GitHub Actions publishes the built example to the `gh-pages` branch from `main`. In the repository settings, set Pages to deploy from the `gh-pages` branch and the `/ (root)` folder. The site is `https://espressif.github.io/esp-idf-monitor-js/`. The API reference, generated from the source comments, is `https://espressif.github.io/esp-idf-monitor-js/docs/`. A pull request from this repository publishes the same example to `https://espressif.github.io/esp-idf-monitor-js/pr-preview/pr-<number>/` and comments that address on the pull request. The preview is removed when the pull request closes.

## Publish

GitHub Actions in `.github/workflows` builds, lints, tests, and packs on every push and pull request to `main`. Pushing a tag `vX.Y.Z` that matches `package.json` publishes to npm with trusted publishing (`id-token: write`).

## License

Apache-2.0
