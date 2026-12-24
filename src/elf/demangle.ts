/**
 * Itanium C++ ABI demangler for names that start with `_Z`.
 * Covers nested names, templates, constructors, destructors, operators, and substitutions
 * used by typical ESP-IDF firmware. Names that do not start with `_Z` are returned unchanged.
 */

/** Builtin type encodings. */
const BUILTIN: Record<string, string> = {
  v: "void",
  w: "wchar_t",
  b: "bool",
  c: "char",
  a: "signed char",
  h: "unsigned char",
  s: "short",
  t: "unsigned short",
  i: "int",
  j: "unsigned int",
  l: "long",
  m: "unsigned long",
  x: "long long",
  y: "unsigned long long",
  n: "__int128",
  o: "unsigned __int128",
  f: "float",
  d: "double",
  e: "long double",
  g: "__float128",
  z: "...",
  Dd: "__decimal64",
  De: "__decimal128",
  Df: "__decimal32",
  Dh: "__fp16",
  Di: "char32_t",
  Ds: "char16_t",
  Du: "char8_t",
  Da: "auto",
  Dc: "decltype(auto)",
  Dn: "std::nullptr_t",
};

/** Operator encodings and the spelling printed after `operator`. */
const OPERATORS: Record<string, string> = {
  nw: " new",
  na: " new[]",
  dl: " delete",
  da: " delete[]",
  ps: "+",
  ng: "-",
  ad: "&",
  de: "*",
  co: "~",
  pl: "+",
  mi: "-",
  ml: "*",
  dv: "/",
  rm: "%",
  an: "&",
  or: "|",
  eo: "^",
  aS: "=",
  pL: "+=",
  mI: "-=",
  mL: "*=",
  dV: "/=",
  rM: "%=",
  aN: "&=",
  oR: "|=",
  eO: "^=",
  ls: "<<",
  rs: ">>",
  lS: "<<=",
  rS: ">>=",
  eq: "==",
  ne: "!=",
  lt: "<",
  gt: ">",
  le: "<=",
  ge: ">=",
  ss: "<=>",
  nt: "!",
  aa: "&&",
  oo: "||",
  pp: "++",
  mm: "--",
  cm: ",",
  pm: "->*",
  pt: "->",
  cl: "()",
  ix: "[]",
  qu: "?",
};

/** Unary operators in template expressions. */
const UNARY: Record<string, string> = {
  ps: "+",
  ng: "-",
  ad: "&",
  de: "*",
  co: "~",
  nt: "!",
};

/** Binary operators in template expressions. */
const BINARY: Record<string, string> = {
  pl: "+",
  mi: "-",
  ml: "*",
  dv: "/",
  rm: "%",
  an: "&",
  or: "|",
  eo: "^",
  aS: "=",
  pL: "+=",
  mI: "-=",
  mL: "*=",
  dV: "/=",
  rM: "%=",
  aN: "&=",
  oR: "|=",
  eO: "^=",
  ls: "<<",
  rs: ">>",
  lS: "<<=",
  rS: ">>=",
  eq: "==",
  ne: "!=",
  lt: "<",
  gt: ">",
  le: "<=",
  ge: ">=",
  ss: "<=>",
  aa: "&&",
  oo: "||",
  cm: ",",
  pm: "->*",
};

/** Standard substitutions that do not enter the numbered substitution table. */
const STD_SUBS: Record<string, string> = {
  t: "std",
  a: "std::allocator",
  b: "std::basic_string",
  s: "std::string",
  i: "std::istream",
  o: "std::ostream",
  d: "std::iostream",
};

type Type =
  | { kind: "name"; text: string }
  | { kind: "qual"; inner: Type; cv: string }
  | { kind: "ptr"; inner: Type; cv: string }
  | { kind: "ref"; inner: Type; rvalue: boolean }
  | { kind: "array"; inner: Type; dim: string }
  | { kind: "func"; ret: Type; params: Type[]; cv: string; refQual: string }
  | { kind: "memptr"; cls: Type; inner: Type }
  | { kind: "complex"; inner: Type; imag: boolean }
  | { kind: "vendor"; inner: Type; name: string };

type Subst = { tag: "name"; text: string } | { tag: "type"; type: Type };

interface ParsedName {
  text: string;
  templated: boolean;
  cv: string;
  refQual: string;
}

interface Signature {
  ret: Type | undefined;
  params: Type[];
  variadic: boolean;
}

/**
 * Demangle an Itanium C++ ABI symbol.
 * @param {string} name Mangled or plain symbol.
 * @returns {string} Readable C++ name, or `name` when it is not a `_Z` mangling this parser can read.
 */
export function demangle(name: string): string {
  if (!name.startsWith("_Z")) {
    return name;
  }
  const suffixAt = name.search(/[.@]/);
  const mangled = suffixAt === -1 ? name : name.slice(0, suffixAt);
  const suffix = suffixAt === -1 ? "" : name.slice(suffixAt);
  try {
    const decoded = new Parser(mangled).parse();
    return suffix ? `${decoded}${suffix}` : decoded;
  } catch {
    return name;
  }
}

/**
 * Recursive-descent reader for one `_Z` encoding.
 */
class Parser {
  private i = 2;
  private readonly subs: Subst[] = [];
  private readonly templateStack: string[][] = [];
  private functionTemplateParams: string[] = [];
  private lastTemplateArgs: string[] = [];

  /**
   * @param {string} s Mangled name, including the `_Z` prefix.
   */
  constructor(private readonly s: string) {}

  /**
   * Parse the encoding and any trailing discriminator.
   * @returns {string} Demangled name.
   */
  parse(): string {
    const special = this.parseSpecial();
    if (special !== undefined) {
      this.skipDiscriminator();
      this.expectEnd();
      return special;
    }
    const name = this.parseName(false);
    if (this.done() || this.isDiscriminator()) {
      this.skipDiscriminator();
      this.expectEnd();
      return name.text;
    }
    const signature = this.parseBareFunction(name.templated);
    this.skipDiscriminator();
    this.expectEnd();
    return formatFunction(name, signature);
  }

  /**
   * Virtual tables, typeinfo, thunks, and guard variables.
   * @returns {string | undefined} Special name, when the encoding is one.
   */
  private parseSpecial(): string | undefined {
    if (this.eat("TV")) {
      return `vtable for ${printType(this.parseType(), "")}`;
    }
    if (this.eat("TT")) {
      return `VTT for ${printType(this.parseType(), "")}`;
    }
    if (this.eat("TI")) {
      return `typeinfo for ${printType(this.parseType(), "")}`;
    }
    if (this.eat("TS")) {
      return `typeinfo name for ${printType(this.parseType(), "")}`;
    }
    if (this.eat("GV")) {
      return `guard variable for ${this.parseName(false).text}`;
    }
    if (this.eat("TC")) {
      const type = printType(this.parseType(), "");
      this.parseNumber();
      this.expect("_");
      return `construction vtable for ${type}-in-${printType(this.parseType(), "")}`;
    }
    if (this.eat("TF")) {
      return `typeinfo fn for ${printType(this.parseType(), "")}`;
    }
    if (this.eat("TJ")) {
      return `java Class for ${printType(this.parseType(), "")}`;
    }
    if (this.eat("GR")) {
      const target = this.parseName(false).text;
      this.expect("_");
      this.parseSeqId();
      this.expect("_");
      return `reference temporary for ${target}`;
    }
    if (this.eat("GA")) {
      return `hidden alias for ${this.parseEncoding()}`;
    }
    if (this.peek() === "T" && "hvcoC".includes(this.s[this.i + 1] ?? "")) {
      return this.parseThunk();
    }
    return undefined;
  }

  /**
   * Virtual, covariant, and non-virtual thunks.
   * @returns {string} Thunk description.
   */
  private parseThunk(): string {
    this.expect("T");
    const kind = this.take();
    if (kind === "c") {
      this.parseCallOffset();
      this.parseCallOffset();
      return `covariant return thunk to ${this.parseEncoding()}`;
    }
    if (kind === "C") {
      this.parseType();
      this.parseNumber();
      this.expect("_");
      this.parseType();
      return "construction vtable thunk";
    }
    this.parseCallOffset();
    const target = this.parseEncoding();
    return kind === "v" ? `virtual thunk to ${target}` : `non-virtual thunk to ${target}`;
  }

  /**
   * Nested encoding used by thunks, without requiring the outer end of the string.
   * @returns {string} Demangled encoding.
   */
  private parseEncoding(): string {
    const special = this.parseSpecial();
    if (special !== undefined) {
      return special;
    }
    const name = this.parseName(false);
    if (this.done() || this.peek() === "E" || this.isDiscriminator()) {
      return name.text;
    }
    return formatFunction(name, this.parseBareFunction(name.templated));
  }

  /**
   * `<name>` production.
   * @param {boolean} asType True when the name is a class, enum, or other type.
   * @returns {ParsedName} Printed name and member-function qualifiers.
   */
  private parseName(asType: boolean): ParsedName {
    if (this.peek() === "N") {
      return this.parseNested(asType);
    }
    if (this.peek() === "Z") {
      return this.parseLocal();
    }
    if (this.peek() === "S" && this.s[this.i + 1] !== "t") {
      return this.parseSubstitutedName(asType);
    }
    let prefix = "";
    if (this.eat("St")) {
      prefix = "std::";
    }
    const unqual = this.parseUnqualified();
    let text = prefix + unqual;
    let templated = false;
    if (this.peek() === "I") {
      this.addName(text);
      const args = this.parseTemplateArgs();
      if (!asType) {
        this.functionTemplateParams = this.lastTemplateArgs;
      }
      text += args;
      templated = true;
      if (asType) {
        this.addName(text);
      }
    } else if (asType) {
      this.addName(text);
    }
    return { text, templated, cv: "", refQual: "" };
  }

  /**
   * Name that begins with a numbered or standard substitution.
   * @param {boolean} asType True when the name is a type.
   * @returns {ParsedName} Printed name.
   */
  private parseSubstitutedName(asType: boolean): ParsedName {
    const subst = this.parseSubstitution();
    let text = substName(subst);
    let templated = false;
    if (this.peek() === "I") {
      this.addName(text);
      const args = this.parseTemplateArgs();
      if (!asType) {
        this.functionTemplateParams = this.lastTemplateArgs;
      }
      text += args;
      templated = true;
      if (asType) {
        this.addName(text);
      }
    }
    return { text, templated, cv: "", refQual: "" };
  }

  /**
   * Nested `N ... E` name, including member-function CV and ref qualifiers.
   * @param {boolean} asType True when the nested name is a type.
   * @returns {ParsedName} Qualified name.
   */
  private parseNested(asType: boolean): ParsedName {
    this.expect("N");
    const cv = this.parseCvQuals();
    let refQual = "";
    if (this.eat("R")) {
      refQual = " &";
    } else if (this.eat("O")) {
      refQual = " &&";
    }
    const parts: string[] = [];
    let templated = false;
    while (this.peek() !== "E") {
      if (this.done()) {
        throw new Error("unterminated nested name");
      }
      if (this.peek() === "M") {
        this.i += 1;
        continue;
      }
      if (this.peek() === "I") {
        if (parts.length === 0) {
          throw new Error("template args without a prefix");
        }
        this.addName(parts.join("::"));
        const args = this.parseTemplateArgs();
        parts[parts.length - 1] += args;
        if (!asType) {
          this.functionTemplateParams = this.lastTemplateArgs;
        }
        templated = true;
        if (this.peek() !== "E") {
          this.addName(parts.join("::"));
        }
        continue;
      }
      const component = this.parseNestedComponent(parts);
      parts.push(component.text);
      templated = false;
      if (component.functionLike) {
        continue;
      }
      if (this.peek() !== "E" && this.peek() !== "I") {
        const prefix = parts.join("::");
        if (prefix !== "std") {
          this.addName(prefix);
        }
      }
    }
    this.expect("E");
    if (parts.length === 0) {
      throw new Error("empty nested name");
    }
    const text = parts.join("::");
    if (asType) {
      this.addName(text);
    }
    return { text, templated, cv, refQual };
  }

  /**
   * One nested-name component: prefix, substitution, constructor, destructor, or operator.
   * @param {string[]} parts Components already parsed, used to spell constructors.
   * @returns {{ text: string, functionLike: boolean }} Printed component.
   */
  private parseNestedComponent(parts: string[]): { text: string; functionLike: boolean } {
    if (this.eat("St")) {
      return { text: "std", functionLike: false };
    }
    if (this.peek() === "S") {
      const subst = this.parseSubstitution();
      return { text: substName(subst), functionLike: false };
    }
    if (this.peek() === "T") {
      return { text: this.parseTemplateParam(), functionLike: false };
    }
    if (this.peek() === "D" && (this.s[this.i + 1] === "t" || this.s[this.i + 1] === "T")) {
      return { text: this.parseDecltype(), functionLike: false };
    }
    const ctorDtor = this.parseCtorDtor(parts);
    if (ctorDtor !== undefined) {
      return { text: ctorDtor + this.parseAbiTags(), functionLike: true };
    }
    const op = this.parseOperator();
    if (op !== undefined) {
      return { text: op + this.parseAbiTags(), functionLike: true };
    }
    return { text: this.parseUnqualified(), functionLike: false };
  }

  /**
   * Local `Z encoding E entity` name.
   * @returns {ParsedName} `func()::local` spelling.
   */
  private parseLocal(): ParsedName {
    this.expect("Z");
    const encoding = this.parseEncoding();
    this.expect("E");
    if (this.eat("s")) {
      this.skipDiscriminator();
      return { text: `${encoding}::string literal`, templated: false, cv: "", refQual: "" };
    }
    const entity = this.parseName(false);
    this.skipDiscriminator();
    return {
      text: `${encoding}::${entity.text}`,
      templated: entity.templated,
      cv: entity.cv,
      refQual: entity.refQual,
    };
  }

  /**
   * Source name, unnamed type, or lambda. Operators and constructors are handled by the caller.
   * @returns {string} Unqualified name.
   */
  private parseUnqualified(): string {
    if (this.eat("Ut")) {
      const index = this.parseOptionalIndex();
      this.expect("_");
      return `'unnamed${index}'${this.parseAbiTags()}`;
    }
    if (this.eat("Ul")) {
      const params = this.parseBareFunction(false);
      this.expect("E");
      const index = this.parseOptionalIndex();
      this.expect("_");
      return `'lambda'${formatParams(params)}${index}${this.parseAbiTags()}`;
    }
    if (this.eat("DC")) {
      const names: string[] = [];
      while (this.peek() !== "E") {
        names.push(this.parseSourceName());
      }
      this.expect("E");
      return names.join(", ");
    }
    const op = this.parseOperator();
    if (op !== undefined) {
      return op + this.parseAbiTags();
    }
    const source = this.parseSourceName();
    return source + this.parseAbiTags();
  }

  /**
   * `C1`/`C2`/`D0`/`D1`/`D2` and inheriting constructors.
   * @param {string[]} parts Nested-name prefix, whose last component names the class.
   * @returns {string | undefined} Constructor or destructor spelling.
   */
  private parseCtorDtor(parts: string[]): string | undefined {
    const two = this.s.slice(this.i, this.i + 2);
    if (two === "CI") {
      this.i += 2;
      this.parseType();
      if (!/^C[1-5]$/.test(this.s.slice(this.i, this.i + 2))) {
        throw new Error("inheriting constructor");
      }
      this.i += 2;
      return ctorName(parts, false);
    }
    if (/^C[1-5]$/.test(two)) {
      this.i += 2;
      return ctorName(parts, false);
    }
    if (/^D[0-5]$/.test(two)) {
      this.i += 2;
      return ctorName(parts, true);
    }
    return undefined;
  }

  /**
   * Operator encoding, including conversion and literal operators.
   * @returns {string | undefined} `operator...` spelling.
   */
  private parseOperator(): string | undefined {
    if (this.eat("cv")) {
      return `operator ${printType(this.parseType(), "")}`;
    }
    if (this.eat("li")) {
      return `operator"" ${this.parseSourceName()}`;
    }
    if (this.peek() === "v" && /[0-9]/.test(this.s[this.i + 1] ?? "")) {
      this.i += 2;
      return `operator ${this.parseSourceName()}`;
    }
    const two = this.s.slice(this.i, this.i + 2);
    const op = OPERATORS[two];
    if (op === undefined) {
      return undefined;
    }
    this.i += 2;
    return `operator${op}`;
  }

  /**
   * `<source-name>`: length followed by identifier characters.
   * @returns {string} Identifier.
   */
  private parseSourceName(): string {
    const length = this.parseLength();
    if (length <= 0 || this.i + length > this.s.length) {
      throw new Error("bad source name");
    }
    const ident = this.s.slice(this.i, this.i + length);
    this.i += length;
    return ident;
  }

  /**
   * Optional `B <source-name>` ABI tags.
   * @returns {string} `[abi:tag]` suffixes.
   */
  private parseAbiTags(): string {
    let tags = "";
    while (this.peek() === "B") {
      this.i += 1;
      tags += `[abi:${this.parseSourceName()}]`;
    }
    return tags;
  }

  /**
   * `<template-args>` including the surrounding `I` and `E`.
   * @returns {string} Printed `<...>`.
   */
  private parseTemplateArgs(): string {
    this.expect("I");
    const args: string[] = [];
    this.templateStack.push(args);
    while (this.peek() !== "E") {
      if (this.done()) {
        throw new Error("unterminated template args");
      }
      args.push(this.parseTemplateArg());
    }
    this.expect("E");
    this.lastTemplateArgs = args.slice();
    this.templateStack.pop();
    return formatTemplateArgs(args);
  }

  /**
   * One template argument: type, expression, primary, or pack.
   * @returns {string} Printed argument.
   */
  private parseTemplateArg(): string {
    if (this.eat("X")) {
      const expr = this.parseExpression();
      this.expect("E");
      return expr;
    }
    if (this.eat("J")) {
      const pack: string[] = [];
      while (this.peek() !== "E") {
        pack.push(this.parseTemplateArg());
      }
      this.expect("E");
      return pack.join(", ");
    }
    if (this.peek() === "L") {
      return this.parseExprPrimary();
    }
    return printType(this.parseType(), "");
  }

  /**
   * `<type>` production.
   * @returns {Type} Parsed type.
   */
  private parseType(): Type {
    const cv = this.parseCvQuals();
    let type = this.parseUnqualifiedType();
    if (cv) {
      type = { kind: "qual", inner: type, cv };
      this.addType(type);
    }
    return type;
  }

  /**
   * Type without leading CV-qualifiers.
   * @returns {Type} Parsed type.
   */
  private parseUnqualifiedType(): Type {
    const builtin = this.parseBuiltin();
    if (builtin !== undefined) {
      return { kind: "name", text: builtin };
    }
    if (this.peek() === "S" && this.s[this.i + 1] !== "t") {
      const subst = this.parseSubstitution();
      let type = substType(subst);
      if (this.peek() === "I") {
        this.addName(printType(type, ""));
        const args = this.parseTemplateArgs();
        type = { kind: "name", text: `${printType(type, "")}${args}` };
        this.addType(type);
      }
      return type;
    }
    if (this.peek() === "T") {
      const type: Type = { kind: "name", text: this.parseTemplateParam() };
      this.addType(type);
      return type;
    }
    if (this.peek() === "D" && (this.s[this.i + 1] === "t" || this.s[this.i + 1] === "T")) {
      const type: Type = { kind: "name", text: this.parseDecltype() };
      this.addType(type);
      return type;
    }
    if (this.eat("P")) {
      const type: Type = { kind: "ptr", inner: this.parseType(), cv: "" };
      this.addType(type);
      return type;
    }
    if (this.eat("R")) {
      const type: Type = { kind: "ref", inner: this.parseType(), rvalue: false };
      this.addType(type);
      return type;
    }
    if (this.eat("O")) {
      const type: Type = { kind: "ref", inner: this.parseType(), rvalue: true };
      this.addType(type);
      return type;
    }
    if (this.eat("C")) {
      const type: Type = { kind: "complex", inner: this.parseType(), imag: false };
      this.addType(type);
      return type;
    }
    if (this.eat("G")) {
      const type: Type = { kind: "complex", inner: this.parseType(), imag: true };
      this.addType(type);
      return type;
    }
    if (this.peek() === "U") {
      this.i += 1;
      let vendor = this.parseSourceName();
      if (this.peek() === "I") {
        vendor += this.parseTemplateArgs();
      }
      const type: Type = { kind: "vendor", inner: this.parseType(), name: vendor };
      this.addType(type);
      return type;
    }
    if (this.peek() === "F") {
      return this.parseFunctionType();
    }
    if (this.peek() === "A") {
      return this.parseArrayType();
    }
    if (this.eat("M")) {
      const type: Type = { kind: "memptr", cls: this.parseType(), inner: this.parseType() };
      this.addType(type);
      return type;
    }
    if (this.eat("Dp")) {
      const inner = this.parseType();
      const type: Type = { kind: "name", text: `${printType(inner, "")}...` };
      this.addType(type);
      return type;
    }
    if (this.eat("Dv")) {
      const dim =
        this.peek() === "_" ? "" : /[0-9]/.test(this.peek()) ? String(this.parseLength()) : this.parseExpression();
      this.expect("_");
      const inner = this.parseType();
      const type: Type = { kind: "name", text: `${printType(inner, "")} __vector(${dim})` };
      this.addType(type);
      return type;
    }
    const name = this.parseName(true);
    return { kind: "name", text: name.text };
  }

  /**
   * Function type `F [Y] bare-function-type [ref] E`.
   * @returns {Type} Function type.
   */
  private parseFunctionType(): Type {
    this.expect("F");
    if (this.peek() === "Y") {
      this.i += 1;
    }
    const signature = this.parseBareFunction(true);
    let refQual = "";
    if (this.eat("R")) {
      refQual = " &";
    } else if (this.eat("O")) {
      refQual = " &&";
    }
    this.parseExceptionSpec();
    this.expect("E");
    const type: Type = {
      kind: "func",
      ret: signature.ret ?? { kind: "name", text: "void" },
      params: signature.variadic ? [...signature.params, { kind: "name", text: "..." }] : signature.params,
      cv: "",
      refQual,
    };
    this.addType(type);
    return type;
  }

  /**
   * Array type `A dimension _ type`.
   * @returns {Type} Array type.
   */
  private parseArrayType(): Type {
    this.expect("A");
    let dim = "";
    if (this.peek() !== "_") {
      dim = /[0-9]/.test(this.peek()) ? String(this.parseLength()) : this.parseExpression();
    }
    this.expect("_");
    const type: Type = { kind: "array", inner: this.parseType(), dim };
    this.addType(type);
    return type;
  }

  /**
   * Bare function type: optional return type, then parameters.
   * @param {boolean} encodeReturn True when the first type is the return type.
   * @returns {Signature} Signature.
   */
  private parseBareFunction(encodeReturn: boolean): Signature {
    let ret: Type | undefined;
    if (encodeReturn) {
      ret = this.parseType();
    }
    const params: Type[] = [];
    while (this.canParseType()) {
      if (this.peek() === "v" && params.length === 0 && this.voidParamListFollows()) {
        this.i += 1;
        break;
      }
      params.push(this.parseType());
    }
    let variadic = false;
    if (params.length > 0 && printType(params[params.length - 1], "") === "...") {
      variadic = true;
      params.pop();
    }
    return { ret, params, variadic };
  }

  /**
   * True when a type production can start at the cursor.
   * @returns {boolean} True when `parseType` may be called.
   */
  private canParseType(): boolean {
    if (this.done() || this.peek() === "E" || this.isDiscriminator()) {
      return false;
    }
    if (this.peek() === "D" && "oOw".includes(this.s[this.i + 1] ?? "")) {
      return false;
    }
    return true;
  }

  /**
   * True when a lone `v` is an empty parameter list rather than a `void` parameter of a longer list.
   * A following `v` is `void, void` only in unusual encodings; Itanium uses a single `v` for no parameters.
   * @returns {boolean} True when the `v` should be consumed as an empty list.
   */
  private voidParamListFollows(): boolean {
    const next = this.s[this.i + 1] ?? "";
    return next === "" || next === "E" || next === "." || next === "_" || next === "R" || next === "O" || next === "D";
  }

  /**
   * Builtin type encoding, including `D` compounds.
   * @returns {string | undefined} Printed builtin.
   */
  private parseBuiltin(): string | undefined {
    const two = this.s.slice(this.i, this.i + 2);
    if (two.startsWith("D") && BUILTIN[two] !== undefined) {
      this.i += 2;
      return BUILTIN[two];
    }
    const one = this.peek();
    if (one !== "D" && BUILTIN[one] !== undefined) {
      this.i += 1;
      return BUILTIN[one];
    }
    if (this.eat("u")) {
      return this.parseSourceName();
    }
    return undefined;
  }

  /**
   * Substitution: standard `St`/`Sa`/... or `S_`, `S0_`, ...
   * @returns {Subst} Substitution table entry.
   */
  private parseSubstitution(): Subst {
    this.expect("S");
    const std = STD_SUBS[this.peek()];
    if (std !== undefined) {
      this.i += 1;
      return { tag: "name", text: std };
    }
    const index = this.peek() === "_" ? 0 : this.parseSeqId() + 1;
    this.expect("_");
    const subst = this.subs[index];
    if (subst === undefined) {
      throw new Error("bad substitution");
    }
    return subst;
  }

  /**
   * `T_`, `T0_`, ... template parameter.
   * @returns {string} Substituted argument, or `Tn` when the argument is unknown.
   */
  private parseTemplateParam(): string {
    this.expect("T");
    const index = this.peek() === "_" ? 0 : this.parseSeqId() + 1;
    this.expect("_");
    const fromFunction = this.functionTemplateParams[index];
    const fromStack = this.templateStack[this.templateStack.length - 1]?.[index];
    return fromFunction ?? fromStack ?? `T${index === 0 ? "" : String(index)}`;
  }

  /**
   * `Dt`/`DT` decltype.
   * @returns {string} `decltype(...)`.
   */
  private parseDecltype(): string {
    if (!this.eat("Dt") && !this.eat("DT")) {
      throw new Error("decltype");
    }
    const expr = this.parseExpression();
    this.expect("E");
    return `decltype(${expr})`;
  }

  /**
   * Template or `noexcept` expression.
   * @returns {string} Printed expression.
   */
  private parseExpression(): string {
    if (this.peek() === "L") {
      return this.parseExprPrimary();
    }
    if (this.peek() === "T") {
      return this.parseTemplateParam();
    }
    if (this.eat("fp")) {
      const index = this.peek() === "_" ? 0 : this.parseSeqId() + 1;
      this.expect("_");
      return `{parm#${index + 1}}`;
    }
    if (this.eat("cv")) {
      const type = printType(this.parseType(), "");
      if (this.eat("_")) {
        const args: string[] = [];
        while (this.peek() !== "E") {
          args.push(this.parseExpression());
        }
        this.expect("E");
        return `${type}(${args.join(", ")})`;
      }
      return `${type}(${this.parseExpression()})`;
    }
    if (this.eat("gs")) {
      // global scope marker before nw/dl
    }
    const two = this.s.slice(this.i, this.i + 2);
    if (UNARY[two] !== undefined) {
      this.i += 2;
      return `${UNARY[two]}${this.parseExpression()}`;
    }
    if (this.eat("ix")) {
      return `${this.parseExpression()}[${this.parseExpression()}]`;
    }
    if (BINARY[two] !== undefined) {
      this.i += 2;
      return `(${this.parseExpression()} ${BINARY[two]} ${this.parseExpression()})`;
    }
    if (this.eat("qu")) {
      return `(${this.parseExpression()} ? ${this.parseExpression()} : ${this.parseExpression()})`;
    }
    if (this.eat("cl")) {
      const callee = this.parseExpression();
      const args: string[] = [];
      while (this.peek() !== "E") {
        args.push(this.parseExpression());
      }
      this.expect("E");
      return `${callee}(${args.join(", ")})`;
    }
    if (this.eat("st")) {
      return `sizeof(${printType(this.parseType(), "")})`;
    }
    if (this.eat("at")) {
      return `alignof(${printType(this.parseType(), "")})`;
    }
    if (this.eat("sZ")) {
      return `sizeof...(${this.peek() === "T" ? this.parseTemplateParam() : this.parseExpression()})`;
    }
    if (this.eat("sp")) {
      return `${this.parseExpression()}...`;
    }
    if (this.eat("pp_")) {
      return `${this.parseExpression()}++`;
    }
    if (this.eat("mm_")) {
      return `${this.parseExpression()}--`;
    }
    if (this.eat("dc") || this.eat("sc") || this.eat("cc") || this.eat("rc")) {
      return `(${printType(this.parseType(), "")})(${this.parseExpression()})`;
    }
    return this.parseName(false).text;
  }

  /**
   * `<expr-primary>` literal or external name.
   * @returns {string} Printed primary.
   */
  private parseExprPrimary(): string {
    this.expect("L");
    if (this.peek() === "_") {
      const start = this.i;
      const nested = demangle(this.s.slice(start));
      const end = this.s.indexOf("E", start);
      if (end === -1) {
        throw new Error("external name");
      }
      this.i = end + 1;
      return nested;
    }
    const type = this.parseType();
    const printedType = printType(type, "");
    if (printedType === "bool") {
      const value = this.parseNumber();
      this.expect("E");
      return value === 0 ? "false" : "true";
    }
    if (this.peek() === "E") {
      this.i += 1;
      return printedType;
    }
    const negative = this.eat("n");
    let digits = "";
    while (/[0-9]/.test(this.peek())) {
      digits += this.take();
    }
    this.expect("E");
    if (digits === "") {
      return printedType;
    }
    return `${negative ? "-" : ""}${digits}`;
  }

  /**
   * CV-qualifiers `r`, `V`, `K` in any order.
   * @returns {string} Printed qualifiers with a leading space, or empty.
   */
  private parseCvQuals(): string {
    let cnst = false;
    let vol = false;
    let rest = false;
    while (this.peek() === "K" || this.peek() === "V" || this.peek() === "r") {
      const q = this.take();
      if (q === "K") {
        cnst = true;
      } else if (q === "V") {
        vol = true;
      } else {
        rest = true;
      }
    }
    return `${rest ? " restrict" : ""}${vol ? " volatile" : ""}${cnst ? " const" : ""}`;
  }

  /**
   * Optional noexcept or throw specifier inside a function type.
   * @returns {void}
   */
  private parseExceptionSpec(): void {
    if (this.eat("Do")) {
      return;
    }
    if (this.eat("DO")) {
      this.parseExpression();
      this.expect("E");
      return;
    }
    if (this.eat("Dw")) {
      while (this.peek() !== "E") {
        this.parseType();
      }
      this.expect("E");
    }
  }

  /**
   * Call offset of a thunk.
   * @returns {void}
   */
  private parseCallOffset(): void {
    if (this.eat("h")) {
      this.parseNumber();
      this.expect("_");
      return;
    }
    if (this.eat("v")) {
      this.parseNumber();
      this.expect("_");
      this.parseNumber();
      this.expect("_");
      return;
    }
    throw new Error("call offset");
  }

  /**
   * Optional unnamed-type or lambda index.
   * @returns {string} Decimal index, or empty for the first.
   */
  private parseOptionalIndex(): string {
    if (!/[0-9]/.test(this.peek())) {
      return "";
    }
    return String(this.parseSeqId() + 1);
  }

  /**
   * Discriminator `_0`, `_12`, or `__12_`.
   * @returns {void}
   */
  private skipDiscriminator(): void {
    if (!this.isDiscriminator()) {
      return;
    }
    if (this.s.startsWith("__", this.i)) {
      this.i += 2;
      this.parseNumber();
      this.expect("_");
      return;
    }
    this.expect("_");
    while (/[0-9]/.test(this.peek())) {
      this.i += 1;
    }
  }

  /**
   * True when the next bytes are a discriminator.
   * @returns {boolean} True for `_` followed by a digit, or `__`.
   */
  private isDiscriminator(): boolean {
    if (this.peek() !== "_") {
      return false;
    }
    const next = this.s[this.i + 1];
    return next === "_" || /[0-9]/.test(next ?? "");
  }

  /**
   * Base-36 sequence id used by substitutions and template parameters.
   * @returns {number} Zero-based id encoded as `0` for the second entry.
   */
  private parseSeqId(): number {
    let value = 0;
    let any = false;
    while (/[0-9A-Z]/.test(this.peek())) {
      any = true;
      const ch = this.take();
      const digit = ch >= "A" ? ch.charCodeAt(0) - 55 : ch.charCodeAt(0) - 48;
      value = value * 36 + digit;
    }
    if (!any) {
      throw new Error("seq-id");
    }
    return value;
  }

  /**
   * Decimal length or array dimension, including zero.
   * @returns {number} Length.
   */
  private parseLength(): number {
    if (!/[0-9]/.test(this.peek())) {
      throw new Error("number");
    }
    let value = 0;
    while (/[0-9]/.test(this.peek())) {
      value = value * 10 + (this.take().charCodeAt(0) - 48);
    }
    return value;
  }

  /**
   * Possibly negative decimal number.
   * @returns {number} Value.
   */
  private parseNumber(): number {
    const negative = this.eat("n");
    const value = this.parseLength();
    return negative ? -value : value;
  }

  /**
   * Record a name substitution candidate.
   * @param {string} text Printed name.
   * @returns {void}
   */
  private addName(text: string): void {
    if (this.subs.some((subst) => substName(subst) === text)) {
      return;
    }
    this.subs.push({ tag: "name", text });
  }

  /**
   * Record a type substitution candidate.
   * @param {Type} type Type node.
   * @returns {void}
   */
  private addType(type: Type): void {
    const text = printType(type, "");
    if (this.subs.some((subst) => substName(subst) === text)) {
      return;
    }
    this.subs.push({ tag: "type", type });
  }

  /**
   * @returns {boolean} True at the end of the mangled string.
   */
  private done(): boolean {
    return this.i >= this.s.length;
  }

  /**
   * @returns {string} Next character, or empty at the end.
   */
  private peek(): string {
    return this.s[this.i] ?? "";
  }

  /**
   * Consume one character.
   * @returns {string} Consumed character.
   */
  private take(): string {
    const ch = this.peek();
    if (ch === "") {
      throw new Error("eof");
    }
    this.i += 1;
    return ch;
  }

  /**
   * Consume `token` or throw.
   * @param {string} token Expected text.
   * @returns {void}
   */
  private expect(token: string): void {
    if (!this.s.startsWith(token, this.i)) {
      throw new Error(`expected ${token}`);
    }
    this.i += token.length;
  }

  /**
   * Consume `token` when present.
   * @param {string} token Optional text.
   * @returns {boolean} True when consumed.
   */
  private eat(token: string): boolean {
    if (!this.s.startsWith(token, this.i)) {
      return false;
    }
    this.i += token.length;
    return true;
  }

  /**
   * Require that the whole mangled string was consumed.
   * @returns {void}
   */
  private expectEnd(): void {
    if (!this.done()) {
      throw new Error("trailing");
    }
  }
}

/**
 * Constructor or destructor spelling from the nested prefix.
 * @param {string[]} parts Nested-name components parsed so far.
 * @param {boolean} dtor True for a destructor.
 * @returns {string} `Foo` or `~Foo`.
 */
function ctorName(parts: string[], dtor: boolean): string {
  const last = (parts[parts.length - 1] ?? "").split("<")[0] ?? "";
  const owner = last.includes("::") ? last.split("::").pop() ?? last : last;
  return dtor ? `~${owner}` : owner;
}

/**
 * Print a function name and signature.
 * @param {ParsedName} name Function name.
 * @param {Signature} signature Bare function type.
 * @returns {string} `ret name(params) cv`.
 */
function formatFunction(name: ParsedName, signature: Signature): string {
  const printed = `${name.text}${formatParams(signature)}${name.cv}${name.refQual}`;
  if (signature.ret === undefined) {
    return printed;
  }
  return printType(signature.ret, printed);
}

/**
 * Print a parameter list.
 * @param {Signature} signature Parameter types and variadic flag.
 * @returns {string} `(...)`.
 */
function formatParams(signature: Signature): string {
  const printed = signature.params.map((param) => printType(param, ""));
  if (signature.variadic) {
    printed.push("...");
  }
  return `(${printed.join(", ")})`;
}

/**
 * Print template arguments.
 * @param {string[]} args Printed arguments.
 * @returns {string} `<...>`.
 */
function formatTemplateArgs(args: string[]): string {
  return `<${args.join(", ")}>`;
}

/**
 * Print a type, wrapping `declarator` for pointers, references, arrays, and functions.
 * @param {Type} type Type node.
 * @param {string} declarator Inner declarator, empty for a type-id.
 * @returns {string} C++ spelling.
 */
function printType(type: Type, declarator: string): string {
  switch (type.kind) {
    case "name":
      return declarator ? `${type.text} ${declarator}` : type.text;
    case "qual": {
      if (/^[*&]/.test(declarator) || declarator.includes("::*")) {
        return `${printType(type.inner, "")}${type.cv}${declarator}`;
      }
      return `${printType(type.inner, declarator)}${type.cv}`;
    }
    case "ptr": {
      const wrap = needsParen(type.inner) && declarator !== "";
      const star = joinDecl(`*${type.cv}`, wrap ? `(${declarator})` : declarator);
      return printType(type.inner, star);
    }
    case "ref": {
      const wrap = needsParen(type.inner) && declarator !== "";
      const ref = joinDecl(type.rvalue ? "&&" : "&", wrap ? `(${declarator})` : declarator);
      return printType(type.inner, ref);
    }
    case "array": {
      const wrap = declarator.startsWith("*") || declarator.startsWith("&");
      const array = `${wrap ? `(${declarator})` : declarator}[${type.dim}]`;
      return printType(type.inner, array);
    }
    case "func": {
      const wrap = declarator !== "";
      const params = `(${type.params.map((param) => printType(param, "")).join(", ")})`;
      const fn = `${wrap ? `(${declarator})` : ""}${params}${type.cv}${type.refQual}`;
      return printType(type.ret, fn);
    }
    case "memptr": {
      const wrap = needsParen(type.inner);
      const ptr = `${printType(type.cls, "")}::*${wrap ? `(${declarator})` : declarator}`;
      return printType(type.inner, ptr);
    }
    case "complex": {
      const text = `${printType(type.inner, "")} ${type.imag ? "_Imaginary" : "_Complex"}`;
      return declarator ? `${text} ${declarator}` : text;
    }
    case "vendor": {
      const text = `${type.name} ${printType(type.inner, "")}`;
      return declarator ? `${text} ${declarator}` : text;
    }
  }
}

/**
 * Join a pointer or reference prefix with a declarator, inserting a space before a function name.
 * @param {string} prefix `*`, `&`, or `&&`.
 * @param {string} declarator Inner declarator.
 * @returns {string} Combined declarator.
 */
function joinDecl(prefix: string, declarator: string): string {
  if (declarator !== "" && /^[A-Za-z_~']/.test(declarator)) {
    return `${prefix} ${declarator}`;
  }
  return `${prefix}${declarator}`;
}

/**
 * True when a pointer or reference declarator needs parentheses around this type.
 * @param {Type} type Pointee or referee.
 * @returns {boolean} True for arrays and functions.
 */
function needsParen(type: Type): boolean {
  if (type.kind === "array" || type.kind === "func") {
    return true;
  }
  if (type.kind === "qual") {
    return needsParen(type.inner);
  }
  return false;
}

/**
 * Printed form of a substitution used as a name.
 * @param {Subst} subst Table entry.
 * @returns {string} Name text.
 */
function substName(subst: Subst): string {
  return subst.tag === "name" ? subst.text : printType(subst.type, "");
}

/**
 * Type form of a substitution.
 * @param {Subst} subst Table entry.
 * @returns {Type} Type node.
 */
function substType(subst: Subst): Type {
  return subst.tag === "type" ? subst.type : { kind: "name", text: subst.text };
}
