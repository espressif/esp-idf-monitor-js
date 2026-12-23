import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { IDFMonitor, SymbolAddressDecoder, loadElf } from "../lib/index.js";
import { bytes, createFakePort, createTerminal, waitFor } from "./support.js";

const fixtures = join(dirname(fileURLToPath(import.meta.url)), "fixtures");

/**
 * Load a fixture ELF from `test/fixtures`.
 * @param {string} name Fixture file name.
 * @returns {Promise<import("../lib/types.js").LoadedElf>} Parsed image.
 */
async function loadFixture(name) {
  return loadElf(name, readFileSync(join(fixtures, name)));
}

test("lookup returns the inlined store/fault chain for the xtensa fixture", async () => {
  const loaded = await loadFixture("xtensa.elf");
  const trace = new SymbolAddressDecoder([loaded]).lookup(0x42000017);
  assert.equal(trace.length, 2);
  assert.equal(trace[0].func, "store");
  assert.equal(trace[0].path, "/src/panic.c");
  assert.equal(trace[0].line, 6);
  assert.equal(trace[1].func, "fault");
  assert.equal(trace[1].path, "/src/panic.c");
  assert.equal(trace[1].line, 11);
});

test("prints the inlined store/fault chain for a xtensa backtrace address", async () => {
  const elf = readFileSync(join(fixtures, "xtensa.elf"));
  const port = createFakePort();
  const terminal = createTerminal();
  const monitor = new IDFMonitor({
    port,
    terminal,
    noReset: true,
    flushIntervalMs: 5000,
    elfFiles: [{ name: "xtensa.elf", data: elf }],
    decodeAddresses: true,
  });
  const addresses = [];
  monitor.on("address", (event) => addresses.push(event));
  await monitor.start();
  try {
    port.push(bytes("Backtrace: 0x42000017:0x3ffb0000\n"));
    await waitFor(() => addresses.length === 1, "inlined backtrace address");
    assert.equal(addresses[0].address, 0x42000017);
    assert.equal(addresses[0].trace.length, 2);
    assert.equal(addresses[0].trace[0].func, "store");
    assert.equal(addresses[0].trace[1].func, "fault");
    const shown = terminal.text();
    assert.match(shown, /--- 0x42000017: store at \/src\/panic\.c:6/);
    assert.match(shown, /--- \(inlined by\) fault at \/src\/panic\.c:11/);
    assert.equal(shown.includes("0x3ffb0000:"), false);
  } finally {
    await monitor.stop();
  }
});
