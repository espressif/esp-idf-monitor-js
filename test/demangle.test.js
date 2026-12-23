import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { demangle, loadElf } from "../lib/index.js";

const fixtures = join(dirname(fileURLToPath(import.meta.url)), "fixtures");

test("demangles a simple Itanium function", () => {
  assert.equal(demangle("_Z3fooi"), "foo(int)");
});

test("demangles a nested Itanium name", () => {
  assert.equal(demangle("_ZN3foo3barEv"), "foo::bar()");
});

test("leaves non-mangled names unchanged", () => {
  assert.equal(demangle("store"), "store");
  assert.equal(demangle("fault"), "fault");
  assert.equal(demangle("app_main"), "app_main");
  assert.equal(demangle(""), "");
});

test("demangles templates, constructors, destructors, operators, and substitutions", () => {
  assert.equal(demangle("_Z2fnIiEvT_"), "void fn<int>(int)");
  assert.equal(demangle("_ZN3FooC1Ev"), "Foo::Foo()");
  assert.equal(demangle("_ZN3FooD1Ev"), "Foo::~Foo()");
  assert.equal(demangle("_Zplii"), "operator+(int, int)");
  assert.equal(demangle("_ZNK3Foo3barEv"), "Foo::bar() const");
  assert.equal(demangle("_Z1fPKcS0_"), "f(char const*, char const*)");
  assert.equal(demangle("_ZN3FooC1ERKS_"), "Foo::Foo(Foo const&)");
  assert.equal(demangle("_ZNSt6vectorIiSaIiEE4sizeEv"), "std::vector<int, std::allocator<int>>::size()");
  assert.equal(demangle("_ZSt3minIiERKT_S2_S2_"), "int const& std::min<int>(int const&, int const&)");
  assert.equal(
    demangle("_ZNSt7__cxx1112basic_stringIcSt11char_traitsIcESaIcEEC1Ev"),
    "std::__cxx11::basic_string<char, std::char_traits<char>, std::allocator<char>>::basic_string()",
  );
  assert.equal(
    demangle("_ZNSt7__cxx1112basic_stringIcSt11char_traitsIcESaIcEED1Ev"),
    "std::__cxx11::basic_string<char, std::char_traits<char>, std::allocator<char>>::~basic_string()",
  );
});

test("xtensa fixture names stay store and fault", async () => {
  const loaded = await loadElf("xtensa.elf", readFileSync(join(fixtures, "xtensa.elf")));
  assert.ok(loaded.dwarf);
  const locations = loaded.dwarf.locate(0x42000017);
  assert.equal(locations[0].func, "store");
  assert.equal(locations[1].func, "fault");
  assert.equal(loaded.dwarf.functionAt(0x42000017), "fault");
});
