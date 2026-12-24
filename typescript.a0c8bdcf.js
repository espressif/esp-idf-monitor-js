/**
 * Tiny typed pub/sub. Deliberately not Node's `events`, so the browser bundle needs no polyfill.
 */ class $c1309904089df315$export$5a07c6a245aa8bb4 {
    constructor(){
        this.handlers = new Map();
    }
    /**
     * Subscribe to one event.
     * @param {keyof Events} event Event id.
     * @param {Function} handler Called with the payload.
     * @returns {void}
     */ on(event, handler) {
        var _a;
        const set = (_a = this.handlers.get(event)) !== null && _a !== void 0 ? _a : new Set();
        set.add(handler);
        this.handlers.set(event, set);
    }
    /**
     * Remove a subscription. The handler must be the same function that was passed to {@link on}.
     * @param {keyof Events} event Event id.
     * @param {Function} handler Handler to remove.
     * @returns {void}
     */ off(event, handler) {
        var _a;
        (_a = this.handlers.get(event)) === null || _a === void 0 || _a.delete(handler);
    }
    /**
     * Subscribe to the next occurrence only.
     * @param {keyof Events} event Event id.
     * @param {Function} handler Called once with the payload.
     * @returns {void}
     */ once(event, handler) {
        const wrapped = (payload)=>{
            this.off(event, wrapped);
            handler(payload);
        };
        this.on(event, wrapped);
    }
    /**
     * Call every subscriber. Exceptions from one handler do not stop the others.
     * @param {keyof Events} event Event id.
     * @param {Events[K]} payload Event payload.
     * @returns {void}
     */ emit(event, payload) {
        const set = this.handlers.get(event);
        if (!set) return;
        for (const handler of [
            ...set
        ])handler(payload);
    }
}


/**
 * Itanium C++ ABI demangler for names that start with `_Z`.
 * Covers nested names, templates, constructors, destructors, operators, and substitutions
 * used by typical ESP-IDF firmware. Names that do not start with `_Z` are returned unchanged.
 */ /** Builtin type encodings. */ const $403d84ef0dd9b04b$var$BUILTIN = {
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
    Dn: "std::nullptr_t"
};
/** Operator encodings and the spelling printed after `operator`. */ const $403d84ef0dd9b04b$var$OPERATORS = {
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
    qu: "?"
};
/** Unary operators in template expressions. */ const $403d84ef0dd9b04b$var$UNARY = {
    ps: "+",
    ng: "-",
    ad: "&",
    de: "*",
    co: "~",
    nt: "!"
};
/** Binary operators in template expressions. */ const $403d84ef0dd9b04b$var$BINARY = {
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
    pm: "->*"
};
/** Standard substitutions that do not enter the numbered substitution table. */ const $403d84ef0dd9b04b$var$STD_SUBS = {
    t: "std",
    a: "std::allocator",
    b: "std::basic_string",
    s: "std::string",
    i: "std::istream",
    o: "std::ostream",
    d: "std::iostream"
};
function $403d84ef0dd9b04b$export$1bcf8f8469f60891(name) {
    if (!name.startsWith("_Z")) return name;
    const suffixAt = name.search(/[.@]/);
    const mangled = suffixAt === -1 ? name : name.slice(0, suffixAt);
    const suffix = suffixAt === -1 ? "" : name.slice(suffixAt);
    try {
        const decoded = new $403d84ef0dd9b04b$var$Parser(mangled).parse();
        return suffix ? `${decoded}${suffix}` : decoded;
    } catch  {
        return name;
    }
}
/**
 * Recursive-descent reader for one `_Z` encoding.
 */ class $403d84ef0dd9b04b$var$Parser {
    /**
     * @param {string} s Mangled name, including the `_Z` prefix.
     */ constructor(s){
        this.s = s;
        this.i = 2;
        this.subs = [];
        this.templateStack = [];
        this.functionTemplateParams = [];
        this.lastTemplateArgs = [];
    }
    /**
     * Parse the encoding and any trailing discriminator.
     * @returns {string} Demangled name.
     */ parse() {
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
        return $403d84ef0dd9b04b$var$formatFunction(name, signature);
    }
    /**
     * Virtual tables, typeinfo, thunks, and guard variables.
     * @returns {string | undefined} Special name, when the encoding is one.
     */ parseSpecial() {
        var _a;
        if (this.eat("TV")) return `vtable for ${$403d84ef0dd9b04b$var$printType(this.parseType(), "")}`;
        if (this.eat("TT")) return `VTT for ${$403d84ef0dd9b04b$var$printType(this.parseType(), "")}`;
        if (this.eat("TI")) return `typeinfo for ${$403d84ef0dd9b04b$var$printType(this.parseType(), "")}`;
        if (this.eat("TS")) return `typeinfo name for ${$403d84ef0dd9b04b$var$printType(this.parseType(), "")}`;
        if (this.eat("GV")) return `guard variable for ${this.parseName(false).text}`;
        if (this.eat("TC")) {
            const type = $403d84ef0dd9b04b$var$printType(this.parseType(), "");
            this.parseNumber();
            this.expect("_");
            return `construction vtable for ${type}-in-${$403d84ef0dd9b04b$var$printType(this.parseType(), "")}`;
        }
        if (this.eat("TF")) return `typeinfo fn for ${$403d84ef0dd9b04b$var$printType(this.parseType(), "")}`;
        if (this.eat("TJ")) return `java Class for ${$403d84ef0dd9b04b$var$printType(this.parseType(), "")}`;
        if (this.eat("GR")) {
            const target = this.parseName(false).text;
            this.expect("_");
            this.parseSeqId();
            this.expect("_");
            return `reference temporary for ${target}`;
        }
        if (this.eat("GA")) return `hidden alias for ${this.parseEncoding()}`;
        if (this.peek() === "T" && "hvcoC".includes((_a = this.s[this.i + 1]) !== null && _a !== void 0 ? _a : "")) return this.parseThunk();
        return undefined;
    }
    /**
     * Virtual, covariant, and non-virtual thunks.
     * @returns {string} Thunk description.
     */ parseThunk() {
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
     */ parseEncoding() {
        const special = this.parseSpecial();
        if (special !== undefined) return special;
        const name = this.parseName(false);
        if (this.done() || this.peek() === "E" || this.isDiscriminator()) return name.text;
        return $403d84ef0dd9b04b$var$formatFunction(name, this.parseBareFunction(name.templated));
    }
    /**
     * `<name>` production.
     * @param {boolean} asType True when the name is a class, enum, or other type.
     * @returns {ParsedName} Printed name and member-function qualifiers.
     */ parseName(asType) {
        if (this.peek() === "N") return this.parseNested(asType);
        if (this.peek() === "Z") return this.parseLocal();
        if (this.peek() === "S" && this.s[this.i + 1] !== "t") return this.parseSubstitutedName(asType);
        let prefix = "";
        if (this.eat("St")) prefix = "std::";
        const unqual = this.parseUnqualified();
        let text = prefix + unqual;
        let templated = false;
        if (this.peek() === "I") {
            this.addName(text);
            const args = this.parseTemplateArgs();
            if (!asType) this.functionTemplateParams = this.lastTemplateArgs;
            text += args;
            templated = true;
            if (asType) this.addName(text);
        } else if (asType) this.addName(text);
        return {
            text: text,
            templated: templated,
            cv: "",
            refQual: ""
        };
    }
    /**
     * Name that begins with a numbered or standard substitution.
     * @param {boolean} asType True when the name is a type.
     * @returns {ParsedName} Printed name.
     */ parseSubstitutedName(asType) {
        const subst = this.parseSubstitution();
        let text = $403d84ef0dd9b04b$var$substName(subst);
        let templated = false;
        if (this.peek() === "I") {
            this.addName(text);
            const args = this.parseTemplateArgs();
            if (!asType) this.functionTemplateParams = this.lastTemplateArgs;
            text += args;
            templated = true;
            if (asType) this.addName(text);
        }
        return {
            text: text,
            templated: templated,
            cv: "",
            refQual: ""
        };
    }
    /**
     * Nested `N ... E` name, including member-function CV and ref qualifiers.
     * @param {boolean} asType True when the nested name is a type.
     * @returns {ParsedName} Qualified name.
     */ parseNested(asType) {
        this.expect("N");
        const cv = this.parseCvQuals();
        let refQual = "";
        if (this.eat("R")) refQual = " &";
        else if (this.eat("O")) refQual = " &&";
        const parts = [];
        let templated = false;
        while(this.peek() !== "E"){
            if (this.done()) throw new Error("unterminated nested name");
            if (this.peek() === "M") {
                this.i += 1;
                continue;
            }
            if (this.peek() === "I") {
                if (parts.length === 0) throw new Error("template args without a prefix");
                this.addName(parts.join("::"));
                const args = this.parseTemplateArgs();
                parts[parts.length - 1] += args;
                if (!asType) this.functionTemplateParams = this.lastTemplateArgs;
                templated = true;
                if (this.peek() !== "E") this.addName(parts.join("::"));
                continue;
            }
            const component = this.parseNestedComponent(parts);
            parts.push(component.text);
            templated = false;
            if (component.functionLike) continue;
            if (this.peek() !== "E" && this.peek() !== "I") {
                const prefix = parts.join("::");
                if (prefix !== "std") this.addName(prefix);
            }
        }
        this.expect("E");
        if (parts.length === 0) throw new Error("empty nested name");
        const text = parts.join("::");
        if (asType) this.addName(text);
        return {
            text: text,
            templated: templated,
            cv: cv,
            refQual: refQual
        };
    }
    /**
     * One nested-name component: prefix, substitution, constructor, destructor, or operator.
     * @param {string[]} parts Components already parsed, used to spell constructors.
     * @returns {{ text: string, functionLike: boolean }} Printed component.
     */ parseNestedComponent(parts) {
        if (this.eat("St")) return {
            text: "std",
            functionLike: false
        };
        if (this.peek() === "S") {
            const subst = this.parseSubstitution();
            return {
                text: $403d84ef0dd9b04b$var$substName(subst),
                functionLike: false
            };
        }
        if (this.peek() === "T") return {
            text: this.parseTemplateParam(),
            functionLike: false
        };
        if (this.peek() === "D" && (this.s[this.i + 1] === "t" || this.s[this.i + 1] === "T")) return {
            text: this.parseDecltype(),
            functionLike: false
        };
        const ctorDtor = this.parseCtorDtor(parts);
        if (ctorDtor !== undefined) return {
            text: ctorDtor + this.parseAbiTags(),
            functionLike: true
        };
        const op = this.parseOperator();
        if (op !== undefined) return {
            text: op + this.parseAbiTags(),
            functionLike: true
        };
        return {
            text: this.parseUnqualified(),
            functionLike: false
        };
    }
    /**
     * Local `Z encoding E entity` name.
     * @returns {ParsedName} `func()::local` spelling.
     */ parseLocal() {
        this.expect("Z");
        const encoding = this.parseEncoding();
        this.expect("E");
        if (this.eat("s")) {
            this.skipDiscriminator();
            return {
                text: `${encoding}::string literal`,
                templated: false,
                cv: "",
                refQual: ""
            };
        }
        const entity = this.parseName(false);
        this.skipDiscriminator();
        return {
            text: `${encoding}::${entity.text}`,
            templated: entity.templated,
            cv: entity.cv,
            refQual: entity.refQual
        };
    }
    /**
     * Source name, unnamed type, or lambda. Operators and constructors are handled by the caller.
     * @returns {string} Unqualified name.
     */ parseUnqualified() {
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
            return `'lambda'${$403d84ef0dd9b04b$var$formatParams(params)}${index}${this.parseAbiTags()}`;
        }
        if (this.eat("DC")) {
            const names = [];
            while(this.peek() !== "E")names.push(this.parseSourceName());
            this.expect("E");
            return names.join(", ");
        }
        const op = this.parseOperator();
        if (op !== undefined) return op + this.parseAbiTags();
        const source = this.parseSourceName();
        return source + this.parseAbiTags();
    }
    /**
     * `C1`/`C2`/`D0`/`D1`/`D2` and inheriting constructors.
     * @param {string[]} parts Nested-name prefix, whose last component names the class.
     * @returns {string | undefined} Constructor or destructor spelling.
     */ parseCtorDtor(parts) {
        const two = this.s.slice(this.i, this.i + 2);
        if (two === "CI") {
            this.i += 2;
            this.parseType();
            if (!/^C[1-5]$/.test(this.s.slice(this.i, this.i + 2))) throw new Error("inheriting constructor");
            this.i += 2;
            return $403d84ef0dd9b04b$var$ctorName(parts, false);
        }
        if (/^C[1-5]$/.test(two)) {
            this.i += 2;
            return $403d84ef0dd9b04b$var$ctorName(parts, false);
        }
        if (/^D[0-5]$/.test(two)) {
            this.i += 2;
            return $403d84ef0dd9b04b$var$ctorName(parts, true);
        }
        return undefined;
    }
    /**
     * Operator encoding, including conversion and literal operators.
     * @returns {string | undefined} `operator...` spelling.
     */ parseOperator() {
        var _a;
        if (this.eat("cv")) return `operator ${$403d84ef0dd9b04b$var$printType(this.parseType(), "")}`;
        if (this.eat("li")) return `operator"" ${this.parseSourceName()}`;
        if (this.peek() === "v" && /[0-9]/.test((_a = this.s[this.i + 1]) !== null && _a !== void 0 ? _a : "")) {
            this.i += 2;
            return `operator ${this.parseSourceName()}`;
        }
        const two = this.s.slice(this.i, this.i + 2);
        const op = $403d84ef0dd9b04b$var$OPERATORS[two];
        if (op === undefined) return undefined;
        this.i += 2;
        return `operator${op}`;
    }
    /**
     * `<source-name>`: length followed by identifier characters.
     * @returns {string} Identifier.
     */ parseSourceName() {
        const length = this.parseLength();
        if (length <= 0 || this.i + length > this.s.length) throw new Error("bad source name");
        const ident = this.s.slice(this.i, this.i + length);
        this.i += length;
        return ident;
    }
    /**
     * Optional `B <source-name>` ABI tags.
     * @returns {string} `[abi:tag]` suffixes.
     */ parseAbiTags() {
        let tags = "";
        while(this.peek() === "B"){
            this.i += 1;
            tags += `[abi:${this.parseSourceName()}]`;
        }
        return tags;
    }
    /**
     * `<template-args>` including the surrounding `I` and `E`.
     * @returns {string} Printed `<...>`.
     */ parseTemplateArgs() {
        this.expect("I");
        const args = [];
        this.templateStack.push(args);
        while(this.peek() !== "E"){
            if (this.done()) throw new Error("unterminated template args");
            args.push(this.parseTemplateArg());
        }
        this.expect("E");
        this.lastTemplateArgs = args.slice();
        this.templateStack.pop();
        return $403d84ef0dd9b04b$var$formatTemplateArgs(args);
    }
    /**
     * One template argument: type, expression, primary, or pack.
     * @returns {string} Printed argument.
     */ parseTemplateArg() {
        if (this.eat("X")) {
            const expr = this.parseExpression();
            this.expect("E");
            return expr;
        }
        if (this.eat("J")) {
            const pack = [];
            while(this.peek() !== "E")pack.push(this.parseTemplateArg());
            this.expect("E");
            return pack.join(", ");
        }
        if (this.peek() === "L") return this.parseExprPrimary();
        return $403d84ef0dd9b04b$var$printType(this.parseType(), "");
    }
    /**
     * `<type>` production.
     * @returns {Type} Parsed type.
     */ parseType() {
        const cv = this.parseCvQuals();
        let type = this.parseUnqualifiedType();
        if (cv) {
            type = {
                kind: "qual",
                inner: type,
                cv: cv
            };
            this.addType(type);
        }
        return type;
    }
    /**
     * Type without leading CV-qualifiers.
     * @returns {Type} Parsed type.
     */ parseUnqualifiedType() {
        const builtin = this.parseBuiltin();
        if (builtin !== undefined) return {
            kind: "name",
            text: builtin
        };
        if (this.peek() === "S" && this.s[this.i + 1] !== "t") {
            const subst = this.parseSubstitution();
            let type = $403d84ef0dd9b04b$var$substType(subst);
            if (this.peek() === "I") {
                this.addName($403d84ef0dd9b04b$var$printType(type, ""));
                const args = this.parseTemplateArgs();
                type = {
                    kind: "name",
                    text: `${$403d84ef0dd9b04b$var$printType(type, "")}${args}`
                };
                this.addType(type);
            }
            return type;
        }
        if (this.peek() === "T") {
            const type = {
                kind: "name",
                text: this.parseTemplateParam()
            };
            this.addType(type);
            return type;
        }
        if (this.peek() === "D" && (this.s[this.i + 1] === "t" || this.s[this.i + 1] === "T")) {
            const type = {
                kind: "name",
                text: this.parseDecltype()
            };
            this.addType(type);
            return type;
        }
        if (this.eat("P")) {
            const type = {
                kind: "ptr",
                inner: this.parseType(),
                cv: ""
            };
            this.addType(type);
            return type;
        }
        if (this.eat("R")) {
            const type = {
                kind: "ref",
                inner: this.parseType(),
                rvalue: false
            };
            this.addType(type);
            return type;
        }
        if (this.eat("O")) {
            const type = {
                kind: "ref",
                inner: this.parseType(),
                rvalue: true
            };
            this.addType(type);
            return type;
        }
        if (this.eat("C")) {
            const type = {
                kind: "complex",
                inner: this.parseType(),
                imag: false
            };
            this.addType(type);
            return type;
        }
        if (this.eat("G")) {
            const type = {
                kind: "complex",
                inner: this.parseType(),
                imag: true
            };
            this.addType(type);
            return type;
        }
        if (this.peek() === "U") {
            this.i += 1;
            let vendor = this.parseSourceName();
            if (this.peek() === "I") vendor += this.parseTemplateArgs();
            const type = {
                kind: "vendor",
                inner: this.parseType(),
                name: vendor
            };
            this.addType(type);
            return type;
        }
        if (this.peek() === "F") return this.parseFunctionType();
        if (this.peek() === "A") return this.parseArrayType();
        if (this.eat("M")) {
            const type = {
                kind: "memptr",
                cls: this.parseType(),
                inner: this.parseType()
            };
            this.addType(type);
            return type;
        }
        if (this.eat("Dp")) {
            const inner = this.parseType();
            const type = {
                kind: "name",
                text: `${$403d84ef0dd9b04b$var$printType(inner, "")}...`
            };
            this.addType(type);
            return type;
        }
        if (this.eat("Dv")) {
            const dim = this.peek() === "_" ? "" : /[0-9]/.test(this.peek()) ? String(this.parseLength()) : this.parseExpression();
            this.expect("_");
            const inner = this.parseType();
            const type = {
                kind: "name",
                text: `${$403d84ef0dd9b04b$var$printType(inner, "")} __vector(${dim})`
            };
            this.addType(type);
            return type;
        }
        const name = this.parseName(true);
        return {
            kind: "name",
            text: name.text
        };
    }
    /**
     * Function type `F [Y] bare-function-type [ref] E`.
     * @returns {Type} Function type.
     */ parseFunctionType() {
        var _a;
        this.expect("F");
        if (this.peek() === "Y") this.i += 1;
        const signature = this.parseBareFunction(true);
        let refQual = "";
        if (this.eat("R")) refQual = " &";
        else if (this.eat("O")) refQual = " &&";
        this.parseExceptionSpec();
        this.expect("E");
        const type = {
            kind: "func",
            ret: (_a = signature.ret) !== null && _a !== void 0 ? _a : {
                kind: "name",
                text: "void"
            },
            params: signature.variadic ? [
                ...signature.params,
                {
                    kind: "name",
                    text: "..."
                }
            ] : signature.params,
            cv: "",
            refQual: refQual
        };
        this.addType(type);
        return type;
    }
    /**
     * Array type `A dimension _ type`.
     * @returns {Type} Array type.
     */ parseArrayType() {
        this.expect("A");
        let dim = "";
        if (this.peek() !== "_") dim = /[0-9]/.test(this.peek()) ? String(this.parseLength()) : this.parseExpression();
        this.expect("_");
        const type = {
            kind: "array",
            inner: this.parseType(),
            dim: dim
        };
        this.addType(type);
        return type;
    }
    /**
     * Bare function type: optional return type, then parameters.
     * @param {boolean} encodeReturn True when the first type is the return type.
     * @returns {Signature} Signature.
     */ parseBareFunction(encodeReturn) {
        let ret;
        if (encodeReturn) ret = this.parseType();
        const params = [];
        while(this.canParseType()){
            if (this.peek() === "v" && params.length === 0 && this.voidParamListFollows()) {
                this.i += 1;
                break;
            }
            params.push(this.parseType());
        }
        let variadic = false;
        if (params.length > 0 && $403d84ef0dd9b04b$var$printType(params[params.length - 1], "") === "...") {
            variadic = true;
            params.pop();
        }
        return {
            ret: ret,
            params: params,
            variadic: variadic
        };
    }
    /**
     * True when a type production can start at the cursor.
     * @returns {boolean} True when `parseType` may be called.
     */ canParseType() {
        var _a;
        if (this.done() || this.peek() === "E" || this.isDiscriminator()) return false;
        if (this.peek() === "D" && "oOw".includes((_a = this.s[this.i + 1]) !== null && _a !== void 0 ? _a : "")) return false;
        return true;
    }
    /**
     * True when a lone `v` is an empty parameter list rather than a `void` parameter of a longer list.
     * A following `v` is `void, void` only in unusual encodings; Itanium uses a single `v` for no parameters.
     * @returns {boolean} True when the `v` should be consumed as an empty list.
     */ voidParamListFollows() {
        var _a;
        const next = (_a = this.s[this.i + 1]) !== null && _a !== void 0 ? _a : "";
        return next === "" || next === "E" || next === "." || next === "_" || next === "R" || next === "O" || next === "D";
    }
    /**
     * Builtin type encoding, including `D` compounds.
     * @returns {string | undefined} Printed builtin.
     */ parseBuiltin() {
        const two = this.s.slice(this.i, this.i + 2);
        if (two.startsWith("D") && $403d84ef0dd9b04b$var$BUILTIN[two] !== undefined) {
            this.i += 2;
            return $403d84ef0dd9b04b$var$BUILTIN[two];
        }
        const one = this.peek();
        if (one !== "D" && $403d84ef0dd9b04b$var$BUILTIN[one] !== undefined) {
            this.i += 1;
            return $403d84ef0dd9b04b$var$BUILTIN[one];
        }
        if (this.eat("u")) return this.parseSourceName();
        return undefined;
    }
    /**
     * Substitution: standard `St`/`Sa`/... or `S_`, `S0_`, ...
     * @returns {Subst} Substitution table entry.
     */ parseSubstitution() {
        this.expect("S");
        const std = $403d84ef0dd9b04b$var$STD_SUBS[this.peek()];
        if (std !== undefined) {
            this.i += 1;
            return {
                tag: "name",
                text: std
            };
        }
        const index = this.peek() === "_" ? 0 : this.parseSeqId() + 1;
        this.expect("_");
        const subst = this.subs[index];
        if (subst === undefined) throw new Error("bad substitution");
        return subst;
    }
    /**
     * `T_`, `T0_`, ... template parameter.
     * @returns {string} Substituted argument, or `Tn` when the argument is unknown.
     */ parseTemplateParam() {
        var _a, _b;
        this.expect("T");
        const index = this.peek() === "_" ? 0 : this.parseSeqId() + 1;
        this.expect("_");
        const fromFunction = this.functionTemplateParams[index];
        const fromStack = (_a = this.templateStack[this.templateStack.length - 1]) === null || _a === void 0 ? void 0 : _a[index];
        return (_b = fromFunction !== null && fromFunction !== void 0 ? fromFunction : fromStack) !== null && _b !== void 0 ? _b : `T${index === 0 ? "" : String(index)}`;
    }
    /**
     * `Dt`/`DT` decltype.
     * @returns {string} `decltype(...)`.
     */ parseDecltype() {
        if (!this.eat("Dt") && !this.eat("DT")) throw new Error("decltype");
        const expr = this.parseExpression();
        this.expect("E");
        return `decltype(${expr})`;
    }
    /**
     * Template or `noexcept` expression.
     * @returns {string} Printed expression.
     */ parseExpression() {
        if (this.peek() === "L") return this.parseExprPrimary();
        if (this.peek() === "T") return this.parseTemplateParam();
        if (this.eat("fp")) {
            const index = this.peek() === "_" ? 0 : this.parseSeqId() + 1;
            this.expect("_");
            return `{parm#${index + 1}}`;
        }
        if (this.eat("cv")) {
            const type = $403d84ef0dd9b04b$var$printType(this.parseType(), "");
            if (this.eat("_")) {
                const args = [];
                while(this.peek() !== "E")args.push(this.parseExpression());
                this.expect("E");
                return `${type}(${args.join(", ")})`;
            }
            return `${type}(${this.parseExpression()})`;
        }
        this.eat("gs");
        const two = this.s.slice(this.i, this.i + 2);
        if ($403d84ef0dd9b04b$var$UNARY[two] !== undefined) {
            this.i += 2;
            return `${$403d84ef0dd9b04b$var$UNARY[two]}${this.parseExpression()}`;
        }
        if (this.eat("ix")) return `${this.parseExpression()}[${this.parseExpression()}]`;
        if ($403d84ef0dd9b04b$var$BINARY[two] !== undefined) {
            this.i += 2;
            return `(${this.parseExpression()} ${$403d84ef0dd9b04b$var$BINARY[two]} ${this.parseExpression()})`;
        }
        if (this.eat("qu")) return `(${this.parseExpression()} ? ${this.parseExpression()} : ${this.parseExpression()})`;
        if (this.eat("cl")) {
            const callee = this.parseExpression();
            const args = [];
            while(this.peek() !== "E")args.push(this.parseExpression());
            this.expect("E");
            return `${callee}(${args.join(", ")})`;
        }
        if (this.eat("st")) return `sizeof(${$403d84ef0dd9b04b$var$printType(this.parseType(), "")})`;
        if (this.eat("at")) return `alignof(${$403d84ef0dd9b04b$var$printType(this.parseType(), "")})`;
        if (this.eat("sZ")) return `sizeof...(${this.peek() === "T" ? this.parseTemplateParam() : this.parseExpression()})`;
        if (this.eat("sp")) return `${this.parseExpression()}...`;
        if (this.eat("pp_")) return `${this.parseExpression()}++`;
        if (this.eat("mm_")) return `${this.parseExpression()}--`;
        if (this.eat("dc") || this.eat("sc") || this.eat("cc") || this.eat("rc")) return `(${$403d84ef0dd9b04b$var$printType(this.parseType(), "")})(${this.parseExpression()})`;
        return this.parseName(false).text;
    }
    /**
     * `<expr-primary>` literal or external name.
     * @returns {string} Printed primary.
     */ parseExprPrimary() {
        this.expect("L");
        if (this.peek() === "_") {
            const start = this.i;
            const nested = $403d84ef0dd9b04b$export$1bcf8f8469f60891(this.s.slice(start));
            const end = this.s.indexOf("E", start);
            if (end === -1) throw new Error("external name");
            this.i = end + 1;
            return nested;
        }
        const type = this.parseType();
        const printedType = $403d84ef0dd9b04b$var$printType(type, "");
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
        while(/[0-9]/.test(this.peek()))digits += this.take();
        this.expect("E");
        if (digits === "") return printedType;
        return `${negative ? "-" : ""}${digits}`;
    }
    /**
     * CV-qualifiers `r`, `V`, `K` in any order.
     * @returns {string} Printed qualifiers with a leading space, or empty.
     */ parseCvQuals() {
        let cnst = false;
        let vol = false;
        let rest = false;
        while(this.peek() === "K" || this.peek() === "V" || this.peek() === "r"){
            const q = this.take();
            if (q === "K") cnst = true;
            else if (q === "V") vol = true;
            else rest = true;
        }
        return `${rest ? " restrict" : ""}${vol ? " volatile" : ""}${cnst ? " const" : ""}`;
    }
    /**
     * Optional noexcept or throw specifier inside a function type.
     * @returns {void}
     */ parseExceptionSpec() {
        if (this.eat("Do")) return;
        if (this.eat("DO")) {
            this.parseExpression();
            this.expect("E");
            return;
        }
        if (this.eat("Dw")) {
            while(this.peek() !== "E")this.parseType();
            this.expect("E");
        }
    }
    /**
     * Call offset of a thunk.
     * @returns {void}
     */ parseCallOffset() {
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
     */ parseOptionalIndex() {
        if (!/[0-9]/.test(this.peek())) return "";
        return String(this.parseSeqId() + 1);
    }
    /**
     * Discriminator `_0`, `_12`, or `__12_`.
     * @returns {void}
     */ skipDiscriminator() {
        if (!this.isDiscriminator()) return;
        if (this.s.startsWith("__", this.i)) {
            this.i += 2;
            this.parseNumber();
            this.expect("_");
            return;
        }
        this.expect("_");
        while(/[0-9]/.test(this.peek()))this.i += 1;
    }
    /**
     * True when the next bytes are a discriminator.
     * @returns {boolean} True for `_` followed by a digit, or `__`.
     */ isDiscriminator() {
        if (this.peek() !== "_") return false;
        const next = this.s[this.i + 1];
        return next === "_" || /[0-9]/.test(next !== null && next !== void 0 ? next : "");
    }
    /**
     * Base-36 sequence id used by substitutions and template parameters.
     * @returns {number} Zero-based id encoded as `0` for the second entry.
     */ parseSeqId() {
        let value = 0;
        let any = false;
        while(/[0-9A-Z]/.test(this.peek())){
            any = true;
            const ch = this.take();
            const digit = ch >= "A" ? ch.charCodeAt(0) - 55 : ch.charCodeAt(0) - 48;
            value = value * 36 + digit;
        }
        if (!any) throw new Error("seq-id");
        return value;
    }
    /**
     * Decimal length or array dimension, including zero.
     * @returns {number} Length.
     */ parseLength() {
        if (!/[0-9]/.test(this.peek())) throw new Error("number");
        let value = 0;
        while(/[0-9]/.test(this.peek()))value = value * 10 + (this.take().charCodeAt(0) - 48);
        return value;
    }
    /**
     * Possibly negative decimal number.
     * @returns {number} Value.
     */ parseNumber() {
        const negative = this.eat("n");
        const value = this.parseLength();
        return negative ? -value : value;
    }
    /**
     * Record a name substitution candidate.
     * @param {string} text Printed name.
     * @returns {void}
     */ addName(text) {
        if (this.subs.some((subst)=>$403d84ef0dd9b04b$var$substName(subst) === text)) return;
        this.subs.push({
            tag: "name",
            text: text
        });
    }
    /**
     * Record a type substitution candidate.
     * @param {Type} type Type node.
     * @returns {void}
     */ addType(type) {
        const text = $403d84ef0dd9b04b$var$printType(type, "");
        if (this.subs.some((subst)=>$403d84ef0dd9b04b$var$substName(subst) === text)) return;
        this.subs.push({
            tag: "type",
            type: type
        });
    }
    /**
     * @returns {boolean} True at the end of the mangled string.
     */ done() {
        return this.i >= this.s.length;
    }
    /**
     * @returns {string} Next character, or empty at the end.
     */ peek() {
        var _a;
        return (_a = this.s[this.i]) !== null && _a !== void 0 ? _a : "";
    }
    /**
     * Consume one character.
     * @returns {string} Consumed character.
     */ take() {
        const ch = this.peek();
        if (ch === "") throw new Error("eof");
        this.i += 1;
        return ch;
    }
    /**
     * Consume `token` or throw.
     * @param {string} token Expected text.
     * @returns {void}
     */ expect(token) {
        if (!this.s.startsWith(token, this.i)) throw new Error(`expected ${token}`);
        this.i += token.length;
    }
    /**
     * Consume `token` when present.
     * @param {string} token Optional text.
     * @returns {boolean} True when consumed.
     */ eat(token) {
        if (!this.s.startsWith(token, this.i)) return false;
        this.i += token.length;
        return true;
    }
    /**
     * Require that the whole mangled string was consumed.
     * @returns {void}
     */ expectEnd() {
        if (!this.done()) throw new Error("trailing");
    }
}
/**
 * Constructor or destructor spelling from the nested prefix.
 * @param {string[]} parts Nested-name components parsed so far.
 * @param {boolean} dtor True for a destructor.
 * @returns {string} `Foo` or `~Foo`.
 */ function $403d84ef0dd9b04b$var$ctorName(parts, dtor) {
    var _a, _b, _c;
    const last = (_b = ((_a = parts[parts.length - 1]) !== null && _a !== void 0 ? _a : "").split("<")[0]) !== null && _b !== void 0 ? _b : "";
    const owner = last.includes("::") ? (_c = last.split("::").pop()) !== null && _c !== void 0 ? _c : last : last;
    return dtor ? `~${owner}` : owner;
}
/**
 * Print a function name and signature.
 * @param {ParsedName} name Function name.
 * @param {Signature} signature Bare function type.
 * @returns {string} `ret name(params) cv`.
 */ function $403d84ef0dd9b04b$var$formatFunction(name, signature) {
    const printed = `${name.text}${$403d84ef0dd9b04b$var$formatParams(signature)}${name.cv}${name.refQual}`;
    if (signature.ret === undefined) return printed;
    return $403d84ef0dd9b04b$var$printType(signature.ret, printed);
}
/**
 * Print a parameter list.
 * @param {Signature} signature Parameter types and variadic flag.
 * @returns {string} `(...)`.
 */ function $403d84ef0dd9b04b$var$formatParams(signature) {
    const printed = signature.params.map((param)=>$403d84ef0dd9b04b$var$printType(param, ""));
    if (signature.variadic) printed.push("...");
    return `(${printed.join(", ")})`;
}
/**
 * Print template arguments.
 * @param {string[]} args Printed arguments.
 * @returns {string} `<...>`.
 */ function $403d84ef0dd9b04b$var$formatTemplateArgs(args) {
    return `<${args.join(", ")}>`;
}
/**
 * Print a type, wrapping `declarator` for pointers, references, arrays, and functions.
 * @param {Type} type Type node.
 * @param {string} declarator Inner declarator, empty for a type-id.
 * @returns {string} C++ spelling.
 */ function $403d84ef0dd9b04b$var$printType(type, declarator) {
    switch(type.kind){
        case "name":
            return declarator ? `${type.text} ${declarator}` : type.text;
        case "qual":
            if (/^[*&]/.test(declarator) || declarator.includes("::*")) return `${$403d84ef0dd9b04b$var$printType(type.inner, "")}${type.cv}${declarator}`;
            return `${$403d84ef0dd9b04b$var$printType(type.inner, declarator)}${type.cv}`;
        case "ptr":
            {
                const wrap = $403d84ef0dd9b04b$var$needsParen(type.inner) && declarator !== "";
                const star = $403d84ef0dd9b04b$var$joinDecl(`*${type.cv}`, wrap ? `(${declarator})` : declarator);
                return $403d84ef0dd9b04b$var$printType(type.inner, star);
            }
        case "ref":
            {
                const wrap = $403d84ef0dd9b04b$var$needsParen(type.inner) && declarator !== "";
                const ref = $403d84ef0dd9b04b$var$joinDecl(type.rvalue ? "&&" : "&", wrap ? `(${declarator})` : declarator);
                return $403d84ef0dd9b04b$var$printType(type.inner, ref);
            }
        case "array":
            {
                const wrap = declarator.startsWith("*") || declarator.startsWith("&");
                const array = `${wrap ? `(${declarator})` : declarator}[${type.dim}]`;
                return $403d84ef0dd9b04b$var$printType(type.inner, array);
            }
        case "func":
            {
                const wrap = declarator !== "";
                const params = `(${type.params.map((param)=>$403d84ef0dd9b04b$var$printType(param, "")).join(", ")})`;
                const fn = `${wrap ? `(${declarator})` : ""}${params}${type.cv}${type.refQual}`;
                return $403d84ef0dd9b04b$var$printType(type.ret, fn);
            }
        case "memptr":
            {
                const wrap = $403d84ef0dd9b04b$var$needsParen(type.inner);
                const ptr = `${$403d84ef0dd9b04b$var$printType(type.cls, "")}::*${wrap ? `(${declarator})` : declarator}`;
                return $403d84ef0dd9b04b$var$printType(type.inner, ptr);
            }
        case "complex":
            {
                const text = `${$403d84ef0dd9b04b$var$printType(type.inner, "")} ${type.imag ? "_Imaginary" : "_Complex"}`;
                return declarator ? `${text} ${declarator}` : text;
            }
        case "vendor":
            {
                const text = `${type.name} ${$403d84ef0dd9b04b$var$printType(type.inner, "")}`;
                return declarator ? `${text} ${declarator}` : text;
            }
    }
}
/**
 * Join a pointer or reference prefix with a declarator, inserting a space before a function name.
 * @param {string} prefix `*`, `&`, or `&&`.
 * @param {string} declarator Inner declarator.
 * @returns {string} Combined declarator.
 */ function $403d84ef0dd9b04b$var$joinDecl(prefix, declarator) {
    if (declarator !== "" && /^[A-Za-z_~']/.test(declarator)) return `${prefix} ${declarator}`;
    return `${prefix}${declarator}`;
}
/**
 * True when a pointer or reference declarator needs parentheses around this type.
 * @param {Type} type Pointee or referee.
 * @returns {boolean} True for arrays and functions.
 */ function $403d84ef0dd9b04b$var$needsParen(type) {
    if (type.kind === "array" || type.kind === "func") return true;
    if (type.kind === "qual") return $403d84ef0dd9b04b$var$needsParen(type.inner);
    return false;
}
/**
 * Printed form of a substitution used as a name.
 * @param {Subst} subst Table entry.
 * @returns {string} Name text.
 */ function $403d84ef0dd9b04b$var$substName(subst) {
    return subst.tag === "name" ? subst.text : $403d84ef0dd9b04b$var$printType(subst.type, "");
}
/**
 * Type form of a substitution.
 * @param {Subst} subst Table entry.
 * @returns {Type} Type node.
 */ function $403d84ef0dd9b04b$var$substType(subst) {
    return subst.tag === "type" ? subst.type : {
        kind: "name",
        text: subst.text
    };
}


const $3a995f8f333ef543$var$ADDRESS = /0x[0-9a-fA-F]{8}/g;
class $3a995f8f333ef543$export$760ec62712ebcab {
    /**
     * @param {LoadedElf[]} elves Application ELFs followed by the ROM ELF, if any.
     */ constructor(elves){
        this.elves = elves;
        this.tail = "";
    }
    /**
     * Scan text, optionally keeping the last 9 characters for the next unfinished fragment.
     * @param {string} text New text.
     * @param {boolean} finished When true, the tail is included and then cleared.
     * @returns {AddressHit[]} Resolved addresses in the portion that is safe to scan.
     */ push(text, finished) {
        const combined = this.tail + text;
        if (!finished) {
            const limit = Math.max(0, combined.length - 9);
            this.tail = combined.slice(limit);
            return this.addressesIn(combined.slice(0, limit));
        }
        this.tail = "";
        return this.addressesIn(combined);
    }
    /**
     * Resolve every `0x` word of exactly 8 hex digits.
     * @param {string} text Chip text.
     * @returns {AddressHit[]} Hits whose address landed in an executable section.
     */ addressesIn(text) {
        const hits = [];
        for (const match of text.matchAll($3a995f8f333ef543$var$ADDRESS)){
            const address = Number.parseInt(match[0], 16);
            const trace = this.lookup(address);
            if (trace) hits.push({
                address: address,
                trace: trace
            });
        }
        return hits;
    }
    /**
     * Look up one address.
     * @param {number} address Program counter.
     * @returns {AddressFrame[] | null} Innermost-first frames, or null when no executable section contains it.
     */ lookup(address) {
        for (const elf of this.elves){
            const hit = elf.ranges.some((range)=>address >= range.start && address < range.end);
            if (!hit) continue;
            const symbol = $3a995f8f333ef543$var$symbolAt(elf, address);
            if (!elf.rom && elf.dwarf) {
                const locations = elf.dwarf.locate(address);
                if (locations.length > 0) return locations.map((location, index)=>({
                        address: address,
                        func: index === 0 && location.func === "??" && symbol ? (0, $403d84ef0dd9b04b$export$1bcf8f8469f60891)(symbol.name) : location.func,
                        path: location.file,
                        line: location.line
                    }));
            }
            if (symbol) {
                const location = elf.rom ? undefined : $3a995f8f333ef543$var$lineAt(elf.lines, address);
                return [
                    {
                        address: address,
                        func: (0, $403d84ef0dd9b04b$export$1bcf8f8469f60891)(symbol.name),
                        path: elf.rom ? "ROM" : location === null || location === void 0 ? void 0 : location.path,
                        line: location === null || location === void 0 ? void 0 : location.line
                    }
                ];
            }
            if (elf.rom) return [
                {
                    address: address,
                    func: "??",
                    path: "ROM"
                }
            ];
            return null;
        }
        return null;
    }
}
/**
 * Nearest function symbol that covers or precedes an address.
 * @param {LoadedElf} elf Image whose symbols are searched.
 * @param {number} address Program counter.
 * @returns {{ name: string, value: number, size: number } | undefined} The chosen symbol.
 */ function $3a995f8f333ef543$var$symbolAt(elf, address) {
    const containing = elf.symbols.filter((symbol)=>symbol.size > 0 && address >= symbol.value && address < symbol.value + symbol.size).sort((left, right)=>right.value - left.value)[0];
    const nearest = elf.symbols.filter((symbol)=>symbol.value <= address).sort((left, right)=>right.value - left.value)[0];
    return containing !== null && containing !== void 0 ? containing : nearest;
}
/**
 * Find the line-table row that covers an address.
 * @param {LineInterval[]} lines Intervals ordered by start address.
 * @param {number} address Program counter.
 * @returns {LineInterval | undefined} The covering row, when the address falls in one.
 */ function $3a995f8f333ef543$var$lineAt(lines, address) {
    let low = 0;
    let high = lines.length - 1;
    let found;
    while(low <= high){
        const mid = Math.floor((low + high) / 2);
        const row = lines[mid];
        if (row.start <= address) {
            found = row;
            low = mid + 1;
        } else high = mid - 1;
    }
    if (found && address < found.end) return found;
    return undefined;
}
function $3a995f8f333ef543$export$9ab766ce7f4c1f3c(frame) {
    const address = `0x${frame.address.toString(16).padStart(8, "0")}`;
    if (frame.path && frame.line !== undefined) return `${address}: ${frame.func} at ${frame.path}:${frame.line}`;
    if (frame.path === "ROM") return `${address}: ${frame.func} in ROM`;
    if (frame.path) return `${address}: ${frame.func} at ${frame.path}`;
    return `${address}: ${frame.func}`;
}
function $3a995f8f333ef543$export$e629ccd48ba457de(frame) {
    if (frame.path && frame.line !== undefined) return `(inlined by) ${frame.func} at ${frame.path}:${frame.line}`;
    if (frame.path) return `(inlined by) ${frame.func} at ${frame.path}`;
    return `(inlined by) ${frame.func}`;
}


const $1497d8f96102a104$var$SHT_NOBITS = 8;
const $1497d8f96102a104$var$SHF_COMPRESSED = 0x800;
const $1497d8f96102a104$var$ELFCOMPRESS_ZLIB = 1;
async function $1497d8f96102a104$export$ad1c79abc5cce964(bytes) {
    if (bytes.length < 52 || bytes[0] !== 0x7f || bytes[1] !== 0x45 || bytes[2] !== 0x4c || bytes[3] !== 0x46) return bytes;
    const elf64 = bytes[4] === 2;
    if (bytes[4] !== 1 && !elf64) return bytes;
    const little = bytes[5] !== 2;
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    const readU16 = (offset)=>view.getUint16(offset, little);
    const readU32 = (offset)=>view.getUint32(offset, little);
    const readAddr = (offset)=>{
        if (!elf64) return readU32(offset);
        const low = little ? view.getUint32(offset, true) : view.getUint32(offset + 4, false);
        const high = little ? view.getUint32(offset + 4, true) : view.getUint32(offset, false);
        const value = high * 0x100000000 + low;
        return Number.isSafeInteger(value) ? value : -1;
    };
    const shoff = readAddr(elf64 ? 40 : 32);
    const shentsize = readU16(elf64 ? 58 : 46);
    const shnum = readU16(elf64 ? 60 : 48);
    if (shoff <= 0 || shnum === 0 || shentsize < (elf64 ? 64 : 40) || shoff + shnum * shentsize > bytes.length) return bytes;
    const compressed = [];
    for(let index = 0; index < shnum; index += 1){
        const base = shoff + index * shentsize;
        const type = readU32(base + 4);
        const flags = elf64 ? readAddr(base + 8) : readU32(base + 8);
        const offset = elf64 ? readAddr(base + 24) : readU32(base + 16);
        const size = elf64 ? readAddr(base + 32) : readU32(base + 20);
        if (type === $1497d8f96102a104$var$SHT_NOBITS || (flags & $1497d8f96102a104$var$SHF_COMPRESSED) === 0) continue;
        const inflated = await $1497d8f96102a104$var$inflateSection(bytes, offset, size, elf64, little);
        if (inflated !== undefined) compressed.push({
            index: index,
            inflated: inflated
        });
    }
    if (compressed.length === 0) return bytes;
    let extra = 0;
    for (const section of compressed)extra += section.inflated.length;
    const out = new Uint8Array(bytes.length + extra);
    out.set(bytes);
    const outView = new DataView(out.buffer);
    let cursor = bytes.length;
    for (const section of compressed){
        const base = shoff + section.index * shentsize;
        const flags = elf64 ? readAddr(base + 8) : readU32(base + 8);
        if (elf64) {
            $1497d8f96102a104$var$writeAddr64(outView, base + 8, flags & ~$1497d8f96102a104$var$SHF_COMPRESSED, little);
            $1497d8f96102a104$var$writeAddr64(outView, base + 24, cursor, little);
            $1497d8f96102a104$var$writeAddr64(outView, base + 32, section.inflated.length, little);
        } else {
            outView.setUint32(base + 8, (flags & ~$1497d8f96102a104$var$SHF_COMPRESSED) >>> 0, little);
            outView.setUint32(base + 16, cursor, little);
            outView.setUint32(base + 20, section.inflated.length, little);
        }
        out.set(section.inflated, cursor);
        cursor += section.inflated.length;
    }
    return out;
}
/**
 * Inflate one `SHF_COMPRESSED` section. The payload starts with `Elf32_Chdr` or `Elf64_Chdr`.
 * @param {Uint8Array} bytes ELF image.
 * @param {number} offset File offset of the compressed section.
 * @param {number} size Compressed section size, including the compression header.
 * @param {boolean} elf64 True for ELF64.
 * @param {boolean} little True when the ELF is little-endian.
 * @returns {Promise<Uint8Array | undefined>} Inflated bytes, or undefined when the section cannot be read.
 */ async function $1497d8f96102a104$var$inflateSection(bytes, offset, size, elf64, little) {
    const header = elf64 ? 24 : 12;
    if (offset < 0 || size < header || offset + size > bytes.length) return undefined;
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    const type = view.getUint32(offset, little);
    if (type !== $1497d8f96102a104$var$ELFCOMPRESS_ZLIB) return undefined;
    const expected = elf64 ? $1497d8f96102a104$var$readU64(view, offset + 8, little) : view.getUint32(offset + 4, little);
    try {
        const inflated = await $1497d8f96102a104$var$inflateZlib(bytes.subarray(offset + header, offset + size));
        if (expected > 0 && inflated.length !== expected) return undefined;
        return inflated;
    } catch  {
        return undefined;
    }
}
/**
 * Inflate a zlib stream with `DecompressionStream`, which browsers and Node both provide.
 * @param {Uint8Array} data zlib-wrapped deflate bytes.
 * @returns {Promise<Uint8Array>} Inflated bytes.
 */ async function $1497d8f96102a104$var$inflateZlib(data) {
    const copy = new Uint8Array(data.byteLength);
    copy.set(data);
    const stream = new Blob([
        copy
    ]).stream().pipeThrough(new DecompressionStream("deflate"));
    return new Uint8Array(await new Response(stream).arrayBuffer());
}
/**
 * Read a 64-bit little- or big-endian value when it is a safe integer.
 * @param {DataView} view Image view.
 * @param {number} offset Byte offset.
 * @param {boolean} little True for little-endian.
 * @returns {number} The value, or -1 when it is not a safe integer.
 */ function $1497d8f96102a104$var$readU64(view, offset, little) {
    const low = little ? view.getUint32(offset, true) : view.getUint32(offset + 4, false);
    const high = little ? view.getUint32(offset + 4, true) : view.getUint32(offset, false);
    const value = high * 0x100000000 + low;
    return Number.isSafeInteger(value) ? value : -1;
}
/**
 * Write a 64-bit address into an ELF64 section header.
 * @param {DataView} view Output image view.
 * @param {number} offset Byte offset.
 * @param {number} value Address or size.
 * @param {boolean} little True for little-endian.
 * @returns {void}
 */ function $1497d8f96102a104$var$writeAddr64(view, offset, value, little) {
    const low = value >>> 0;
    const high = Math.floor(value / 0x100000000);
    if (little) {
        view.setUint32(offset, low, true);
        view.setUint32(offset + 4, high, true);
    } else {
        view.setUint32(offset, high, false);
        view.setUint32(offset + 4, low, false);
    }
}


const $683d3888e3057d3e$var$DW_AT_STMT_LIST = 0x10;
const $683d3888e3057d3e$var$DW_AT_COMP_DIR = 0x1b;
const $683d3888e3057d3e$var$DW_FORM_ADDR = 0x01;
const $683d3888e3057d3e$var$DW_FORM_BLOCK2 = 0x03;
const $683d3888e3057d3e$var$DW_FORM_BLOCK4 = 0x04;
const $683d3888e3057d3e$var$DW_FORM_DATA2 = 0x05;
const $683d3888e3057d3e$var$DW_FORM_DATA4 = 0x06;
const $683d3888e3057d3e$var$DW_FORM_DATA8 = 0x07;
const $683d3888e3057d3e$var$DW_FORM_STRING = 0x08;
const $683d3888e3057d3e$var$DW_FORM_BLOCK = 0x09;
const $683d3888e3057d3e$var$DW_FORM_BLOCK1 = 0x0a;
const $683d3888e3057d3e$var$DW_FORM_DATA1 = 0x0b;
const $683d3888e3057d3e$var$DW_FORM_FLAG = 0x0c;
const $683d3888e3057d3e$var$DW_FORM_SDATA = 0x0d;
const $683d3888e3057d3e$var$DW_FORM_STRP = 0x0e;
const $683d3888e3057d3e$var$DW_FORM_UDATA = 0x0f;
const $683d3888e3057d3e$var$DW_FORM_REF_ADDR = 0x10;
const $683d3888e3057d3e$var$DW_FORM_REF1 = 0x11;
const $683d3888e3057d3e$var$DW_FORM_REF2 = 0x12;
const $683d3888e3057d3e$var$DW_FORM_REF4 = 0x13;
const $683d3888e3057d3e$var$DW_FORM_REF8 = 0x14;
const $683d3888e3057d3e$var$DW_FORM_REF_UDATA = 0x15;
const $683d3888e3057d3e$var$DW_FORM_INDIRECT = 0x16;
const $683d3888e3057d3e$var$DW_FORM_SEC_OFFSET = 0x17;
const $683d3888e3057d3e$var$DW_FORM_EXPRLOC = 0x18;
const $683d3888e3057d3e$var$DW_FORM_FLAG_PRESENT = 0x19;
const $683d3888e3057d3e$var$DW_FORM_STRX = 0x1a;
const $683d3888e3057d3e$var$DW_FORM_ADDRX = 0x1b;
const $683d3888e3057d3e$var$DW_FORM_REF_SUP4 = 0x1c;
const $683d3888e3057d3e$var$DW_FORM_STRP_SUP = 0x1d;
const $683d3888e3057d3e$var$DW_FORM_DATA16 = 0x1e;
const $683d3888e3057d3e$var$DW_FORM_LINE_STRP = 0x1f;
const $683d3888e3057d3e$var$DW_FORM_REF_SIG8 = 0x20;
const $683d3888e3057d3e$var$DW_FORM_IMPLICIT_CONST = 0x21;
const $683d3888e3057d3e$var$DW_FORM_LOCLISTX = 0x22;
const $683d3888e3057d3e$var$DW_FORM_RNGLISTX = 0x23;
const $683d3888e3057d3e$var$DW_FORM_REF_SUP8 = 0x24;
const $683d3888e3057d3e$var$DW_FORM_STRX1 = 0x25;
const $683d3888e3057d3e$var$DW_FORM_STRX2 = 0x26;
const $683d3888e3057d3e$var$DW_FORM_STRX3 = 0x27;
const $683d3888e3057d3e$var$DW_FORM_STRX4 = 0x28;
const $683d3888e3057d3e$var$DW_FORM_ADDRX1 = 0x29;
const $683d3888e3057d3e$var$DW_FORM_ADDRX2 = 0x2a;
const $683d3888e3057d3e$var$DW_FORM_ADDRX3 = 0x2b;
const $683d3888e3057d3e$var$DW_FORM_ADDRX4 = 0x2c;
const $683d3888e3057d3e$var$DW_LNCT_PATH = 0x1;
const $683d3888e3057d3e$var$DW_LNCT_DIRECTORY_INDEX = 0x2;
const $683d3888e3057d3e$var$DW_LNS_COPY = 1;
const $683d3888e3057d3e$var$DW_LNS_ADVANCE_PC = 2;
const $683d3888e3057d3e$var$DW_LNS_ADVANCE_LINE = 3;
const $683d3888e3057d3e$var$DW_LNS_SET_FILE = 4;
const $683d3888e3057d3e$var$DW_LNS_SET_COLUMN = 5;
const $683d3888e3057d3e$var$DW_LNS_NEGATE_STMT = 6;
const $683d3888e3057d3e$var$DW_LNS_SET_BASIC_BLOCK = 7;
const $683d3888e3057d3e$var$DW_LNS_CONST_ADD_PC = 8;
const $683d3888e3057d3e$var$DW_LNS_FIXED_ADVANCE_PC = 9;
const $683d3888e3057d3e$var$DW_LNS_SET_PROLOGUE_END = 10;
const $683d3888e3057d3e$var$DW_LNS_SET_EPILOGUE_BEGIN = 11;
const $683d3888e3057d3e$var$DW_LNS_SET_ISA = 12;
const $683d3888e3057d3e$var$DW_LNE_END_SEQUENCE = 1;
const $683d3888e3057d3e$var$DW_LNE_SET_ADDRESS = 2;
const $683d3888e3057d3e$var$DW_LNE_DEFINE_FILE = 3;
const $683d3888e3057d3e$var$DW_LNE_SET_DISCRIMINATOR = 4;
function $683d3888e3057d3e$export$97756d394f96f606(bytes) {
    try {
        return $683d3888e3057d3e$var$collectLines(bytes);
    } catch  {
        return [];
    }
}
/**
 * Walk every line-number program in the image.
 * @param {Uint8Array} bytes ELF image.
 * @returns {LineInterval[]} Parsed intervals. Malformed units are skipped.
 */ function $683d3888e3057d3e$var$collectLines(bytes) {
    var _a;
    const image = $683d3888e3057d3e$var$elfLayout(bytes);
    if (!image) return [];
    const line = image.sections.get(".debug_line");
    if (!line || line.size <= 0) return [];
    const strings = image.sections.get(".debug_str");
    const lineStrings = image.sections.get(".debug_line_str");
    let directories = new Map();
    try {
        directories = $683d3888e3057d3e$var$compilationDirectories(bytes, image.little, image.sections);
    } catch  {
        directories = new Map();
    }
    const cursor = new $683d3888e3057d3e$var$Cursor(bytes, image.little, line.offset, line.offset + line.size);
    const intervals = [];
    while(cursor.offset + 4 <= cursor.limit){
        const unitStart = cursor.offset;
        const length = cursor.u32();
        if (length === 0xffffffff) {
            const wide = cursor.u64();
            if (!Number.isSafeInteger(wide) || unitStart + 12 + wide > cursor.limit) break;
            cursor.offset = unitStart + 12 + wide;
            continue;
        }
        const unitEnd = unitStart + 4 + length;
        if (length < 4 || unitEnd > cursor.limit) break;
        const saved = cursor.limit;
        cursor.limit = unitEnd;
        try {
            const relative = unitStart - line.offset;
            $683d3888e3057d3e$var$parseLineUnit(cursor, image.addressSize, (_a = directories.get(relative)) !== null && _a !== void 0 ? _a : "", bytes, strings, lineStrings, intervals);
        } catch  {
        // This compilation unit does not contribute locations.
        }
        cursor.limit = saved;
        cursor.offset = unitEnd;
    }
    return $683d3888e3057d3e$var$orderLines(intervals);
}
/**
 * Parse one DWARF 4 or DWARF 5 line-number unit.
 * @param {Cursor} cursor Positioned just after the unit length.
 * @param {number} elfAddressSize Address width of the ELF, used by DWARF 4.
 * @param {string} compDir Compilation directory for DWARF 4 directory index 0.
 * @param {Uint8Array} bytes ELF bytes, for string sections.
 * @param {Slice | undefined} strings `.debug_str`, when present.
 * @param {Slice | undefined} lineStrings `.debug_line_str`, when present.
 * @param {LineInterval[]} intervals Rows appended for this unit.
 * @returns {void}
 */ function $683d3888e3057d3e$var$parseLineUnit(cursor, elfAddressSize, compDir, bytes, strings, lineStrings, intervals) {
    const version = cursor.u16();
    let addressSize = elfAddressSize;
    let segmentSize = 0;
    if (version === 5) {
        addressSize = cursor.u8();
        segmentSize = cursor.u8();
    } else if (version !== 4) return;
    const headerLength = cursor.u32();
    const programStart = cursor.offset + headerLength;
    if (programStart > cursor.limit) throw new Error("line header overruns its unit");
    const minInstruction = cursor.u8() || 1;
    const maxOperations = cursor.u8() || 1;
    const defaultIsStmt = cursor.u8() !== 0;
    const lineBase = cursor.s8();
    const lineRange = cursor.u8();
    const opcodeBase = cursor.u8();
    if (lineRange === 0 || opcodeBase < 1 || programStart < cursor.offset) throw new Error("line header is not usable");
    const operandCounts = [];
    for(let index = 1; index < opcodeBase; index += 1)operandCounts.push(cursor.u8());
    const includeDirs = [];
    const files = [];
    if (version === 4) {
        includeDirs.push(compDir);
        while(cursor.offset < programStart && cursor.peek() !== 0)includeDirs.push(cursor.cstring());
        cursor.u8();
        files.push({
            name: "",
            directory: 0
        });
        while(cursor.offset < programStart && cursor.peek() !== 0){
            const name = cursor.cstring();
            const directory = cursor.uleb();
            cursor.uleb();
            cursor.uleb();
            files.push({
                name: name,
                directory: directory
            });
        }
        cursor.u8();
    } else {
        $683d3888e3057d3e$var$readEntries(cursor, addressSize, bytes, strings, lineStrings, true, includeDirs, files);
        $683d3888e3057d3e$var$readEntries(cursor, addressSize, bytes, strings, lineStrings, false, includeDirs, files);
    }
    if (cursor.offset > programStart) throw new Error("line header does not match its length");
    cursor.offset = programStart;
    $683d3888e3057d3e$var$runProgram(cursor, {
        version: version,
        addressSize: addressSize,
        segmentSize: segmentSize,
        minInstruction: minInstruction,
        maxOperations: maxOperations,
        defaultIsStmt: defaultIsStmt,
        lineBase: lineBase,
        lineRange: lineRange,
        opcodeBase: opcodeBase,
        operandCounts: operandCounts,
        directories: includeDirs,
        files: files
    }, intervals);
}
/**
 * Execute a line-number program and append one interval per emitted row.
 * @param {Cursor} cursor Start of the opcode stream.
 * @param {ProgramHeader} header Registers and file table for this unit.
 * @param {LineInterval[]} intervals Destination.
 * @returns {void}
 */ function $683d3888e3057d3e$var$runProgram(cursor, header, intervals) {
    var _a;
    const reset = ()=>({
            address: 0,
            opIndex: 0,
            file: header.version >= 5 ? 0 : 1,
            line: 1
        });
    let state = reset();
    let open = null;
    const advance = (operationAdvance)=>{
        state.address += header.minInstruction * Math.floor((state.opIndex + operationAdvance) / header.maxOperations);
        state.opIndex = (state.opIndex + operationAdvance) % header.maxOperations;
    };
    const emit = (endSequence)=>{
        if (open && state.address > open.address) {
            const path = $683d3888e3057d3e$var$sourcePath(header, open.file);
            if (path) intervals.push({
                start: open.address,
                end: state.address,
                path: path,
                line: open.line
            });
        }
        open = endSequence ? null : {
            address: state.address,
            opIndex: state.opIndex,
            file: state.file,
            line: state.line
        };
    };
    while(cursor.offset < cursor.limit){
        const opcode = cursor.u8();
        if (opcode === 0) {
            const length = cursor.uleb();
            const extendedEnd = cursor.offset + length;
            if (extendedEnd > cursor.limit) throw new Error("extended opcode overruns its unit");
            const extended = cursor.u8();
            if (extended === $683d3888e3057d3e$var$DW_LNE_END_SEQUENCE) {
                emit(true);
                state = reset();
            } else if (extended === $683d3888e3057d3e$var$DW_LNE_SET_ADDRESS) {
                if (header.segmentSize) cursor.skip(header.segmentSize);
                state.address = cursor.address(header.addressSize);
                state.opIndex = 0;
            } else if (extended === $683d3888e3057d3e$var$DW_LNE_DEFINE_FILE) {
                const name = cursor.cstring();
                const directory = cursor.uleb();
                cursor.uleb();
                cursor.uleb();
                header.files.push({
                    name: name,
                    directory: directory
                });
            } else if (extended === $683d3888e3057d3e$var$DW_LNE_SET_DISCRIMINATOR) cursor.uleb();
            cursor.offset = extendedEnd;
            continue;
        }
        if (opcode < header.opcodeBase) {
            switch(opcode){
                case $683d3888e3057d3e$var$DW_LNS_COPY:
                    emit(false);
                    break;
                case $683d3888e3057d3e$var$DW_LNS_ADVANCE_PC:
                    advance(cursor.uleb());
                    break;
                case $683d3888e3057d3e$var$DW_LNS_ADVANCE_LINE:
                    state.line += cursor.sleb();
                    break;
                case $683d3888e3057d3e$var$DW_LNS_SET_FILE:
                    state.file = cursor.uleb();
                    break;
                case $683d3888e3057d3e$var$DW_LNS_SET_COLUMN:
                    cursor.uleb();
                    break;
                case $683d3888e3057d3e$var$DW_LNS_NEGATE_STMT:
                case $683d3888e3057d3e$var$DW_LNS_SET_BASIC_BLOCK:
                case $683d3888e3057d3e$var$DW_LNS_SET_PROLOGUE_END:
                case $683d3888e3057d3e$var$DW_LNS_SET_EPILOGUE_BEGIN:
                    break;
                case $683d3888e3057d3e$var$DW_LNS_CONST_ADD_PC:
                    advance(Math.floor((255 - header.opcodeBase) / header.lineRange));
                    break;
                case $683d3888e3057d3e$var$DW_LNS_FIXED_ADVANCE_PC:
                    state.address += cursor.u16();
                    state.opIndex = 0;
                    break;
                case $683d3888e3057d3e$var$DW_LNS_SET_ISA:
                    cursor.uleb();
                    break;
                default:
                    {
                        const count = (_a = header.operandCounts[opcode - 1]) !== null && _a !== void 0 ? _a : 0;
                        for(let index = 0; index < count; index += 1)cursor.uleb();
                    }
            }
            continue;
        }
        const adjusted = opcode - header.opcodeBase;
        advance(Math.floor(adjusted / header.lineRange));
        state.line += header.lineBase + adjusted % header.lineRange;
        emit(false);
    }
}
/**
 * Read a DWARF 5 directory or file table.
 * @param {Cursor} cursor Header cursor.
 * @param {number} addressSize Address width used by `DW_FORM_addr` entries.
 * @param {Uint8Array} bytes ELF bytes.
 * @param {Slice | undefined} strings `.debug_str`.
 * @param {Slice | undefined} lineStrings `.debug_line_str`.
 * @param {boolean} directories True for the directory table.
 * @param {string[]} includeDirs Directory paths, appended when `directories` is true.
 * @param {SourceFile[]} files File entries, appended when `directories` is false.
 * @returns {void}
 */ function $683d3888e3057d3e$var$readEntries(cursor, addressSize, bytes, strings, lineStrings, directories, includeDirs, files) {
    const formats = [];
    const formatCount = cursor.u8();
    for(let index = 0; index < formatCount; index += 1)formats.push({
        content: cursor.uleb(),
        form: cursor.uleb()
    });
    const count = cursor.uleb();
    for(let index = 0; index < count; index += 1){
        let name = "";
        let directory = 0;
        for (const format of formats){
            const value = cursor.form(format.form, addressSize, bytes, strings, lineStrings);
            if (format.content === $683d3888e3057d3e$var$DW_LNCT_PATH && typeof value === "string") name = value;
            else if (format.content === $683d3888e3057d3e$var$DW_LNCT_DIRECTORY_INDEX && typeof value === "number") directory = value;
        }
        if (directories) includeDirs.push(name);
        else files.push({
            name: name,
            directory: directory
        });
    }
}
/**
 * Join a file entry with its directory the way addr2line prints it.
 * An absolute file name is kept. Relative names are not normalized.
 * @param {ProgramHeader} header File and directory tables.
 * @param {number} index File register value.
 * @returns {string} The path, or empty when the index is not in the table.
 */ function $683d3888e3057d3e$var$sourcePath(header, index) {
    var _a;
    const file = header.files[index];
    if (!(file === null || file === void 0 ? void 0 : file.name)) return "";
    if (file.name.startsWith("/") || /^[A-Za-z]:[\\/]/.test(file.name)) return file.name;
    const directory = (_a = header.directories[file.directory]) !== null && _a !== void 0 ? _a : "";
    if (!directory) return file.name;
    const separator = directory.endsWith("/") || directory.endsWith("\\") ? "" : "/";
    return `${directory}${separator}${file.name}`;
}
/**
 * Map each DWARF 4 line program to the compile unit's `DW_AT_comp_dir`.
 * Only the root DIE of each unit is read. A unit that cannot be skipped is ignored.
 * @param {Uint8Array} bytes ELF bytes.
 * @param {boolean} little True for a little-endian image.
 * @param {Map<string, Slice>} sections Named sections.
 * @returns {Map<number, string>} `.debug_line` offset to compilation directory.
 */ function $683d3888e3057d3e$var$compilationDirectories(bytes, little, sections) {
    const found = new Map();
    const info = sections.get(".debug_info");
    const abbrevSection = sections.get(".debug_abbrev");
    if (!info || !abbrevSection || info.size <= 0) return found;
    const strings = sections.get(".debug_str");
    const lineStrings = sections.get(".debug_line_str");
    const cursor = new $683d3888e3057d3e$var$Cursor(bytes, little, info.offset, info.offset + info.size);
    const tables = new Map();
    while(cursor.offset + 4 <= cursor.limit){
        const unitStart = cursor.offset;
        const length = cursor.u32();
        if (length === 0xffffffff) {
            const wide = cursor.u64();
            if (!Number.isSafeInteger(wide) || unitStart + 12 + wide > cursor.limit) break;
            cursor.offset = unitStart + 12 + wide;
            continue;
        }
        const unitEnd = unitStart + 4 + length;
        if (length < 7 || unitEnd > cursor.limit) break;
        const savedLimit = cursor.limit;
        cursor.limit = unitEnd;
        try {
            const version = cursor.u16();
            let abbrevOffset = 0;
            let addressSize = 4;
            if (version === 5) {
                cursor.u8();
                addressSize = cursor.u8();
                abbrevOffset = cursor.u32();
            } else if (version >= 2 && version <= 4) {
                abbrevOffset = cursor.u32();
                addressSize = cursor.u8();
            } else throw new Error("unsupported compile-unit version");
            const absolute = abbrevSection.offset + abbrevOffset;
            let table = tables.get(absolute);
            if (!table) {
                table = $683d3888e3057d3e$var$readAbbreviations(bytes, little, absolute, abbrevSection.offset + abbrevSection.size);
                tables.set(absolute, table);
            }
            const code = cursor.uleb();
            const abbrev = code === 0 ? undefined : table.get(code);
            let compDir;
            let stmtList;
            if (abbrev) for (const attribute of abbrev.attributes){
                if (attribute.form === $683d3888e3057d3e$var$DW_FORM_IMPLICIT_CONST) {
                    if (attribute.name === $683d3888e3057d3e$var$DW_AT_STMT_LIST) stmtList = attribute.constant;
                    continue;
                }
                const value = cursor.form(attribute.form, addressSize, bytes, strings, lineStrings);
                if (attribute.name === $683d3888e3057d3e$var$DW_AT_COMP_DIR && typeof value === "string") compDir = value;
                else if (attribute.name === $683d3888e3057d3e$var$DW_AT_STMT_LIST && typeof value === "number") stmtList = value;
            }
            if (compDir && stmtList !== undefined) found.set(stmtList, compDir);
        } catch  {
        // This unit has no usable compilation directory.
        }
        cursor.limit = savedLimit;
        cursor.offset = unitEnd;
    }
    return found;
}
/**
 * Read one abbreviation table, ending at the zero code.
 * @param {Uint8Array} bytes ELF bytes.
 * @param {boolean} little True for a little-endian image.
 * @param {number} offset File offset of the first abbreviation.
 * @param {number} end Exclusive end of `.debug_abbrev`.
 * @returns {Map<number, Abbrev>} Abbreviation code to attributes.
 */ function $683d3888e3057d3e$var$readAbbreviations(bytes, little, offset, end) {
    const cursor = new $683d3888e3057d3e$var$Cursor(bytes, little, offset, end);
    const table = new Map();
    let code = cursor.uleb();
    while(code !== 0){
        cursor.uleb();
        cursor.u8();
        const attributes = [];
        let name = cursor.uleb();
        let form = cursor.uleb();
        while(name !== 0 || form !== 0){
            const attribute = {
                name: name,
                form: form
            };
            if (form === $683d3888e3057d3e$var$DW_FORM_IMPLICIT_CONST) attribute.constant = cursor.sleb();
            attributes.push(attribute);
            name = cursor.uleb();
            form = cursor.uleb();
        }
        table.set(code, {
            attributes: attributes
        });
        code = cursor.uleb();
    }
    return table;
}
/**
 * Drop empty rows and keep the last row when two start at the same address.
 * @param {LineInterval[]} intervals Unordered rows from every unit.
 * @returns {LineInterval[]} Rows ordered by start address.
 */ function $683d3888e3057d3e$var$orderLines(intervals) {
    const sorted = [
        ...intervals
    ].sort((left, right)=>left.start - right.start || left.end - right.end);
    const ordered = [];
    for (const interval of sorted){
        if (interval.end <= interval.start || !interval.path) continue;
        const previous = ordered[ordered.length - 1];
        if (previous && previous.start === interval.start) ordered[ordered.length - 1] = interval;
        else ordered.push(interval);
    }
    return ordered;
}
/**
 * Section offsets needed to find DWARF tables.
 * @param {Uint8Array} bytes ELF image.
 * @returns {{ little: boolean, addressSize: number, sections: Map<string, Slice> } | null} Layout, or null.
 */ function $683d3888e3057d3e$var$elfLayout(bytes) {
    if (bytes.length < 52 || bytes[0] !== 0x7f || bytes[1] !== 0x45 || bytes[2] !== 0x4c || bytes[3] !== 0x46) return null;
    const elf64 = bytes[4] === 2;
    if (bytes[4] !== 1 && !elf64) return null;
    const little = bytes[5] !== 2;
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    const readU16 = (offset)=>view.getUint16(offset, little);
    const readU32 = (offset)=>view.getUint32(offset, little);
    const readAddr = (offset)=>{
        if (!elf64) return readU32(offset);
        const low = little ? view.getUint32(offset, true) : view.getUint32(offset + 4, false);
        const high = little ? view.getUint32(offset + 4, true) : view.getUint32(offset, false);
        return high * 0x100000000 + low;
    };
    const shoff = readAddr(elf64 ? 40 : 32);
    const shentsize = readU16(elf64 ? 58 : 46);
    const shnum = readU16(elf64 ? 60 : 48);
    const shstrndx = readU16(elf64 ? 62 : 50);
    if (shoff <= 0 || shnum === 0 || shstrndx >= shnum || shentsize < (elf64 ? 64 : 40)) return null;
    if (shoff + shnum * shentsize > bytes.length) return null;
    const readSection = (index)=>{
        const base = shoff + index * shentsize;
        if (elf64) return {
            name: readU32(base),
            offset: readAddr(base + 24),
            size: readAddr(base + 32)
        };
        return {
            name: readU32(base),
            offset: readU32(base + 16),
            size: readU32(base + 20)
        };
    };
    const names = readSection(shstrndx);
    const sections = new Map();
    for(let index = 0; index < shnum; index += 1){
        const section = readSection(index);
        const name = $683d3888e3057d3e$var$readCString(bytes, names.offset + section.name, names.offset + names.size);
        if (name && !sections.has(name)) sections.set(name, {
            offset: section.offset,
            size: section.size
        });
    }
    return {
        little: little,
        addressSize: elf64 ? 8 : 4,
        sections: sections
    };
}
/**
 * Bounds-checked cursor over an ELF image.
 */ class $683d3888e3057d3e$var$Cursor {
    /**
     * @param {Uint8Array} bytes Image bytes.
     * @param {boolean} little True when multi-byte values are little-endian.
     * @param {number} offset First byte to read.
     * @param {number} limit Exclusive end.
     */ constructor(bytes, little, offset, limit){
        this.bytes = bytes;
        this.little = little;
        this.offset = offset;
        this.limit = limit;
    }
    /**
     * @returns {number} The next byte, without consuming it.
     */ peek() {
        this.need(1);
        return this.bytes[this.offset];
    }
    /**
     * @returns {number} The next unsigned byte.
     */ u8() {
        this.need(1);
        const value = this.bytes[this.offset];
        this.offset += 1;
        return value;
    }
    /**
     * @returns {number} The next signed byte.
     */ s8() {
        const value = this.u8();
        return value < 128 ? value : value - 256;
    }
    /**
     * @returns {number} The next unsigned 16-bit value.
     */ u16() {
        this.need(2);
        const view = new DataView(this.bytes.buffer, this.bytes.byteOffset, this.bytes.byteLength);
        const value = view.getUint16(this.offset, this.little);
        this.offset += 2;
        return value;
    }
    /**
     * @returns {number} The next unsigned 32-bit value.
     */ u32() {
        this.need(4);
        const view = new DataView(this.bytes.buffer, this.bytes.byteOffset, this.bytes.byteLength);
        const value = view.getUint32(this.offset, this.little);
        this.offset += 4;
        return value;
    }
    /**
     * @returns {number} The next unsigned 64-bit value, when it fits in a safe integer.
     */ u64() {
        const first = this.u32();
        const second = this.u32();
        return this.little ? second * 0x100000000 + first : first * 0x100000000 + second;
    }
    /**
     * @param {number} size Address width in bytes. 4 and 8 are accepted.
     * @returns {number} The address.
     */ address(size) {
        if (size === 8) return this.u64();
        if (size === 4) return this.u32();
        if (size === 2) return this.u16();
        throw new Error("unsupported address size");
    }
    /**
     * @param {number} count Bytes to move past.
     * @returns {void}
     */ skip(count) {
        this.need(count);
        this.offset += count;
    }
    /**
     * @returns {number} An unsigned LEB128.
     */ uleb() {
        let value = 0;
        let factor = 1;
        let byte = 0;
        do {
            byte = this.u8();
            value += (byte & 0x7f) * factor;
            factor *= 128;
        }while (byte >= 0x80);
        return value;
    }
    /**
     * @returns {number} A signed LEB128.
     */ sleb() {
        let value = 0;
        let factor = 1;
        let byte = 0;
        do {
            byte = this.u8();
            value += (byte & 0x7f) * factor;
            factor *= 128;
        }while (byte >= 0x80);
        if ((byte & 0x40) !== 0) value -= factor;
        return value;
    }
    /**
     * @returns {string} A NUL-terminated string.
     */ cstring() {
        const start = this.offset;
        while(this.offset < this.limit && this.bytes[this.offset] !== 0)this.offset += 1;
        if (this.offset >= this.limit) throw new Error("string is truncated");
        const value = new TextDecoder("utf-8").decode(this.bytes.subarray(start, this.offset));
        this.offset += 1;
        return value;
    }
    /**
     * Consume one attribute form.
     * @param {number} formCode DWARF form code.
     * @param {number} addressSize Width of a `DW_FORM_addr` value.
     * @param {Uint8Array} bytes ELF bytes.
     * @param {Slice | undefined} strings `.debug_str`.
     * @param {Slice | undefined} lineStrings `.debug_line_str`.
     * @returns {string | number | undefined} A string, a number, or nothing for forms with no scalar.
     */ form(formCode, addressSize, bytes, strings, lineStrings) {
        switch(formCode){
            case $683d3888e3057d3e$var$DW_FORM_ADDR:
                return this.address(addressSize);
            case $683d3888e3057d3e$var$DW_FORM_DATA1:
            case $683d3888e3057d3e$var$DW_FORM_FLAG:
            case $683d3888e3057d3e$var$DW_FORM_REF1:
            case $683d3888e3057d3e$var$DW_FORM_STRX1:
            case $683d3888e3057d3e$var$DW_FORM_ADDRX1:
                return this.u8();
            case $683d3888e3057d3e$var$DW_FORM_DATA2:
            case $683d3888e3057d3e$var$DW_FORM_REF2:
            case $683d3888e3057d3e$var$DW_FORM_STRX2:
            case $683d3888e3057d3e$var$DW_FORM_ADDRX2:
                return this.u16();
            case $683d3888e3057d3e$var$DW_FORM_STRX3:
            case $683d3888e3057d3e$var$DW_FORM_ADDRX3:
                {
                    const first = this.u8();
                    const second = this.u8();
                    const third = this.u8();
                    return this.little ? first | second << 8 | third << 16 : first << 16 | second << 8 | third;
                }
            case $683d3888e3057d3e$var$DW_FORM_DATA4:
            case $683d3888e3057d3e$var$DW_FORM_REF4:
            case $683d3888e3057d3e$var$DW_FORM_SEC_OFFSET:
            case $683d3888e3057d3e$var$DW_FORM_STRP_SUP:
            case $683d3888e3057d3e$var$DW_FORM_REF_SUP4:
            case $683d3888e3057d3e$var$DW_FORM_STRX4:
            case $683d3888e3057d3e$var$DW_FORM_ADDRX4:
                return this.u32();
            case $683d3888e3057d3e$var$DW_FORM_DATA8:
            case $683d3888e3057d3e$var$DW_FORM_REF8:
            case $683d3888e3057d3e$var$DW_FORM_REF_SIG8:
            case $683d3888e3057d3e$var$DW_FORM_REF_SUP8:
                return this.u64();
            case $683d3888e3057d3e$var$DW_FORM_DATA16:
                this.skip(16);
                return undefined;
            case $683d3888e3057d3e$var$DW_FORM_STRING:
                return this.cstring();
            case $683d3888e3057d3e$var$DW_FORM_STRP:
                return $683d3888e3057d3e$var$stringAt(bytes, strings, this.u32());
            case $683d3888e3057d3e$var$DW_FORM_LINE_STRP:
                return $683d3888e3057d3e$var$stringAt(bytes, lineStrings, this.u32());
            case $683d3888e3057d3e$var$DW_FORM_BLOCK1:
                this.skip(this.u8());
                return undefined;
            case $683d3888e3057d3e$var$DW_FORM_BLOCK2:
                this.skip(this.u16());
                return undefined;
            case $683d3888e3057d3e$var$DW_FORM_BLOCK4:
                this.skip(this.u32());
                return undefined;
            case $683d3888e3057d3e$var$DW_FORM_BLOCK:
            case $683d3888e3057d3e$var$DW_FORM_EXPRLOC:
                this.skip(this.uleb());
                return undefined;
            case $683d3888e3057d3e$var$DW_FORM_UDATA:
            case $683d3888e3057d3e$var$DW_FORM_REF_UDATA:
            case $683d3888e3057d3e$var$DW_FORM_STRX:
            case $683d3888e3057d3e$var$DW_FORM_ADDRX:
            case $683d3888e3057d3e$var$DW_FORM_LOCLISTX:
            case $683d3888e3057d3e$var$DW_FORM_RNGLISTX:
                return this.uleb();
            case $683d3888e3057d3e$var$DW_FORM_SDATA:
                return this.sleb();
            case $683d3888e3057d3e$var$DW_FORM_REF_ADDR:
                return this.u32();
            case $683d3888e3057d3e$var$DW_FORM_INDIRECT:
                return this.form(this.uleb(), addressSize, bytes, strings, lineStrings);
            case $683d3888e3057d3e$var$DW_FORM_FLAG_PRESENT:
            case $683d3888e3057d3e$var$DW_FORM_IMPLICIT_CONST:
                return undefined;
            default:
                throw new Error("unsupported DWARF form");
        }
    }
    /**
     * @param {number} count Bytes required.
     * @returns {void}
     */ need(count) {
        if (this.offset < 0 || count < 0 || this.offset + count > this.limit) throw new Error("DWARF data is truncated");
    }
}
/**
 * Read a NUL-terminated string that must end inside `end`.
 * @param {Uint8Array} bytes Image bytes.
 * @param {number} offset First byte.
 * @param {number} end Exclusive end.
 * @returns {string} The string, or empty when the offset is outside the section.
 */ function $683d3888e3057d3e$var$readCString(bytes, offset, end) {
    if (offset < 0 || offset >= end || offset >= bytes.length) return "";
    let stop = offset;
    const last = Math.min(end, bytes.length);
    while(stop < last && bytes[stop] !== 0)stop += 1;
    return new TextDecoder("utf-8").decode(bytes.subarray(offset, stop));
}
/**
 * Resolve an offset into a DWARF string section.
 * @param {Uint8Array} bytes Image bytes.
 * @param {Slice | undefined} section String section.
 * @param {number} relative Offset from the start of the section.
 * @returns {string} The string, or empty when the offset is outside the section.
 */ function $683d3888e3057d3e$var$stringAt(bytes, section, relative) {
    if (!section) return "";
    return $683d3888e3057d3e$var$readCString(bytes, section.offset + relative, section.offset + section.size);
}



/**
 * Bounds-checked, endian-aware cursor over one DWARF section or the whole ELF image.
 */ class $ca094bb566060119$export$b6a79797ad180576 {
    /**
     * @param {Uint8Array} bytes Section or image bytes.
     * @param {boolean} little True when multi-byte values are little-endian.
     * @param {number} offset First byte to read.
     * @param {number} limit Exclusive end.
     */ constructor(bytes, little, offset, limit){
        this.bytes = bytes;
        this.little = little;
        this.offset = offset;
        this.limit = limit;
    }
    /**
     * @returns {boolean} True when the cursor has reached `limit`.
     */ get done() {
        return this.offset >= this.limit;
    }
    /**
     * @returns {number} The next byte, without consuming it.
     */ peek() {
        this.need(1);
        return this.bytes[this.offset];
    }
    /**
     * @returns {number} The next unsigned byte.
     */ u8() {
        this.need(1);
        const value = this.bytes[this.offset];
        this.offset += 1;
        return value;
    }
    /**
     * @returns {number} The next signed byte.
     */ s8() {
        const value = this.u8();
        return value < 128 ? value : value - 256;
    }
    /**
     * @returns {number} The next unsigned 16-bit value.
     */ u16() {
        this.need(2);
        const view = new DataView(this.bytes.buffer, this.bytes.byteOffset, this.bytes.byteLength);
        const value = view.getUint16(this.offset, this.little);
        this.offset += 2;
        return value;
    }
    /**
     * @returns {number} The next unsigned 24-bit value.
     */ u24() {
        const first = this.u8();
        const second = this.u8();
        const third = this.u8();
        return this.little ? first | second << 8 | third << 16 : first << 16 | second << 8 | third;
    }
    /**
     * @returns {number} The next unsigned 32-bit value.
     */ u32() {
        this.need(4);
        const view = new DataView(this.bytes.buffer, this.bytes.byteOffset, this.bytes.byteLength);
        const value = view.getUint32(this.offset, this.little);
        this.offset += 4;
        return value;
    }
    /**
     * @returns {number} The next unsigned 64-bit value, when it fits in a safe integer.
     */ u64() {
        const first = this.u32();
        const second = this.u32();
        const value = this.little ? second * 0x100000000 + first : first * 0x100000000 + second;
        if (!Number.isSafeInteger(value)) throw new Error("64-bit DWARF value is too large");
        return value;
    }
    /**
     * True when the next 4-byte or 8-byte address is the all-ones base selector used by `.debug_ranges`.
     * @param {number} size Address width in bytes.
     * @returns {boolean} True for a base-selection entry.
     */ isBaseSelect(size) {
        this.need(size);
        for(let index = 0; index < size; index += 1){
            if (this.bytes[this.offset + index] !== 0xff) return false;
        }
        return true;
    }
    /**
     * @param {number} size Field width in bytes. 1, 2, 3, 4, and 8 are accepted.
     * @returns {number} The unsigned integer.
     */ sized(size) {
        if (size === 1) return this.u8();
        if (size === 2) return this.u16();
        if (size === 3) return this.u24();
        if (size === 4) return this.u32();
        if (size === 8) return this.u64();
        throw new Error("unsupported field size");
    }
    /**
     * @param {number} size Address width in bytes. 4 and 8 are accepted.
     * @returns {number} The address.
     */ address(size) {
        if (size === 4 || size === 8 || size === 2) return this.sized(size);
        throw new Error("unsupported address size");
    }
    /**
     * Read a DWARF offset whose width follows the 32-bit or 64-bit DWARF format.
     * @param {boolean} dwarf64 True for 64-bit DWARF.
     * @returns {number} The offset.
     */ offsetValue(dwarf64) {
        return dwarf64 ? this.u64() : this.u32();
    }
    /**
     * @param {number} count Bytes to move past.
     * @returns {void}
     */ skip(count) {
        this.need(count);
        this.offset += count;
    }
    /**
     * @returns {number} An unsigned LEB128.
     */ uleb() {
        let value = 0;
        let factor = 1;
        let byte = 0;
        do {
            byte = this.u8();
            value += (byte & 0x7f) * factor;
            factor *= 128;
        }while (byte >= 0x80);
        if (!Number.isSafeInteger(value)) throw new Error("ULEB128 is too large");
        return value;
    }
    /**
     * @returns {number} A signed LEB128.
     */ sleb() {
        let value = 0;
        let factor = 1;
        let byte = 0;
        do {
            byte = this.u8();
            value += (byte & 0x7f) * factor;
            factor *= 128;
        }while (byte >= 0x80);
        if ((byte & 0x40) !== 0) value -= factor;
        return value;
    }
    /**
     * @returns {string} A NUL-terminated string.
     */ cstring() {
        const start = this.offset;
        while(this.offset < this.limit && this.bytes[this.offset] !== 0)this.offset += 1;
        if (this.offset >= this.limit) throw new Error("string is truncated");
        const value = new TextDecoder("utf-8").decode(this.bytes.subarray(start, this.offset));
        this.offset += 1;
        return value;
    }
    /**
     * @param {number} count Bytes required.
     * @returns {void}
     */ need(count) {
        if (this.offset < 0 || count < 0 || this.offset + count > this.limit) throw new Error("DWARF data is truncated");
    }
}
function $ca094bb566060119$export$89e23623c6ff6ae7(cursor) {
    const first = cursor.u32();
    if (first === 0xffffffff) return {
        dwarf64: true,
        length: cursor.u64(),
        headerSize: 12
    };
    if (first >= 0xfffffff0) throw new Error("reserved DWARF length");
    return {
        dwarf64: false,
        length: first,
        headerSize: 4
    };
}
function $ca094bb566060119$export$5ec331ca2419b208(section, little, relative) {
    if (!section || relative < 0 || relative >= section.length) return undefined;
    try {
        return new $ca094bb566060119$export$b6a79797ad180576(section, little, relative, section.length).cstring();
    } catch  {
        return undefined;
    }
}


const $ce0b78d3f5030969$var$DW_FORM_IMPLICIT_CONST = 0x21;
function $ce0b78d3f5030969$export$5fd279a7640f9ae8(bytes, little, offset) {
    const cursor = new (0, $ca094bb566060119$export$b6a79797ad180576)(bytes, little, offset, bytes.length);
    const table = new Map();
    let code = cursor.uleb();
    while(code !== 0){
        const tag = cursor.uleb();
        const children = cursor.u8() !== 0;
        const attributes = [];
        let name = cursor.uleb();
        let form = cursor.uleb();
        while(name !== 0 || form !== 0){
            attributes.push({
                name: name,
                form: form,
                implicit: form === $ce0b78d3f5030969$var$DW_FORM_IMPLICIT_CONST ? cursor.sleb() : 0
            });
            name = cursor.uleb();
            form = cursor.uleb();
        }
        table.set(code, {
            tag: tag,
            children: children,
            attributes: attributes
        });
        code = cursor.uleb();
    }
    return table;
}



const $f83756a5a9dbe8fd$var$SHT_NOBITS = 8;
const $f83756a5a9dbe8fd$var$SHF_COMPRESSED = 0x800;
function $f83756a5a9dbe8fd$export$9dcbe1efc0c72003(bytes) {
    if (bytes.length < 52 || bytes[0] !== 0x7f || bytes[1] !== 0x45 || bytes[2] !== 0x4c || bytes[3] !== 0x46) return null;
    const elf64 = bytes[4] === 2;
    if (bytes[4] !== 1 && !elf64) return null;
    const little = bytes[5] !== 2;
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    const readU16 = (offset)=>view.getUint16(offset, little);
    const readU32 = (offset)=>view.getUint32(offset, little);
    const readAddr = (offset)=>{
        if (!elf64) return readU32(offset);
        const low = little ? view.getUint32(offset, true) : view.getUint32(offset + 4, false);
        const high = little ? view.getUint32(offset + 4, true) : view.getUint32(offset, false);
        const value = high * 0x100000000 + low;
        return Number.isSafeInteger(value) ? value : -1;
    };
    const shoff = readAddr(elf64 ? 40 : 32);
    const shentsize = readU16(elf64 ? 58 : 46);
    const shnum = readU16(elf64 ? 60 : 48);
    const shstrndx = readU16(elf64 ? 62 : 50);
    if (shoff <= 0 || shnum === 0 || shstrndx >= shnum || shentsize < (elf64 ? 64 : 40)) return null;
    if (shoff + shnum * shentsize > bytes.length) return null;
    const readSection = (index)=>{
        const base = shoff + index * shentsize;
        if (elf64) return {
            name: readU32(base),
            type: readU32(base + 4),
            flags: readAddr(base + 8),
            addr: readAddr(base + 16),
            offset: readAddr(base + 24),
            size: readAddr(base + 32)
        };
        return {
            name: readU32(base),
            type: readU32(base + 4),
            flags: readU32(base + 8),
            addr: readU32(base + 12),
            offset: readU32(base + 16),
            size: readU32(base + 20)
        };
    };
    const names = readSection(shstrndx);
    if (names.offset < 0 || names.size < 0 || names.offset + names.size > bytes.length) return null;
    const sections = new Map();
    for(let index = 0; index < shnum; index += 1){
        const section = readSection(index);
        if (section.type === $f83756a5a9dbe8fd$var$SHT_NOBITS || (section.flags & $f83756a5a9dbe8fd$var$SHF_COMPRESSED) !== 0) continue;
        if (section.offset < 0 || section.size <= 0 || section.offset + section.size > bytes.length) continue;
        const name = $f83756a5a9dbe8fd$var$readCString(bytes, names.offset + section.name, names.offset + names.size);
        if (name && !sections.has(name)) sections.set(name, {
            offset: section.offset,
            size: section.size,
            addr: section.addr < 0 ? 0 : section.addr
        });
    }
    return {
        little: little,
        addressSize: elf64 ? 8 : 4,
        sections: sections
    };
}
function $f83756a5a9dbe8fd$export$eba6a98267c1bdf9(bytes, layout, name) {
    const slice = layout.sections.get(name);
    if (!slice) return undefined;
    return bytes.subarray(slice.offset, slice.offset + slice.size);
}
/**
 * Read a NUL-terminated string that must end inside `end`.
 * @param {Uint8Array} bytes Image bytes.
 * @param {number} offset First byte.
 * @param {number} end Exclusive end.
 * @returns {string} The string, or empty when the offset is outside the section.
 */ function $f83756a5a9dbe8fd$var$readCString(bytes, offset, end) {
    if (offset < 0 || offset >= end || offset >= bytes.length) return "";
    let stop = offset;
    const last = Math.min(end, bytes.length);
    while(stop < last && bytes[stop] !== 0)stop += 1;
    return new TextDecoder("utf-8").decode(bytes.subarray(offset, stop));
}



const $4aaf04d2a4408453$var$DW_FORM_ADDR = 0x01;
const $4aaf04d2a4408453$var$DW_FORM_BLOCK2 = 0x03;
const $4aaf04d2a4408453$var$DW_FORM_BLOCK4 = 0x04;
const $4aaf04d2a4408453$var$DW_FORM_DATA2 = 0x05;
const $4aaf04d2a4408453$var$DW_FORM_DATA4 = 0x06;
const $4aaf04d2a4408453$var$DW_FORM_DATA8 = 0x07;
const $4aaf04d2a4408453$var$DW_FORM_STRING = 0x08;
const $4aaf04d2a4408453$var$DW_FORM_BLOCK = 0x09;
const $4aaf04d2a4408453$var$DW_FORM_BLOCK1 = 0x0a;
const $4aaf04d2a4408453$var$DW_FORM_DATA1 = 0x0b;
const $4aaf04d2a4408453$var$DW_FORM_FLAG = 0x0c;
const $4aaf04d2a4408453$var$DW_FORM_SDATA = 0x0d;
const $4aaf04d2a4408453$var$DW_FORM_STRP = 0x0e;
const $4aaf04d2a4408453$var$DW_FORM_UDATA = 0x0f;
const $4aaf04d2a4408453$var$DW_FORM_REF_ADDR = 0x10;
const $4aaf04d2a4408453$var$DW_FORM_REF1 = 0x11;
const $4aaf04d2a4408453$var$DW_FORM_REF2 = 0x12;
const $4aaf04d2a4408453$var$DW_FORM_REF4 = 0x13;
const $4aaf04d2a4408453$var$DW_FORM_REF8 = 0x14;
const $4aaf04d2a4408453$var$DW_FORM_REF_UDATA = 0x15;
const $4aaf04d2a4408453$var$DW_FORM_INDIRECT = 0x16;
const $4aaf04d2a4408453$var$DW_FORM_SEC_OFFSET = 0x17;
const $4aaf04d2a4408453$var$DW_FORM_EXPRLOC = 0x18;
const $4aaf04d2a4408453$var$DW_FORM_FLAG_PRESENT = 0x19;
const $4aaf04d2a4408453$var$DW_FORM_STRX = 0x1a;
const $4aaf04d2a4408453$var$DW_FORM_ADDRX = 0x1b;
const $4aaf04d2a4408453$var$DW_FORM_DATA16 = 0x1e;
const $4aaf04d2a4408453$var$DW_FORM_LINE_STRP = 0x1f;
const $4aaf04d2a4408453$var$DW_FORM_IMPLICIT_CONST = 0x21;
const $4aaf04d2a4408453$var$DW_FORM_STRX1 = 0x25;
const $4aaf04d2a4408453$var$DW_FORM_STRX2 = 0x26;
const $4aaf04d2a4408453$var$DW_FORM_STRX3 = 0x27;
const $4aaf04d2a4408453$var$DW_FORM_STRX4 = 0x28;
const $4aaf04d2a4408453$var$DW_LNCT_PATH = 0x1;
const $4aaf04d2a4408453$var$DW_LNCT_DIRECTORY_INDEX = 0x2;
const $4aaf04d2a4408453$var$DW_LNS_COPY = 1;
const $4aaf04d2a4408453$var$DW_LNS_ADVANCE_PC = 2;
const $4aaf04d2a4408453$var$DW_LNS_ADVANCE_LINE = 3;
const $4aaf04d2a4408453$var$DW_LNS_SET_FILE = 4;
const $4aaf04d2a4408453$var$DW_LNS_SET_COLUMN = 5;
const $4aaf04d2a4408453$var$DW_LNS_NEGATE_STMT = 6;
const $4aaf04d2a4408453$var$DW_LNS_SET_BASIC_BLOCK = 7;
const $4aaf04d2a4408453$var$DW_LNS_CONST_ADD_PC = 8;
const $4aaf04d2a4408453$var$DW_LNS_FIXED_ADVANCE_PC = 9;
const $4aaf04d2a4408453$var$DW_LNS_SET_PROLOGUE_END = 10;
const $4aaf04d2a4408453$var$DW_LNS_SET_EPILOGUE_BEGIN = 11;
const $4aaf04d2a4408453$var$DW_LNS_SET_ISA = 12;
const $4aaf04d2a4408453$var$DW_LNE_END_SEQUENCE = 1;
const $4aaf04d2a4408453$var$DW_LNE_SET_ADDRESS = 2;
const $4aaf04d2a4408453$var$DW_LNE_DEFINE_FILE = 3;
const $4aaf04d2a4408453$var$DW_LNE_SET_DISCRIMINATOR = 4;
class $4aaf04d2a4408453$export$f36df3de9c7a585c {
    /**
     * @param {LineSections} sections Line and string sections.
     * @param {number} offset `DW_AT_stmt_list` offset into `.debug_line`.
     * @param {string} compDir Compilation directory for DWARF 4 directory index 0.
     * @param {number} strOffsetsBase DWARF 5 `DW_AT_str_offsets_base`, or the default header size.
     * @param {number} elfAddressSize Address width of the ELF, used by DWARF 2–4 line units.
     */ constructor(sections, offset, compDir, strOffsetsBase = 8, elfAddressSize = 4){
        const cursor = new (0, $ca094bb566060119$export$b6a79797ad180576)(sections.line, sections.little, offset, sections.line.length);
        const initial = (0, $ca094bb566060119$export$89e23623c6ff6ae7)(cursor);
        const end = cursor.offset + initial.length;
        if (end > cursor.limit) throw new Error("line unit overruns .debug_line");
        cursor.limit = end;
        const version = cursor.u16();
        let addressSize = elfAddressSize;
        let segmentSize = 0;
        if (version === 5) {
            addressSize = cursor.u8();
            segmentSize = cursor.u8();
        } else if (version !== 4 && version !== 3 && version !== 2) throw new Error("unsupported line-table version");
        const headerLength = cursor.offsetValue(initial.dwarf64);
        const programStart = cursor.offset + headerLength;
        if (programStart > cursor.limit) throw new Error("line header overruns its unit");
        const minInstruction = cursor.u8() || 1;
        const maxOperations = version >= 4 ? cursor.u8() || 1 : 1;
        cursor.u8();
        const lineBase = cursor.s8();
        const lineRange = cursor.u8();
        const opcodeBase = cursor.u8();
        if (lineRange === 0 || opcodeBase < 1) throw new Error("line header is not usable");
        const operandCounts = [];
        for(let index = 1; index < opcodeBase; index += 1)operandCounts.push(cursor.u8());
        const directories = [];
        const entries = [];
        if (version >= 5) {
            for (const entry of $4aaf04d2a4408453$var$readEntries(cursor, sections, addressSize, initial.dwarf64, strOffsetsBase))directories.push(entry.path);
            for (const entry of $4aaf04d2a4408453$var$readEntries(cursor, sections, addressSize, initial.dwarf64, strOffsetsBase))entries.push({
                name: entry.path,
                directory: entry.directory
            });
        } else {
            directories.push(compDir);
            while(cursor.offset < programStart && cursor.peek() !== 0)directories.push(cursor.cstring());
            cursor.u8();
            entries.push({
                name: "",
                directory: 0
            });
            while(cursor.offset < programStart && cursor.peek() !== 0){
                const name = cursor.cstring();
                const directory = cursor.uleb();
                cursor.uleb();
                cursor.uleb();
                entries.push({
                    name: name,
                    directory: directory
                });
            }
            cursor.u8();
        }
        if (cursor.offset > programStart) throw new Error("line header does not match its length");
        this.files = entries.map((file)=>$4aaf04d2a4408453$var$sourcePath(directories, file));
        cursor.offset = programStart;
        this.sequences = $4aaf04d2a4408453$var$runProgram(cursor, {
            version: version,
            addressSize: addressSize,
            segmentSize: segmentSize,
            minInstruction: minInstruction,
            maxOperations: maxOperations,
            lineBase: lineBase,
            lineRange: lineRange,
            opcodeBase: opcodeBase,
            operandCounts: operandCounts,
            directories: directories,
            files: entries
        });
    }
    /**
     * File identified by index, as referenced by `DW_AT_call_file` and line rows.
     * @param {number} index File register or `DW_AT_call_file` value.
     * @returns {string | undefined} The path, when the index is in the table.
     */ file(index) {
        const path = this.files[index];
        return path ? path : undefined;
    }
    /**
     * The source line an address comes from.
     * @param {number} address Program counter.
     * @returns {{ file: string | undefined, line: number } | undefined} Covering row, when one exists.
     */ find(address) {
        for (const sequence of this.sequences){
            if (address < sequence.start || address >= sequence.end) continue;
            const rows = sequence.rows;
            let low = 0;
            let high = rows.length;
            while(low < high){
                const mid = low + high >>> 1;
                if (rows[mid].address <= address) low = mid + 1;
                else high = mid;
            }
            const row = rows[low - 1];
            if (row) return {
                file: this.file(row.file),
                line: row.line
            };
        }
        return undefined;
    }
}
/**
 * Execute a line-number program and collect address-ordered sequences.
 * @param {Cursor} cursor Start of the opcode stream.
 * @param {ProgramHeader} header Registers and file table for this unit.
 * @returns {Sequence[]} Sequences ordered by start address.
 */ function $4aaf04d2a4408453$var$runProgram(cursor, header) {
    var _a;
    const reset = ()=>({
            address: 0,
            opIndex: 0,
            file: header.version >= 5 ? 0 : 1,
            line: 1
        });
    let state = reset();
    let rows = [];
    const sequences = [];
    const advance = (operationAdvance)=>{
        state.address += header.minInstruction * Math.floor((state.opIndex + operationAdvance) / header.maxOperations);
        state.opIndex = (state.opIndex + operationAdvance) % header.maxOperations;
    };
    const emit = ()=>{
        rows.push({
            address: state.address,
            file: state.file,
            line: state.line
        });
    };
    while(cursor.offset < cursor.limit){
        const opcode = cursor.u8();
        if (opcode === 0) {
            const length = cursor.uleb();
            const extendedEnd = cursor.offset + length;
            if (extendedEnd > cursor.limit) throw new Error("extended opcode overruns its unit");
            const extended = cursor.u8();
            if (extended === $4aaf04d2a4408453$var$DW_LNE_END_SEQUENCE) {
                emit();
                if (rows.length > 0) sequences.push({
                    start: rows[0].address,
                    end: state.address,
                    rows: rows
                });
                rows = [];
                state = reset();
            } else if (extended === $4aaf04d2a4408453$var$DW_LNE_SET_ADDRESS) {
                if (header.segmentSize) cursor.skip(header.segmentSize);
                state.address = cursor.address(header.addressSize);
                state.opIndex = 0;
            } else if (extended === $4aaf04d2a4408453$var$DW_LNE_DEFINE_FILE) {
                const name = cursor.cstring();
                const directory = cursor.uleb();
                cursor.uleb();
                cursor.uleb();
                header.files.push({
                    name: name,
                    directory: directory
                });
            } else if (extended === $4aaf04d2a4408453$var$DW_LNE_SET_DISCRIMINATOR) cursor.uleb();
            cursor.offset = extendedEnd;
            continue;
        }
        if (opcode < header.opcodeBase) {
            switch(opcode){
                case $4aaf04d2a4408453$var$DW_LNS_COPY:
                    emit();
                    break;
                case $4aaf04d2a4408453$var$DW_LNS_ADVANCE_PC:
                    advance(cursor.uleb());
                    break;
                case $4aaf04d2a4408453$var$DW_LNS_ADVANCE_LINE:
                    state.line += cursor.sleb();
                    break;
                case $4aaf04d2a4408453$var$DW_LNS_SET_FILE:
                    state.file = cursor.uleb();
                    break;
                case $4aaf04d2a4408453$var$DW_LNS_SET_COLUMN:
                    cursor.uleb();
                    break;
                case $4aaf04d2a4408453$var$DW_LNS_NEGATE_STMT:
                case $4aaf04d2a4408453$var$DW_LNS_SET_BASIC_BLOCK:
                case $4aaf04d2a4408453$var$DW_LNS_SET_PROLOGUE_END:
                case $4aaf04d2a4408453$var$DW_LNS_SET_EPILOGUE_BEGIN:
                    break;
                case $4aaf04d2a4408453$var$DW_LNS_CONST_ADD_PC:
                    advance(Math.floor((255 - header.opcodeBase) / header.lineRange));
                    break;
                case $4aaf04d2a4408453$var$DW_LNS_FIXED_ADVANCE_PC:
                    state.address += cursor.u16();
                    state.opIndex = 0;
                    break;
                case $4aaf04d2a4408453$var$DW_LNS_SET_ISA:
                    cursor.uleb();
                    break;
                default:
                    {
                        const count = (_a = header.operandCounts[opcode - 1]) !== null && _a !== void 0 ? _a : 0;
                        for(let index = 0; index < count; index += 1)cursor.uleb();
                    }
            }
            continue;
        }
        const adjusted = opcode - header.opcodeBase;
        advance(Math.floor(adjusted / header.lineRange));
        state.line += header.lineBase + adjusted % header.lineRange;
        emit();
    }
    return sequences.sort((left, right)=>left.start - right.start);
}
/**
 * Read a DWARF 5 directory or file table.
 * @param {Cursor} cursor Header cursor.
 * @param {LineSections} sections String sections.
 * @param {number} addressSize Address width used by `DW_FORM_addr` entries.
 * @param {boolean} dwarf64 True for 64-bit DWARF.
 * @param {number} strOffsetsBase Offset of this unit's contributions in `.debug_str_offsets`.
 * @returns {Array<{ path: string, directory: number }>} Table entries.
 */ function $4aaf04d2a4408453$var$readEntries(cursor, sections, addressSize, dwarf64, strOffsetsBase) {
    const formats = [];
    const formatCount = cursor.u8();
    for(let index = 0; index < formatCount; index += 1)formats.push({
        content: cursor.uleb(),
        form: cursor.uleb()
    });
    const count = cursor.uleb();
    const entries = [];
    for(let index = 0; index < count; index += 1){
        let path = "";
        let directory = 0;
        for (const format of formats){
            const value = $4aaf04d2a4408453$var$readLineForm(cursor, format.form, sections, addressSize, dwarf64, strOffsetsBase);
            if (format.content === $4aaf04d2a4408453$var$DW_LNCT_PATH && typeof value === "string") path = value;
            else if (format.content === $4aaf04d2a4408453$var$DW_LNCT_DIRECTORY_INDEX && typeof value === "number") directory = value;
        }
        entries.push({
            path: path,
            directory: directory
        });
    }
    return entries;
}
/**
 * Consume one line-table header form.
 * @param {Cursor} cursor Header cursor.
 * @param {number} form DWARF form code.
 * @param {LineSections} sections String sections.
 * @param {number} addressSize Width of a `DW_FORM_addr` value.
 * @param {boolean} dwarf64 True for 64-bit DWARF.
 * @param {number} strOffsetsBase Offset of this unit's contributions in `.debug_str_offsets`.
 * @returns {string | number | undefined} A string, a number, or nothing for forms with no scalar.
 */ function $4aaf04d2a4408453$var$readLineForm(cursor, form, sections, addressSize, dwarf64, strOffsetsBase) {
    var _a, _b;
    switch(form){
        case $4aaf04d2a4408453$var$DW_FORM_STRING:
            return cursor.cstring();
        case $4aaf04d2a4408453$var$DW_FORM_STRP:
            return (_a = (0, $ca094bb566060119$export$5ec331ca2419b208)(sections.str, sections.little, cursor.offsetValue(dwarf64))) !== null && _a !== void 0 ? _a : "";
        case $4aaf04d2a4408453$var$DW_FORM_LINE_STRP:
            return (_b = (0, $ca094bb566060119$export$5ec331ca2419b208)(sections.lineStr, sections.little, cursor.offsetValue(dwarf64))) !== null && _b !== void 0 ? _b : "";
        case $4aaf04d2a4408453$var$DW_FORM_DATA1:
        case $4aaf04d2a4408453$var$DW_FORM_FLAG:
            return cursor.u8();
        case $4aaf04d2a4408453$var$DW_FORM_DATA2:
            return cursor.u16();
        case $4aaf04d2a4408453$var$DW_FORM_DATA4:
        case $4aaf04d2a4408453$var$DW_FORM_SEC_OFFSET:
            return form === $4aaf04d2a4408453$var$DW_FORM_SEC_OFFSET ? cursor.offsetValue(dwarf64) : cursor.u32();
        case $4aaf04d2a4408453$var$DW_FORM_DATA8:
            return cursor.u64();
        case $4aaf04d2a4408453$var$DW_FORM_UDATA:
        case $4aaf04d2a4408453$var$DW_FORM_STRX:
            return $4aaf04d2a4408453$var$resolveStrx(cursor.uleb(), form, sections, dwarf64, strOffsetsBase);
        case $4aaf04d2a4408453$var$DW_FORM_STRX1:
            return $4aaf04d2a4408453$var$resolveStrx(cursor.u8(), form, sections, dwarf64, strOffsetsBase);
        case $4aaf04d2a4408453$var$DW_FORM_STRX2:
            return $4aaf04d2a4408453$var$resolveStrx(cursor.u16(), form, sections, dwarf64, strOffsetsBase);
        case $4aaf04d2a4408453$var$DW_FORM_STRX3:
            return $4aaf04d2a4408453$var$resolveStrx(cursor.u24(), form, sections, dwarf64, strOffsetsBase);
        case $4aaf04d2a4408453$var$DW_FORM_STRX4:
            return $4aaf04d2a4408453$var$resolveStrx(cursor.u32(), form, sections, dwarf64, strOffsetsBase);
        case $4aaf04d2a4408453$var$DW_FORM_DATA16:
            cursor.skip(16);
            return undefined;
        case $4aaf04d2a4408453$var$DW_FORM_BLOCK:
        case $4aaf04d2a4408453$var$DW_FORM_EXPRLOC:
            cursor.skip(cursor.uleb());
            return undefined;
        case $4aaf04d2a4408453$var$DW_FORM_BLOCK1:
            cursor.skip(cursor.u8());
            return undefined;
        case $4aaf04d2a4408453$var$DW_FORM_BLOCK2:
            cursor.skip(cursor.u16());
            return undefined;
        case $4aaf04d2a4408453$var$DW_FORM_BLOCK4:
            cursor.skip(cursor.u32());
            return undefined;
        case $4aaf04d2a4408453$var$DW_FORM_ADDR:
            return cursor.address(addressSize);
        case $4aaf04d2a4408453$var$DW_FORM_SDATA:
            return cursor.sleb();
        case $4aaf04d2a4408453$var$DW_FORM_REF1:
            return cursor.u8();
        case $4aaf04d2a4408453$var$DW_FORM_REF2:
            return cursor.u16();
        case $4aaf04d2a4408453$var$DW_FORM_REF4:
            return cursor.u32();
        case $4aaf04d2a4408453$var$DW_FORM_REF8:
        case $4aaf04d2a4408453$var$DW_FORM_REF_ADDR:
            return form === $4aaf04d2a4408453$var$DW_FORM_REF_ADDR ? cursor.offsetValue(dwarf64) : cursor.u64();
        case $4aaf04d2a4408453$var$DW_FORM_REF_UDATA:
        case $4aaf04d2a4408453$var$DW_FORM_ADDRX:
            return cursor.uleb();
        case $4aaf04d2a4408453$var$DW_FORM_INDIRECT:
            return $4aaf04d2a4408453$var$readLineForm(cursor, cursor.uleb(), sections, addressSize, dwarf64, strOffsetsBase);
        case $4aaf04d2a4408453$var$DW_FORM_FLAG_PRESENT:
        case $4aaf04d2a4408453$var$DW_FORM_IMPLICIT_CONST:
            return undefined;
        default:
            throw new Error("unsupported form in a line table header");
    }
}
/**
 * Resolve a `DW_FORM_strx` index through `.debug_str_offsets`.
 * @param {number} index Index into the unit's offset contribution.
 * @param {number} form Form that produced `index`. `DW_FORM_udata` is returned as a number.
 * @param {LineSections} sections String sections.
 * @param {boolean} dwarf64 True for 64-bit DWARF.
 * @param {number} strOffsetsBase Offset of this unit's contributions in `.debug_str_offsets`.
 * @returns {string | number} The string, or the raw index for `DW_FORM_udata`.
 */ function $4aaf04d2a4408453$var$resolveStrx(index, form, sections, dwarf64, strOffsetsBase) {
    var _a;
    if (form === $4aaf04d2a4408453$var$DW_FORM_UDATA) return index;
    if (!sections.strOffsets || !sections.str) return "";
    const width = dwarf64 ? 8 : 4;
    const at = strOffsetsBase + index * width;
    if (at + width > sections.strOffsets.length) return "";
    const cursor = new (0, $ca094bb566060119$export$b6a79797ad180576)(sections.strOffsets, sections.little, at, sections.strOffsets.length);
    return (_a = (0, $ca094bb566060119$export$5ec331ca2419b208)(sections.str, sections.little, cursor.offsetValue(dwarf64))) !== null && _a !== void 0 ? _a : "";
}
/**
 * Join a file entry with its directory the way addr2line prints it.
 * An absolute file name is kept. Relative names are not normalized.
 * @param {string[]} directories Directory paths.
 * @param {SourceFile} file File table entry.
 * @returns {string} The path, or empty when the file has no name.
 */ function $4aaf04d2a4408453$var$sourcePath(directories, file) {
    var _a;
    if (!file.name) return "";
    if (file.name.startsWith("/") || /^[A-Za-z]:[\\/]/.test(file.name)) return file.name;
    const directory = (_a = directories[file.directory]) !== null && _a !== void 0 ? _a : "";
    if (!directory) return file.name;
    const separator = directory.endsWith("/") || directory.endsWith("\\") ? "" : "/";
    return `${directory}${separator}${file.name}`;
}


const $8ec31cb305a1064f$var$DW_TAG_CLASS_TYPE = 0x02;
const $8ec31cb305a1064f$var$DW_TAG_LEXICAL_BLOCK = 0x0b;
const $8ec31cb305a1064f$var$DW_TAG_COMPILE_UNIT = 0x11;
const $8ec31cb305a1064f$var$DW_TAG_STRUCTURE_TYPE = 0x13;
const $8ec31cb305a1064f$var$DW_TAG_UNION_TYPE = 0x17;
const $8ec31cb305a1064f$var$DW_TAG_INLINED_SUBROUTINE = 0x1d;
const $8ec31cb305a1064f$var$DW_TAG_SUBPROGRAM = 0x2e;
const $8ec31cb305a1064f$var$DW_TAG_NAMESPACE = 0x39;
const $8ec31cb305a1064f$var$DW_TAG_PARTIAL_UNIT = 0x3c;
const $8ec31cb305a1064f$var$DW_TAG_CALL_SITE = 0x48;
const $8ec31cb305a1064f$var$DW_TAG_GNU_CALL_SITE = 0x4109;
const $8ec31cb305a1064f$var$DW_AT_NAME = 0x03;
const $8ec31cb305a1064f$var$DW_AT_STMT_LIST = 0x10;
const $8ec31cb305a1064f$var$DW_AT_LOW_PC = 0x11;
const $8ec31cb305a1064f$var$DW_AT_HIGH_PC = 0x12;
const $8ec31cb305a1064f$var$DW_AT_COMP_DIR = 0x1b;
const $8ec31cb305a1064f$var$DW_AT_ABSTRACT_ORIGIN = 0x31;
const $8ec31cb305a1064f$var$DW_AT_SPECIFICATION = 0x47;
const $8ec31cb305a1064f$var$DW_AT_RANGES = 0x55;
const $8ec31cb305a1064f$var$DW_AT_CALL_FILE = 0x58;
const $8ec31cb305a1064f$var$DW_AT_CALL_LINE = 0x59;
const $8ec31cb305a1064f$var$DW_AT_STR_OFFSETS_BASE = 0x72;
const $8ec31cb305a1064f$var$DW_AT_ADDR_BASE = 0x73;
const $8ec31cb305a1064f$var$DW_AT_RNGLISTS_BASE = 0x74;
const $8ec31cb305a1064f$var$DW_AT_CALL_RETURN_PC = 0x7d;
const $8ec31cb305a1064f$var$DW_AT_CALL_ORIGIN = 0x7f;
const $8ec31cb305a1064f$var$DW_AT_CALL_PC = 0x81;
const $8ec31cb305a1064f$var$DW_AT_CALL_TAIL_CALL = 0x82;
const $8ec31cb305a1064f$var$DW_AT_GNU_TAIL_CALL = 0x2115;
const $8ec31cb305a1064f$var$DW_UT_COMPILE = 0x01;
const $8ec31cb305a1064f$var$DW_UT_TYPE = 0x02;
const $8ec31cb305a1064f$var$DW_UT_SKELETON = 0x04;
const $8ec31cb305a1064f$var$DW_UT_SPLIT_COMPILE = 0x05;
const $8ec31cb305a1064f$var$DW_UT_SPLIT_TYPE = 0x06;
const $8ec31cb305a1064f$var$DW_FORM_ADDR = 0x01;
const $8ec31cb305a1064f$var$DW_FORM_BLOCK2 = 0x03;
const $8ec31cb305a1064f$var$DW_FORM_BLOCK4 = 0x04;
const $8ec31cb305a1064f$var$DW_FORM_DATA2 = 0x05;
const $8ec31cb305a1064f$var$DW_FORM_DATA4 = 0x06;
const $8ec31cb305a1064f$var$DW_FORM_DATA8 = 0x07;
const $8ec31cb305a1064f$var$DW_FORM_STRING = 0x08;
const $8ec31cb305a1064f$var$DW_FORM_BLOCK = 0x09;
const $8ec31cb305a1064f$var$DW_FORM_BLOCK1 = 0x0a;
const $8ec31cb305a1064f$var$DW_FORM_DATA1 = 0x0b;
const $8ec31cb305a1064f$var$DW_FORM_FLAG = 0x0c;
const $8ec31cb305a1064f$var$DW_FORM_SDATA = 0x0d;
const $8ec31cb305a1064f$var$DW_FORM_STRP = 0x0e;
const $8ec31cb305a1064f$var$DW_FORM_UDATA = 0x0f;
const $8ec31cb305a1064f$var$DW_FORM_REF_ADDR = 0x10;
const $8ec31cb305a1064f$var$DW_FORM_REF1 = 0x11;
const $8ec31cb305a1064f$var$DW_FORM_REF2 = 0x12;
const $8ec31cb305a1064f$var$DW_FORM_REF4 = 0x13;
const $8ec31cb305a1064f$var$DW_FORM_REF8 = 0x14;
const $8ec31cb305a1064f$var$DW_FORM_REF_UDATA = 0x15;
const $8ec31cb305a1064f$var$DW_FORM_INDIRECT = 0x16;
const $8ec31cb305a1064f$var$DW_FORM_SEC_OFFSET = 0x17;
const $8ec31cb305a1064f$var$DW_FORM_EXPRLOC = 0x18;
const $8ec31cb305a1064f$var$DW_FORM_FLAG_PRESENT = 0x19;
const $8ec31cb305a1064f$var$DW_FORM_STRX = 0x1a;
const $8ec31cb305a1064f$var$DW_FORM_ADDRX = 0x1b;
const $8ec31cb305a1064f$var$DW_FORM_REF_SUP4 = 0x1c;
const $8ec31cb305a1064f$var$DW_FORM_STRP_SUP = 0x1d;
const $8ec31cb305a1064f$var$DW_FORM_DATA16 = 0x1e;
const $8ec31cb305a1064f$var$DW_FORM_LINE_STRP = 0x1f;
const $8ec31cb305a1064f$var$DW_FORM_REF_SIG8 = 0x20;
const $8ec31cb305a1064f$var$DW_FORM_IMPLICIT_CONST = 0x21;
const $8ec31cb305a1064f$var$DW_FORM_LOCLISTX = 0x22;
const $8ec31cb305a1064f$var$DW_FORM_RNGLISTX = 0x23;
const $8ec31cb305a1064f$var$DW_FORM_REF_SUP8 = 0x24;
const $8ec31cb305a1064f$var$DW_FORM_STRX1 = 0x25;
const $8ec31cb305a1064f$var$DW_FORM_STRX2 = 0x26;
const $8ec31cb305a1064f$var$DW_FORM_STRX3 = 0x27;
const $8ec31cb305a1064f$var$DW_FORM_STRX4 = 0x28;
const $8ec31cb305a1064f$var$DW_FORM_ADDRX1 = 0x29;
const $8ec31cb305a1064f$var$DW_FORM_ADDRX2 = 0x2a;
const $8ec31cb305a1064f$var$DW_FORM_ADDRX3 = 0x2b;
const $8ec31cb305a1064f$var$DW_FORM_ADDRX4 = 0x2c;
/** A form whose value is a CU-relative reference to another entry. */ const $8ec31cb305a1064f$var$LOCAL_REFS = new Set([
    $8ec31cb305a1064f$var$DW_FORM_REF1,
    $8ec31cb305a1064f$var$DW_FORM_REF2,
    $8ec31cb305a1064f$var$DW_FORM_REF4,
    $8ec31cb305a1064f$var$DW_FORM_REF8,
    $8ec31cb305a1064f$var$DW_FORM_REF_UDATA
]);
/** Forms whose value indexes `.debug_str_offsets`. */ const $8ec31cb305a1064f$var$STRX = new Set([
    $8ec31cb305a1064f$var$DW_FORM_STRX,
    $8ec31cb305a1064f$var$DW_FORM_STRX1,
    $8ec31cb305a1064f$var$DW_FORM_STRX2,
    $8ec31cb305a1064f$var$DW_FORM_STRX3,
    $8ec31cb305a1064f$var$DW_FORM_STRX4
]);
/** Forms whose value indexes `.debug_addr`. */ const $8ec31cb305a1064f$var$ADDRX = new Set([
    $8ec31cb305a1064f$var$DW_FORM_ADDRX,
    $8ec31cb305a1064f$var$DW_FORM_ADDRX1,
    $8ec31cb305a1064f$var$DW_FORM_ADDRX2,
    $8ec31cb305a1064f$var$DW_FORM_ADDRX3,
    $8ec31cb305a1064f$var$DW_FORM_ADDRX4
]);
/** Forms of the constant class, which make `DW_AT_high_pc` a length. */ const $8ec31cb305a1064f$var$CONSTANTS = new Set([
    $8ec31cb305a1064f$var$DW_FORM_DATA1,
    $8ec31cb305a1064f$var$DW_FORM_DATA2,
    $8ec31cb305a1064f$var$DW_FORM_DATA4,
    $8ec31cb305a1064f$var$DW_FORM_DATA8,
    $8ec31cb305a1064f$var$DW_FORM_SDATA,
    $8ec31cb305a1064f$var$DW_FORM_UDATA,
    $8ec31cb305a1064f$var$DW_FORM_IMPLICIT_CONST
]);
/**
 * A compilation unit of `.debug_info`. Only its first entry is read up front;
 * the entry tree and the line table are read the first time an address in
 * the unit is looked up.
 */ class $8ec31cb305a1064f$var$Unit {
    /**
     * @param {Dwarf} dwarf Owning reader.
     * @param {number} offset Start of this unit in `.debug_info`.
     */ constructor(dwarf, offset){
        var _a;
        this.dwarf = dwarf;
        this.offset = offset;
        const cursor = new (0, $ca094bb566060119$export$b6a79797ad180576)(dwarf.sections.info, dwarf.sections.little, offset, dwarf.sections.info.length);
        const initial = (0, $ca094bb566060119$export$89e23623c6ff6ae7)(cursor);
        this.dwarf64 = initial.dwarf64;
        this.end = cursor.offset + initial.length;
        if (this.end > dwarf.sections.info.length) throw new Error("compile unit overruns .debug_info");
        cursor.limit = this.end;
        this.version = cursor.u16();
        let unitType = $8ec31cb305a1064f$var$DW_UT_COMPILE;
        let abbrevOffset;
        if (this.version >= 5) {
            unitType = cursor.u8();
            this.addressSize = cursor.u8();
            abbrevOffset = cursor.offsetValue(this.dwarf64);
            this.skipUnitHeader(cursor, unitType);
        } else {
            abbrevOffset = cursor.offsetValue(this.dwarf64);
            this.addressSize = cursor.u8();
        }
        this.firstDie = cursor.offset;
        this.abbrevs = dwarf.abbrevs(abbrevOffset);
        this.root = (_a = this.readDie(cursor, undefined)) !== null && _a !== void 0 ? _a : {
            offset: this.firstDie,
            tag: 0,
            attrs: new Map(),
            parent: undefined,
            children: [],
            hasChildren: false
        };
        const isCode = this.root.tag === $8ec31cb305a1064f$var$DW_TAG_COMPILE_UNIT || this.root.tag === $8ec31cb305a1064f$var$DW_TAG_PARTIAL_UNIT;
        this.ranges = isCode ? this.rangesOf(this.root) : [];
    }
    /**
     * The entry at a `.debug_info` offset inside this unit.
     * @param {number} offset DIE offset.
     * @returns {Die | undefined} The DIE, when it belongs to this unit.
     */ die(offset) {
        return this.treeMap().get(offset);
    }
    /**
     * The root DIE, after the rest of the unit has been read.
     * @returns {Die} Compilation-unit root.
     */ tree() {
        this.treeMap();
        return this.root;
    }
    /**
     * Line table for this unit, parsed on first use.
     * @returns {LineTable | undefined} The table, when `DW_AT_stmt_list` is present and readable.
     */ lineTable() {
        var _a, _b, _c;
        if (this.lines === undefined) {
            const stmtList = this.number(this.root, $8ec31cb305a1064f$var$DW_AT_STMT_LIST);
            const line = this.dwarf.sections.line;
            if (stmtList === undefined || line === undefined) this.lines = null;
            else try {
                this.lines = new (0, $4aaf04d2a4408453$export$f36df3de9c7a585c)({
                    little: this.dwarf.sections.little,
                    line: line,
                    str: this.dwarf.sections.str,
                    lineStr: this.dwarf.sections.lineStr,
                    strOffsets: this.dwarf.sections.strOffsets
                }, stmtList, (_a = this.string(this.root, $8ec31cb305a1064f$var$DW_AT_COMP_DIR)) !== null && _a !== void 0 ? _a : "", (_b = this.number(this.root, $8ec31cb305a1064f$var$DW_AT_STR_OFFSETS_BASE)) !== null && _b !== void 0 ? _b : this.dwarf64 ? 16 : 8, this.addressSize);
            } catch  {
                this.lines = null;
            }
        }
        return (_c = this.lines) !== null && _c !== void 0 ? _c : undefined;
    }
    /**
     * String attribute, resolving `strp`, `line_strp`, and DWARF 5 `strx` forms.
     * @param {Die} die DIE that holds the attribute.
     * @param {number} name Attribute name.
     * @returns {string | undefined} The string, when the attribute is a string.
     */ string(die, name) {
        var _a;
        const attr = die.attrs.get(name);
        if (attr === undefined) return undefined;
        if (typeof attr.value === "string") return attr.value;
        const sections = this.dwarf.sections;
        if ($8ec31cb305a1064f$var$STRX.has(attr.form)) {
            const base = (_a = this.number(this.root, $8ec31cb305a1064f$var$DW_AT_STR_OFFSETS_BASE)) !== null && _a !== void 0 ? _a : this.dwarf64 ? 16 : 8;
            if (sections.strOffsets === undefined || sections.str === undefined) return undefined;
            const width = this.dwarf64 ? 8 : 4;
            const at = base + attr.value * width;
            if (at + width > sections.strOffsets.length) return undefined;
            const cursor = new (0, $ca094bb566060119$export$b6a79797ad180576)(sections.strOffsets, sections.little, at, sections.strOffsets.length);
            return (0, $ca094bb566060119$export$5ec331ca2419b208)(sections.str, sections.little, cursor.offsetValue(this.dwarf64));
        }
        if (attr.form === $8ec31cb305a1064f$var$DW_FORM_STRP) return (0, $ca094bb566060119$export$5ec331ca2419b208)(sections.str, sections.little, attr.value);
        if (attr.form === $8ec31cb305a1064f$var$DW_FORM_LINE_STRP) return (0, $ca094bb566060119$export$5ec331ca2419b208)(sections.lineStr, sections.little, attr.value);
        return undefined;
    }
    /**
     * The `.debug_info` offset an attribute of reference class points at.
     * @param {Die} die DIE that holds the attribute.
     * @param {number} name Attribute name.
     * @returns {number | undefined} Absolute `.debug_info` offset.
     */ reference(die, name) {
        const attr = die.attrs.get(name);
        if (attr === undefined || typeof attr.value !== "number") return undefined;
        if ($8ec31cb305a1064f$var$LOCAL_REFS.has(attr.form)) return this.offset + attr.value;
        if (attr.form === $8ec31cb305a1064f$var$DW_FORM_REF_ADDR) return attr.value;
        return undefined;
    }
    /**
     * Numeric attribute value.
     * @param {Die} die DIE that holds the attribute.
     * @param {number} name Attribute name.
     * @returns {number | undefined} The number, when the attribute is numeric.
     */ number(die, name) {
        var _a;
        const value = (_a = die.attrs.get(name)) === null || _a === void 0 ? void 0 : _a.value;
        return typeof value === "number" ? value : undefined;
    }
    /**
     * Address attribute, resolving DWARF 5 `addrx` forms.
     * @param {Die} die DIE that holds the attribute.
     * @param {number} name Attribute name.
     * @returns {number | undefined} The address.
     */ address(die, name) {
        const attr = die.attrs.get(name);
        return attr === undefined ? undefined : this.resolveAddress(attr);
    }
    /**
     * The address ranges an entry covers, from low/high pc or `DW_AT_ranges`.
     * @param {Die} die DIE whose ranges are needed.
     * @returns {Array<[number, number]>} Half-open `[start, end)` pairs.
     */ rangesOf(die) {
        var _a;
        const low = this.address(die, $8ec31cb305a1064f$var$DW_AT_LOW_PC);
        const high = die.attrs.get($8ec31cb305a1064f$var$DW_AT_HIGH_PC);
        if (low !== undefined && high !== undefined && typeof high.value === "number") {
            const end = $8ec31cb305a1064f$var$CONSTANTS.has(high.form) ? low + high.value : this.resolveAddress(high);
            return end === undefined ? [] : [
                [
                    low,
                    end
                ]
            ];
        }
        const ranges = die.attrs.get($8ec31cb305a1064f$var$DW_AT_RANGES);
        if (ranges === undefined || typeof ranges.value !== "number") return [];
        const base = (_a = this.address(this.root, $8ec31cb305a1064f$var$DW_AT_LOW_PC)) !== null && _a !== void 0 ? _a : 0;
        if (this.version >= 5) return this.rnglist(ranges, base);
        return this.debugRanges(ranges.value, base);
    }
    /**
     * Skip DWARF 5 unit-header fields that follow `debug_abbrev_offset`.
     * @param {Cursor} cursor Header cursor.
     * @param {number} unitType `DW_UT_*` value.
     * @returns {void}
     */ skipUnitHeader(cursor, unitType) {
        if (unitType === $8ec31cb305a1064f$var$DW_UT_TYPE || unitType === $8ec31cb305a1064f$var$DW_UT_SPLIT_TYPE) {
            cursor.skip(8);
            cursor.offsetValue(this.dwarf64);
            return;
        }
        if (unitType === $8ec31cb305a1064f$var$DW_UT_SKELETON || unitType === $8ec31cb305a1064f$var$DW_UT_SPLIT_COMPILE) cursor.skip(8);
    }
    /**
     * Parse every DIE in the unit and index them by `.debug_info` offset.
     * @returns {Map<number, Die>} Offset to DIE.
     */ treeMap() {
        if (this.dies !== undefined) return this.dies;
        const dies = new Map([
            [
                this.root.offset,
                this.root
            ]
        ]);
        const cursor = new (0, $ca094bb566060119$export$b6a79797ad180576)(this.dwarf.sections.info, this.dwarf.sections.little, this.firstDie, this.end);
        this.readDie(cursor, undefined);
        const stack = [];
        let parent = this.root.hasChildren ? this.root : undefined;
        while(parent !== undefined && cursor.offset < this.end){
            const die = this.readDie(cursor, parent);
            if (die === undefined) {
                parent = stack.pop();
                continue;
            }
            dies.set(die.offset, die);
            parent.children.push(die);
            if (die.hasChildren) {
                stack.push(parent);
                parent = die;
            }
        }
        this.dies = dies;
        return dies;
    }
    /**
     * Read one DIE, or a null terminator.
     * @param {Cursor} cursor Positioned at the abbreviation code.
     * @param {Die | undefined} parent Parent DIE.
     * @returns {Die | undefined} The DIE, or undefined for a null entry.
     */ readDie(cursor, parent) {
        const offset = cursor.offset;
        const code = cursor.uleb();
        if (code === 0) return undefined;
        const abbrev = this.abbrevs.get(code);
        if (abbrev === undefined) throw new Error("unknown abbreviation");
        const attrs = new Map();
        for (const spec of abbrev.attributes){
            const value = this.readForm(cursor, spec.form, spec.implicit);
            if (value !== undefined) attrs.set(spec.name, value);
        }
        return {
            offset: offset,
            tag: abbrev.tag,
            attrs: attrs,
            parent: parent,
            children: [],
            hasChildren: abbrev.children
        };
    }
    /**
     * Read one attribute form from a DIE.
     * `DW_FORM_ref_addr` is address-sized in DWARF 2 and offset-sized in DWARF 3 and later.
     * @param {Cursor} cursor DIE cursor.
     * @param {number} form DWARF form.
     * @param {number} implicit Constant of `DW_FORM_implicit_const`.
     * @returns {Attribute | undefined} The attribute, or undefined for forms with no scalar.
     */ readForm(cursor, form, implicit) {
        const value = (payload)=>({
                form: form,
                value: payload
            });
        switch(form){
            case $8ec31cb305a1064f$var$DW_FORM_ADDR:
                return value(cursor.sized(this.addressSize));
            case $8ec31cb305a1064f$var$DW_FORM_BLOCK2:
                cursor.skip(cursor.u16());
                return undefined;
            case $8ec31cb305a1064f$var$DW_FORM_BLOCK4:
                cursor.skip(cursor.u32());
                return undefined;
            case $8ec31cb305a1064f$var$DW_FORM_BLOCK:
            case $8ec31cb305a1064f$var$DW_FORM_EXPRLOC:
                cursor.skip(cursor.uleb());
                return undefined;
            case $8ec31cb305a1064f$var$DW_FORM_BLOCK1:
                cursor.skip(cursor.u8());
                return undefined;
            case $8ec31cb305a1064f$var$DW_FORM_DATA2:
            case $8ec31cb305a1064f$var$DW_FORM_REF2:
            case $8ec31cb305a1064f$var$DW_FORM_STRX2:
            case $8ec31cb305a1064f$var$DW_FORM_ADDRX2:
                return value(cursor.u16());
            case $8ec31cb305a1064f$var$DW_FORM_DATA4:
            case $8ec31cb305a1064f$var$DW_FORM_REF4:
            case $8ec31cb305a1064f$var$DW_FORM_REF_SUP4:
            case $8ec31cb305a1064f$var$DW_FORM_STRX4:
            case $8ec31cb305a1064f$var$DW_FORM_ADDRX4:
                return value(cursor.u32());
            case $8ec31cb305a1064f$var$DW_FORM_STRP:
            case $8ec31cb305a1064f$var$DW_FORM_LINE_STRP:
            case $8ec31cb305a1064f$var$DW_FORM_STRP_SUP:
            case $8ec31cb305a1064f$var$DW_FORM_SEC_OFFSET:
                return value(cursor.offsetValue(this.dwarf64));
            case $8ec31cb305a1064f$var$DW_FORM_DATA8:
            case $8ec31cb305a1064f$var$DW_FORM_REF8:
            case $8ec31cb305a1064f$var$DW_FORM_REF_SIG8:
            case $8ec31cb305a1064f$var$DW_FORM_REF_SUP8:
                return value(cursor.u64());
            case $8ec31cb305a1064f$var$DW_FORM_DATA16:
                cursor.skip(16);
                return undefined;
            case $8ec31cb305a1064f$var$DW_FORM_STRING:
                return value(cursor.cstring());
            case $8ec31cb305a1064f$var$DW_FORM_DATA1:
            case $8ec31cb305a1064f$var$DW_FORM_FLAG:
            case $8ec31cb305a1064f$var$DW_FORM_REF1:
            case $8ec31cb305a1064f$var$DW_FORM_STRX1:
            case $8ec31cb305a1064f$var$DW_FORM_ADDRX1:
                return value(cursor.u8());
            case $8ec31cb305a1064f$var$DW_FORM_FLAG_PRESENT:
                return value(1);
            case $8ec31cb305a1064f$var$DW_FORM_SDATA:
                return value(cursor.sleb());
            case $8ec31cb305a1064f$var$DW_FORM_UDATA:
            case $8ec31cb305a1064f$var$DW_FORM_REF_UDATA:
            case $8ec31cb305a1064f$var$DW_FORM_STRX:
            case $8ec31cb305a1064f$var$DW_FORM_ADDRX:
            case $8ec31cb305a1064f$var$DW_FORM_LOCLISTX:
            case $8ec31cb305a1064f$var$DW_FORM_RNGLISTX:
                return value(cursor.uleb());
            case $8ec31cb305a1064f$var$DW_FORM_REF_ADDR:
                return value(this.version <= 2 ? cursor.sized(this.addressSize) : cursor.offsetValue(this.dwarf64));
            case $8ec31cb305a1064f$var$DW_FORM_INDIRECT:
                return this.readForm(cursor, cursor.uleb(), implicit);
            case $8ec31cb305a1064f$var$DW_FORM_IMPLICIT_CONST:
                return value(implicit);
            case $8ec31cb305a1064f$var$DW_FORM_STRX3:
            case $8ec31cb305a1064f$var$DW_FORM_ADDRX3:
                return value(cursor.u24());
            default:
                throw new Error("unsupported DWARF form");
        }
    }
    /**
     * Resolve an address-class attribute.
     * @param {Attribute} attr Attribute value.
     * @returns {number | undefined} The address.
     */ resolveAddress(attr) {
        if (typeof attr.value !== "number") return undefined;
        if ($8ec31cb305a1064f$var$ADDRX.has(attr.form)) return this.indexedAddress(attr.value);
        return attr.value;
    }
    /**
     * Look up an address in `.debug_addr`.
     * @param {number} index Address index.
     * @returns {number | undefined} The address, when the table covers the index.
     */ indexedAddress(index) {
        var _a;
        const addr = this.dwarf.sections.addr;
        const base = (_a = this.number(this.root, $8ec31cb305a1064f$var$DW_AT_ADDR_BASE)) !== null && _a !== void 0 ? _a : this.dwarf64 ? 16 : 8;
        if (addr === undefined) return undefined;
        const at = base + index * this.addressSize;
        if (at + this.addressSize > addr.length) return undefined;
        return new (0, $ca094bb566060119$export$b6a79797ad180576)(addr, this.dwarf.sections.little, at, addr.length).sized(this.addressSize);
    }
    /**
     * DWARF 4 `.debug_ranges` pairs, including base-selection entries.
     * @param {number} offset Offset into `.debug_ranges`.
     * @param {number} cuBase Compilation-unit base address.
     * @returns {Array<[number, number]>} Half-open ranges.
     */ debugRanges(offset, cuBase) {
        const section = this.dwarf.sections.ranges;
        if (section === undefined || offset < 0 || offset >= section.length) return [];
        const cursor = new (0, $ca094bb566060119$export$b6a79797ad180576)(section, this.dwarf.sections.little, offset, section.length);
        const out = [];
        let base = cuBase;
        while(!cursor.done){
            const select = cursor.isBaseSelect(this.addressSize);
            const start = cursor.sized(this.addressSize);
            const end = cursor.sized(this.addressSize);
            if (start === 0 && end === 0) break;
            if (select) base = end;
            else if (start !== end) out.push([
                base + start,
                base + end
            ]);
        }
        return out;
    }
    /**
     * DWARF 5 range list, either a direct offset or a `DW_FORM_rnglistx` index.
     * @param {Attribute} attr `DW_AT_ranges` value.
     * @param {number} cuBase Compilation-unit base address.
     * @returns {Array<[number, number]>} Half-open ranges.
     */ rnglist(attr, cuBase) {
        var _a;
        const section = this.dwarf.sections.rnglists;
        if (section === undefined || typeof attr.value !== "number") return [];
        let offset = attr.value;
        if (attr.form === $8ec31cb305a1064f$var$DW_FORM_RNGLISTX) {
            const base = (_a = this.number(this.root, $8ec31cb305a1064f$var$DW_AT_RNGLISTS_BASE)) !== null && _a !== void 0 ? _a : this.dwarf64 ? 20 : 12;
            const width = this.dwarf64 ? 8 : 4;
            const at = base + attr.value * width;
            if (at + width > section.length) return [];
            offset = base + new (0, $ca094bb566060119$export$b6a79797ad180576)(section, this.dwarf.sections.little, at, section.length).offsetValue(this.dwarf64);
        }
        if (offset < 0 || offset >= section.length) return [];
        const cursor = new (0, $ca094bb566060119$export$b6a79797ad180576)(section, this.dwarf.sections.little, offset, section.length);
        const out = [];
        const push = (start, end)=>{
            if (start !== undefined && end !== undefined && start !== end) out.push([
                start,
                end
            ]);
        };
        let base = cuBase;
        while(!cursor.done){
            const kind = cursor.u8();
            if (kind === 0) break;
            if (kind === 1) base = this.indexedAddress(cursor.uleb());
            else if (kind === 2) push(this.indexedAddress(cursor.uleb()), this.indexedAddress(cursor.uleb()));
            else if (kind === 3) {
                const start = this.indexedAddress(cursor.uleb());
                const length = cursor.uleb();
                push(start, start === undefined ? undefined : start + length);
            } else if (kind === 4) {
                const start = cursor.uleb();
                const end = cursor.uleb();
                if (base !== undefined) push(base + start, base + end);
            } else if (kind === 5) base = cursor.sized(this.addressSize);
            else if (kind === 6) push(cursor.sized(this.addressSize), cursor.sized(this.addressSize));
            else if (kind === 7) {
                const start = cursor.sized(this.addressSize);
                push(start, start + cursor.uleb());
            } else break;
        }
        return out;
    }
}
class $8ec31cb305a1064f$export$9709c048ef7702ea {
    /**
     * @param {Uint8Array} bytes ELF image.
     */ constructor(bytes){
        this.units = [];
        this.abbrevCache = new Map();
        const layout = (0, $f83756a5a9dbe8fd$export$9dcbe1efc0c72003)(bytes);
        if (!layout) throw new Error("the ELF file has no debug info");
        const sections = $8ec31cb305a1064f$var$collectSections(bytes, layout);
        if (!sections) throw new Error("the ELF file has no debug info");
        this.sections = sections;
        const cursor = new (0, $ca094bb566060119$export$b6a79797ad180576)(sections.info, sections.little, 0, sections.info.length);
        while(cursor.offset + 4 <= cursor.limit){
            const start = cursor.offset;
            try {
                const unit = new $8ec31cb305a1064f$var$Unit(this, start);
                this.units.push(unit);
                cursor.offset = unit.end;
            } catch  {
                break;
            }
        }
    }
    /**
     * Abbreviation table at an offset in `.debug_abbrev`.
     * @param {number} offset Table offset.
     * @returns {Map<number, Abbrev>} Abbreviation code to declaration.
     */ abbrevs(offset) {
        const cached = this.abbrevCache.get(offset);
        if (cached !== undefined) return cached;
        const table = (0, $ce0b78d3f5030969$export$5fd279a7640f9ae8)(this.sections.abbrev, this.sections.little, offset);
        this.abbrevCache.set(offset, table);
        return table;
    }
    /**
     * Innermost location first; empty if no unit covers the address.
     * @param {number} address Program counter.
     * @returns {Location[]} Inline chain, innermost first.
     */ locate(address) {
        var _a;
        const found = this.chain(address);
        if (found === undefined) return [];
        const { unit: unit, chain: chain } = found;
        const lines = unit.lineTable();
        const here = lines === null || lines === void 0 ? void 0 : lines.find(address);
        if (chain.length === 0) return here === undefined ? [] : [
            {
                func: "??",
                file: here.file,
                line: here.line
            }
        ];
        const out = [];
        let file = here === null || here === void 0 ? void 0 : here.file;
        let line = here === null || here === void 0 ? void 0 : here.line;
        for(let index = chain.length - 1; index >= 0; index -= 1){
            const die = chain[index];
            out.push({
                func: (_a = this.name(unit, die)) !== null && _a !== void 0 ? _a : "??",
                file: file,
                line: line
            });
            const callFile = unit.number(die, $8ec31cb305a1064f$var$DW_AT_CALL_FILE);
            file = callFile === undefined ? undefined : lines === null || lines === void 0 ? void 0 : lines.file(callFile);
            line = unit.number(die, $8ec31cb305a1064f$var$DW_AT_CALL_LINE);
        }
        return out;
    }
    /**
     * The name of the function whose code the address is in, inlining aside.
     * @param {number} address Program counter.
     * @returns {string | undefined} Qualified function name.
     */ functionAt(address) {
        const found = this.chain(address);
        const die = found === null || found === void 0 ? void 0 : found.chain[0];
        return die === undefined || found === undefined ? undefined : this.name(found.unit, die);
    }
    /**
     * The calls the function containing the address makes, as `DW_TAG_call_site` records them.
     * @param {number} address Program counter.
     * @returns {CallSite[]} Call sites of the containing function.
     */ callSites(address) {
        const found = this.chain(address);
        const die = found === null || found === void 0 ? void 0 : found.chain[0];
        if (die === undefined || found === undefined) return [];
        const sites = [];
        const visit = (parent)=>{
            for (const child of parent.children){
                if (child.tag === $8ec31cb305a1064f$var$DW_TAG_CALL_SITE || child.tag === $8ec31cb305a1064f$var$DW_TAG_GNU_CALL_SITE) sites.push(this.callSite(found.unit, child));
                else if (child.children.length > 0) visit(child);
            }
        };
        visit(die);
        return sites;
    }
    /**
     * Decode one call-site DIE.
     * @param {Unit} unit Compilation unit that owns the DIE.
     * @param {Die} die Call-site DIE.
     * @returns {CallSite} Addresses and callee name.
     */ callSite(unit, die) {
        const gnu = die.tag === $8ec31cb305a1064f$var$DW_TAG_GNU_CALL_SITE;
        const origin = unit.reference(die, gnu ? $8ec31cb305a1064f$var$DW_AT_ABSTRACT_ORIGIN : $8ec31cb305a1064f$var$DW_AT_CALL_ORIGIN);
        const target = origin === undefined ? undefined : this.dieAt(origin);
        return {
            returnPc: unit.address(die, gnu ? $8ec31cb305a1064f$var$DW_AT_LOW_PC : $8ec31cb305a1064f$var$DW_AT_CALL_RETURN_PC),
            callPc: gnu ? undefined : unit.address(die, $8ec31cb305a1064f$var$DW_AT_CALL_PC),
            origin: target === undefined ? undefined : this.name(target.unit, target.die),
            tail: die.attrs.has(gnu ? $8ec31cb305a1064f$var$DW_AT_GNU_TAIL_CALL : $8ec31cb305a1064f$var$DW_AT_CALL_TAIL_CALL)
        };
    }
    /**
     * Find the compilation unit and inline chain that cover an address.
     * @param {number} address Program counter.
     * @returns {{ unit: Unit, chain: Die[] } | undefined} Covering unit and DIEs, outermost first.
     */ chain(address) {
        const unit = this.units.find((candidate)=>candidate.ranges.some(([start, end])=>address >= start && address < end));
        if (unit === undefined) return undefined;
        const chain = [];
        this.descend(unit, unit.tree(), address, chain);
        return {
            unit: unit,
            chain: chain
        };
    }
    /**
     * Collect the subprogram and the inlined subroutines that cover the address.
     * @param {Unit} unit Compilation unit.
     * @param {Die} die DIE whose children are searched.
     * @param {number} address Program counter.
     * @param {Die[]} chain Outermost-first chain, appended in place.
     * @returns {void}
     */ descend(unit, die, address, chain) {
        const depth = chain.length;
        for (const child of die.children){
            const tag = child.tag;
            if (tag === $8ec31cb305a1064f$var$DW_TAG_SUBPROGRAM || tag === $8ec31cb305a1064f$var$DW_TAG_INLINED_SUBROUTINE) {
                if (!this.covers(unit, child, address)) continue;
                chain.push(child);
                this.descend(unit, child, address, chain);
                return;
            }
            if (tag === $8ec31cb305a1064f$var$DW_TAG_LEXICAL_BLOCK) {
                const ranges = unit.rangesOf(child);
                if (ranges.length > 0 && !this.covers(unit, child, address)) continue;
                this.descend(unit, child, address, chain);
            } else if ($8ec31cb305a1064f$var$isScope(tag)) this.descend(unit, child, address, chain);
            if (chain.length > depth) return;
        }
    }
    /**
     * True when a DIE's ranges cover the address.
     * @param {Unit} unit Compilation unit.
     * @param {Die} die Subprogram, inlined subroutine, or lexical block.
     * @param {number} address Program counter.
     * @returns {boolean} True when the address is in a range of `die`.
     */ covers(unit, die, address) {
        return unit.rangesOf(die).some(([start, end])=>address >= start && address < end);
    }
    /**
     * A function's name, qualified by the namespaces and classes around its declaration.
     * @param {Unit} unit Compilation unit that owns `die`.
     * @param {Die} die Subprogram or inlined subroutine.
     * @returns {string | undefined} Qualified name.
     */ name(unit, die) {
        var _a;
        let current = {
            unit: unit,
            die: die
        };
        for(let hops = 0; hops < 8; hops += 1){
            const found = current.unit.string(current.die, $8ec31cb305a1064f$var$DW_AT_NAME);
            if (found !== undefined) {
                const qualified = found.startsWith("_Z") ? (0, $403d84ef0dd9b04b$export$1bcf8f8469f60891)(found) : this.qualify(current.unit, current.die, found);
                return qualified.startsWith("_Z") ? (0, $403d84ef0dd9b04b$export$1bcf8f8469f60891)(qualified) : qualified;
            }
            const next = (_a = current.unit.reference(current.die, $8ec31cb305a1064f$var$DW_AT_ABSTRACT_ORIGIN)) !== null && _a !== void 0 ? _a : current.unit.reference(current.die, $8ec31cb305a1064f$var$DW_AT_SPECIFICATION);
            if (next === undefined) return undefined;
            const resolved = this.dieAt(next);
            if (resolved === undefined) return undefined;
            current = resolved;
        }
        return undefined;
    }
    /**
     * Prefix a name with enclosing namespaces and types.
     * @param {Unit} unit Compilation unit that owns `die`.
     * @param {Die} die Named DIE.
     * @param {string} name Unqualified name.
     * @returns {string} `ns::Class::func` when those scopes are present.
     */ qualify(unit, die, name) {
        var _a;
        const parts = [
            name
        ];
        for(let scope = die.parent; scope !== undefined; scope = scope.parent){
            if (!$8ec31cb305a1064f$var$isScope(scope.tag)) continue;
            parts.unshift((_a = unit.string(scope, $8ec31cb305a1064f$var$DW_AT_NAME)) !== null && _a !== void 0 ? _a : scope.tag === $8ec31cb305a1064f$var$DW_TAG_NAMESPACE ? "(anonymous namespace)" : "(anonymous)");
        }
        return parts.join("::");
    }
    /**
     * DIE at an absolute `.debug_info` offset.
     * @param {number} offset Absolute offset.
     * @returns {{ unit: Unit, die: Die } | undefined} The DIE and its unit.
     */ dieAt(offset) {
        const unit = this.units.find((candidate)=>offset >= candidate.offset && offset < candidate.end);
        const die = unit === null || unit === void 0 ? void 0 : unit.die(offset);
        return unit === undefined || die === undefined ? undefined : {
            unit: unit,
            die: die
        };
    }
}
function $8ec31cb305a1064f$export$d13c6e09fdd669e8(bytes) {
    try {
        return new $8ec31cb305a1064f$export$9709c048ef7702ea(bytes);
    } catch  {
        return undefined;
    }
}
/**
 * Collect the DWARF sections a locate lookup needs.
 * @param {Uint8Array} bytes ELF image.
 * @param {DwarfLayout} layout Indexed layout.
 * @returns {DwarfSections | undefined} Sections, or undefined when `.debug_info` or `.debug_abbrev` is missing.
 */ function $8ec31cb305a1064f$var$collectSections(bytes, layout) {
    const info = (0, $f83756a5a9dbe8fd$export$eba6a98267c1bdf9)(bytes, layout, ".debug_info");
    const abbrev = (0, $f83756a5a9dbe8fd$export$eba6a98267c1bdf9)(bytes, layout, ".debug_abbrev");
    if (info === undefined || abbrev === undefined) return undefined;
    return {
        little: layout.little,
        info: info,
        abbrev: abbrev,
        line: (0, $f83756a5a9dbe8fd$export$eba6a98267c1bdf9)(bytes, layout, ".debug_line"),
        str: (0, $f83756a5a9dbe8fd$export$eba6a98267c1bdf9)(bytes, layout, ".debug_str"),
        lineStr: (0, $f83756a5a9dbe8fd$export$eba6a98267c1bdf9)(bytes, layout, ".debug_line_str"),
        strOffsets: (0, $f83756a5a9dbe8fd$export$eba6a98267c1bdf9)(bytes, layout, ".debug_str_offsets"),
        addr: (0, $f83756a5a9dbe8fd$export$eba6a98267c1bdf9)(bytes, layout, ".debug_addr"),
        ranges: (0, $f83756a5a9dbe8fd$export$eba6a98267c1bdf9)(bytes, layout, ".debug_ranges"),
        rnglists: (0, $f83756a5a9dbe8fd$export$eba6a98267c1bdf9)(bytes, layout, ".debug_rnglists")
    };
}
/**
 * True for a namespace or type that qualifies a nested function name.
 * @param {number} tag DWARF tag.
 * @returns {boolean} True when the tag contributes a `::` prefix.
 */ function $8ec31cb305a1064f$var$isScope(tag) {
    return tag === $8ec31cb305a1064f$var$DW_TAG_NAMESPACE || tag === $8ec31cb305a1064f$var$DW_TAG_CLASS_TYPE || tag === $8ec31cb305a1064f$var$DW_TAG_STRUCTURE_TYPE || tag === $8ec31cb305a1064f$var$DW_TAG_UNION_TYPE;
}





const $fba8786dcd2e0662$var$DWARF64_MARK = 0xffffffff;
const $fba8786dcd2e0662$var$CIE_ID_32 = 0xffffffff;
const $fba8786dcd2e0662$var$DW_EH_PE_absptr = 0x00;
const $fba8786dcd2e0662$var$DW_EH_PE_uleb128 = 0x01;
const $fba8786dcd2e0662$var$DW_EH_PE_udata2 = 0x02;
const $fba8786dcd2e0662$var$DW_EH_PE_udata4 = 0x03;
const $fba8786dcd2e0662$var$DW_EH_PE_udata8 = 0x04;
const $fba8786dcd2e0662$var$DW_EH_PE_sleb128 = 0x09;
const $fba8786dcd2e0662$var$DW_EH_PE_sdata2 = 0x0a;
const $fba8786dcd2e0662$var$DW_EH_PE_sdata4 = 0x0b;
const $fba8786dcd2e0662$var$DW_EH_PE_sdata8 = 0x0c;
const $fba8786dcd2e0662$var$DW_EH_PE_pcrel = 0x10;
const $fba8786dcd2e0662$var$DW_EH_PE_aligned = 0x50;
const $fba8786dcd2e0662$var$DW_EH_PE_omit = 0xff;
function $fba8786dcd2e0662$export$99372ce55d37e3af(bytes, littleEndian = true, options = {}) {
    try {
        if (bytes.length === 0) return undefined;
        return $fba8786dcd2e0662$export$de9928fd9d0df937.fromSection(bytes, littleEndian, options);
    } catch  {
        return undefined;
    }
}
class $fba8786dcd2e0662$export$de9928fd9d0df937 {
    /**
     * @param {Fde[]} fdes Frame description entries, ordered by start address.
     * @param {boolean} littleEndian True when CFA operands are little-endian.
     */ constructor(fdes, littleEndian){
        this.fdes = fdes;
        this.littleEndian = littleEndian;
    }
    /**
     * Build a table from `.debug_frame` bytes. Throws when the section is truncated.
     * @param {Uint8Array} bytes `.debug_frame` or `.eh_frame` section contents.
     * @param {boolean} littleEndian True when the ELF is little-endian.
     * @param {FrameTableOptions} [options] `.eh_frame` layout, when the bytes are not `.debug_frame`.
     * @returns {FrameTable} Parsed table.
     */ static fromSection(bytes, littleEndian, options = {}) {
        return new $fba8786dcd2e0662$export$de9928fd9d0df937($fba8786dcd2e0662$var$parseFrameSection(bytes, littleEndian, options), littleEndian);
    }
    /**
     * The rules at an address, or undefined if no FDE covers it.
     * @param {number} address Code address.
     * @returns {FrameState | undefined} CFA and register rules, or undefined.
     */ stateAt(address) {
        const fde = this.find(address);
        if (fde === undefined) return undefined;
        const cie = fde.cie;
        const state = {
            cfaRegister: 0,
            cfaOffset: 0,
            cfaKnown: true,
            returnAddress: cie.returnAddress,
            rules: new Map()
        };
        $fba8786dcd2e0662$var$execute(cie.instructions, cie, state, undefined, Infinity, 0, this.littleEndian);
        const initial = new Map(state.rules);
        $fba8786dcd2e0662$var$execute(fde.instructions, cie, state, initial, address, fde.start, this.littleEndian);
        return state;
    }
    /**
     * Binary-search the FDE whose half-open range covers `address`.
     * @param {number} address Code address.
     * @returns {Fde | undefined} The covering entry, if any.
     */ find(address) {
        const fdes = this.fdes;
        let low = 0;
        let high = fdes.length;
        while(low < high){
            const mid = low + high >>> 1;
            if (fdes[mid].start <= address) low = mid + 1;
            else high = mid;
        }
        const fde = fdes[low - 1];
        return fde !== undefined && address < fde.end ? fde : undefined;
    }
}
/**
 * Walk CIE and FDE records in a `.debug_frame` or `.eh_frame` section.
 * @param {Uint8Array} section Section bytes.
 * @param {boolean} littleEndian True for a little-endian ELF.
 * @param {FrameTableOptions} options `.eh_frame` layout, when the bytes are not `.debug_frame`.
 * @returns {Fde[]} Entries ordered by start address.
 */ function $fba8786dcd2e0662$var$parseFrameSection(section, littleEndian, options) {
    var _a;
    const ehFrame = options.ehFrame === true;
    const sectionAddr = (_a = options.sectionAddr) !== null && _a !== void 0 ? _a : 0;
    const cies = new Map();
    const fdes = [];
    const cursor = new $fba8786dcd2e0662$var$Cursor(section, littleEndian, 0, section.length);
    while(cursor.offset + 4 <= section.length){
        const offset = cursor.offset;
        const header = $fba8786dcd2e0662$var$readInitialLength(cursor);
        if (header.length === 0) continue;
        const end = cursor.offset + header.length;
        if (end > section.length || header.length < header.idSize) throw new Error("frame entry overruns the section");
        const cieField = cursor.offset;
        const cieId = $fba8786dcd2e0662$var$readCieId(cursor, header.dwarf64, littleEndian, ehFrame, cieField);
        if (cieId === undefined) {
            const cie = $fba8786dcd2e0662$var$readCie(cursor, end, ehFrame, sectionAddr, offset);
            if (cie !== undefined) cies.set(offset, cie);
        } else {
            const cie = cies.get(cieId);
            if (cie !== undefined) {
                if (cie.segmentSize) cursor.skip(cie.segmentSize);
                const start = ehFrame ? $fba8786dcd2e0662$var$readEncoded(cursor, cie.fdeEncoding, cie.addressSize, sectionAddr) : cursor.sized(cie.addressSize);
                const rangeEncoding = ehFrame ? cie.fdeEncoding & 0x0f : cie.addressSize;
                const range = ehFrame ? $fba8786dcd2e0662$var$readEncoded(cursor, rangeEncoding, cie.addressSize, sectionAddr) : cursor.sized(cie.addressSize);
                if (cie.augData) {
                    const length = cursor.uleb();
                    cursor.skip(length);
                }
                fdes.push({
                    start: start,
                    end: start + range,
                    cie: cie,
                    instructions: section.subarray(cursor.offset, end)
                });
            }
        }
        cursor.offset = end;
    }
    return fdes.sort((left, right)=>left.start - right.start);
}
/**
 * Read a DWARF initial length, including the 64-bit form marked by `0xffffffff`.
 * @param {Cursor} cursor Positioned at the start of a CIE or FDE.
 * @returns {{ length: number, dwarf64: boolean, idSize: number }} Payload length and CIE-id width.
 */ function $fba8786dcd2e0662$var$readInitialLength(cursor) {
    const length = cursor.u32();
    if (length !== $fba8786dcd2e0662$var$DWARF64_MARK) return {
        length: length,
        dwarf64: false,
        idSize: 4
    };
    const wide = cursor.u64();
    if (!Number.isSafeInteger(wide) || wide < 0) throw new Error("64-bit DWARF length is not usable");
    return {
        length: wide,
        dwarf64: true,
        idSize: 8
    };
}
/**
 * Read the CIE identifier. A CIE is marked by all-ones; an FDE stores the
 * section offset of its CIE. In 64-bit DWARF the all-ones value is eight
 * `0xff` bytes, which is not a safe integer.
 * @param {Cursor} cursor Positioned at the CIE id field.
 * @param {boolean} dwarf64 True for the 64-bit DWARF format.
 * @param {boolean} littleEndian True when the 64-bit pointer is little-endian.
 * @param {boolean} ehFrame True when a CIE is marked by 0 and an FDE pointer is relative.
 * @param {number} cieField Section offset of the CIE id field.
 * @returns {number | undefined} CIE section offset for an FDE, or undefined for a CIE.
 */ function $fba8786dcd2e0662$var$readCieId(cursor, dwarf64, littleEndian, ehFrame, cieField) {
    if (!dwarf64) {
        const id = cursor.u32();
        if (ehFrame) return id === 0 ? undefined : cieField - id;
        return id === $fba8786dcd2e0662$var$CIE_ID_32 ? undefined : id;
    }
    const first = cursor.u32();
    const second = cursor.u32();
    if (ehFrame) {
        if (first === 0 && second === 0) return undefined;
        const value = littleEndian ? second * 0x100000000 + first : first * 0x100000000 + second;
        if (!Number.isSafeInteger(value)) throw new Error("CIE pointer is not a safe integer");
        return cieField - value;
    }
    if (first === $fba8786dcd2e0662$var$CIE_ID_32 && second === $fba8786dcd2e0662$var$CIE_ID_32) return undefined;
    const value = littleEndian ? second * 0x100000000 + first : first * 0x100000000 + second;
    if (!Number.isSafeInteger(value)) throw new Error("CIE pointer is not a safe integer");
    return value;
}
/**
 * Read a CIE. Empty augmentation keeps absolute FDE addresses. `.eh_frame`
 * augmentations `z`, `L`, `P`, `R`, and `S` are accepted; any other letter
 * skips the CIE.
 * @param {Cursor} cursor Positioned after the CIE identifier.
 * @param {number} end Exclusive end of this CIE.
 * @param {boolean} ehFrame True when encoded pointers and `z` augmentation data may appear.
 * @param {number} sectionAddr Virtual address of the section.
 * @param {number} cieOffset Section offset of this CIE.
 * @returns {Cie | undefined} The CIE, or undefined when the augmentation is not usable.
 */ function $fba8786dcd2e0662$var$readCie(cursor, end, ehFrame, sectionAddr, cieOffset) {
    const version = cursor.u8();
    const augmentation = cursor.cstring();
    let addressSize = 4;
    let segmentSize = 0;
    if (version >= 4) {
        addressSize = cursor.u8();
        segmentSize = cursor.u8();
    }
    const codeAlign = cursor.uleb();
    const dataAlign = cursor.sleb();
    const returnAddress = version === 1 ? cursor.u8() : cursor.uleb();
    let fdeEncoding = $fba8786dcd2e0662$var$DW_EH_PE_absptr;
    let augData = false;
    if (augmentation !== "") {
        if (!ehFrame && augmentation[0] !== "z") return undefined;
        const parsed = $fba8786dcd2e0662$var$readCieAugmentation(cursor, augmentation, addressSize, sectionAddr, cieOffset);
        if (parsed === undefined) return undefined;
        fdeEncoding = parsed;
        augData = augmentation[0] === "z";
    }
    if (cursor.offset > end) throw new Error("CIE header overruns its entry");
    return {
        codeAlign: codeAlign,
        dataAlign: dataAlign,
        returnAddress: returnAddress,
        addressSize: addressSize,
        segmentSize: segmentSize,
        fdeEncoding: fdeEncoding,
        augData: augData,
        instructions: cursor.bytes.subarray(cursor.offset, end)
    };
}
/**
 * Read CIE augmentation data and return the FDE pointer encoding.
 * @param {Cursor} cursor Positioned after the return-address register.
 * @param {string} augmentation Augmentation string.
 * @param {number} addressSize Pointer width of the ELF.
 * @param {number} sectionAddr Virtual address of the section.
 * @param {number} cieOffset Section offset of this CIE, unused except to keep encodings aligned.
 * @returns {number | undefined} FDE encoding, or undefined when a letter is unknown.
 */ function $fba8786dcd2e0662$var$readCieAugmentation(cursor, augmentation, addressSize, sectionAddr, cieOffset) {
    let encoding = addressSize === 8 ? $fba8786dcd2e0662$var$DW_EH_PE_udata8 : $fba8786dcd2e0662$var$DW_EH_PE_udata4;
    let index = 0;
    let dataEnd = cursor.limit;
    if (augmentation[0] === "z") {
        const length = cursor.uleb();
        dataEnd = cursor.offset + length;
        index = 1;
    }
    for(; index < augmentation.length; index += 1){
        const letter = augmentation[index];
        if (letter === "z") continue;
        if (letter === "L") {
            cursor.u8();
            continue;
        }
        if (letter === "P") {
            const personality = cursor.u8();
            $fba8786dcd2e0662$var$readEncoded(cursor, personality, addressSize, sectionAddr);
            continue;
        }
        if (letter === "R") {
            encoding = cursor.u8();
            continue;
        }
        if (letter === "S") continue;
        return undefined;
    }
    if (augmentation[0] === "z") {
        if (cursor.offset > dataEnd) throw new Error("CIE augmentation overruns its length");
        cursor.offset = dataEnd;
    }
    return encoding;
}
/**
 * Read one `DW_EH_PE_*` encoded pointer.
 * @param {Cursor} cursor Positioned at the encoded value.
 * @param {number} encoding `DW_EH_PE_*` byte.
 * @param {number} addressSize Pointer width used by `absptr` and `aligned`.
 * @param {number} sectionAddr Virtual address of the section.
 * @returns {number} Decoded address or length.
 */ function $fba8786dcd2e0662$var$readEncoded(cursor, encoding, addressSize, sectionAddr) {
    if (encoding === $fba8786dcd2e0662$var$DW_EH_PE_omit) return 0;
    const format = encoding & 0x0f;
    const application = encoding & 0x70;
    if (application === $fba8786dcd2e0662$var$DW_EH_PE_aligned) {
        const align = addressSize;
        const pad = (align - (sectionAddr + cursor.offset) % align) % align;
        cursor.skip(pad);
    }
    const field = cursor.offset;
    let value = 0;
    switch(format){
        case $fba8786dcd2e0662$var$DW_EH_PE_absptr:
            value = cursor.sized(addressSize);
            break;
        case $fba8786dcd2e0662$var$DW_EH_PE_uleb128:
            value = cursor.uleb();
            break;
        case $fba8786dcd2e0662$var$DW_EH_PE_udata2:
            value = cursor.u16();
            break;
        case $fba8786dcd2e0662$var$DW_EH_PE_udata4:
            value = cursor.u32();
            break;
        case $fba8786dcd2e0662$var$DW_EH_PE_udata8:
            value = cursor.u64();
            break;
        case $fba8786dcd2e0662$var$DW_EH_PE_sleb128:
            value = cursor.sleb();
            break;
        case $fba8786dcd2e0662$var$DW_EH_PE_sdata2:
            value = cursor.s16();
            break;
        case $fba8786dcd2e0662$var$DW_EH_PE_sdata4:
            value = cursor.s32();
            break;
        case $fba8786dcd2e0662$var$DW_EH_PE_sdata8:
            value = cursor.s64();
            break;
        default:
            throw new Error("unsupported pointer encoding");
    }
    if (application === $fba8786dcd2e0662$var$DW_EH_PE_pcrel) value += sectionAddr + field;
    return value >>> 0;
}
/**
 * Run CFA instructions until the location passes `target`.
 * @param {Uint8Array} instructions CIE or FDE opcode stream.
 * @param {Cie} cie CIE that owns the stream.
 * @param {FrameState} state Rules updated in place.
 * @param {Map<number, Rule> | undefined} initial CIE rules used by restore opcodes.
 * @param {number} target Address to stop after.
 * @param {number} start Location at the first opcode.
 * @param {boolean} littleEndian True when multi-byte operands are little-endian.
 * @returns {void}
 */ function $fba8786dcd2e0662$var$execute(instructions, cie, state, initial, target, start, littleEndian) {
    const cursor = new $fba8786dcd2e0662$var$Cursor(instructions, littleEndian, 0, instructions.length);
    const saved = [];
    let location = start;
    /**
     * Advance the location by `delta` code units.
     * @param {number} delta Code-alignment units.
     * @returns {boolean} False when the new location is past `target`.
     */ const advance = (delta)=>{
        location += delta * cie.codeAlign;
        return location <= target;
    };
    /**
     * Restore one register to the CIE initial rule.
     * @param {number} register DWARF register number.
     * @returns {void}
     */ const restore = (register)=>{
        const rule = initial === null || initial === void 0 ? void 0 : initial.get(register);
        if (rule === undefined) state.rules.delete(register);
        else state.rules.set(register, rule);
    };
    while(cursor.offset < cursor.limit){
        const byte = cursor.u8();
        const high = byte & 0xc0;
        const low = byte & 0x3f;
        if (high === 0x40) {
            if (!advance(low)) return;
            continue;
        }
        if (high === 0x80) {
            state.rules.set(low, {
                kind: "offset",
                offset: cursor.uleb() * cie.dataAlign
            });
            continue;
        }
        if (high === 0xc0) {
            restore(low);
            continue;
        }
        switch(byte){
            case 0x00:
                break;
            case 0x01:
                if (cie.segmentSize) cursor.skip(cie.segmentSize);
                location = cursor.sized(cie.addressSize);
                if (location > target) return;
                break;
            case 0x02:
                if (!advance(cursor.u8())) return;
                break;
            case 0x03:
                if (!advance(cursor.u16())) return;
                break;
            case 0x04:
                if (!advance(cursor.u32())) return;
                break;
            case 0x05:
                state.rules.set(cursor.uleb(), {
                    kind: "offset",
                    offset: cursor.uleb() * cie.dataAlign
                });
                break;
            case 0x06:
                restore(cursor.uleb());
                break;
            case 0x07:
                state.rules.set(cursor.uleb(), {
                    kind: "undefined"
                });
                break;
            case 0x08:
                state.rules.set(cursor.uleb(), {
                    kind: "same"
                });
                break;
            case 0x09:
                state.rules.set(cursor.uleb(), {
                    kind: "register",
                    register: cursor.uleb()
                });
                break;
            case 0x0a:
                saved.push({
                    rules: new Map(state.rules),
                    cfaRegister: state.cfaRegister,
                    cfaOffset: state.cfaOffset
                });
                break;
            case 0x0b:
                {
                    // restore_state
                    const top = saved.pop();
                    if (top !== undefined) {
                        state.rules = top.rules;
                        state.cfaRegister = top.cfaRegister;
                        state.cfaOffset = top.cfaOffset;
                    }
                    break;
                }
            case 0x0c:
                state.cfaRegister = cursor.uleb();
                state.cfaOffset = cursor.uleb();
                state.cfaKnown = true;
                break;
            case 0x0d:
                state.cfaRegister = cursor.uleb();
                break;
            case 0x0e:
                state.cfaOffset = cursor.uleb();
                break;
            case 0x0f:
                cursor.skip(cursor.uleb());
                state.cfaKnown = false;
                break;
            case 0x10:
            case 0x16:
                state.rules.set(cursor.uleb(), {
                    kind: "unsupported"
                });
                cursor.skip(cursor.uleb());
                break;
            case 0x11:
                state.rules.set(cursor.uleb(), {
                    kind: "offset",
                    offset: cursor.sleb() * cie.dataAlign
                });
                break;
            case 0x12:
                state.cfaRegister = cursor.uleb();
                state.cfaOffset = cursor.sleb() * cie.dataAlign;
                state.cfaKnown = true;
                break;
            case 0x13:
                state.cfaOffset = cursor.sleb() * cie.dataAlign;
                break;
            case 0x14:
                state.rules.set(cursor.uleb(), {
                    kind: "valOffset",
                    offset: cursor.uleb() * cie.dataAlign
                });
                break;
            case 0x15:
                state.rules.set(cursor.uleb(), {
                    kind: "valOffset",
                    offset: cursor.sleb() * cie.dataAlign
                });
                break;
            case 0x2e:
                cursor.uleb();
                break;
            case 0x2f:
                state.rules.set(cursor.uleb(), {
                    kind: "offset",
                    offset: -cursor.uleb() * cie.dataAlign
                });
                break;
            default:
                return;
        }
    }
}
/**
 * Bounds-checked, endian-aware cursor over one DWARF section.
 */ class $fba8786dcd2e0662$var$Cursor {
    /**
     * @param {Uint8Array} bytes Section bytes.
     * @param {boolean} little True when multi-byte values are little-endian.
     * @param {number} offset First byte to read.
     * @param {number} limit Exclusive end.
     */ constructor(bytes, little, offset, limit){
        this.bytes = bytes;
        this.little = little;
        this.offset = offset;
        this.limit = limit;
    }
    /**
     * @returns {number} The next unsigned byte.
     */ u8() {
        this.need(1);
        const value = this.bytes[this.offset];
        this.offset += 1;
        return value;
    }
    /**
     * @returns {number} The next unsigned 16-bit value.
     */ u16() {
        this.need(2);
        const view = new DataView(this.bytes.buffer, this.bytes.byteOffset, this.bytes.byteLength);
        const value = view.getUint16(this.offset, this.little);
        this.offset += 2;
        return value;
    }
    /**
     * @returns {number} The next signed 16-bit value.
     */ s16() {
        this.need(2);
        const view = new DataView(this.bytes.buffer, this.bytes.byteOffset, this.bytes.byteLength);
        const value = view.getInt16(this.offset, this.little);
        this.offset += 2;
        return value;
    }
    /**
     * @returns {number} The next signed 32-bit value.
     */ s32() {
        this.need(4);
        const view = new DataView(this.bytes.buffer, this.bytes.byteOffset, this.bytes.byteLength);
        const value = view.getInt32(this.offset, this.little);
        this.offset += 4;
        return value;
    }
    /**
     * @returns {number} The next signed 64-bit value, when it fits in a safe integer.
     */ s64() {
        const value = this.u64();
        return value >= 0x8000000000000000 ? value - 0x10000000000000000 : value;
    }
    /**
     * @returns {number} The next unsigned 32-bit value.
     */ u32() {
        this.need(4);
        const view = new DataView(this.bytes.buffer, this.bytes.byteOffset, this.bytes.byteLength);
        const value = view.getUint32(this.offset, this.little);
        this.offset += 4;
        return value;
    }
    /**
     * @returns {number} The next unsigned 64-bit value, when it fits in a safe integer.
     */ u64() {
        const first = this.u32();
        const second = this.u32();
        const value = this.little ? second * 0x100000000 + first : first * 0x100000000 + second;
        if (!Number.isSafeInteger(value)) throw new Error("64-bit value is not a safe integer");
        return value;
    }
    /**
     * An unsigned integer of `size` bytes: an address or a range.
     * @param {number} size Field width in bytes.
     * @returns {number} The value.
     */ sized(size) {
        if (size === 1) return this.u8();
        if (size === 2) return this.u16();
        if (size === 4) return this.u32();
        if (size === 8) return this.u64();
        throw new Error("unsupported field size");
    }
    /**
     * @returns {number} An unsigned LEB128.
     */ uleb() {
        let value = 0;
        let factor = 1;
        let byte = 0;
        do {
            byte = this.u8();
            value += (byte & 0x7f) * factor;
            factor *= 128;
        }while (byte >= 0x80);
        return value;
    }
    /**
     * @returns {number} A signed LEB128.
     */ sleb() {
        let value = 0;
        let factor = 1;
        let byte = 0;
        do {
            byte = this.u8();
            value += (byte & 0x7f) * factor;
            factor *= 128;
        }while (byte >= 0x80);
        if ((byte & 0x40) !== 0) value -= factor;
        return value;
    }
    /**
     * @returns {string} A NUL-terminated string.
     */ cstring() {
        const start = this.offset;
        while(this.offset < this.limit && this.bytes[this.offset] !== 0)this.offset += 1;
        if (this.offset >= this.limit) throw new Error("string is truncated");
        const value = new TextDecoder("utf-8").decode(this.bytes.subarray(start, this.offset));
        this.offset += 1;
        return value;
    }
    /**
     * @param {number} count Bytes to move past.
     * @returns {void}
     */ skip(count) {
        this.need(count);
        this.offset += count;
    }
    /**
     * @param {number} count Bytes required.
     * @returns {void}
     */ need(count) {
        if (this.offset < 0 || count < 0 || this.offset + count > this.limit) throw new Error("DWARF data is truncated");
    }
}


/** USB product id of the on-chip USB-Serial-JTAG bridge. */ const $72ac21d1510dfdd7$export$2f0304870961b486 = 0x1001;
class $72ac21d1510dfdd7$export$2d93515331bae263 extends Error {
    /**
     * @param {string} message What went wrong.
     */ constructor(message){
        super(message);
        this.name = "MonitorError";
    }
}
class $72ac21d1510dfdd7$export$3ce8012b5e409885 extends $72ac21d1510dfdd7$export$2d93515331bae263 {
    /**
     * @param {number} timeoutSeconds How long the caller was willing to wait.
     */ constructor(timeoutSeconds){
        super(`expect timed out after ${timeoutSeconds}s`);
        /** Process-style status a script runner can surface. */ this.code = 110;
        this.name = "ExpectTimeoutError";
    }
}


const $6992e0dc3956a534$var$SHF_EXECINSTR = 0x4;
const $6992e0dc3956a534$var$SHT_PROGBITS = 1;
const $6992e0dc3956a534$var$SHT_SYMTAB = 2;
const $6992e0dc3956a534$var$SHT_STRTAB = 3;
function $6992e0dc3956a534$export$5002bf0f162fa76a(data) {
    if (data instanceof Uint8Array) return data;
    return new Uint8Array(data);
}
async function $6992e0dc3956a534$export$4eacf6229f17c532(bytes) {
    const copy = new Uint8Array(bytes.byteLength);
    copy.set(bytes);
    const digest = await crypto.subtle.digest("SHA-256", copy);
    return [
        ...new Uint8Array(digest)
    ].map((byte)=>byte.toString(16).padStart(2, "0")).join("");
}
async function $6992e0dc3956a534$export$cb034a18878e2a2f(name, data, rom = false) {
    const original = $6992e0dc3956a534$export$5002bf0f162fa76a(data);
    const parsed = $6992e0dc3956a534$export$726012a0f9594f47(original);
    const bytes = rom ? original : await (0, $1497d8f96102a104$export$ad1c79abc5cce964)(original);
    return {
        name: name,
        ranges: parsed.ranges,
        symbols: parsed.symbols,
        sha256: await $6992e0dc3956a534$export$4eacf6229f17c532(original),
        rom: rom,
        lines: rom ? [] : (0, $683d3888e3057d3e$export$97756d394f96f606)(bytes),
        dwarf: rom ? undefined : (0, $8ec31cb305a1064f$export$d13c6e09fdd669e8)(bytes),
        machine: parsed.machine,
        frameTable: rom ? undefined : $6992e0dc3956a534$var$loadFrameTable(bytes)
    };
}
/**
 * Read `.debug_frame`, or `.eh_frame` when `.debug_frame` is missing or unreadable.
 * @param {Uint8Array} bytes ELF image.
 * @returns {FrameTable | undefined} Parsed table, or undefined when neither section can be used.
 */ function $6992e0dc3956a534$var$loadFrameTable(bytes) {
    var _a;
    const layout = (0, $f83756a5a9dbe8fd$export$9dcbe1efc0c72003)(bytes);
    if (layout === null) return undefined;
    const debug = (0, $f83756a5a9dbe8fd$export$eba6a98267c1bdf9)(bytes, layout, ".debug_frame");
    if (debug !== undefined) {
        const table = (0, $fba8786dcd2e0662$export$99372ce55d37e3af)(debug, layout.little);
        if (table !== undefined) return table;
    }
    const eh = layout.sections.get(".eh_frame");
    const section = (0, $f83756a5a9dbe8fd$export$eba6a98267c1bdf9)(bytes, layout, ".eh_frame");
    if (section === undefined) return undefined;
    return (0, $fba8786dcd2e0662$export$99372ce55d37e3af)(section, layout.little, {
        ehFrame: true,
        sectionAddr: (_a = eh === null || eh === void 0 ? void 0 : eh.addr) !== null && _a !== void 0 ? _a : 0
    });
}
function $6992e0dc3956a534$export$62b1525f0bfe11af(name, data) {
    const bytes = $6992e0dc3956a534$export$5002bf0f162fa76a(data);
    const sections = $6992e0dc3956a534$var$readSections(bytes).filter((section)=>section.type === $6992e0dc3956a534$var$SHT_PROGBITS && section.size > 0 && section.offset >= 0 && section.size <= bytes.length && section.offset <= bytes.length - section.size).map((section)=>({
            name: section.name,
            addr: section.addr,
            offset: section.offset,
            size: section.size
        }));
    return {
        name: name,
        bytes: bytes,
        sections: sections
    };
}
function $6992e0dc3956a534$export$5d02416da374ec0d(elf, addr, length) {
    const sections = addr >>> 24 === 0 ? elf.sections.filter((section)=>section.name === ".noload") : elf.sections;
    for (const section of sections){
        if (addr < section.addr || addr >= section.addr + section.size) continue;
        const start = section.offset + (addr - section.addr);
        const end = section.offset + section.size;
        if (start < section.offset || start >= end || start >= elf.bytes.length) continue;
        const data = elf.bytes.subarray(start, Math.min(end, elf.bytes.length));
        if (data.length === 0) continue;
        const endOffset = length !== undefined ? length : data.indexOf(0);
        if (endOffset >= 0) return data.subarray(0, Math.min(endOffset, data.length));
    }
    return null;
}
function $6992e0dc3956a534$export$726012a0f9594f47(bytes) {
    const sections = $6992e0dc3956a534$var$readSections(bytes);
    const elf64 = bytes[4] === 2;
    const little = bytes[5] !== 2;
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    const readU16 = (offset)=>view.getUint16(offset, little);
    const readU32 = (offset)=>view.getUint32(offset, little);
    const readU64 = (offset)=>{
        const low = little ? view.getUint32(offset, true) : view.getUint32(offset + 4, false);
        const high = little ? view.getUint32(offset + 4, true) : view.getUint32(offset, false);
        return high * 0x100000000 + low;
    };
    const readAddr = elf64 ? readU64 : (offset)=>readU32(offset);
    const machine = readU16(18);
    const ranges = sections.filter((section)=>(section.flags & $6992e0dc3956a534$var$SHF_EXECINSTR) !== 0 && section.size > 0).map((section)=>({
            start: section.addr,
            end: section.addr + section.size
        }));
    const symbols = [];
    for (const section of sections){
        if (section.type !== $6992e0dc3956a534$var$SHT_SYMTAB) continue;
        const strings = sections[section.link];
        if (!strings || strings.type !== $6992e0dc3956a534$var$SHT_STRTAB) continue;
        const step = section.entsize || (elf64 ? 24 : 16);
        for(let offset = 0; offset + step <= section.size; offset += step){
            const at = section.offset + offset;
            if (at + step > bytes.length) break;
            const nameOffset = readU32(at);
            const info = bytes[elf64 ? at + 4 : at + 12];
            const value = elf64 ? readAddr(at + 8) : readU32(at + 4);
            const size = elf64 ? readAddr(at + 16) : readU32(at + 8);
            const shndx = readU16(elf64 ? at + 6 : at + 14);
            if (shndx === 0 || nameOffset === 0) continue;
            const name = $6992e0dc3956a534$var$readCString(bytes, strings.offset + nameOffset);
            if (!name) continue;
            // STT_SECTION (3) is not a callable symbol. Everything else can label an address.
            if ((info & 0xf) === 3) continue;
            symbols.push({
                name: name,
                value: value,
                size: size
            });
        }
    }
    return {
        ranges: ranges,
        symbols: symbols,
        machine: machine
    };
}
/**
 * Read section headers, including each section name.
 * @param {Uint8Array} bytes ELF bytes.
 * @returns {Section[]} Sections in file order.
 */ function $6992e0dc3956a534$var$readSections(bytes) {
    if (bytes.length < 52 || bytes[0] !== 0x7f || bytes[1] !== 0x45 || bytes[2] !== 0x4c || bytes[3] !== 0x46) throw new (0, $72ac21d1510dfdd7$export$2d93515331bae263)("Not an ELF file");
    const elf64 = bytes[4] === 2;
    if (bytes[4] !== 1 && !elf64) throw new (0, $72ac21d1510dfdd7$export$2d93515331bae263)("Unsupported ELF class");
    const little = bytes[5] !== 2;
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    const readU16 = (offset)=>view.getUint16(offset, little);
    const readU32 = (offset)=>view.getUint32(offset, little);
    const readU64 = (offset)=>{
        const low = little ? view.getUint32(offset, true) : view.getUint32(offset + 4, false);
        const high = little ? view.getUint32(offset + 4, true) : view.getUint32(offset, false);
        return high * 0x100000000 + low;
    };
    const readAddr = elf64 ? readU64 : (offset)=>readU32(offset);
    const shoff = readAddr(elf64 ? 40 : 32);
    const shentsize = readU16(elf64 ? 58 : 46);
    const shnum = readU16(elf64 ? 60 : 48);
    const shstrndx = readU16(elf64 ? 62 : 50);
    const headerBytes = shoff + shnum * shentsize;
    if (shoff <= 0 || shentsize < (elf64 ? 64 : 40) || headerBytes > bytes.length) throw new (0, $72ac21d1510dfdd7$export$2d93515331bae263)("ELF section headers are truncated");
    const sections = [];
    const nameOffsets = [];
    for(let index = 0; index < shnum; index += 1){
        const base = shoff + index * shentsize;
        nameOffsets.push(readU32(base));
        if (elf64) sections.push({
            name: "",
            type: readU32(base + 4),
            flags: readAddr(base + 8),
            addr: readAddr(base + 16),
            offset: readAddr(base + 24),
            size: readAddr(base + 32),
            link: readU32(base + 40),
            entsize: readAddr(base + 56)
        });
        else sections.push({
            name: "",
            type: readU32(base + 4),
            flags: readU32(base + 8),
            addr: readU32(base + 12),
            offset: readU32(base + 16),
            size: readU32(base + 20),
            link: readU32(base + 24),
            entsize: readU32(base + 36)
        });
    }
    const table = sections[shstrndx];
    for(let index = 0; index < sections.length; index += 1)sections[index].name = $6992e0dc3956a534$var$sectionName(bytes, table, nameOffsets[index]);
    return sections;
}
/**
 * Section name from the section-header string table.
 * @param {Uint8Array} bytes ELF bytes.
 * @param {Section | undefined} table `.shstrtab` section.
 * @param {number} nameOffset Offset of the name inside the string table.
 * @returns {string} The name, or empty when the table does not cover it.
 */ function $6992e0dc3956a534$var$sectionName(bytes, table, nameOffset) {
    if (!table || table.size <= 0 || nameOffset < 0 || nameOffset >= table.size) return "";
    const start = table.offset + nameOffset;
    if (start < table.offset || start >= table.offset + table.size) return "";
    return $6992e0dc3956a534$var$readCString(bytes, start);
}
/**
 * Read a NUL-terminated ASCII string. Non-ASCII bytes stop the string.
 * @param {Uint8Array} bytes File bytes.
 * @param {number} offset Start index.
 * @returns {string} The string, or empty when it is missing.
 */ function $6992e0dc3956a534$var$readCString(bytes, offset) {
    let end = offset;
    while(end < bytes.length && bytes[end] !== 0)end += 1;
    return new TextDecoder("utf-8").decode(bytes.subarray(offset, end));
}


/** Longest unique tail-call chain reconstructed from DWARF call sites. */ const $df25e67302f97b7a$var$MAX_HOPS = 4;
function $df25e67302f97b7a$export$30833ec8d9d37248(elf, calleePc, returnAddress) {
    var _a;
    const dwarf = elf.dwarf;
    const callee = dwarf === null || dwarf === void 0 ? void 0 : dwarf.functionAt(calleePc);
    if (dwarf === undefined || callee === undefined) return [];
    const site = dwarf.callSites(returnAddress - 1).find((candidate)=>candidate.returnPc === returnAddress);
    if ((site === null || site === void 0 ? void 0 : site.origin) === undefined || site.origin === callee) return [];
    const path = [];
    let current = site.origin;
    for(let hops = 0; hops < $df25e67302f97b7a$var$MAX_HOPS; hops += 1){
        const start = $df25e67302f97b7a$var$addressOf(elf, current);
        if (start === undefined) return [];
        const tails = dwarf.callSites(start).filter((candidate)=>candidate.tail && candidate.origin !== undefined);
        const direct = tails.filter((candidate)=>candidate.origin === callee);
        const next = direct.length > 0 ? direct[0] : tails[0];
        if (next === undefined || direct.length > 1 || direct.length === 0 && tails.length > 1) return [];
        const pc = (_a = next.returnPc) !== null && _a !== void 0 ? _a : next.callPc;
        if (pc === undefined) return [];
        path.push({
            pc: pc,
            locations: $df25e67302f97b7a$var$locate(elf, next.returnPc === undefined ? pc : pc - 1)
        });
        if (next.origin === callee) return path.reverse();
        if (next.origin === undefined) return [];
        current = next.origin;
    }
    return [];
}
/**
 * Where a function starts, by exact symbol name.
 * @param {LoadedElf} elf Firmware image.
 * @param {string} name Symbol name.
 * @returns {number | undefined} The symbol value, when a symbol has that name.
 */ function $df25e67302f97b7a$var$addressOf(elf, name) {
    var _a;
    return (_a = elf.symbols.find((symbol)=>symbol.name === name)) === null || _a === void 0 ? void 0 : _a.value;
}
/**
 * Where an address is in the source, innermost inlined function first.
 * Falls back to the symbol table for code without debug info.
 * @param {LoadedElf} elf Firmware image.
 * @param {number} address Program counter.
 * @returns {Location[]} Locations, or empty when nothing names the address.
 */ function $df25e67302f97b7a$var$locate(elf, address) {
    var _a, _b;
    const found = (_b = (_a = elf.dwarf) === null || _a === void 0 ? void 0 : _a.locate(address)) !== null && _b !== void 0 ? _b : [];
    const symbol = $df25e67302f97b7a$var$functionAt(elf, address);
    if (found.length === 0) return symbol === undefined ? [] : [
        {
            func: symbol
        }
    ];
    const first = found[0];
    if (first !== undefined && first.func === "??" && symbol !== undefined) found[0] = {
        ...first,
        func: symbol
    };
    return found;
}
/**
 * The function symbol covering an address.
 * @param {LoadedElf} elf Firmware image.
 * @param {number} address Program counter.
 * @returns {string | undefined} Symbol name, when a sized symbol covers the address.
 */ function $df25e67302f97b7a$var$functionAt(elf, address) {
    const symbol = elf.symbols.find((candidate)=>candidate.size > 0 && address >= candidate.value && address < candidate.value + candidate.size);
    return symbol === null || symbol === void 0 ? void 0 : symbol.name;
}



const $97d8f1f4b444b35f$export$e2e7db7e9757046c = 243;
const $97d8f1f4b444b35f$var$RA = 1;
const $97d8f1f4b444b35f$var$SP = 2;
const $97d8f1f4b444b35f$var$MAX_FRAMES = 64;
const $97d8f1f4b444b35f$var$REGISTER = /([A-Z_0-9/-]+)\s*:\s*0x([0-9a-f]+)/gi;
const $97d8f1f4b444b35f$var$STACK_LINE = /^([0-9a-f]{8}):((?:\s+0x[0-9a-f]{8})+)\s*$/i;
/** The panic handler's names for the RISC-V registers, in register number order. */ const $97d8f1f4b444b35f$var$RISCV_REGISTERS = [
    "X0",
    "RA",
    "SP",
    "GP",
    "TP",
    "T0",
    "T1",
    "T2",
    "S0/FP",
    "S1",
    "A0",
    "A1",
    "A2",
    "A3",
    "A4",
    "A5",
    "A6",
    "A7",
    "S2",
    "S3",
    "S4",
    "S5",
    "S6",
    "S7",
    "S8",
    "S9",
    "S10",
    "S11",
    "T3",
    "T4",
    "T5",
    "T6"
];
function $97d8f1f4b444b35f$export$bcd9b9f5e47a40c6(text) {
    const named = new Map();
    let inStack = false;
    let stackBase = -1;
    const words = [];
    for (const raw of text.split("\n")){
        const line = raw.trim();
        if (!inStack) {
            if (line.includes("Stack memory:")) {
                inStack = true;
                continue;
            }
            for (const match of line.matchAll($97d8f1f4b444b35f$var$REGISTER))named.set(match[1].toUpperCase(), Number.parseInt(match[2], 16));
            continue;
        }
        const match = $97d8f1f4b444b35f$var$STACK_LINE.exec(line);
        if (match === null) {
            if (line.length === 0) continue;
            break;
        }
        const address = Number.parseInt(match[1], 16);
        if (stackBase < 0) stackBase = address;
        if (address !== stackBase + words.length * 4) break;
        for (const word of match[2].trim().split(/\s+/))words.push(Number.parseInt(word, 16));
    }
    const pc = named.get("MEPC");
    if (pc === undefined || stackBase < 0 || words.length === 0) return undefined;
    const stack = new Uint8Array(words.length * 4);
    const view = new DataView(stack.buffer);
    words.forEach((word, index)=>view.setUint32(index * 4, word, true));
    return {
        registers: $97d8f1f4b444b35f$var$RISCV_REGISTERS.map((name)=>name === "X0" ? 0 : named.get(name)),
        pc: pc,
        stackBase: stackBase,
        stack: stack
    };
}
function $97d8f1f4b444b35f$export$46b5845464ca1c3d(elf, state) {
    const table = elf.frameTable;
    if (elf.machine !== $97d8f1f4b444b35f$export$e2e7db7e9757046c || table === undefined) return [];
    const decoder = new (0, $3a995f8f333ef543$export$760ec62712ebcab)([
        elf
    ]);
    const frames = [];
    let registers = state.registers.slice();
    let pc = state.pc;
    for(let depth = 0; depth < $97d8f1f4b444b35f$var$MAX_FRAMES; depth += 1){
        if (pc === 0 || !$97d8f1f4b444b35f$var$isExecutable(elf, pc)) break;
        const lookup = depth === 0 ? pc : pc - 1;
        frames.push({
            pc: pc,
            locations: $97d8f1f4b444b35f$var$locate(decoder, lookup, pc)
        });
        const sp = registers[$97d8f1f4b444b35f$var$SP];
        const rules = table.stateAt(lookup);
        if (sp === undefined) break;
        if (rules === undefined || !rules.cfaKnown) {
            // Code without CFI, such as assembly: only the innermost frame can
            // be stepped over, by assuming it saved nothing and returns to ra.
            if (depth > 0) break;
            const ra = registers[$97d8f1f4b444b35f$var$RA];
            if (ra === undefined || ra === pc) break;
            pc = ra;
            continue;
        }
        const base = registers[rules.cfaRegister];
        if (base === undefined) break;
        const cfa = base + rules.cfaOffset >>> 0;
        const next = registers.slice();
        for (const [register, rule] of rules.rules)if (rule.kind !== "same") next[register] = $97d8f1f4b444b35f$var$recover(rule, cfa, registers, state);
        next[$97d8f1f4b444b35f$var$SP] = cfa;
        const returnAddress = next[rules.returnAddress];
        if (returnAddress === undefined || cfa < sp) break;
        if (cfa === sp && returnAddress === pc) break;
        registers = next;
        for (const tail of (0, $df25e67302f97b7a$export$30833ec8d9d37248)(elf, lookup, returnAddress))frames.push({
            pc: tail.pc,
            locations: $97d8f1f4b444b35f$var$locationsFromTail(decoder, tail.pc, tail.locations)
        });
        pc = returnAddress;
    }
    return frames;
}
function $97d8f1f4b444b35f$export$dc85fa43f6651651(elf, text) {
    if (elf.rom || elf.machine !== $97d8f1f4b444b35f$export$e2e7db7e9757046c) return undefined;
    const state = $97d8f1f4b444b35f$export$bcd9b9f5e47a40c6(text);
    if (state === undefined) return undefined;
    const frames = $97d8f1f4b444b35f$export$46b5845464ca1c3d(elf, state);
    return frames.length > 0 ? frames : undefined;
}
function $97d8f1f4b444b35f$export$e490b49427013652(elves, text) {
    const state = $97d8f1f4b444b35f$export$bcd9b9f5e47a40c6(text);
    if (state === undefined) return undefined;
    for (const elf of elves){
        if (elf.rom || elf.machine !== $97d8f1f4b444b35f$export$e2e7db7e9757046c) continue;
        if (!elf.ranges.some((range)=>state.pc >= range.start && state.pc < range.end)) continue;
        const frames = $97d8f1f4b444b35f$export$46b5845464ca1c3d(elf, state);
        if (frames.length > 0) return frames;
    }
    return undefined;
}
function $97d8f1f4b444b35f$export$6df675c2d4fe52b9(frames) {
    let out = "--- Backtrace:\n";
    let number = 0;
    for (const frame of frames){
        const pcText = `0x${frame.pc.toString(16).padStart(8, "0")}`;
        if (frame.locations.length === 0) {
            out += `--- #${number}  ${pcText}: ??\n`;
            number += 1;
            continue;
        }
        frame.locations.forEach((location, index)=>{
            if (index === 0) out += `--- #${number}  ${$97d8f1f4b444b35f$var$formatLocation(pcText, location)}\n`;
            else out += `--- #${number}  ${$97d8f1f4b444b35f$var$formatInlineLocation(location)}\n`;
            number += 1;
        });
    }
    return out;
}
/**
 * True when `address` falls in an executable range of `elf`.
 * @param {LoadedElf} elf Firmware image.
 * @param {number} address Program counter.
 * @returns {boolean} Whether the address is executable.
 */ function $97d8f1f4b444b35f$var$isExecutable(elf, address) {
    return elf.ranges.some((range)=>address >= range.start && address < range.end);
}
/**
 * Resolve `lookup` to source frames, keeping `pc` as the printed address.
 * @param {SymbolAddressDecoder} decoder Decoder bound to the firmware ELF.
 * @param {number} lookup Address used for DWARF and symbols.
 * @param {number} pc Address stored on each frame.
 * @returns {AddressFrame[]} Innermost-first locations.
 */ function $97d8f1f4b444b35f$var$locate(decoder, lookup, pc) {
    const found = decoder.lookup(lookup);
    if (found === null || found.length === 0) return [
        {
            address: pc,
            func: "??"
        }
    ];
    return found.map((frame)=>({
            ...frame,
            address: pc
        }));
}
/**
 * Prefer DWARF locations already recovered for a tail-call frame, otherwise look the PC up.
 * @param {SymbolAddressDecoder} decoder Decoder bound to the firmware ELF.
 * @param {number} pc Tail-call program counter.
 * @param {{ func: string, file?: string, line?: number }[]} locations Locations from {@link tailCallFrames}.
 * @returns {AddressFrame[]} Innermost-first locations.
 */ function $97d8f1f4b444b35f$var$locationsFromTail(decoder, pc, locations) {
    if (locations.length === 0) return $97d8f1f4b444b35f$var$locate(decoder, pc, pc);
    return locations.map((location)=>({
            address: pc,
            func: location.func,
            path: location.file,
            line: location.line
        }));
}
/**
 * Format one innermost unwind location.
 * @param {string} pcText Zero-padded program counter.
 * @param {AddressFrame} frame Resolved location.
 * @returns {string} Display text without the `---` prefix.
 */ function $97d8f1f4b444b35f$var$formatLocation(pcText, frame) {
    if (frame.path && frame.line !== undefined) return `${pcText}: ${frame.func} at ${frame.path}:${frame.line}`;
    if (frame.path) return `${pcText}: ${frame.func} at ${frame.path}`;
    return `${pcText}: ${frame.func}`;
}
/**
 * Format an outer inline location. The address is already on the innermost line.
 * @param {AddressFrame} frame Caller the address was inlined into.
 * @returns {string} Display text without the `---` prefix.
 */ function $97d8f1f4b444b35f$var$formatInlineLocation(frame) {
    if (frame.path && frame.line !== undefined) return `(inlined by) ${frame.func} at ${frame.path}:${frame.line}`;
    if (frame.path) return `(inlined by) ${frame.func} at ${frame.path}`;
    return `(inlined by) ${frame.func}`;
}
/**
 * The caller's value of a register; undefined when it was not saved in the dump.
 * @param {Rule} rule How the register is recovered.
 * @param {number} cfa Canonical frame address of this frame.
 * @param {(number | undefined)[]} registers Current register values.
 * @param {CpuState} state Stack dump used for saved words.
 * @returns {number | undefined} Recovered value.
 */ function $97d8f1f4b444b35f$var$recover(rule, cfa, registers, state) {
    switch(rule.kind){
        case "offset":
            return $97d8f1f4b444b35f$var$readWord(state, cfa + rule.offset);
        case "valOffset":
            return cfa + rule.offset >>> 0;
        case "register":
            return registers[rule.register];
        default:
            return undefined;
    }
}
/**
 * Read a little-endian word from the panic stack dump.
 * @param {CpuState} state Stack dump.
 * @param {number} address Address of the word.
 * @returns {number | undefined} The word, or undefined when it lies outside the dump.
 */ function $97d8f1f4b444b35f$var$readWord(state, address) {
    const at = address - state.stackBase;
    if (at < 0 || at + 4 > state.stack.length) return undefined;
    const stack = state.stack;
    return (stack[at] | stack[at + 1] << 8 | stack[at + 2] << 16 | stack[at + 3] << 24) >>> 0;
}


const $e07a1b05df0bcdef$var$DEFAULT_LETTERS = {
    menuKey: "T",
    exitKey: "]",
    chipResetKey: "R",
    flashKey: "F",
    appFlashKey: "A",
    flashAllKey: "E",
    outputKey: "Y",
    logKey: "L",
    timestampKey: "I",
    bootloaderKey: "P",
    exitMenuKey: "X"
};
function $e07a1b05df0bcdef$export$61969f0f4a11e0e5(letter, fallback) {
    const chosen = letter && letter.length === 1 ? letter : fallback;
    let code = chosen.toUpperCase().charCodeAt(0) - "@".charCodeAt(0);
    if (code < 1 || code > 32) code = fallback.toUpperCase().charCodeAt(0) - "@".charCodeAt(0);
    return String.fromCharCode(code);
}
function $e07a1b05df0bcdef$export$af3bf6ce06df51c0(letters) {
    const source = letters !== null && letters !== void 0 ? letters : {};
    return {
        menu: $e07a1b05df0bcdef$export$61969f0f4a11e0e5(source.menuKey, $e07a1b05df0bcdef$var$DEFAULT_LETTERS.menuKey),
        exit: $e07a1b05df0bcdef$export$61969f0f4a11e0e5(source.exitKey, $e07a1b05df0bcdef$var$DEFAULT_LETTERS.exitKey),
        reset: $e07a1b05df0bcdef$export$61969f0f4a11e0e5(source.chipResetKey, $e07a1b05df0bcdef$var$DEFAULT_LETTERS.chipResetKey),
        flash: $e07a1b05df0bcdef$export$61969f0f4a11e0e5(source.flashKey, $e07a1b05df0bcdef$var$DEFAULT_LETTERS.flashKey),
        appFlash: $e07a1b05df0bcdef$export$61969f0f4a11e0e5(source.appFlashKey, $e07a1b05df0bcdef$var$DEFAULT_LETTERS.appFlashKey),
        flashAll: $e07a1b05df0bcdef$export$61969f0f4a11e0e5(source.flashAllKey, $e07a1b05df0bcdef$var$DEFAULT_LETTERS.flashAllKey),
        output: $e07a1b05df0bcdef$export$61969f0f4a11e0e5(source.outputKey, $e07a1b05df0bcdef$var$DEFAULT_LETTERS.outputKey),
        log: $e07a1b05df0bcdef$export$61969f0f4a11e0e5(source.logKey, $e07a1b05df0bcdef$var$DEFAULT_LETTERS.logKey),
        timestamps: $e07a1b05df0bcdef$export$61969f0f4a11e0e5(source.timestampKey, $e07a1b05df0bcdef$var$DEFAULT_LETTERS.timestampKey),
        bootloader: $e07a1b05df0bcdef$export$61969f0f4a11e0e5(source.bootloaderKey, $e07a1b05df0bcdef$var$DEFAULT_LETTERS.bootloaderKey),
        exitMenu: $e07a1b05df0bcdef$export$61969f0f4a11e0e5(source.exitMenuKey, $e07a1b05df0bcdef$var$DEFAULT_LETTERS.exitMenuKey),
        skipMenu: source.skipMenuKey === true
    };
}
function $e07a1b05df0bcdef$export$1893214c154a1b90(key) {
    const code = key.charCodeAt(0);
    if (code >= 1 && code <= 31) return `Ctrl+${String.fromCharCode(code + 64)}`;
    return key;
}


const $fbf1986ca065a802$var$VERSION = "0.1.0";
class $fbf1986ca065a802$export$1361cef77c86af7d {
    /**
     * @param {ResolvedKeys} keys Control characters to match.
     * @param {EolMode} eol Line ending applied to device-bound input.
     */ constructor(keys, eol){
        this.keys = keys;
        this.menuArmed = false;
        this.translate = eol === "CRLF" ? (value)=>value.replace(/\n/g, "\r\n") : eol === "LF" ? (value)=>value.replace(/\r/g, "\n") : (value)=>value.replace(/\n/g, "\r");
    }
    /**
     * Parse one character.
     * @param {string} key Character from the terminal.
     * @returns {ParsedKey} Device bytes, a local command, or the menu being armed.
     */ parse(key) {
        if (this.menuArmed || this.keys.skipMenu && this.isCommandKey(key)) {
            this.menuArmed = false;
            return this.menuKey(key);
        }
        if (key === this.keys.menu) {
            this.menuArmed = true;
            return {
                kind: "arm"
            };
        }
        if (key === this.keys.exit) return {
            kind: "command",
            action: "exit"
        };
        // xterm sends Backspace as DEL. pyserial maps that to BS before idf.py monitor writes it.
        const forwarded = key === "\x7f" ? "\b" : key;
        return {
            kind: "bytes",
            data: this.translate(forwarded)
        };
    }
    /**
     * Help text printed for Ctrl+T then Ctrl+H.
     * @returns {string} Help text without a trailing newline.
     */ helpText() {
        const row = (name, label)=>`    ${name.padEnd(14)} ${label}`;
        const lines = [
            `esp-idf-monitor-js (${$fbf1986ca065a802$var$VERSION}) - ESP-IDF monitor`,
            "",
            `    ${(0, $e07a1b05df0bcdef$export$1893214c154a1b90)(this.keys.exit).padEnd(8)} Exit program`,
            `    ${(0, $e07a1b05df0bcdef$export$1893214c154a1b90)(this.keys.menu).padEnd(8)} Menu escape key, followed by:`,
            "    Menu keys:",
            row((0, $e07a1b05df0bcdef$export$1893214c154a1b90)(this.keys.menu), "Send the menu character itself to remote"),
            row((0, $e07a1b05df0bcdef$export$1893214c154a1b90)(this.keys.exit), "Send the exit character itself to remote"),
            row((0, $e07a1b05df0bcdef$export$1893214c154a1b90)(this.keys.reset), "Reset target board via RTS line"),
            row((0, $e07a1b05df0bcdef$export$1893214c154a1b90)(this.keys.flash), "Build & flash project"),
            row(`${(0, $e07a1b05df0bcdef$export$1893214c154a1b90)(this.keys.appFlash)} (or A)`, "Build & flash app only"),
            row(`${(0, $e07a1b05df0bcdef$export$1893214c154a1b90)(this.keys.flashAll)} (or E)`, "Build & full flash project"),
            row((0, $e07a1b05df0bcdef$export$1893214c154a1b90)(this.keys.output), "Toggle output display"),
            row((0, $e07a1b05df0bcdef$export$1893214c154a1b90)(this.keys.log), "Toggle saving output into file"),
            row(`${(0, $e07a1b05df0bcdef$export$1893214c154a1b90)(this.keys.timestamps)} (or I)`, "Toggle printing timestamps"),
            row((0, $e07a1b05df0bcdef$export$1893214c154a1b90)(this.keys.bootloader), "Reset target into bootloader"),
            row(`${(0, $e07a1b05df0bcdef$export$1893214c154a1b90)(this.keys.exitMenu)} (or X)`, "Exit program")
        ];
        if (this.keys.skipMenu) lines.push("", "Commands can be executed without pressing the menu escape key.");
        return lines.join("\n");
    }
    /**
     * Control bytes that `skipMenuKey` promotes out of the menu.
     * Plain letters are intentionally absent.
     * @param {string} key Character to test.
     * @returns {boolean} True when the character is a command control byte.
     */ isCommandKey(key) {
        return [
            this.keys.reset,
            this.keys.flash,
            this.keys.appFlash,
            this.keys.flashAll,
            this.keys.output,
            this.keys.log,
            this.keys.timestamps,
            this.keys.bootloader,
            this.keys.exitMenu
        ].includes(key);
    }
    /**
     * Handle the character that follows the menu key.
     * @param {string} key Character to handle.
     * @returns {ParsedKey} The command or the bytes to forward.
     */ menuKey(key) {
        if (key === this.keys.menu || key === this.keys.exit) return {
            kind: "command",
            action: "forward-menu-key",
            key: key
        };
        if (key === "\x08" || key === "h" || key === "H" || key === "?") return {
            kind: "command",
            action: "help"
        };
        if (key === this.keys.reset) return {
            kind: "command",
            action: "reset"
        };
        if (key === this.keys.flash) return {
            kind: "command",
            action: "flash"
        };
        if (key === this.keys.appFlash || key === "a" || key === "A") return {
            kind: "command",
            action: "app-flash"
        };
        if (key === this.keys.flashAll || key === "e" || key === "E") return {
            kind: "command",
            action: "flash-all"
        };
        if (key === this.keys.output) return {
            kind: "command",
            action: "output"
        };
        if (key === this.keys.log) return {
            kind: "command",
            action: "log"
        };
        if (key === this.keys.timestamps || key === "i" || key === "I") return {
            kind: "command",
            action: "timestamps"
        };
        if (key === this.keys.bootloader) return {
            kind: "command",
            action: "bootloader"
        };
        if (key === this.keys.exitMenu || key === "x" || key === "X") return {
            kind: "command",
            action: "exit"
        };
        return {
            kind: "command",
            action: "unknown",
            key: key
        };
    }
}




const $fa70ade75aa99f01$var$encoder = new TextEncoder();
const $fa70ade75aa99f01$var$EMPTY = new Uint8Array(0);
const $fa70ade75aa99f01$var$SPACE = Uint8Array.of(0x20);
const $fa70ade75aa99f01$var$LEVELS = [
    "",
    "E",
    "W",
    "I",
    "D",
    "V"
];
const $fa70ade75aa99f01$var$BYTES_PER_LINE = 16;
const $fa70ade75aa99f01$var$MIN_FRAME = 15;
const $fa70ade75aa99f01$var$C_FORMAT = /%%|%(?<flags>[-+0# ]*)?(?<width>\*|\d+)?(?:\.(?<precision>\*|\d+))?(?<length>hh|ll|h|l|z|j|t|L)?(?<specifier>[diuoxXfFeEgGaAcsp])/g;
class $fa70ade75aa99f01$export$b018766c47d7eb6c {
    /**
     * @param {ElfData[]} elves Application ELF first. A `bootloader.elf` name supplies bootloader frames.
     */ constructor(elves){
        this.elves = elves;
        this.pending = $fa70ade75aa99f01$var$EMPTY;
    }
    /**
     * Drop a frame that was split by a disconnect.
     * @returns {void}
     */ reset() {
        this.pending = $fa70ade75aa99f01$var$EMPTY;
    }
    /**
     * Decode one serial chunk.
     * @param {Uint8Array} chunk Raw bytes from the port.
     * @returns {Uint8Array} Plain text and formatted log lines. Empty when the chunk is only a partial frame.
     */ push(chunk) {
        const data = this.pending.length === 0 ? chunk : $fa70ade75aa99f01$var$joinBytes([
            this.pending,
            chunk
        ]);
        const scanned = $fa70ade75aa99f01$var$findFrames(data);
        this.pending = scanned.remaining.length === 0 ? $fa70ade75aa99f01$var$EMPTY : scanned.remaining.slice();
        const parts = [];
        for (const piece of scanned.pieces){
            if (!piece.frame) {
                parts.push(piece.bytes);
                continue;
            }
            try {
                parts.push(...$fa70ade75aa99f01$var$decodeFrame(piece.bytes, this.elves));
            } catch  {
            // The CRC matched, but the payload was shorter than its format string.
            }
        }
        return $fa70ade75aa99f01$var$joinBytes(parts);
    }
}
function $fa70ade75aa99f01$export$97177c3f756cd8a4(data) {
    let crc = 0;
    for (const byte of data){
        crc ^= byte;
        for(let bit = 0; bit < 8; bit += 1)crc = crc & 0x80 ? (crc << 1 ^ 0x07) & 0xff : crc << 1 & 0xff;
    }
    return crc;
}
/**
 * Scan a buffer the way esp-idf-monitor does: hold a plausible partial frame, and skip one byte after a bad CRC.
 * @param {Uint8Array} data Bytes accumulated so far.
 * @returns {Scan} Complete frames, the unfinished tail, and the text in between.
 */ function $fa70ade75aa99f01$var$findFrames(data) {
    const pieces = [];
    let index = 0;
    let after = 0;
    let partial = null;
    const leak = (end)=>{
        if (end > after) pieces.push({
            bytes: data.subarray(after, end),
            frame: false
        });
    };
    while(index < data.length){
        if (data.length - index < $fa70ade75aa99f01$var$MIN_FRAME) break;
        if (data[index] === 0x01 || data[index] === 0x02) {
            const start = index;
            try {
                const control = $fa70ade75aa99f01$var$readControl(data, start + 1);
                if (control.pkgLen > data.length - index) {
                    if ($fa70ade75aa99f01$var$plausible(control)) {
                        partial = start;
                        break;
                    }
                    index += 1;
                    continue;
                }
                const frame = data.subarray(start, start + control.pkgLen);
                if (control.pkgLen !== 0 && $fa70ade75aa99f01$export$97177c3f756cd8a4(frame) === 0) {
                    leak(start);
                    pieces.push({
                        bytes: frame,
                        frame: true
                    });
                    after = start + control.pkgLen;
                    index += control.pkgLen - 1;
                } else {
                    index += 1;
                    continue;
                }
            } catch  {
                index += 1;
                continue;
            }
        }
        index += 1;
    }
    let remaining = $fa70ade75aa99f01$var$EMPTY;
    if (partial !== null) {
        leak(partial);
        remaining = data.subarray(partial);
    } else if (index < data.length && (data[index] === 0x01 || data[index] === 0x02)) {
        leak(index);
        remaining = data.subarray(index);
    } else leak(data.length);
    return {
        pieces: pieces,
        remaining: remaining
    };
}
/**
 * @param {Uint8Array} data Buffer.
 * @param {number} offset Index of the control word.
 * @returns {ControlWord} Length, level, timestamp width, and version.
 */ function $fa70ade75aa99f01$var$readControl(data, offset) {
    $fa70ade75aa99f01$var$need(data, offset, 2);
    const word = $fa70ade75aa99f01$var$view(data).getUint16(offset, false);
    return {
        pkgLen: word & 0x3ff,
        level: word >> 10 & 0x7,
        time64: (word >> 13 & 0x1) === 1,
        version: word >> 14 & 0x3
    };
}
/**
 * A short tail is a real frame only when the header could belong to log version 0.
 * @param {ControlWord} control Parsed header.
 * @returns {boolean} True when the scanner should wait for more bytes.
 */ function $fa70ade75aa99f01$var$plausible(control) {
    return control.level >= 1 && control.level <= 5 && control.version === 0 && control.pkgLen >= $fa70ade75aa99f01$var$MIN_FRAME;
}
/**
 * @param {Uint8Array} frame One CRC-checked frame.
 * @param {ElfData[]} elves Images supplied to the decoder.
 * @returns {Uint8Array[]} Encoded log lines.
 */ function $fa70ade75aa99f01$var$decodeFrame(frame, elves) {
    const message = $fa70ade75aa99f01$var$parseMessage(frame, $fa70ade75aa99f01$var$elfFor(elves, frame[0]));
    return message.buffer ? $fa70ade75aa99f01$var$formatBuffer(message) : [
        $fa70ade75aa99f01$var$formatMessage(message)
    ];
}
/**
 * `0x01` is the bootloader image. `0x02` is the first application image.
 * @param {ElfData[]} elves Indexed ELFs.
 * @param {number} kind Frame type byte.
 * @returns {ElfData | null} The image that holds this frame's format string.
 */ function $fa70ade75aa99f01$var$elfFor(elves, kind) {
    var _a, _b;
    if (kind === 0x01) return (_a = elves.find((elf)=>elf.name.endsWith("bootloader.elf"))) !== null && _a !== void 0 ? _a : null;
    if (kind === 0x02) return (_b = elves[0]) !== null && _b !== void 0 ? _b : null;
    return null;
}
/**
 * @param {Uint8Array} frame CRC-checked frame.
 * @param {ElfData | null} elf Image used to resolve addresses.
 * @returns {Parsed} Level, timestamp, tag, format, and arguments.
 */ function $fa70ade75aa99f01$var$parseMessage(frame, elf) {
    const control = $fa70ade75aa99f01$var$readControl(frame, 1);
    let cursor = 3;
    const formatField = $fa70ade75aa99f01$var$readField(elf, frame, cursor);
    cursor += formatField.consumed;
    const format = $fa70ade75aa99f01$var$bytesToText(formatField.bytes);
    const buffer = $fa70ade75aa99f01$var$bufferKind(format);
    const tagField = $fa70ade75aa99f01$var$readField(elf, frame, cursor);
    cursor += tagField.consumed;
    const tag = $fa70ade75aa99f01$var$bytesToText(tagField.bytes);
    const timeBytes = control.time64 ? 8 : 4;
    $fa70ade75aa99f01$var$need(frame, cursor, timeBytes);
    const timestamp = control.time64 ? $fa70ade75aa99f01$var$view(frame).getBigUint64(cursor, false) : $fa70ade75aa99f01$var$view(frame).getUint32(cursor, false);
    cursor += timeBytes;
    return {
        level: control.level,
        timestamp: timestamp,
        tag: tag,
        format: format,
        args: $fa70ade75aa99f01$var$readArguments(format, frame.subarray(cursor), elf, buffer),
        buffer: buffer
    };
}
/**
 * @param {string} format Format string from the frame.
 * @returns {BufferKind | null} Which buffer printer to use, or null for an ordinary message.
 */ function $fa70ade75aa99f01$var$bufferKind(format) {
    if (format.startsWith("__ESP_BUFFER_HEXDUMP_FORMAT__")) return "hexdump";
    if (format.startsWith("__ESP_BUFFER_HEX_FORMAT__")) return "hex";
    if (format.startsWith("__ESP_BUFFER_CHAR_FORMAT__")) return "char";
    return null;
}
/**
 * @param {string} format C format string.
 * @param {Uint8Array} raw Argument bytes, including the trailing CRC.
 * @param {ElfData | null} elf Image used for address-backed strings.
 * @param {BufferKind | null} buffer Set when the format is a buffer sentinel.
 * @returns {LogValue[]} Values in format-string order. A short payload stops early.
 */ function $fa70ade75aa99f01$var$readArguments(format, raw, elf, buffer) {
    var _a, _b, _c, _d;
    const args = [];
    let cursor = 0;
    for (const match of format.matchAll($fa70ade75aa99f01$var$C_FORMAT)){
        if (match[0] === "%%") continue;
        const specifier = (_b = (_a = match.groups) === null || _a === void 0 ? void 0 : _a.specifier) !== null && _b !== void 0 ? _b : "";
        try {
            if (specifier === "s") {
                const previous = args[args.length - 1];
                const explicit = buffer && typeof previous === "number" && previous >= 0 ? previous : undefined;
                const field = $fa70ade75aa99f01$var$readField(elf, raw, cursor, explicit);
                cursor += field.consumed;
                args.push(buffer ? field.bytes : $fa70ade75aa99f01$var$bytesToText(field.bytes));
            } else if ("fFeEgGaA".includes(specifier)) {
                $fa70ade75aa99f01$var$need(raw, cursor, 8);
                args.push($fa70ade75aa99f01$var$view(raw).getFloat64(cursor, false));
                cursor += 8;
            } else if ("diouxX".includes(specifier)) {
                const read = $fa70ade75aa99f01$var$readInteger(raw, cursor, (_d = (_c = match.groups) === null || _c === void 0 ? void 0 : _c.length) !== null && _d !== void 0 ? _d : "", "di".includes(specifier));
                cursor += read.size;
                args.push(read.value);
            } else if (specifier === "p") {
                $fa70ade75aa99f01$var$need(raw, cursor, 4);
                args.push($fa70ade75aa99f01$var$view(raw).getUint32(cursor, false));
                cursor += 4;
            } else if (specifier === "c") {
                $fa70ade75aa99f01$var$need(raw, cursor, 4);
                args.push(String.fromCharCode(raw[cursor + 3]));
                cursor += 4;
            } else {
                $fa70ade75aa99f01$var$need(raw, cursor, 4);
                args.push($fa70ade75aa99f01$var$view(raw).getInt32(cursor, false));
                cursor += 4;
            }
        } catch  {
            break;
        }
    }
    return args;
}
/**
 * Read a format, tag, or `%s` argument. Embedded strings win over ELF addresses.
 * @param {ElfData | null} elf Image used when the field is an address.
 * @param {Uint8Array} raw Payload.
 * @param {number} offset Start of the field.
 * @param {number} [length] Byte count for a buffer stored in the ELF. Embedded data carries its own length.
 * @returns {{ bytes: Uint8Array, consumed: number }} Field bytes and how far the cursor moves.
 */ function $fa70ade75aa99f01$var$readField(elf, raw, offset, length) {
    if ($fa70ade75aa99f01$var$isEmbedded(raw, offset)) return $fa70ade75aa99f01$var$readEmbedded(raw, offset);
    $fa70ade75aa99f01$var$need(raw, offset, 4);
    const addr = $fa70ade75aa99f01$var$view(raw).getUint32(offset, false);
    const found = elf ? (0, $6992e0dc3956a534$export$5d02416da374ec0d)(elf, addr, length) : null;
    return {
        bytes: found !== null && found !== void 0 ? found : $fa70ade75aa99f01$var$SPACE,
        consumed: 4
    };
}
/**
 * The top six bits of an embedded string are 0xFC. The check looks at a big-endian uint32, so four bytes are required.
 * @param {Uint8Array} raw Payload.
 * @param {number} offset Start of the field.
 * @returns {boolean} True when the field is an embedded string.
 */ function $fa70ade75aa99f01$var$isEmbedded(raw, offset) {
    if (offset + 4 > raw.length) return false;
    // `>>>` keeps the top bits unsigned. A signed `&` would not compare equal to 0xFC000000.
    return $fa70ade75aa99f01$var$view(raw).getUint32(offset, false) >>> 26 === 0x3f;
}
/**
 * Embedded layout: int16 length `1 - len`, then the bytes.
 * @param {Uint8Array} raw Payload.
 * @param {number} offset Start of the field.
 * @returns {{ bytes: Uint8Array, consumed: number }} The string bytes and the size including the length prefix.
 */ function $fa70ade75aa99f01$var$readEmbedded(raw, offset) {
    $fa70ade75aa99f01$var$need(raw, offset, 2);
    const length = 1 - $fa70ade75aa99f01$var$view(raw).getInt16(offset, false);
    if (length < 0) throw new RangeError("invalid embedded string");
    $fa70ade75aa99f01$var$need(raw, offset + 2, length);
    return {
        bytes: raw.subarray(offset + 2, offset + 2 + length),
        consumed: 2 + length
    };
}
/**
 * @param {Uint8Array} raw Payload.
 * @param {number} offset Start.
 * @param {string} length C length modifier.
 * @param {boolean} signed True for `%d` and `%i`.
 * @returns {{ value: number | bigint, size: number }} The integer and the bytes consumed, including 32-bit padding.
 */ function $fa70ade75aa99f01$var$readInteger(raw, offset, length, signed) {
    const data = $fa70ade75aa99f01$var$view(raw);
    if (length === "ll") {
        $fa70ade75aa99f01$var$need(raw, offset, 8);
        return {
            value: signed ? data.getBigInt64(offset, false) : data.getBigUint64(offset, false),
            size: 8
        };
    }
    let pad = 0;
    let width = 4;
    if (length === "h") {
        pad = 2;
        width = 2;
    } else if (length === "hh") {
        pad = 3;
        width = 1;
    }
    $fa70ade75aa99f01$var$need(raw, offset, pad + width);
    const at = offset + pad;
    let value;
    if (width === 1) value = signed ? data.getInt8(at) : data.getUint8(at);
    else if (width === 2) value = signed ? data.getInt16(at, false) : data.getUint16(at, false);
    else value = signed ? data.getInt32(at, false) : data.getUint32(at, false);
    return {
        value: value,
        size: pad + width
    };
}
/**
 * @param {Parsed} message Decoded frame.
 * @returns {Uint8Array} One `I (123) tag: text` line, including the newline.
 */ function $fa70ade75aa99f01$var$formatMessage(message) {
    const level = $fa70ade75aa99f01$var$LEVELS[message.level];
    if (!level) throw new RangeError("invalid binary log level");
    let text = message.format;
    try {
        text = $fa70ade75aa99f01$var$cFormat(message.format, message.args);
    } catch  {
        text = message.format;
    }
    return $fa70ade75aa99f01$var$encoder.encode(`${level} (${message.timestamp}) ${message.tag}: ${text}\n`);
}
/**
 * Print a hex, character, or hexdump buffer as 16-byte lines.
 * @param {Parsed} message Buffer frame. Arguments are length, bytes, and address.
 * @returns {Uint8Array[]} One encoded line per row. Empty when the length is 0.
 */ function $fa70ade75aa99f01$var$formatBuffer(message) {
    const length = message.args[0];
    const buffer = message.args[1];
    const address = message.args[2];
    if (typeof length !== "number" || !(buffer instanceof Uint8Array) || typeof address !== "number" && typeof address !== "bigint") return [
        $fa70ade75aa99f01$var$formatMessage(message)
    ];
    const lines = [];
    let offset = 0;
    let addr = typeof address === "bigint" ? address : BigInt(address >>> 0);
    let remaining = length;
    while(remaining > 0){
        const take = Math.min($fa70ade75aa99f01$var$BYTES_PER_LINE, remaining);
        const slice = buffer.subarray(offset, Math.min(buffer.length, offset + take));
        lines.push($fa70ade75aa99f01$var$formatMessage({
            ...message,
            format: $fa70ade75aa99f01$var$bufferLine(message.buffer, slice, addr),
            args: [],
            buffer: null
        }));
        offset += take;
        remaining -= take;
        addr += BigInt(take);
    }
    return lines;
}
/**
 * @param {BufferKind | null} kind Buffer printer.
 * @param {Uint8Array} slice Up to 16 bytes.
 * @param {bigint} addr Address of this row. Used by the hexdump printer.
 * @returns {string} The row text, without the log prefix.
 */ function $fa70ade75aa99f01$var$bufferLine(kind, slice, addr) {
    if (kind === "char") return [
        ...slice
    ].map((byte)=>byte >= 32 && byte < 127 ? String.fromCharCode(byte) : "").join("");
    const hex = [
        ...slice
    ].map((byte)=>byte.toString(16).padStart(2, "0")).join(" ");
    if (kind === "hexdump") {
        const split = `${hex.slice(0, 24)} ${hex.slice(24)}`;
        const padded = split.length >= 48 ? split : split + " ".repeat(48 - split.length);
        const chars = [
            ...slice
        ].map((byte)=>byte >= 32 && byte < 127 ? String.fromCharCode(byte) : ".").join("");
        return `0x${addr.toString(16).padStart(8, "0")} ${padded} |${chars}|`;
    }
    return hex;
}
/**
 * Format a C printf string. `%%` is a literal percent. A missing argument throws.
 * @param {string} fmt Format string.
 * @param {LogValue[]} args Arguments already unpacked from the frame.
 * @returns {string} The formatted text.
 */ function $fa70ade75aa99f01$var$cFormat(fmt, args) {
    var _a;
    let out = "";
    let cursor = 0;
    let argIndex = 0;
    for (const match of fmt.matchAll($fa70ade75aa99f01$var$C_FORMAT)){
        const at = (_a = match.index) !== null && _a !== void 0 ? _a : 0;
        out += fmt.slice(cursor, at);
        if (match[0] === "%%") out += "%";
        else {
            const value = args[argIndex];
            argIndex += 1;
            if (value === undefined || value instanceof Uint8Array) throw new RangeError("missing format argument");
            out += $fa70ade75aa99f01$var$formatArgument(match, value);
        }
        cursor = at + match[0].length;
    }
    return out + fmt.slice(cursor);
}
/**
 * @param {RegExpMatchArray} match One conversion specification.
 * @param {number | bigint | string} value Argument for that specification.
 * @returns {string} The formatted argument.
 */ function $fa70ade75aa99f01$var$formatArgument(match, value) {
    var _a, _b, _c, _d, _e, _f, _g, _h;
    const flags = (_b = (_a = match.groups) === null || _a === void 0 ? void 0 : _a.flags) !== null && _b !== void 0 ? _b : "";
    const widthText = (_d = (_c = match.groups) === null || _c === void 0 ? void 0 : _c.width) !== null && _d !== void 0 ? _d : "";
    const precisionText = (_f = (_e = match.groups) === null || _e === void 0 ? void 0 : _e.precision) !== null && _f !== void 0 ? _f : "";
    const specifier = (_h = (_g = match.groups) === null || _g === void 0 ? void 0 : _g.specifier) !== null && _h !== void 0 ? _h : "d";
    const alignLeft = flags.includes("-");
    let width = widthText && widthText !== "*" ? Number(widthText) : 0;
    const precision = precisionText && precisionText !== "*" ? Number(precisionText) : null;
    if ("fFeEgGaA".includes(specifier)) {
        const numeric = typeof value === "number" ? value : Number(value);
        let text = $fa70ade75aa99f01$var$formatFloat(numeric, specifier, precision);
        if (numeric > 0 || numeric === 0 && !Object.is(numeric, -0)) {
            if (flags.includes("+")) text = `+${text}`;
            else if (flags.includes(" ")) text = ` ${text}`;
        }
        return $fa70ade75aa99f01$var$padField(text, width, alignLeft, flags.includes("0"));
    }
    if (specifier === "s" || specifier === "c") {
        const text = precision === null ? String(value) : String(value).slice(0, precision);
        return $fa70ade75aa99f01$var$padField(text, width, alignLeft, false);
    }
    let zero = flags.includes("0");
    if (precision !== null && "diouxX".includes(specifier)) {
        width = precision;
        zero = true;
    }
    const type = specifier === "p" || "diu".includes(specifier) ? specifier === "p" ? "x" : "d" : specifier;
    return $fa70ade75aa99f01$var$formatInteger($fa70ade75aa99f01$var$toBigInt(value), type, {
        width: width,
        zero: zero,
        alignLeft: alignLeft,
        signPlus: flags.includes("+"),
        signSpace: flags.includes(" "),
        alt: flags.includes("#") || specifier === "p"
    });
}
/**
 * @param {number | bigint | string} value Argument.
 * @returns {bigint} Integer value. A fractional number is truncated toward zero.
 */ function $fa70ade75aa99f01$var$toBigInt(value) {
    if (typeof value === "bigint") return value;
    if (typeof value === "number") return BigInt(Math.trunc(value));
    return BigInt(value);
}
/**
 * @param {number} value Floating argument.
 * @param {string} specifier `f`, `e`, `g`, `a`, or the uppercase form.
 * @param {number | null} precision Precision, or null for the C default of 6.
 * @returns {string} The number as text.
 */ function $fa70ade75aa99f01$var$formatFloat(value, specifier, precision) {
    if (!Number.isFinite(value)) return String(value);
    const prec = precision !== null && precision !== void 0 ? precision : 6;
    const lower = specifier.toLowerCase();
    const upper = specifier !== lower;
    if (lower === "f") {
        const text = value.toFixed(prec);
        return upper ? text.toUpperCase() : text;
    }
    if (lower === "e") return $fa70ade75aa99f01$var$withExponent(value.toExponential(prec), upper);
    if (lower === "g") return $fa70ade75aa99f01$var$formatGeneral(value, prec, upper);
    return $fa70ade75aa99f01$var$formatHexFloat(value, upper);
}
/**
 * `%g`: significant digits, fixed or scientific, with trailing zeros removed.
 * @param {number} value Floating argument.
 * @param {number} precision Significant digits.
 * @param {boolean} upper True for `%G`.
 * @returns {string} The shorter form.
 */ function $fa70ade75aa99f01$var$formatGeneral(value, precision, upper) {
    if (value === 0) return "0";
    const prec = Math.max(precision, 1);
    const exp = Math.floor(Math.log10(Math.abs(value)));
    if (exp < -4 || exp >= prec) return $fa70ade75aa99f01$var$withExponent(value.toExponential(prec - 1), upper);
    let text = value.toFixed(Math.max(prec - exp - 1, 0));
    if (text.includes(".")) text = text.replace(/0+$/, "").replace(/\.$/, "");
    return upper ? text.toUpperCase() : text;
}
/**
 * Pad a scientific exponent to two digits, matching C printf.
 * @param {string} text JavaScript exponential form.
 * @param {boolean} upper True for `E`.
 * @returns {string} Text with a two-digit exponent.
 */ function $fa70ade75aa99f01$var$withExponent(text, upper) {
    const rendered = upper ? text.toUpperCase() : text;
    return rendered.replace(/e([+-])(\d+)$/i, (_all, sign, digits)=>{
        return `${upper ? "E" : "e"}${sign}${digits.padStart(2, "0")}`;
    });
}
/**
 * `%a` form `0x1.8p+0`.
 * @param {number} value Floating argument.
 * @param {boolean} upper True for `%A`.
 * @returns {string} Hexadecimal floating text.
 */ function $fa70ade75aa99f01$var$formatHexFloat(value, upper) {
    const sign = value < 0 || Object.is(value, -0) ? "-" : "";
    const prefix = upper ? "0X" : "0x";
    const marker = upper ? "P" : "p";
    if (value === 0) return `${sign}${prefix}0${marker}+0`;
    const bits = new DataView(new ArrayBuffer(8));
    bits.setFloat64(0, Math.abs(value), false);
    const hi = bits.getUint32(0, false);
    const lo = bits.getUint32(4, false);
    const biased = hi >> 20 & 0x7ff;
    if (biased === 0x7ff) return String(value);
    const exp = biased === 0 ? -1022 : biased - 1023;
    const fraction = ((hi & 0xfffff) * 0x100000000 + lo).toString(16).padStart(13, "0").replace(/0+$/, "");
    const lead = biased === 0 ? "0" : "1";
    const body = fraction.length > 0 ? `${lead}.${fraction}` : lead;
    return `${sign}${prefix}${body}${marker}${exp >= 0 ? "+" : ""}${exp}`;
}
/**
 * @param {bigint} value Integer argument.
 * @param {string} type `d`, `o`, `x`, or `X`.
 * @param {IntegerFormat} options Width, padding, sign, and the C alternate form.
 * @returns {string} The formatted integer.
 */ function $fa70ade75aa99f01$var$formatInteger(value, type, options) {
    const negative = value < BigInt(0);
    const magnitude = negative ? -value : value;
    const base = type === "o" ? 8 : type === "x" || type === "X" ? 16 : 10;
    let digits = magnitude.toString(base);
    if (type === "X") digits = digits.toUpperCase();
    if (type === "o" && options.alt) digits = `0${digits}`;
    let prefix = "";
    if (options.alt && type === "x") prefix = "0x";
    else if (options.alt && type === "X") prefix = "0X";
    let sign = "";
    if (negative) sign = "-";
    else if (options.signPlus) sign = "+";
    else if (options.signSpace) sign = " ";
    if (options.zero && !options.alignLeft && options.width > sign.length + prefix.length + digits.length) digits = "0".repeat(options.width - sign.length - prefix.length - digits.length) + digits;
    const width = options.zero && !options.alignLeft ? 0 : options.width;
    return $fa70ade75aa99f01$var$padField(sign + prefix + digits, width, options.alignLeft, false);
}
/**
 * @param {string} text Text to pad.
 * @param {number} width Minimum width. Zero means none.
 * @param {boolean} alignLeft Pad on the right.
 * @param {boolean} zero Pad with zeros after a leading sign.
 * @returns {string} Padded text.
 */ function $fa70ade75aa99f01$var$padField(text, width, alignLeft, zero) {
    if (width <= text.length) return text;
    const extra = width - text.length;
    if (alignLeft) return text + " ".repeat(extra);
    if (zero) {
        const sign = text[0] === "-" || text[0] === "+" || text[0] === " " ? text[0] : "";
        return sign + "0".repeat(extra) + (sign ? text.slice(1) : text);
    }
    return " ".repeat(extra) + text;
}
/**
 * @param {Uint8Array} data Payload.
 * @returns {string} UTF-8 text with trailing NULs removed.
 */ function $fa70ade75aa99f01$var$bytesToText(data) {
    return new TextDecoder("utf-8").decode(data).replace(/\0+$/, "");
}
/**
 * @param {Uint8Array} data Payload.
 * @param {number} offset Start index.
 * @param {number} size Bytes required.
 * @returns {void}
 */ function $fa70ade75aa99f01$var$need(data, offset, size) {
    if (offset < 0 || size < 0 || offset + size > data.length) throw new RangeError("truncated binary log");
}
/**
 * @param {Uint8Array} data Payload.
 * @returns {DataView} A view of those bytes.
 */ function $fa70ade75aa99f01$var$view(data) {
    return new DataView(data.buffer, data.byteOffset, data.byteLength);
}
/**
 * @param {Uint8Array[]} parts Chunks, in order. Empty chunks are skipped.
 * @returns {Uint8Array} One buffer, or the only chunk when there is nothing to join.
 */ function $fa70ade75aa99f01$var$joinBytes(parts) {
    const present = parts.filter((part)=>part.length > 0);
    if (present.length === 0) return $fa70ade75aa99f01$var$EMPTY;
    if (present.length === 1) return present[0];
    let length = 0;
    for (const part of present)length += part.length;
    const out = new Uint8Array(length);
    let offset = 0;
    for (const part of present){
        out.set(part, offset);
        offset += part.length;
    }
    return out;
}


const $fb1facad86c86ec6$var$AUTO_COLOR = /^(I|W|E) \([\d:. -]+\)/;
const $fb1facad86c86ec6$var$COLOR = {
    I: "\u001b[0;32m",
    W: "\u001b[0;33m",
    E: "\u001b[0;31m"
};
const $fb1facad86c86ec6$var$RESET = "\u001b[0m";
class $fb1facad86c86ec6$export$a3cf7111e6b6bc75 {
    /**
     * @param {boolean} enabled When false, the fragment is returned unchanged.
     */ constructor(enabled){
        this.enabled = enabled;
        this.open = false;
    }
    /**
     * Color one fragment. The fragment may end with a newline.
     * @param {string} fragment Chip text.
     * @returns {string} The same text, with ANSI color wrapped around a matching log line.
     */ apply(fragment) {
        if (!this.enabled) return fragment;
        const newlineAt = fragment.search(/\r\n|\n|\r/);
        const body = newlineAt === -1 ? fragment : fragment.slice(0, newlineAt);
        const ending = newlineAt === -1 ? "" : fragment.slice(newlineAt);
        if (!this.open) {
            const match = $fb1facad86c86ec6$var$AUTO_COLOR.exec(body);
            if (!match) return fragment;
            const color = $fb1facad86c86ec6$var$COLOR[match[1]];
            if (ending) return `${color}${body}${$fb1facad86c86ec6$var$RESET}${ending}`;
            this.open = true;
            return `${color}${body}`;
        }
        if (ending) {
            this.open = false;
            return `${body}${$fb1facad86c86ec6$var$RESET}${ending}`;
        }
        return fragment;
    }
}
function $fb1facad86c86ec6$export$bfe4ac50319c1d9b(date, format) {
    const pad = (value, width = 2)=>value.toString().padStart(width, "0");
    return format.replace(/%Y|%m|%d|%H|%M|%S|%f|%%/g, (token)=>{
        switch(token){
            case "%Y":
                return String(date.getFullYear());
            case "%m":
                return pad(date.getMonth() + 1);
            case "%d":
                return pad(date.getDate());
            case "%H":
                return pad(date.getHours());
            case "%M":
                return pad(date.getMinutes());
            case "%S":
                return pad(date.getSeconds());
            case "%f":
                return pad(date.getMilliseconds(), 3);
            default:
                return "%";
        }
    });
}
class $fb1facad86c86ec6$export$b2378f19390bb131 {
    /**
     * @param {boolean} enabled Start enabled or not. {@link setEnabled} toggles it later.
     * @param {string} format Timestamp format.
     * @param {function(): Date} now Clock. Tests can freeze it.
     */ constructor(enabled, format, now = ()=>new Date()){
        this.enabled = enabled;
        this.format = format;
        this.now = now;
        this.atStart = true;
    }
    /**
     * Turn timestamps on or off. The next chip line is treated as a new line.
     * @param {boolean} enabled Whether to prefix lines.
     * @returns {void}
     */ setEnabled(enabled) {
        this.enabled = enabled;
        this.atStart = true;
    }
    /**
     * A monitor status line ended, so the next chip byte starts a line.
     * @returns {void}
     */ forceStart() {
        this.atStart = true;
    }
    /**
     * Prefix timestamps onto a fragment.
     * @param {string} fragment Chip text that may contain newlines.
     * @returns {string} Fragment, with a timestamp inserted at each line start when enabled.
     */ apply(fragment) {
        if (!this.enabled) {
            this.track(fragment);
            return fragment;
        }
        let out = "";
        for(let index = 0; index < fragment.length;){
            if (this.atStart) {
                out += `${$fb1facad86c86ec6$export$bfe4ac50319c1d9b(this.now(), this.format)} `;
                this.atStart = false;
            }
            const rest = fragment.slice(index);
            const newlineAt = rest.search(/\r\n|\n|\r/);
            if (newlineAt === -1) {
                out += rest;
                break;
            }
            const separator = rest.startsWith("\r\n", newlineAt) ? 2 : 1;
            out += rest.slice(0, newlineAt + separator);
            index += newlineAt + separator;
            this.atStart = true;
        }
        return out;
    }
    /**
     * Keep line-start tracking even while timestamps are off, so enabling them mid-line waits.
     * @param {string} fragment Chip text.
     * @returns {void}
     */ track(fragment) {
        if (fragment.length === 0) return;
        this.atStart = /[\r\n]$/.test(fragment);
    }
}


const $bb7cc78af024654d$var$LEVEL = {
    N: 0,
    E: 1,
    W: 2,
    I: 3,
    D: 4,
    V: 5,
    "*": 5,
    "": 5
};
/**
 * ESP-IDF log prefix. The optional ANSI run is accepted so a colored line can be re-filtered.
 * Group 1 is the level, group 2 is the tag.
 */ // The CSI byte is the ANSI color ESP-IDF may already have written.
// eslint-disable-next-line no-control-regex
const $bb7cc78af024654d$var$LOG_LINE = /^(?:\u001b\[[01];?\d+m?)?([EWIDV]) (?:\([^)]+\) )?([^:]+): /;
class $bb7cc78af024654d$export$da8a3f0a8c341966 {
    /**
     * @param {string} printFilter Space-separated `tag` or `tag:LEVEL` rules. Empty shows everything.
     */ constructor(printFilter){
        this.limits = new Map();
        const items = printFilter.split(/\s+/).filter((item)=>item.length > 0);
        if (items.length === 0) {
            this.limits.set("*", $bb7cc78af024654d$var$LEVEL.V);
            return;
        }
        for (const item of items){
            const parts = item.split(":");
            if (parts.length === 1) {
                this.limits.set(parts[0], $bb7cc78af024654d$var$LEVEL.V);
                continue;
            }
            if (parts.length !== 2 || parts[0].length === 0) throw new Error(`Invalid print filter: ${item}`);
            const level = $bb7cc78af024654d$var$LEVEL[parts[1].toUpperCase()];
            if (level === undefined) throw new Error(`Unknown level in print filter: ${item}`);
            this.limits.set(parts[0], level);
        }
    }
    /**
     * Whether a line should be written to the terminal.
     * A non-log line is shown only when `*` is above `N`. An unknown tag uses `*`, which
     * defaults to `N` when the filter listed tags and did not mention `*`.
     * @param {string} line Chip line without its trailing newline.
     * @returns {boolean} True when the line is visible.
     */ match(line) {
        var _a, _b;
        const found = $bb7cc78af024654d$var$LOG_LINE.exec(line);
        if (found) {
            const level = $bb7cc78af024654d$var$LEVEL[found[1]];
            const tag = found[2];
            const limit = this.limits.has(tag) ? this.limits.get(tag) : (_a = this.limits.get("*")) !== null && _a !== void 0 ? _a : $bb7cc78af024654d$var$LEVEL.N;
            return limit >= level;
        }
        return ((_b = this.limits.get("*")) !== null && _b !== void 0 ? _b : $bb7cc78af024654d$var$LEVEL.N) > $bb7cc78af024654d$var$LEVEL.N;
    }
}


/**
 * Assemble serial bytes into lines. A partial line is flushed after `flushIntervalMs`
 * unless a core dump is in progress, because espcoredump treats a blank line as the end.
 * A trailing CR is held until LF arrives, so a CRLF split across serial reads stays one line.
 * Backspace, DEL, CSI sequences, and a CR that is already followed by more text are
 * cursor-editing output, so they are shown immediately and are not treated as log lines.
 */ class $1e8d6b77916ce4af$export$847279c81ebe76ec {
    /**
     * @param {LineSink} sink Consumer of complete lines.
     * @param {number} flushIntervalMs Quiet time before a partial line is shown.
     * @param {function(): boolean} coredumpActive When true, the partial-line flush is held back.
     */ constructor(sink, flushIntervalMs, coredumpActive){
        this.sink = sink;
        this.flushIntervalMs = flushIntervalMs;
        this.coredumpActive = coredumpActive;
        this.decoder = new TextDecoder("utf-8", {
            fatal: true
        });
        this.pending = "";
        this.failures = 0;
        this.timer = null;
    }
    /**
     * Append a serial chunk.
     * @param {Uint8Array} bytes Raw bytes.
     * @returns {void}
     */ push(bytes) {
        let text;
        try {
            text = this.decoder.decode(bytes, {
                stream: true
            });
            this.failures = 0;
        } catch  {
            this.failures += 1;
            if (this.failures >= 3) {
                this.sink.decodeWarning();
                this.failures = 0;
            }
            this.decoder = new TextDecoder("utf-8", {
                fatal: true
            });
            text = new TextDecoder("utf-8").decode(bytes);
        }
        if (text.length === 0) return;
        this.pending += text;
        this.drain();
        this.emitInteractive();
        this.armTimer();
    }
    /**
     * Drop a pending flush. Called when the monitor stops.
     * @returns {void}
     */ dispose() {
        this.clearTimer();
    }
    /**
     * Emit every complete line, keeping a trailing fragment that has no newline.
     * A trailing CR is kept as well, because the matching LF may arrive in the next read.
     * A CR followed by more text is cursor motion, not a line ending.
     * @returns {void}
     */ drain() {
        while(this.pending.length > 0){
            const match = /\r\n|\n/.exec(this.pending);
            if (!match) return;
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
     */ emitInteractive() {
        if (this.pending.length === 0 || this.coredumpActive() || !this.isInteractive(this.pending)) return;
        const line = this.pending;
        this.pending = "";
        this.clearTimer();
        this.sink.push(line, false);
    }
    /**
     * Whether `text` is cursor editing or a terminal query rather than a log line.
     * @param {string} text Pending chip text.
     * @returns {boolean} True when the text should be shown immediately.
     */ isInteractive(text) {
        if (text.includes("\b") || text.includes("\x7f") || text.includes("\u001b[")) return true;
        const cr = text.indexOf("\r");
        return cr !== -1 && cr < text.length - 1;
    }
    /**
     * Schedule a flush of the current partial line.
     * @returns {void}
     */ armTimer() {
        this.clearTimer();
        if (this.pending.length === 0 || this.coredumpActive()) return;
        this.timer = setTimeout(()=>{
            this.timer = null;
            if (this.pending.length === 0 || this.coredumpActive()) return;
            const line = this.pending;
            this.pending = "";
            this.sink.push(line, false);
        }, this.flushIntervalMs);
    }
    /**
     * Cancel the partial-line timer.
     * @returns {void}
     */ clearTimer() {
        if (this.timer !== null) {
            clearTimeout(this.timer);
            this.timer = null;
        }
    }
}


const $ab1cf83523ffae04$var$START = "================= CORE DUMP START =================";
const $ab1cf83523ffae04$var$END = "================= CORE DUMP END =================";
const $ab1cf83523ffae04$var$PROMPT = "Press Enter to print core dump to UART...";
/** CSI sequences the UART may wrap around a printed dump line. */ const $ab1cf83523ffae04$var$ANSI = new RegExp(`${String.fromCharCode(27)}\\[[0-9;]*[A-Za-z]`, "g");
/** A printed dump line: base64, possibly empty, matching idfweb-panic serial capture. */ const $ab1cf83523ffae04$var$BASE64_LINE = /^[A-Za-z0-9+/]*={0,2}$/;
class $ab1cf83523ffae04$export$e278254a2882fea3 {
    constructor(){
        /** True while the body is being captured. The line buffer must not flush a partial line. */ this.active = false;
        this.body = [];
        this.announced = 0;
    }
    /**
     * Feed one stripped line.
     * @param {string} line Line without its newline.
     * @returns {CoredumpStep | null} The transition, or null when this line is ordinary output.
     */ push(line) {
        if (line.includes($ab1cf83523ffae04$var$PROMPT)) return {
            kind: "prompt"
        };
        if (line.includes($ab1cf83523ffae04$var$START)) {
            this.active = true;
            this.body = [];
            this.announced = 0;
            return {
                kind: "start"
            };
        }
        if (!this.active) return null;
        if (line.includes($ab1cf83523ffae04$var$END)) {
            this.active = false;
            const lines = this.body;
            const base64 = lines.join("");
            this.body = [];
            return {
                kind: "end",
                base64: base64,
                lines: lines
            };
        }
        const text = line.replace($ab1cf83523ffae04$var$ANSI, "").trim();
        if (!$ab1cf83523ffae04$var$BASE64_LINE.test(text)) {
            this.active = false;
            this.body = [];
            return null;
        }
        this.body.push(text);
        const bytes = this.body.join("").length;
        let progress;
        if (bytes >= this.announced + 1024) {
            this.announced = Math.floor(bytes / 1024) * 1024;
            progress = this.announced;
        }
        return {
            kind: "body",
            progress: progress
        };
    }
}


/** The header's dump versions of the ELF format, with the header and checksum sizes they use. */ const $8c58759d369c2905$var$ELF_VERSIONS = new Map([
    [
        0x0100,
        {
            header: 20,
            checksum: 4
        }
    ],
    [
        0x0101,
        {
            header: 20,
            checksum: 32
        }
    ],
    [
        0x0102,
        {
            header: 24,
            checksum: 4
        }
    ],
    [
        0x0103,
        {
            header: 24,
            checksum: 32
        }
    ],
    [
        0x0104,
        {
            header: 12,
            checksum: 32
        }
    ]
]);
/** ESP-IDF's chip IDs (`esp_chip_id_t`), which the header's version holds, by chip. */ const $8c58759d369c2905$var$CHIP_IDS = new Map([
    [
        0,
        "esp32"
    ],
    [
        2,
        "esp32s2"
    ],
    [
        9,
        "esp32s3"
    ],
    [
        5,
        "esp32c3"
    ],
    [
        12,
        "esp32c2"
    ],
    [
        13,
        "esp32c6"
    ],
    [
        16,
        "esp32h2"
    ],
    [
        18,
        "esp32p4"
    ],
    [
        20,
        "esp32c61"
    ],
    [
        23,
        "esp32c5"
    ],
    [
        25,
        "esp32h21"
    ],
    [
        28,
        "esp32h4"
    ],
    [
        32,
        "esp32s31"
    ]
]);
const $8c58759d369c2905$var$PT_NOTE = 4;
const $8c58759d369c2905$var$NT_PRSTATUS = 1;
const $8c58759d369c2905$var$INFO_TYPE = 8266;
const $8c58759d369c2905$var$PANIC_DETAILS_TYPE = 679;
const $8c58759d369c2905$var$EXTRA_INFO_TYPE = 677;
const $8c58759d369c2905$var$UPTIME_TYPE = 681;
const $8c58759d369c2905$var$CURR_TASK_MARKER = 0xdeadbeef;
const $8c58759d369c2905$var$EM_XTENSA = 94;
const $8c58759d369c2905$var$EM_RISCV = 243;
/** Xtensa extra-info word index of `isr_context`. */ const $8c58759d369c2905$var$XTENSA_ISR_CTX = 37;
/** RISC-V extra-info word index of `isr_context`. */ const $8c58759d369c2905$var$RISCV_ISR_CTX = 1;
/** Where `pr_pid` is in a 32-bit `elf_prstatus`. */ const $8c58759d369c2905$var$PRSTATUS_PID = 24;
const $8c58759d369c2905$var$ELF32_HEADER = 52;
const $8c58759d369c2905$var$ELF32_PHDR = 32;
/** CSI sequences the UART may wrap around a printed dump line. */ const $8c58759d369c2905$var$ANSI = new RegExp(`${String.fromCharCode(27)}\\[[0-9;]*[A-Za-z]`, "g");
function $8c58759d369c2905$export$25dcbfc61c692cbc(id) {
    return $8c58759d369c2905$var$CHIP_IDS.get(id);
}
async function $8c58759d369c2905$export$2bd76488836b607d(data) {
    if ($8c58759d369c2905$var$isElf(data)) return {
        elf: data,
        chip: undefined
    };
    if (data.length < 12) throw new Error("the core dump is too short");
    const view = new DataView(data.buffer, data.byteOffset, data.byteLength);
    const total = view.getUint32(0, true);
    const version = view.getUint32(4, true);
    const format = $8c58759d369c2905$var$ELF_VERSIONS.get(version & 0xffff);
    if (format === undefined) throw new Error(`core dump version 0x${(version & 0xffff).toString(16)} is not the ELF format`);
    if (total > data.length || total < format.header + format.checksum) throw new Error(`the core dump has ${data.length} bytes, its header says ${total}`);
    const body = data.subarray(0, total - format.checksum);
    const checksum = data.subarray(total - format.checksum, total);
    const expected = format.checksum === 4 ? $8c58759d369c2905$var$crc32Bytes(body) : await $8c58759d369c2905$var$sha256(body);
    if (!$8c58759d369c2905$var$equal(checksum, expected)) throw new Error("the core dump does not match its checksum");
    const elf = data.subarray(format.header, total - format.checksum);
    if (!$8c58759d369c2905$var$isElf(elf)) throw new Error("the core dump holds no ELF file");
    return {
        elf: elf,
        chip: version >>> 16
    };
}
function $8c58759d369c2905$export$3ffe3a9d92a7e92(lines) {
    const parts = [];
    for (const line of lines){
        const text = line.replace($8c58759d369c2905$var$ANSI, "").trim();
        if (text === "") continue;
        if (!/^[A-Za-z0-9+/]+={0,2}$/.test(text) || text.length % 4 !== 0) throw new Error(`not a base64 line in the core dump: ${text}`);
        let binary;
        try {
            binary = atob(text);
        } catch  {
            throw new Error(`not a base64 line in the core dump: ${text}`);
        }
        const bytes = new Uint8Array(binary.length);
        for(let i = 0; i < binary.length; i++)bytes[i] = binary.charCodeAt(i);
        parts.push(bytes);
    }
    const out = new Uint8Array(parts.reduce((n, part)=>n + part.length, 0));
    let at = 0;
    for (const part of parts){
        out.set(part, at);
        at += part.length;
    }
    return out;
}
function $8c58759d369c2905$export$9f5d2049c357b59c(elf) {
    if (!$8c58759d369c2905$var$isElf(elf) || elf.length < $8c58759d369c2905$var$ELF32_HEADER) throw new Error("the core dump holds no ELF file");
    if (elf[4] !== 1) throw new Error("the core dump ELF is not 32-bit");
    const little = elf[5] !== 2;
    const view = new DataView(elf.buffer, elf.byteOffset, elf.byteLength);
    const text = new TextDecoder();
    const notes = {
        tasks: [],
        appSha256: undefined,
        panicDetails: undefined,
        uptimeUs: undefined,
        crashedTaskSkipped: false,
        isrContext: undefined,
        exceptionCause: undefined,
        exceptionAddr: undefined
    };
    const machine = view.getUint16(18, little);
    const phoff = view.getUint32(28, little);
    const phentsize = view.getUint16(42, little);
    const phnum = view.getUint16(44, little);
    if (phentsize < $8c58759d369c2905$var$ELF32_PHDR) return notes;
    for(let i = 0; i < phnum; i++){
        const ph = phoff + i * phentsize;
        if (ph + $8c58759d369c2905$var$ELF32_PHDR > elf.length) break;
        if (view.getUint32(ph, little) !== $8c58759d369c2905$var$PT_NOTE) continue;
        const offset = view.getUint32(ph + 4, little);
        const end = Math.min(offset + view.getUint32(ph + 16, little), elf.length);
        for(let at = offset; at + 12 <= end;){
            const nameSize = view.getUint32(at, little);
            const descSize = view.getUint32(at + 4, little);
            const type = view.getUint32(at + 8, little);
            const name = text.decode(elf.subarray(at + 12, at + 12 + nameSize)).replace(/\0+$/, "");
            const desc = at + 12 + $8c58759d369c2905$var$align4(nameSize);
            if (desc + descSize > elf.length) break;
            if (name === "CORE" && type === $8c58759d369c2905$var$NT_PRSTATUS && descSize >= $8c58759d369c2905$var$PRSTATUS_PID + 4) notes.tasks.push(view.getUint32(desc + $8c58759d369c2905$var$PRSTATUS_PID, little));
            else if (name === "ESP_CORE_DUMP_INFO" && type === $8c58759d369c2905$var$INFO_TYPE) notes.appSha256 = $8c58759d369c2905$var$cString(elf.subarray(desc + 4, desc + descSize));
            else if (name === "ESP_PANIC_DETAILS" && type === $8c58759d369c2905$var$PANIC_DETAILS_TYPE) notes.panicDetails = $8c58759d369c2905$var$cString(elf.subarray(desc, desc + descSize));
            else if (name === "ESP_UPTIME" && type === $8c58759d369c2905$var$UPTIME_TYPE && descSize >= 8) notes.uptimeUs = $8c58759d369c2905$var$readI64(elf, desc, little);
            else if (name === "ESP_EXTRA_INFO" && type === $8c58759d369c2905$var$EXTRA_INFO_TYPE && descSize >= 8) $8c58759d369c2905$var$readExtraInfo(notes, elf.subarray(desc, desc + descSize), little, machine);
            at = desc + $8c58759d369c2905$var$align4(descSize);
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
 */ function $8c58759d369c2905$var$readExtraInfo(notes, desc, little, machine) {
    const view = new DataView(desc.buffer, desc.byteOffset, desc.byteLength);
    const words = Math.floor(desc.length / 4);
    if (words < 1) return;
    const marker = view.getUint32(0, little);
    notes.crashedTaskSkipped = marker === $8c58759d369c2905$var$CURR_TASK_MARKER;
    if (machine === $8c58759d369c2905$var$EM_RISCV && words > $8c58759d369c2905$var$RISCV_ISR_CTX) {
        notes.isrContext = view.getUint32($8c58759d369c2905$var$RISCV_ISR_CTX * 4, little) !== 0;
        return;
    }
    if (machine === $8c58759d369c2905$var$EM_XTENSA) {
        if (words > 2) notes.exceptionCause = view.getUint32(8, little);
        if (words > 4) notes.exceptionAddr = view.getUint32(16, little);
        if (words > $8c58759d369c2905$var$XTENSA_ISR_CTX) notes.isrContext = view.getUint32($8c58759d369c2905$var$XTENSA_ISR_CTX * 4, little) !== 0;
    }
}
/**
 * Read a signed 64-bit uptime when it fits in a safe integer.
 * @param {Uint8Array} bytes Core file bytes.
 * @param {number} offset First byte of the value.
 * @param {boolean} little True when the core is little-endian.
 * @returns {number | undefined} Microseconds, or undefined when the value is not safe.
 */ function $8c58759d369c2905$var$readI64(bytes, offset, little) {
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
 */ function $8c58759d369c2905$var$align4(n) {
    return n + 3 & -4;
}
/**
 * Decode a NUL-terminated string from note bytes.
 * @param {Uint8Array} bytes Note descriptor bytes.
 * @returns {string} The string, stopping at the first NUL.
 */ function $8c58759d369c2905$var$cString(bytes) {
    const nul = bytes.indexOf(0);
    return new TextDecoder().decode(nul < 0 ? bytes : bytes.subarray(0, nul));
}
/**
 * Whether the bytes start with the ELF magic.
 * @param {Uint8Array} data Candidate dump or core file.
 * @returns {boolean} True when the first four bytes are `\x7fELF`.
 */ function $8c58759d369c2905$var$isElf(data) {
    return data.length >= 4 && data[0] === 0x7f && data[1] === 0x45 && data[2] === 0x4c && data[3] === 0x46;
}
/**
 * SHA-256 of the dump body, for versions that store a 32-byte checksum.
 * @param {Uint8Array} data Header and ELF bytes before the checksum.
 * @returns {Promise<Uint8Array>} The 32-byte digest.
 */ async function $8c58759d369c2905$var$sha256(data) {
    const copy = new Uint8Array(data.byteLength);
    copy.set(data);
    return new Uint8Array(await crypto.subtle.digest("SHA-256", copy));
}
let $8c58759d369c2905$var$crcTable;
/**
 * The CRC-32 ESP-IDF's core dump uses (the ROM's `esp_rom_crc32_le`), little-endian.
 * @param {Uint8Array} data Header and ELF bytes before the checksum.
 * @returns {Uint8Array} The 4-byte CRC, little-endian.
 */ function $8c58759d369c2905$var$crc32Bytes(data) {
    if ($8c58759d369c2905$var$crcTable === undefined) {
        $8c58759d369c2905$var$crcTable = new Uint32Array(256);
        for(let n = 0; n < 256; n++){
            let c = n;
            for(let k = 0; k < 8; k++)c = c & 1 ? 0xedb88320 ^ c >>> 1 : c >>> 1;
            $8c58759d369c2905$var$crcTable[n] = c >>> 0;
        }
    }
    let crc = 0xffffffff;
    for (const byte of data)crc = $8c58759d369c2905$var$crcTable[(crc ^ byte) & 0xff] ^ crc >>> 8;
    const out = new Uint8Array(4);
    new DataView(out.buffer).setUint32(0, (crc ^ 0xffffffff) >>> 0, true);
    return out;
}
/**
 * Whether two byte arrays are the same length and contents.
 * @param {Uint8Array} a First array.
 * @param {Uint8Array} b Second array.
 * @returns {boolean} True when every byte matches.
 */ function $8c58759d369c2905$var$equal(a, b) {
    return a.length === b.length && a.every((byte, i)=>byte === b[i]);
}


const $1154f44d02ebc126$var$SHA_LINE = /ELF file SHA256:\s+([a-fA-F0-9]+)/;
function $1154f44d02ebc126$export$5d04e55b7c5f01e6(line) {
    const match = $1154f44d02ebc126$var$SHA_LINE.exec(line);
    return match ? match[1].toLowerCase() : null;
}
function $1154f44d02ebc126$export$60b435ea269b00(flashed, built) {
    const needle = flashed.toLowerCase();
    const hit = built.find((digest)=>digest.toLowerCase().includes(needle));
    return hit ? {
        match: true,
        built: hit
    } : {
        match: false
    };
}




const $7e87416181bd8cb9$export$2a987b6e47501acb = 94;
const $7e87416181bd8cb9$var$MAX_FRAMES = 64;
function $7e87416181bd8cb9$export$ea4fbe589d63c7f(pc) {
    const value = pc >>> 0;
    if ((value & 0x80000000) !== 0) return (value & 0x3fffffff | 0x40000000) >>> 0;
    return value;
}
function $7e87416181bd8cb9$export$d43c6491205392a7(elf, state) {
    if (elf.rom || elf.machine !== $7e87416181bd8cb9$export$2a987b6e47501acb) return [];
    const decoder = new (0, $3a995f8f333ef543$export$760ec62712ebcab)([
        elf
    ]);
    const frames = [];
    let pc = $7e87416181bd8cb9$export$ea4fbe589d63c7f(state.pc);
    let nextPc = state.a0 >>> 0;
    let sp = state.sp >>> 0;
    for(let depth = 0; depth < $7e87416181bd8cb9$var$MAX_FRAMES; depth += 1){
        if (pc === 0 || !$7e87416181bd8cb9$var$isExecutable(elf, pc)) break;
        frames.push({
            pc: pc,
            locations: $7e87416181bd8cb9$var$locate(decoder, pc, pc)
        });
        if (nextPc === 0) break;
        const savedA0 = $7e87416181bd8cb9$var$readWord(state, sp - 16);
        const savedSp = $7e87416181bd8cb9$var$readWord(state, sp - 12);
        if (savedA0 === undefined || savedSp === undefined) break;
        const caller = $7e87416181bd8cb9$export$ea4fbe589d63c7f(nextPc);
        if (caller === pc && savedSp === sp) break;
        pc = caller;
        nextPc = savedA0;
        sp = savedSp;
    }
    return frames;
}
/**
 * True when `address` falls in an executable range of `elf`.
 * @param {LoadedElf} elf Firmware image.
 * @param {number} address Program counter.
 * @returns {boolean} Whether the address is executable.
 */ function $7e87416181bd8cb9$var$isExecutable(elf, address) {
    return elf.ranges.some((range)=>address >= range.start && address < range.end);
}
/**
 * Resolve `lookup` to source frames, keeping `pc` as the printed address.
 * @param {SymbolAddressDecoder} decoder Decoder bound to the firmware ELF.
 * @param {number} lookup Address used for DWARF and symbols.
 * @param {number} pc Address stored on each frame.
 * @returns {AddressFrame[]} Innermost-first locations.
 */ function $7e87416181bd8cb9$var$locate(decoder, lookup, pc) {
    const found = decoder.lookup(lookup);
    if (found === null || found.length === 0) return [
        {
            address: pc,
            func: "??"
        }
    ];
    return found.map((frame)=>({
            ...frame,
            address: pc
        }));
}
/**
 * Read a little-endian word from the core-dump stack.
 * @param {XtensaCpuState} state Stack dump.
 * @param {number} address Address of the word.
 * @returns {number | undefined} The word, or undefined when it lies outside the dump.
 */ function $7e87416181bd8cb9$var$readWord(state, address) {
    const at = address - state.stackBase;
    if (at < 0 || at + 4 > state.stack.length) return undefined;
    const stack = state.stack;
    return (stack[at] | stack[at + 1] << 8 | stack[at + 2] << 16 | stack[at + 3] << 24) >>> 0;
}


const $35ca6e5be09ab770$var$PT_LOAD = 1;
const $35ca6e5be09ab770$var$PT_NOTE = 4;
const $35ca6e5be09ab770$var$NT_PRSTATUS = 1;
const $35ca6e5be09ab770$var$ELF32_HEADER = 52;
const $35ca6e5be09ab770$var$ELF32_PHDR = 32;
/** Where `pr_pid` is in a 32-bit `elf_prstatus`. */ const $35ca6e5be09ab770$var$PRSTATUS_PID = 24;
/** Where the RISC-V gregset starts: PC, then x1 to x31. */ const $35ca6e5be09ab770$var$PRSTATUS_REG = 72;
const $35ca6e5be09ab770$var$RISCV_REG_BYTES = 128;
/** Xtensa gregset: PC, PS, LBEG, LEND, LCOUNT, SAR, WINDOWSTART, WINDOWBASE, 56 reserved, then AR. */ const $35ca6e5be09ab770$var$XTENSA_WINDOWBASE = 7;
const $35ca6e5be09ab770$var$XTENSA_AR0 = 64;
const $35ca6e5be09ab770$var$RISCV_NAMES = [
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
    "t6"
];
async function $35ca6e5be09ab770$export$2de591218d46da3f(lines, elves, digests) {
    const dump = await (0, $8c58759d369c2905$export$2bd76488836b607d)((0, $8c58759d369c2905$export$3ffe3a9d92a7e92)(lines));
    return $35ca6e5be09ab770$export$bcb6567b285748a9(dump.elf, elves, digests);
}
function $35ca6e5be09ab770$export$bcb6567b285748a9(core, elves, digests) {
    const notes = (0, $8c58759d369c2905$export$9f5d2049c357b59c)(core);
    const lines = [];
    if ($35ca6e5be09ab770$var$shaMismatch(notes.appSha256, digests)) {
        lines.push("Warning: the core dump is from a different firmware than the ELF file, so the backtraces may be wrong.");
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
    const machine = $35ca6e5be09ab770$var$coreMachine(core);
    const tasks = $35ca6e5be09ab770$var$coreTasks(core, machine);
    const loads = $35ca6e5be09ab770$var$coreLoads(core);
    const cause = $35ca6e5be09ab770$var$exceptionCauseLine(machine, notes, tasks[0], loads);
    if (cause !== undefined) {
        lines.push(cause);
        lines.push("");
    }
    if (tasks.length > 0) {
        lines.push("Registers:");
        for (const row of $35ca6e5be09ab770$var$registerRows(tasks[0].named))lines.push(row);
        lines.push("");
        lines.push("Threads:");
        tasks.forEach((task, index)=>{
            const mark = index === 0 ? "*" : " ";
            lines.push(`${mark} ${index + 1} TCB ${$35ca6e5be09ab770$var$hex(task.tcb)} PC ${$35ca6e5be09ab770$var$hex(task.pc)}`);
        });
        lines.push("");
    }
    if (loads.length > 0) {
        lines.push("Memory:");
        for (const load of loads)lines.push(`${$35ca6e5be09ab770$var$hex(load.address)} ${load.bytes.length} bytes`);
        lines.push("");
    }
    if (tasks.length === 0) lines.push("The core dump has no tasks.");
    tasks.forEach((task, index)=>{
        lines.push(`${index === 0 ? "Crashed task" : "Task"} (TCB ${$35ca6e5be09ab770$var$hex(task.tcb)}):`);
        const frames = $35ca6e5be09ab770$var$unwindTask(elves, machine, task, loads);
        if (frames.length === 0) lines.push("(no backtrace)");
        else lines.push(...(0, $97d8f1f4b444b35f$export$6df675c2d4fe52b9)(frames).trimEnd().split("\n").map($35ca6e5be09ab770$var$stripPrefix));
        lines.push("");
    });
    return lines.map((line)=>line === "" ? "\n" : `--- ${line}\n`).join("");
}
const $35ca6e5be09ab770$var$XTENSA_CAUSES = new Map([
    [
        0,
        "IllegalInstructionCause"
    ],
    [
        1,
        "SyscallCause"
    ],
    [
        2,
        "InstructionFetchErrorCause"
    ],
    [
        3,
        "LoadStoreErrorCause"
    ],
    [
        4,
        "Level1InterruptCause"
    ],
    [
        5,
        "AllocaCause"
    ],
    [
        6,
        "IntegerDivideByZeroCause"
    ],
    [
        8,
        "PrivilegedCause"
    ],
    [
        9,
        "LoadStoreAlignmentCause"
    ],
    [
        12,
        "InstrPIFDataErrorCause"
    ],
    [
        13,
        "LoadStorePIFDataErrorCause"
    ],
    [
        14,
        "InstrPIFAddrErrorCause"
    ],
    [
        15,
        "LoadStorePIFAddrErrorCause"
    ],
    [
        16,
        "InstTLBMissCause"
    ],
    [
        17,
        "InstTLBMultiHitCause"
    ],
    [
        18,
        "InstFetchPrivilegeCause"
    ],
    [
        20,
        "InstFetchProhibitedCause"
    ],
    [
        24,
        "LoadStoreTLBMissCause"
    ],
    [
        25,
        "LoadStoreTLBMultiHitCause"
    ],
    [
        26,
        "LoadStorePrivilegeCause"
    ],
    [
        28,
        "LoadProhibitedCause"
    ],
    [
        29,
        "StoreProhibitedCause"
    ],
    [
        0xffff,
        "InvalidCauseRegister"
    ]
]);
const $35ca6e5be09ab770$var$RISCV_CAUSES = new Map([
    [
        0,
        "Instruction address misaligned"
    ],
    [
        1,
        "Instruction access fault"
    ],
    [
        2,
        "Illegal instruction"
    ],
    [
        3,
        "Breakpoint"
    ],
    [
        4,
        "Load address misaligned"
    ],
    [
        5,
        "Load access fault"
    ],
    [
        6,
        "Store address misaligned"
    ],
    [
        7,
        "Store access fault"
    ],
    [
        8,
        "Environment call from U-mode"
    ],
    [
        9,
        "Environment call from S-mode"
    ],
    [
        11,
        "Environment call from M-mode"
    ],
    [
        12,
        "Instruction page fault"
    ],
    [
        13,
        "Load page fault"
    ],
    [
        15,
        "Store page fault"
    ]
]);
/**
 * One exception-cause line from extra info or the RISC-V exception frame.
 * @param {number} machine Core `e_machine`.
 * @param {CoreNotes} notes Parsed notes.
 * @param {CoreTask | undefined} task Crashed task, when one exists.
 * @param {CoreLoad[]} loads `PT_LOAD` spans.
 * @returns {string | undefined} Display line, or undefined when the cause is unknown.
 */ function $35ca6e5be09ab770$var$exceptionCauseLine(machine, notes, task, loads) {
    var _a;
    if (machine === (0, $7e87416181bd8cb9$export$2a987b6e47501acb) && notes.exceptionCause !== undefined) {
        const name = (_a = $35ca6e5be09ab770$var$XTENSA_CAUSES.get(notes.exceptionCause)) !== null && _a !== void 0 ? _a : "Invalid EXCCAUSE code";
        const addr = notes.exceptionAddr !== undefined ? ` excvaddr ${$35ca6e5be09ab770$var$hex(notes.exceptionAddr)}` : "";
        return `exccause 0x${notes.exceptionCause.toString(16)} (${name})${addr}`;
    }
    if (machine === (0, $97d8f1f4b444b35f$export$e2e7db7e9757046c) && task !== undefined) {
        const mcause = $35ca6e5be09ab770$var$riscvMcause(task, loads);
        if (mcause === undefined) return undefined;
        const code = mcause & 0x7fffffff;
        const name = (mcause & 0x80000000) !== 0 ? `Interrupt ${code}` : $35ca6e5be09ab770$var$RISCV_CAUSES.get(code);
        return name ? `mcause 0x${mcause.toString(16)} (${name})` : `mcause 0x${mcause.toString(16)}`;
    }
    return undefined;
}
/**
 * Find `mcause` in the crashed task's `RvExcFrame`: 32 GPRs followed by CSRs.
 * @param {CoreTask} task Crashed task registers.
 * @param {CoreLoad[]} loads `PT_LOAD` spans.
 * @returns {number | undefined} `mcause`, when the frame is found once.
 */ function $35ca6e5be09ab770$var$riscvMcause(task, loads) {
    var _a;
    if (task.registers.length < 32 || task.pc === 0x70000000) return undefined;
    const head = new Uint8Array(128);
    const view = new DataView(head.buffer);
    const gregset = [
        task.pc,
        ...task.registers.slice(1)
    ];
    for(let i = 0; i < 32; i += 1)view.setUint32(i * 4, (_a = gregset[i]) !== null && _a !== void 0 ? _a : 0, true);
    const found = [];
    for (const load of loads){
        let at = $35ca6e5be09ab770$var$indexOfBytes(load.bytes, head);
        while(at >= 0){
            if (at + 128 + 20 <= load.bytes.length) {
                const csr = new DataView(load.bytes.buffer, load.bytes.byteOffset + at + 128, 20);
                found.push(csr.getUint32(8, true));
            }
            at = $35ca6e5be09ab770$var$indexOfBytes(load.bytes, head, at + 4);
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
 */ function $35ca6e5be09ab770$var$indexOfBytes(haystack, needle, from = 0) {
    outer: for(let i = from; i + needle.length <= haystack.length; i += 1){
        for(let j = 0; j < needle.length; j += 1){
            if (haystack[i + j] !== needle[j]) continue outer;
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
 */ function $35ca6e5be09ab770$var$shaMismatch(recorded, digests) {
    if (recorded === undefined || recorded === "" || digests.length === 0) return false;
    return !(0, $1154f44d02ebc126$export$60b435ea269b00)(recorded, digests).match;
}
/**
 * Unwind one task against the application ELF that covers its PC.
 * @param {LoadedElf[]} elves Loaded images.
 * @param {number} machine Core `e_machine`.
 * @param {CoreTask} task Registers from `NT_PRSTATUS`.
 * @param {CoreLoad[]} loads `PT_LOAD` spans from the core file.
 * @returns {UnwindFrame[]} Frames, innermost first. Empty when unwind fails.
 */ function $35ca6e5be09ab770$var$unwindTask(elves, machine, task, loads) {
    const elf = $35ca6e5be09ab770$var$elfForPc(elves, machine, task.pc);
    if (elf === undefined) return [];
    if (machine === (0, $97d8f1f4b444b35f$export$e2e7db7e9757046c)) return $35ca6e5be09ab770$var$unwindRiscvTask(elf, task, loads);
    if (machine === (0, $7e87416181bd8cb9$export$2a987b6e47501acb)) return $35ca6e5be09ab770$var$unwindXtensaTask(elf, task, loads);
    return [];
}
/**
 * Pick the application ELF whose executable ranges contain `pc`.
 * Falls back to the first application ELF of the same machine.
 * @param {LoadedElf[]} elves Loaded images.
 * @param {number} machine Core `e_machine`.
 * @param {number} pc Task program counter.
 * @returns {LoadedElf | undefined} Matching firmware image.
 */ function $35ca6e5be09ab770$var$elfForPc(elves, machine, pc) {
    var _a;
    const apps = elves.filter((elf)=>!elf.rom && elf.machine === machine);
    return (_a = apps.find((elf)=>elf.ranges.some((range)=>pc >= range.start && pc < range.end))) !== null && _a !== void 0 ? _a : apps[0];
}
/**
 * Unwind one RISC-V task with the firmware frame table and the core stack bytes.
 * @param {LoadedElf} elf Firmware image.
 * @param {CoreTask} task Registers from `NT_PRSTATUS`.
 * @param {CoreLoad[]} loads `PT_LOAD` spans from the core file.
 * @returns {UnwindFrame[]} Frames, innermost first. Empty when unwind fails.
 */ function $35ca6e5be09ab770$var$unwindRiscvTask(elf, task, loads) {
    const sp = task.registers[2];
    if (sp === undefined) return [];
    const stack = loads.find((load)=>sp >= load.address && sp < load.address + load.bytes.length);
    if (stack === undefined) return [];
    const state = {
        registers: task.registers,
        pc: task.pc,
        stackBase: stack.address,
        stack: stack.bytes
    };
    return (0, $97d8f1f4b444b35f$export$46b5845464ca1c3d)(elf, state);
}
/**
 * Unwind one Xtensa task from windowed `a0`/`a1` and the core stack bytes.
 * @param {LoadedElf} elf Firmware image.
 * @param {CoreTask} task Registers from `NT_PRSTATUS`.
 * @param {CoreLoad[]} loads `PT_LOAD` spans from the core file.
 * @returns {UnwindFrame[]} Frames, innermost first. Empty when unwind fails.
 */ function $35ca6e5be09ab770$var$unwindXtensaTask(elf, task, loads) {
    if (task.a0 === undefined || task.sp === undefined) return [];
    const sp = task.sp;
    const stack = loads.find((load)=>sp >= load.address && sp < load.address + load.bytes.length);
    if (stack === undefined) return [];
    const state = {
        pc: task.pc,
        a0: task.a0,
        sp: sp,
        stackBase: stack.address,
        stack: stack.bytes
    };
    return (0, $7e87416181bd8cb9$export$d43c6491205392a7)(elf, state);
}
/**
 * Read each `NT_PRSTATUS` note: TCB address and the architecture gregset.
 * Tasks whose note is too short to hold registers are still listed, with PC 0.
 * @param {Uint8Array} elf ELF core file bytes.
 * @param {number} machine Core `e_machine`.
 * @returns {CoreTask[]} Tasks in note order. The first is the crashed task.
 */ function $35ca6e5be09ab770$var$coreTasks(elf, machine) {
    const tasks = [];
    $35ca6e5be09ab770$var$walkNotes(elf, (name, type, desc)=>{
        if (name !== "CORE" || type !== $35ca6e5be09ab770$var$NT_PRSTATUS || desc.length < $35ca6e5be09ab770$var$PRSTATUS_PID + 4) return;
        const view = new DataView(desc.buffer, desc.byteOffset, desc.byteLength);
        const little = elf[5] !== 2;
        const tcb = view.getUint32($35ca6e5be09ab770$var$PRSTATUS_PID, little);
        if (machine === (0, $7e87416181bd8cb9$export$2a987b6e47501acb)) {
            tasks.push($35ca6e5be09ab770$var$readXtensaTask(desc, view, little, tcb));
            return;
        }
        tasks.push($35ca6e5be09ab770$var$readRiscvTask(desc, view, little, tcb));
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
 */ function $35ca6e5be09ab770$var$readRiscvTask(desc, view, little, tcb) {
    var _a;
    if (desc.length < $35ca6e5be09ab770$var$PRSTATUS_REG + $35ca6e5be09ab770$var$RISCV_REG_BYTES) return {
        tcb: tcb,
        pc: 0,
        registers: Array.from({
            length: 32
        }, ()=>0),
        named: []
    };
    const gregset = Array.from({
        length: 32
    }, (_, index)=>view.getUint32($35ca6e5be09ab770$var$PRSTATUS_REG + index * 4, little));
    const registers = gregset.slice();
    registers[0] = 0;
    return {
        tcb: tcb,
        pc: (_a = gregset[0]) !== null && _a !== void 0 ? _a : 0,
        registers: registers,
        named: $35ca6e5be09ab770$var$RISCV_NAMES.map((name, index)=>{
            var _a;
            return {
                name: name,
                value: (_a = gregset[index]) !== null && _a !== void 0 ? _a : 0
            };
        })
    };
}
/**
 * Read an Xtensa `NT_PRSTATUS` gregset and rotate `ar` by `windowbase`.
 * @param {Uint8Array} desc Note descriptor.
 * @param {DataView} view View of {@link desc}.
 * @param {boolean} little True when the core is little-endian.
 * @param {number} tcb Task control block address.
 * @returns {CoreTask} Parsed task.
 */ function $35ca6e5be09ab770$var$readXtensaTask(desc, view, little, tcb) {
    const gregsetAt = $35ca6e5be09ab770$var$PRSTATUS_REG;
    if (desc.length < gregsetAt + ($35ca6e5be09ab770$var$XTENSA_AR0 + 2) * 4) return {
        tcb: tcb,
        pc: 0,
        registers: [],
        named: []
    };
    const word = (index)=>view.getUint32(gregsetAt + index * 4, little);
    const pc = (0, $7e87416181bd8cb9$export$ea4fbe589d63c7f)(word(0));
    const ps = word(1);
    const windowbase = word($35ca6e5be09ab770$var$XTENSA_WINDOWBASE);
    const arCount = Math.floor((desc.length - gregsetAt) / 4) - $35ca6e5be09ab770$var$XTENSA_AR0;
    const ar = (n)=>word($35ca6e5be09ab770$var$XTENSA_AR0 + ((windowbase * 4 + n) % arCount + arCount) % arCount);
    const a0 = arCount > 0 ? ar(0) : 0;
    const sp = arCount > 1 ? ar(1) : 0;
    return {
        tcb: tcb,
        pc: pc,
        registers: [],
        a0: a0,
        sp: sp,
        ps: ps,
        windowbase: windowbase,
        named: [
            {
                name: "pc",
                value: pc
            },
            {
                name: "ps",
                value: ps
            },
            {
                name: "a0",
                value: a0
            },
            {
                name: "a1",
                value: sp
            },
            {
                name: "windowbase",
                value: windowbase
            }
        ]
    };
}
/**
 * Format named registers four to a line.
 * @param {Array<{ name: string, value: number }>} named Register dump.
 * @returns {string[]} Display rows.
 */ function $35ca6e5be09ab770$var$registerRows(named) {
    const rows = [];
    for(let at = 0; at < named.length; at += 4)rows.push(named.slice(at, at + 4).map((reg)=>`${reg.name} ${$35ca6e5be09ab770$var$hex(reg.value)}`).join("  "));
    return rows;
}
/**
 * Collect every `PT_LOAD` span that has file bytes.
 * @param {Uint8Array} elf ELF core file bytes.
 * @returns {CoreLoad[]} Loadable memory, in program-header order.
 */ function $35ca6e5be09ab770$var$coreLoads(elf) {
    const loads = [];
    $35ca6e5be09ab770$var$walkPrograms(elf, (type, offset, vaddr, filesz)=>{
        if (type !== $35ca6e5be09ab770$var$PT_LOAD || filesz <= 0 || offset + filesz > elf.length) return;
        loads.push({
            address: vaddr,
            bytes: elf.subarray(offset, offset + filesz)
        });
    });
    return loads;
}
/**
 * ELF `e_machine` of a 32-bit core file.
 * @param {Uint8Array} elf ELF core file bytes.
 * @returns {number} Machine id, or 0 when the header cannot be read.
 */ function $35ca6e5be09ab770$var$coreMachine(elf) {
    if (elf.length < $35ca6e5be09ab770$var$ELF32_HEADER || elf[4] !== 1) return 0;
    const little = elf[5] !== 2;
    return new DataView(elf.buffer, elf.byteOffset, elf.byteLength).getUint16(18, little);
}
/**
 * Walk ELF32 program headers.
 * @param {Uint8Array} elf ELF core file bytes.
 * @param {function(number, number, number, number): void} visit `p_type`, `p_offset`, `p_vaddr`, `p_filesz`.
 * @returns {void}
 */ function $35ca6e5be09ab770$var$walkPrograms(elf, visit) {
    if (elf.length < $35ca6e5be09ab770$var$ELF32_HEADER || elf[4] !== 1) return;
    const little = elf[5] !== 2;
    const view = new DataView(elf.buffer, elf.byteOffset, elf.byteLength);
    const phoff = view.getUint32(28, little);
    const phentsize = view.getUint16(42, little);
    const phnum = view.getUint16(44, little);
    if (phentsize < $35ca6e5be09ab770$var$ELF32_PHDR) return;
    for(let i = 0; i < phnum; i++){
        const ph = phoff + i * phentsize;
        if (ph + $35ca6e5be09ab770$var$ELF32_PHDR > elf.length) break;
        visit(view.getUint32(ph, little), view.getUint32(ph + 4, little), view.getUint32(ph + 8, little), view.getUint32(ph + 16, little));
    }
}
/**
 * Walk notes in every `PT_NOTE` segment.
 * @param {Uint8Array} elf ELF core file bytes.
 * @param {function(string, number, Uint8Array): void} visit Name, type, and descriptor of each note.
 * @returns {void}
 */ function $35ca6e5be09ab770$var$walkNotes(elf, visit) {
    const little = elf[5] !== 2;
    const view = new DataView(elf.buffer, elf.byteOffset, elf.byteLength);
    const text = new TextDecoder();
    $35ca6e5be09ab770$var$walkPrograms(elf, (type, offset, _vaddr, filesz)=>{
        if (type !== $35ca6e5be09ab770$var$PT_NOTE) return;
        const end = Math.min(offset + filesz, elf.length);
        for(let at = offset; at + 12 <= end;){
            const nameSize = view.getUint32(at, little);
            const descSize = view.getUint32(at + 4, little);
            const noteType = view.getUint32(at + 8, little);
            const name = text.decode(elf.subarray(at + 12, at + 12 + nameSize)).replace(/\0+$/, "");
            const descAt = at + 12 + $35ca6e5be09ab770$var$align4(nameSize);
            if (descAt + descSize > elf.length) break;
            visit(name, noteType, elf.subarray(descAt, descAt + descSize));
            at = descAt + $35ca6e5be09ab770$var$align4(descSize);
        }
    });
}
/**
 * Round a note field size up to a 4-byte boundary.
 * @param {number} n Size in bytes.
 * @returns {number} The aligned size.
 */ function $35ca6e5be09ab770$var$align4(n) {
    return n + 3 & -4;
}
/**
 * Format a 32-bit address the way the core-dump report prints a TCB.
 * @param {number} n Address.
 * @returns {string} `0x` plus eight hex digits.
 */ function $35ca6e5be09ab770$var$hex(n) {
    return `0x${n.toString(16).padStart(8, "0")}`;
}
/**
 * Drop the `--- ` prefix so {@link formatCoreDumpReport} can add it once.
 * @param {string} line Backtrace line from {@link formatRiscvBacktrace}.
 * @returns {string} The line without the monitor prefix.
 */ function $35ca6e5be09ab770$var$stripPrefix(line) {
    return line.startsWith("--- ") ? line.slice(4) : line;
}



const $b856046508f874b0$var$LEGACY_GURU = /Guru Meditation Error of type\s+(.+?)(?:\s+occurred on core\s+(\d+))?/i;
const $b856046508f874b0$var$GURU = /Guru Meditation Error:\s*Core\s+(\d+)\s+panic'ed\s+\(([^)]+)\)/i;
const $b856046508f874b0$var$GURU_OPEN = /Guru Meditation Error/i;
const $b856046508f874b0$var$ABORT = /abort\(\) was called at PC\s+(0x[0-9a-fA-F]{8})(?:\s+on core\s+(\d+))?/i;
const $b856046508f874b0$var$MEPC = /\bMEPC\s*:\s*(0x[0-9a-fA-F]+)/i;
const $b856046508f874b0$var$PC_REG = /(?:^|[\s])PC\s*:\s*(0x[0-9a-fA-F]+)/i;
const $b856046508f874b0$var$RA_REG = /\bRA\s*:\s*(0x[0-9a-fA-F]+)/i;
const $b856046508f874b0$var$BACKTRACE = /Backtrace:/i;
const $b856046508f874b0$var$HEX_ADDR = /0x[0-9a-fA-F]{8}/g;
const $b856046508f874b0$var$REBOOTING = /Rebooting\.\.\./i;
const $b856046508f874b0$var$CPU_HALTED = /CPU halted\./i;
const $b856046508f874b0$var$GDB_PACKET = /\$T[0-9a-fA-F]{2}#[0-9a-fA-F]{2}/;
const $b856046508f874b0$var$RST_LINE = /rst:(0x[0-9a-fA-F]+)(?:\s*\(([^)]*)\))?/i;
const $b856046508f874b0$var$BOOT_FIELD = /boot:(0x[0-9a-fA-F]+)(?:\s*\(([^)]*)\))?/i;
/** Quiet time after `Rebooting...` before an unfinished crash is emitted. */ const $b856046508f874b0$var$REBOOT_TIMEOUT_MS = 500;
class $b856046508f874b0$export$4b4e14bdfa946687 {
    /**
     * @param {CrashReportHost} host Monitor fields used while a report is built.
     * @param {function(CrashReportEvent): void} emit Called for the first complete report and for a later reset follow-up.
     */ constructor(host, emit){
        this.host = host;
        this.emit = emit;
        this.nextId = 1;
        this.session = null;
        this.last = null;
        this.rebootTimer = null;
    }
    /**
     * Feed one stripped chip line.
     * @param {string} line Line without its newline.
     * @returns {void}
     */ push(line) {
        const reset = $b856046508f874b0$var$parseReset(line);
        if (reset) {
            this.attachReset(reset);
            if (this.session !== null && !this.session.emitted) {
                this.finish(this.session.sha === undefined ? "reset before SHA256" : undefined, this.session.sha !== undefined);
                return;
            }
        }
        const opener = $b856046508f874b0$var$openReason(line);
        if (opener && this.session === null) this.open(opener, line);
        else if (opener && this.session !== null && this.session.emitted) {
            this.finish("new crash", false);
            this.open(opener, line);
        }
        if (this.session === null) return;
        this.session.lines.push(line);
        this.collectPc(line);
        this.collectBacktrace(line);
        this.maybeUpgradeReason(line);
        const sha = (0, $1154f44d02ebc126$export$5d04e55b7c5f01e6)(line);
        if (sha) {
            this.session.sha = sha;
            this.finish(undefined, true);
            return;
        }
        if ($b856046508f874b0$var$CPU_HALTED.test(line) || $b856046508f874b0$var$GDB_PACKET.test(line)) {
            this.finish($b856046508f874b0$var$CPU_HALTED.test(line) ? "CPU halted" : "gdbstub", this.session.sha !== undefined);
            return;
        }
        if ($b856046508f874b0$var$REBOOTING.test(line) && !this.session.emitted) this.armRebootTimer();
    }
    /**
     * Drop a pending reboot timer. Called when the monitor stops.
     * @returns {void}
     */ dispose() {
        this.clearRebootTimer();
    }
    /**
     * Start a session from a Guru, legacy Guru, or abort line.
     * @param {CrashReportEvent["reason"]} reason Parsed opener.
     * @param {string} line Opening line, used for the abort PC.
     * @returns {void}
     */ open(reason, line) {
        this.clearRebootTimer();
        this.session = {
            id: this.nextId,
            reason: reason,
            backtrace: [],
            lines: [],
            emitted: false
        };
        this.nextId += 1;
        this.collectPc(line);
    }
    /**
     * Record MEPC, PC, RA, or the abort address.
     * @param {string} line Chip line.
     * @returns {void}
     */ collectPc(line) {
        if (this.session === null) return;
        const abort = $b856046508f874b0$var$ABORT.exec(line);
        if (abort && this.session.pc === undefined) this.session.pc = Number.parseInt(abort[1], 16);
        const mepc = $b856046508f874b0$var$MEPC.exec(line);
        if (mepc && this.session.pc === undefined) this.session.pc = Number.parseInt(mepc[1], 16);
        const pc = $b856046508f874b0$var$PC_REG.exec(line);
        if (pc && this.session.pc === undefined) this.session.pc = Number.parseInt(pc[1], 16);
        const ra = $b856046508f874b0$var$RA_REG.exec(line);
        if (ra && this.session.ra === undefined) this.session.ra = Number.parseInt(ra[1], 16);
    }
    /**
     * Collect program counters from a `Backtrace:` line.
     * Xtensa prints `0xPC:0xSP` pairs. Bare `0x` addresses on that line are kept too.
     * @param {string} line Chip line.
     * @returns {void}
     */ collectBacktrace(line) {
        if (this.session === null || !$b856046508f874b0$var$BACKTRACE.test(line)) return;
        const pairs = [
            ...line.matchAll(/0x([0-9a-fA-F]{8}):0x[0-9a-fA-F]{8}/g)
        ];
        if (pairs.length > 0) {
            for (const pair of pairs)this.session.backtrace.push(Number.parseInt(pair[1], 16));
            return;
        }
        for (const match of line.matchAll($b856046508f874b0$var$HEX_ADDR))this.session.backtrace.push(Number.parseInt(match[0], 16));
    }
    /**
     * Prefer a Guru reason when abort opened the session and Guru follows.
     * @param {string} line Chip line.
     * @returns {void}
     */ maybeUpgradeReason(line) {
        if (this.session === null || this.session.reason.kind !== "abort") return;
        const guru = $b856046508f874b0$var$openReason(line);
        if (guru && guru.kind !== "abort") this.session.reason = guru;
    }
    /**
     * Emit the first report, or remember reset for a follow-up.
     * @param {CrashReset} reset Parsed `rst:` / `boot:` fields.
     * @returns {void}
     */ attachReset(reset) {
        var _a;
        if (this.session !== null && !this.session.emitted) {
            this.session.reset = reset;
            return;
        }
        const target = ((_a = this.session) === null || _a === void 0 ? void 0 : _a.emitted) ? this.session : this.last;
        if (target === null || target.report === undefined || target.report.reset !== undefined) return;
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
     */ finish(incompleteReason, complete) {
        if (this.session === null || this.session.emitted) return;
        this.clearRebootTimer();
        const report = this.build(this.session, complete, complete ? undefined : incompleteReason !== null && incompleteReason !== void 0 ? incompleteReason : $b856046508f874b0$var$missingSha(this.session));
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
     */ build(session, complete, incompleteReason) {
        var _a, _b, _c, _d, _e, _f, _g;
        const decoder = this.host.decoder();
        const frames = this.resolveFrames(session, decoder);
        const pcAddress = (_d = (_a = session.pc) !== null && _a !== void 0 ? _a : (_c = (_b = frames[0]) === null || _b === void 0 ? void 0 : _b[0]) === null || _c === void 0 ? void 0 : _c.address) !== null && _d !== void 0 ? _d : 0;
        const pcTrace = (_f = (_e = decoder === null || decoder === void 0 ? void 0 : decoder.lookup(pcAddress)) !== null && _e !== void 0 ? _e : frames[0]) !== null && _f !== void 0 ? _f : null;
        const pcFrame = pcTrace === null || pcTrace === void 0 ? void 0 : pcTrace[0];
        const flashed = (_g = session.sha) !== null && _g !== void 0 ? _g : "";
        const compared = flashed ? (0, $1154f44d02ebc126$export$60b435ea269b00)(flashed, this.host.digests()) : {
            match: false
        };
        const report = {
            id: session.id,
            target: this.host.target,
            progName: this.host.progName(),
            reason: session.reason,
            pc: {
                address: pcAddress,
                hex: $b856046508f874b0$var$hexAddr(pcAddress),
                frame: pcFrame
            },
            frames: frames,
            elfSha256: {
                flashed: flashed,
                match: compared.match,
                built: compared.built
            },
            reset: session.reset,
            text: "",
            complete: complete,
            incompleteReason: incompleteReason
        };
        report.text = $b856046508f874b0$var$formatCrashText(report);
        return report;
    }
    /**
     * Prefer RISC-V unwind, then `Backtrace:` PCs, then MEPC / PC / RA lookups.
     * @param {CrashSession} session Session being reported.
     * @param {SymbolAddressDecoder | null} decoder Address decoder, when images are loaded.
     * @returns {AddressFrame[][]} Inline traces, innermost call first.
     */ resolveFrames(session, decoder) {
        if (this.host.decodePanic()) {
            const unwound = this.host.unwind(session.lines.join("\n"));
            if (unwound !== undefined && unwound.length > 0) return unwound.map((frame)=>frame.locations.length > 0 ? frame.locations : [
                    {
                        address: frame.pc,
                        func: "??"
                    }
                ]);
        }
        const addresses = session.backtrace.length > 0 ? session.backtrace : [
            session.pc,
            session.ra
        ].filter((address)=>address !== undefined);
        return addresses.map((address)=>{
            var _a;
            return (_a = decoder === null || decoder === void 0 ? void 0 : decoder.lookup(address)) !== null && _a !== void 0 ? _a : [
                {
                    address: address,
                    func: "??"
                }
            ];
        });
    }
    /**
     * Wait briefly after `Rebooting...` when the SHA line has not arrived.
     * @returns {void}
     */ armRebootTimer() {
        this.clearRebootTimer();
        this.rebootTimer = setTimeout(()=>{
            this.rebootTimer = null;
            this.finish("timeout after Rebooting", false);
        }, $b856046508f874b0$var$REBOOT_TIMEOUT_MS);
    }
    /**
     * Cancel a pending reboot timeout.
     * @returns {void}
     */ clearRebootTimer() {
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
 */ function $b856046508f874b0$var$openReason(line) {
    var _a;
    const legacy = $b856046508f874b0$var$LEGACY_GURU.exec(line);
    if (legacy) return {
        summary: line.trim(),
        kind: "legacy-guru",
        exception: (_a = legacy[1]) === null || _a === void 0 ? void 0 : _a.trim(),
        core: legacy[2] !== undefined ? Number.parseInt(legacy[2], 10) : undefined
    };
    if ($b856046508f874b0$var$GURU_OPEN.test(line)) {
        const guru = $b856046508f874b0$var$GURU.exec(line);
        return {
            summary: line.trim(),
            kind: "guru",
            core: guru ? Number.parseInt(guru[1], 10) : undefined,
            exception: guru === null || guru === void 0 ? void 0 : guru[2]
        };
    }
    const abort = $b856046508f874b0$var$ABORT.exec(line);
    if (abort) return {
        summary: line.trim(),
        kind: "abort",
        core: abort[2] !== undefined ? Number.parseInt(abort[2], 10) : undefined
    };
    return null;
}
/**
 * Parse `rst:0x…` and optional `boot:…` from a boot line.
 * @param {string} line Chip line.
 * @returns {CrashReset | null} Reset fields, or null when the line is not a reset banner.
 */ function $b856046508f874b0$var$parseReset(line) {
    const rst = $b856046508f874b0$var$RST_LINE.exec(line);
    if (!rst) return null;
    const boot = $b856046508f874b0$var$BOOT_FIELD.exec(line);
    return {
        rst: rst[2] ? `${rst[1]} (${rst[2]})` : rst[1],
        boot: boot ? boot[2] ? `${boot[1]} (${boot[2]})` : boot[1] : undefined
    };
}
/**
 * Why a report closed without `ELF file SHA256:`.
 * @param {CrashSession} session Session being closed.
 * @returns {string} Incomplete reason.
 */ function $b856046508f874b0$var$missingSha(session) {
    return session.sha === undefined ? "missing ELF SHA256" : "incomplete crash";
}
/**
 * Format an address as `0x` plus eight hex digits.
 * @param {number} address Program counter.
 * @returns {string} Lower-case hex address.
 */ function $b856046508f874b0$var$hexAddr(address) {
    return `0x${address.toString(16).padStart(8, "0")}`;
}
/**
 * One compact function location for the Chat block.
 * @param {AddressFrame} frame Resolved address.
 * @returns {string} `func`, `func (path)`, or `func (path:line)`.
 */ function $b856046508f874b0$var$formatFrame(frame) {
    if (frame.path && frame.line !== undefined) return `${frame.func} (${frame.path}:${frame.line})`;
    if (frame.path) return `${frame.func} (${frame.path})`;
    return frame.func;
}
/**
 * Compact crash block for Chat / MCP.
 * @param {CrashReportEvent} report Built payload.
 * @returns {string} Multi-line text without a trailing newline.
 */ function $b856046508f874b0$var$formatCrashText(report) {
    var _a;
    const prog = (_a = report.progName) !== null && _a !== void 0 ? _a : "";
    const lines = [
        `[ESP-IDF crash] target=${report.target} prog=${prog}`,
        `Reason: ${report.reason.summary}`
    ];
    const pcLabel = report.pc.frame ? ` ${$b856046508f874b0$var$formatFrame(report.pc.frame)}` : "";
    lines.push(`PC: ${report.pc.hex}${pcLabel}`);
    if (report.frames.length > 0) {
        lines.push("Backtrace:");
        let index = 0;
        for (const trace of report.frames){
            const [inner, ...outers] = trace;
            if (inner) {
                lines.push(`  #${index} ${$b856046508f874b0$var$formatFrame(inner)}`);
                index += 1;
            }
            for (const outer of outers){
                lines.push(`  #${index} ${$b856046508f874b0$var$formatFrame(outer)}`);
                index += 1;
            }
        }
    }
    if (report.elfSha256.flashed) lines.push(`ELF SHA256: ${report.elfSha256.flashed} (${report.elfSha256.match ? "match" : "mismatch"})`);
    if (report.reset) {
        const boot = report.reset.boot ? ` boot:${report.reset.boot}` : "";
        lines.push(`Reset: rst:${report.reset.rst}${boot}`);
    }
    if (!report.complete && report.incompleteReason) lines.push(`Incomplete: ${report.incompleteReason}`);
    return lines.join("\n");
}


const $f5e221d42fc7f458$var$PACKET = /\$(T..)#([0-9a-fA-F]{2})/;
class $f5e221d42fc7f458$export$cfbb7deb9042d67a {
    constructor(){
        this.tail = "";
    }
    /**
     * Feed the next chip line.
     * @param {string} text New text.
     * @returns {{ packet: string } | { malformed: true } | null} A valid packet, a bad checksum, or nothing.
     */ push(text) {
        const combined = this.tail + text;
        this.tail = "";
        const match = $f5e221d42fc7f458$var$PACKET.exec(combined);
        if (!match) {
            this.tail = combined.slice(-6);
            return null;
        }
        let sum = 0;
        for (const char of match[1])sum = sum + char.charCodeAt(0) & 0xff;
        if (sum !== Number.parseInt(match[2], 16)) return {
            malformed: true
        };
        return {
            packet: match[0]
        };
    }
}


const $c4bc0c8280f86fcc$var$PANIC_START = /Core\s*\d+ register dump:/;
/** A later crash, or the boot line after reset, opens a new dump session. */ const $c4bc0c8280f86fcc$var$PANIC_SESSION = /Guru Meditation Error|abort\(\) was called|rst:0x/i;
const $c4bc0c8280f86fcc$var$STACK_LINE = /^[0-9a-f]{8}:((?:\s+0x[0-9a-f]{8})+)\s*$/i;
class $c4bc0c8280f86fcc$export$d754ec89af93b99d {
    constructor(){
        /** True while stack-dump lines should be hidden. */ this.suppressing = false;
        /** Stack dump lines held back until unwind decides whether to show them. */ this.stackLines = [];
        this.reading = false;
        this.captured = false;
        this.sawStack = false;
        this.pendingBlank = false;
        this.lines = [];
    }
    /**
     * Feed one stripped line.
     * @param {string} line Line without its newline.
     * @returns {"start" | "done" | null} `start` on the register-dump line, `done` when the dump ends.
     */ push(line) {
        if ($c4bc0c8280f86fcc$var$PANIC_SESSION.test(line)) this.captured = false;
        if (!this.reading) {
            if (this.captured || !$c4bc0c8280f86fcc$var$PANIC_START.test(line)) return null;
            this.reading = true;
            this.suppressing = false;
            this.sawStack = false;
            this.pendingBlank = false;
            this.stackLines = [];
            this.lines = [
                line
            ];
            return "start";
        }
        if (this.pendingBlank) {
            this.pendingBlank = false;
            if (line.includes("Stack memory:") || $c4bc0c8280f86fcc$var$STACK_LINE.test(line.trim())) {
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
        if (this.sawStack) this.stackLines.push(line);
        this.lines.push(line);
        return null;
    }
    /**
     * Text captured since the register dump, not including the terminating blank line.
     * @returns {string} Joined lines.
     */ text() {
        return this.lines.join("\n");
    }
    /**
     * Start holding stack-dump lines, including the `Stack memory:` header.
     * @param {string} line First stack line.
     * @returns {void}
     */ beginStack(line) {
        this.sawStack = true;
        this.suppressing = true;
        this.stackLines.push(line);
        this.lines.push(line);
    }
}




async function $dfd7bf1a3e4e1c69$export$4ff35e5b1175d6f6(control) {
    await control.setSignals({
        requestToSend: true
    });
    await control.sleep(5);
    await control.setSignals({
        requestToSend: false
    });
}
async function $dfd7bf1a3e4e1c69$export$d9f205f0beeb787e(control, enterBootSetMs, enterBootUnsetMs) {
    await control.setSignals({
        dataTerminalReady: false,
        requestToSend: true
    });
    await control.sleep(enterBootSetMs);
    await control.setSignals({
        dataTerminalReady: true,
        requestToSend: false
    });
    await control.sleep(enterBootUnsetMs);
    await control.setSignals({
        dataTerminalReady: false,
        requestToSend: false
    });
}
async function $dfd7bf1a3e4e1c69$export$a90b023028ab6c70(control) {
    await control.setSignals({
        requestToSend: false
    });
    await control.setSignals({
        dataTerminalReady: false
    });
    await control.sleep(100);
    await control.setSignals({
        dataTerminalReady: true
    });
    await control.setSignals({
        requestToSend: false
    });
    await control.sleep(100);
    await control.setSignals({
        requestToSend: true
    });
    await control.setSignals({
        dataTerminalReady: false
    });
    await control.setSignals({
        requestToSend: true
    });
    await control.sleep(100);
    await control.setSignals({
        requestToSend: false
    });
    await control.setSignals({
        dataTerminalReady: false
    });
}
async function $dfd7bf1a3e4e1c69$export$c631d2ae9f82788d(control, sequence) {
    const steps = sequence.split("|").filter((step)=>step.length > 0);
    if (steps.length === 0) return false;
    for (const step of steps){
        if (/^D[01]$/.test(step)) await control.setSignals({
            dataTerminalReady: step[1] === "1"
        });
        else if (/^R[01]$/.test(step)) await control.setSignals({
            requestToSend: step[1] === "1"
        });
        else if (/^U[01],[01]$/.test(step)) {
            const [dtr, rts] = step.slice(1).split(",");
            await control.setSignals({
                dataTerminalReady: dtr === "1",
                requestToSend: rts === "1"
            });
        } else if (/^W(?:\d+|\d*\.\d+)$/.test(step)) await control.sleep(Number.parseFloat(step.slice(1)) * 1000);
        else return false;
    }
    return true;
}
function $dfd7bf1a3e4e1c69$export$6197b97fc3d0a397(target, revision = 0) {
    if (target.toLowerCase() === "esp32" && revision < 100) return {
        enterBootSetMs: 1300,
        enterBootUnsetMs: 450
    };
    return {
        enterBootSetMs: 100,
        enterBootUnsetMs: 50
    };
}
async function $dfd7bf1a3e4e1c69$export$806071a39b8bb76a(control, target, productId, custom, revision = 0) {
    if (custom) {
        const ok = await $dfd7bf1a3e4e1c69$export$c631d2ae9f82788d(control, custom);
        return ok ? "custom" : "invalid";
    }
    if (productId === (0, $72ac21d1510dfdd7$export$2f0304870961b486)) {
        await $dfd7bf1a3e4e1c69$export$a90b023028ab6c70(control);
        return "bootloader";
    }
    const delays = $dfd7bf1a3e4e1c69$export$6197b97fc3d0a397(target, revision);
    await $dfd7bf1a3e4e1c69$export$d9f205f0beeb787e(control, delays.enterBootSetMs, delays.enterBootUnsetMs);
    return "bootloader";
}



const $43aed50567359e70$var$encoder = new TextEncoder();
const $43aed50567359e70$var$LOOKBACK = 1024;
const $43aed50567359e70$var$GDB_CONTINUE = "+$c#63";
class $43aed50567359e70$export$994cc3c82a007a0 {
    /**
     * @param {IDFMonitorOptions} options Port, terminal, and the monitor settings.
     */ constructor(options){
        var _a, _b, _c, _d, _e, _f, _g, _h, _j, _k, _l;
        this.events = new (0, $c1309904089df315$export$5a07c6a245aa8bb4)();
        this.panic = new (0, $c4bc0c8280f86fcc$export$d754ec89af93b99d)();
        this.coredump = new (0, $ab1cf83523ffae04$export$e278254a2882fea3)();
        this.gdb = new (0, $f5e221d42fc7f458$export$cfbb7deb9042d67a)();
        this.outputEnabled = true;
        this.logCapture = null;
        this.digests = [];
        this.decoder = null;
        this.elves = [];
        this.binlog = null;
        this.keySubscription = null;
        this.writeQueue = Promise.resolve();
        this.lookback = [];
        /** True after a flushed partial line was printed, so the rest of that line is shown too. */ this.forceLinePrint = false;
        /** True after a linenoise probe or redraw, when keys are forwarded immediately. */ this.rawKeys = false;
        /** Locally edited prompt line, sent only when Enter is pressed. */ this.lineBuffer = "";
        /** Incomplete escape sequence from the terminal, ignored while line editing. */ this.pendingEsc = "";
        /** Chip echo of the submitted line that should not be printed again. */ this.suppressEcho = "";
        this.waiter = null;
        this.state = "idle";
        this.stopRequested = false;
        this.paused = false;
        this.connectedOnce = false;
        this.coldFailures = 0;
        this.exitEmitted = false;
        this.loopPromise = Promise.resolve();
        this.pauseGate = Promise.resolve();
        this.resolvePause = ()=>undefined;
        this.readySettled = false;
        this.port = options.port;
        this.terminal = options.terminal;
        this.baudRate = (_a = options.baudRate) !== null && _a !== void 0 ? _a : 115200;
        this.target = (_b = options.target) !== null && _b !== void 0 ? _b : "esp32";
        this.revision = (_c = options.revision) !== null && _c !== void 0 ? _c : 0;
        this.saveLog = options.saveLog === true;
        this.elfFiles = (_d = options.elfFiles) !== null && _d !== void 0 ? _d : [];
        this.romElf = options.romElf;
        this.noReset = options.noReset === true;
        this.eol = options.eol === "CRLF" ? "\r\n" : options.eol === "LF" ? "\n" : "\r";
        this.decodeAddresses = options.decodeAddresses !== false;
        this.decodePanic = options.decodePanic === "backtrace";
        this.decodeCoredumps = options.decodeCoredumps !== "disable";
        this.encrypted = options.encrypted === true;
        this.reconnectDelayMs = ((_e = options.reconnectDelay) !== null && _e !== void 0 ? _e : 0.5) * 1000;
        this.openPortAttempts = (_f = options.openPortAttempts) !== null && _f !== void 0 ? _f : 1;
        this.customReset = options.customResetSequence;
        this.customHardReset = options.customHardResetSequence;
        this.wait = (_g = options.sleep) !== null && _g !== void 0 ? _g : (ms)=>new Promise((resolve)=>setTimeout(resolve, ms));
        this.timestampsEnabled = options.timestamps === true;
        this.parser = new (0, $fbf1986ca065a802$export$1361cef77c86af7d)((0, $e07a1b05df0bcdef$export$af3bf6ce06df51c0)(options.keys), (_h = options.eol) !== null && _h !== void 0 ? _h : "CR");
        this.matcher = new (0, $bb7cc78af024654d$export$da8a3f0a8c341966)((_j = options.printFilter) !== null && _j !== void 0 ? _j : "");
        this.colorizer = new (0, $fb1facad86c86ec6$export$a3cf7111e6b6bc75)(options.autoColor !== false);
        this.stamper = new (0, $fb1facad86c86ec6$export$b2378f19390bb131)(this.timestampsEnabled, (_k = options.timestampFormat) !== null && _k !== void 0 ? _k : "%Y-%m-%d %H:%M:%S");
        this.lines = new (0, $1e8d6b77916ce4af$export$847279c81ebe76ec)({
            push: (fragment, newline)=>this.handleFragment(fragment, newline),
            decodeWarning: ()=>{
                this.events.emit("decode-warning", {});
                this.note("Serial data is not valid UTF-8. Check the baud rate and the crystal frequency.");
            }
        }, (_l = options.flushIntervalMs) !== null && _l !== void 0 ? _l : 100, ()=>this.coredump.active);
        this.crash = new (0, $b856046508f874b0$export$4b4e14bdfa946687)({
            target: this.target,
            progName: ()=>this.progName,
            decoder: ()=>this.decoder,
            decodePanic: ()=>this.decodePanic,
            digests: ()=>this.digests,
            unwind: (text)=>this.unwindCapturedPanic(text)
        }, (report)=>this.events.emit("crash-report", report));
        this.resetReady();
    }
    /**
     * Subscribe to a monitor event.
     * @param {K} event Event id.
     * @param {Function} handler Called with the payload.
     * @returns {IDFMonitor} This monitor, so subscriptions can be chained.
     */ on(event, handler) {
        this.events.on(event, handler);
        return this;
    }
    /**
     * Remove a subscription created with {@link on}.
     * @param {K} event Event id.
     * @param {Function} handler The same function that was registered.
     * @returns {IDFMonitor} This monitor.
     */ off(event, handler) {
        this.events.off(event, handler);
        return this;
    }
    /**
     * Subscribe to the next occurrence of an event.
     * @param {K} event Event id.
     * @param {Function} handler Called once.
     * @returns {IDFMonitor} This monitor.
     */ once(event, handler) {
        this.events.once(event, handler);
        return this;
    }
    /**
     * Open the port if it is closed, optionally hard-reset the chip, and start reading.
     * Resolves when the first open succeeds.
     * @returns {Promise<void>} Resolves when chip bytes can be received.
     */ async start() {
        var _a;
        if (this.state !== "idle") throw new (0, $72ac21d1510dfdd7$export$2d93515331bae263)("Monitor is already started");
        this.state = "running";
        this.stopRequested = false;
        this.paused = false;
        this.exitEmitted = false;
        this.connectedOnce = false;
        this.coldFailures = 0;
        try {
            await this.loadImages();
        } catch (error) {
            this.state = "idle";
            throw error;
        }
        if (this.elfFiles.length === 0) this.events.emit("elf-missing", {
            message: "No application ELF is loaded. Address decode and unwind cannot run."
        });
        this.keySubscription = this.terminal.onData((data)=>this.onTerminalData(data));
        if (this.saveLog && this.logCapture === null) this.toggleLog();
        this.loopPromise = this.readLoop(true);
        try {
            await this.ready;
        } catch (error) {
            (_a = this.keySubscription) === null || _a === void 0 || _a.dispose();
            this.keySubscription = null;
            this.state = "idle";
            throw error;
        }
    }
    /**
     * Stop reading, unsubscribe the terminal, and close the port.
     * @returns {Promise<void>} Resolves when the port is closed.
     */ async stop() {
        var _a, _b;
        if (this.state === "stopped") return;
        this.stopRequested = true;
        this.paused = false;
        this.state = "stopped";
        (_a = this.keySubscription) === null || _a === void 0 || _a.dispose();
        this.keySubscription = null;
        this.lines.dispose();
        this.crash.dispose();
        this.clearExpect();
        try {
            await ((_b = this.reader) === null || _b === void 0 ? void 0 : _b.cancel());
        } catch  {
        // The in-flight read rejects when the reader is cancelled.
        }
        try {
            await this.port.close();
        } catch  {
        // Closing an already closed port is the end state we wanted.
        }
        this.settleReady();
        this.events.emit("close", {});
        this.emitExit(0);
    }
    /**
     * Hard-reset the chip through RTS.
     * @returns {Promise<void>} Resolves when the pulse has finished.
     */ async reset() {
        await this.performHardReset();
    }
    /**
     * Reset the chip into the download bootloader.
     * @returns {Promise<void>} Resolves when the sequence has finished.
     */ async bootloader() {
        await this.performBootloader();
    }
    /**
     * Ask the page to flash. Same event as the Ctrl+T Ctrl+F menu command.
     * @returns {void}
     */ flash() {
        this.requestFlash("flash");
    }
    /**
     * Ask the page to app-flash. Same event as the Ctrl+T Ctrl+A menu command.
     * @returns {void}
     */ appFlash() {
        this.requestFlash("app-flash");
    }
    /**
     * Ask the page to flash everything. Same event as the Ctrl+T Ctrl+E menu command.
     * @returns {void}
     */ flashAll() {
        this.requestFlash("flash-all");
    }
    /**
     * Write text to the device, followed by the configured end-of-line.
     * @param {string} text Characters to send. The end-of-line is added.
     * @returns {Promise<void>} Resolves when the bytes are written.
     */ async send(text) {
        await this.writeDevice($43aed50567359e70$var$encoder.encode(text + this.eol));
    }
    /**
     * Wait until a chip line matches. Recent lines are checked before new ones.
     * The pattern is tested against the line with its newline removed, so `$` matches the end.
     * @param {string | RegExp} pattern Regular expression. A string is compiled with `new RegExp`.
     * @param {number} [timeoutSeconds] When set, the promise rejects with {@link ExpectTimeoutError}.
     * @returns {Promise<string>} The matching line without its newline.
     */ expect(pattern, timeoutSeconds) {
        const regex = typeof pattern === "string" ? new RegExp(pattern) : pattern;
        if (timeoutSeconds !== undefined && (!Number.isFinite(timeoutSeconds) || timeoutSeconds < 0)) throw new (0, $72ac21d1510dfdd7$export$2d93515331bae263)("Invalid expect timeout");
        for (const line of this.lookback){
            if (regex.test(line)) return Promise.resolve(line);
        }
        return new Promise((resolve, reject)=>{
            if (this.waiter) {
                reject(new (0, $72ac21d1510dfdd7$export$2d93515331bae263)("Another expect is already waiting"));
                return;
            }
            const waiter = {
                regex: regex,
                resolve: (line)=>{
                    if (waiter.timer) clearTimeout(waiter.timer);
                    this.waiter = null;
                    resolve(line);
                }
            };
            if (timeoutSeconds !== undefined) waiter.timer = setTimeout(()=>{
                if (this.waiter !== waiter) return;
                this.waiter = null;
                this.events.emit("exit", {
                    code: 110
                });
                reject(new (0, $72ac21d1510dfdd7$export$3ce8012b5e409885)(timeoutSeconds));
            }, timeoutSeconds * 1000);
            this.waiter = waiter;
        });
    }
    /**
     * Pause the caller. Command-stream scripts use this between `send` and `expect`.
     * @param {number} seconds How long to wait.
     * @returns {Promise<void>} Resolves when the wait is over.
     */ sleep(seconds) {
        return this.wait(seconds * 1000);
    }
    /**
     * Show or hide chip text. Status lines are still written.
     * @returns {boolean} True when chip text is visible.
     */ toggleOutput() {
        this.outputEnabled = !this.outputEnabled;
        this.events.emit("output-toggle", {
            enabled: this.outputEnabled
        });
        this.note(this.outputEnabled ? "Output enabled" : "Output disabled");
        return this.outputEnabled;
    }
    /**
     * Turn line timestamps on or off.
     * @returns {boolean} True when timestamps are written.
     */ toggleTimestamps() {
        this.timestampsEnabled = !this.timestampsEnabled;
        this.stamper.setEnabled(this.timestampsEnabled);
        this.events.emit("timestamps-toggle", {
            enabled: this.timestampsEnabled
        });
        this.note(this.timestampsEnabled ? "Timestamps enabled" : "Timestamps disabled");
        return this.timestampsEnabled;
    }
    /**
     * Start or stop an in-memory copy of terminal output.
     * The captured text is on the `log-toggle` event when capture stops.
     * @returns {boolean} True when capture is running.
     */ toggleLog() {
        if (this.logCapture) {
            const text = this.logCapture.join("");
            this.logCapture = null;
            this.events.emit("log-toggle", {
                enabled: false,
                text: text
            });
            this.note("Log capture stopped");
            return false;
        }
        this.logCapture = [];
        this.events.emit("log-toggle", {
            enabled: true
        });
        this.note("Log capture started");
        return true;
    }
    /**
     * Continue a chip that stopped in the gdb stub, then read the port again.
     * Writes `+$c#63`. No local debugger is started.
     * @returns {Promise<void>} Resolves when reading has resumed.
     */ async continueStub() {
        if (!this.paused || this.state !== "running") return;
        await this.pauseGate;
        await this.writeDevice($43aed50567359e70$var$encoder.encode($43aed50567359e70$var$GDB_CONTINUE));
        try {
            await this.port.close();
        } catch  {
        // The reader cancellation may already have closed the stream.
        }
        this.paused = false;
        this.resetReady();
        this.loopPromise = this.readLoop(false);
        await this.ready;
    }
    /**
     * Load every ELF before the first open so a bad image fails `start`.
     * @returns {Promise<void>} Resolves when the images are indexed.
     */ async loadImages() {
        var _a;
        const loaded = [];
        const indexed = [];
        for (const file of this.elfFiles){
            const bytes = (0, $6992e0dc3956a534$export$5002bf0f162fa76a)(file.data);
            loaded.push(await (0, $6992e0dc3956a534$export$cb034a18878e2a2f)(file.name, bytes, false));
            indexed.push((0, $6992e0dc3956a534$export$62b1525f0bfe11af)(file.name, bytes));
        }
        if (this.romElf) loaded.push(await (0, $6992e0dc3956a534$export$cb034a18878e2a2f)("rom.elf", this.romElf, true));
        this.digests = loaded.map((elf)=>elf.sha256);
        this.elves = loaded;
        this.decoder = new (0, $3a995f8f333ef543$export$760ec62712ebcab)(loaded);
        this.progName = (_a = loaded.find((elf)=>!elf.rom)) === null || _a === void 0 ? void 0 : _a.name;
        this.binlog = indexed.length > 0 ? new (0, $fa70ade75aa99f01$export$b018766c47d7eb6c)(indexed) : null;
    }
    /**
     * Read until stop, gdb pause, or a cold-open failure.
     * @param {boolean} greet True for the initial open, which may reset the chip.
     * @returns {Promise<void>} Resolves when this loop stops reading.
     */ async readLoop(greet) {
        var _a;
        if (greet) this.resetReady();
        let first = greet;
        while(!this.stopRequested && !this.paused){
            let reader;
            try {
                if (first || this.port.readable === null || this.port.writable === null) {
                    if (!first) try {
                        await this.port.close();
                    } catch  {
                    // Already closed while reconnecting.
                    }
                    await this.openPort(first);
                    first = false;
                }
                if (!this.port.readable) throw new Error("Port has no readable stream");
                reader = this.port.readable.getReader();
                this.reader = reader;
                (_a = this.binlog) === null || _a === void 0 || _a.reset();
                while(!this.stopRequested && !this.paused){
                    const { value: value, done: done } = await reader.read();
                    if (done) throw new Error("device disconnected");
                    if (value && value.byteLength > 0) {
                        const decoded = this.binlog ? this.binlog.push(value) : value;
                        if (decoded.byteLength > 0) this.lines.push(decoded);
                    }
                }
            } catch (error) {
                this.releaseReader(reader);
                reader = undefined;
                if (this.stopRequested || this.paused) break;
                const message = error instanceof Error ? error.message : String(error);
                this.events.emit("reconnect-wait", {
                    error: message
                });
                if (!this.connectedOnce) {
                    this.coldFailures += 1;
                    if (this.openPortAttempts !== 0 && this.coldFailures >= this.openPortAttempts) {
                        this.failReady(error instanceof Error ? error : new (0, $72ac21d1510dfdd7$export$2d93515331bae263)(message));
                        this.emitExit(1);
                        this.stopRequested = true;
                        this.state = "idle";
                        break;
                    }
                }
                await this.wait(this.reconnectDelayMs);
                try {
                    await this.port.close();
                } catch  {
                // The next open creates a new stream.
                }
            } finally{
                this.releaseReader(reader);
            }
        }
    }
    /**
     * Open the port and run the startup line sequence.
     * A reconnect passes `false` and does not reset the chip.
     * @param {boolean} first True only for the first open of this session.
     * @returns {Promise<void>} Resolves when the port is open.
     */ async openPort(first) {
        if (this.port.readable === null || this.port.writable === null) await this.port.open({
            baudRate: this.baudRate
        });
        const reset = first && !this.noReset;
        if (reset && this.customHardReset) {
            const ok = await (0, $dfd7bf1a3e4e1c69$export$c631d2ae9f82788d)(this.signals(), this.customHardReset);
            if (!ok) this.note("Invalid custom hard reset sequence");
            else this.events.emit("reset", {
                kind: "custom"
            });
        } else if (reset) {
            await this.port.setSignals({
                requestToSend: true
            });
            await this.port.setSignals({
                dataTerminalReady: true
            });
            await this.port.setSignals({
                requestToSend: false
            });
            await this.port.setSignals({
                dataTerminalReady: false
            });
            await (0, $dfd7bf1a3e4e1c69$export$4ff35e5b1175d6f6)(this.signals());
            this.events.emit("reset", {
                kind: "hard"
            });
        } else {
            await this.port.setSignals({
                requestToSend: false
            });
            await this.port.setSignals({
                dataTerminalReady: false
            });
        }
        this.connectedOnce = true;
        const payload = {
            baud: this.baudRate,
            port: this.safeInfo()
        };
        if (first) {
            this.events.emit("open", payload);
            this.note("Quit: Ctrl+] | Menu: Ctrl+T | Help: Ctrl+T followed by Ctrl+H");
        } else this.events.emit("reconnect", payload);
        this.settleReady();
    }
    /**
     * Handle one terminal character at a time, matching the Python console parser.
     * @param {string} data Text from `terminal.onData`.
     * @returns {void}
     */ onTerminalData(data) {
        if (this.stopRequested) return;
        for (const key of data){
            const parsed = this.parser.parse(key);
            if (parsed.kind === "arm") continue;
            if (parsed.kind === "bytes") {
                if (this.rawKeys) this.writeDevice($43aed50567359e70$var$encoder.encode(parsed.data));
                else this.editLine(key);
                continue;
            }
            this.runMenu(parsed.action, parsed.key);
        }
    }
    /**
     * Edit one prompt character locally and send the finished line on Enter.
     * Arrow-key sequences are ignored so they cannot leak into the chip buffer.
     * @param {string} key Original terminal character.
     * @returns {void}
     */ editLine(key) {
        if (this.pendingEsc.length > 0 || key === "\x1b") {
            this.pendingEsc += key;
            if (this.escapeComplete(this.pendingEsc)) this.pendingEsc = "";
            return;
        }
        if (key === "\r" || key === "\n") {
            const line = this.lineBuffer;
            this.lineBuffer = "";
            this.suppressEcho = line;
            this.writeDevice($43aed50567359e70$var$encoder.encode(line + this.eol));
            return;
        }
        if (key === "\x7f" || key === "\b") {
            if (this.lineBuffer.length === 0) return;
            this.lineBuffer = this.lineBuffer.slice(0, -1);
            this.writeTerminal("\b \b");
            return;
        }
        const code = key.charCodeAt(0);
        if (code < 32) {
            this.writeDevice($43aed50567359e70$var$encoder.encode(key));
            return;
        }
        this.lineBuffer += key;
        this.writeTerminal(key);
    }
    /**
     * Whether `sequence` is a complete terminal escape sequence.
     * @param {string} sequence Bytes collected since ESC.
     * @returns {boolean} True when the sequence can be discarded.
     */ escapeComplete(sequence) {
        if (sequence === "\x1b") return false;
        if (sequence.startsWith("\x1b[")) return sequence.length >= 3 && /[@-~]/.test(sequence[sequence.length - 1]);
        if (sequence.startsWith("\x1bO")) return sequence.length >= 3;
        return sequence.length >= 2;
    }
    /**
     * Drop the chip echo of a line that was already shown while editing.
     * @param {string} fragment Chip text about to be printed.
     * @returns {string} Fragment with the duplicate echo removed.
     */ withoutSubmittedEcho(fragment) {
        if (this.suppressEcho.length === 0) return fragment;
        let index = 0;
        while(index < fragment.length && this.suppressEcho.length > 0){
            if (fragment[index] === this.suppressEcho[0]) {
                this.suppressEcho = this.suppressEcho.slice(1);
                index += 1;
                continue;
            }
            if (fragment[index] === "\r" || fragment[index] === "\n") {
                this.suppressEcho = "";
                break;
            }
            this.suppressEcho = "";
            break;
        }
        return fragment.slice(index);
    }
    /**
     * Enter raw key forwarding after the chip starts a linenoise console.
     * @param {string} fragment Chip text.
     * @returns {void}
     */ noteInteractiveConsole(fragment) {
        if (this.rawKeys) return;
        if (fragment.includes("\x1b[5n") || fragment.includes("\x1b[6n") || fragment.includes("\r") && fragment.includes("\x1b[")) {
            this.rawKeys = true;
            this.lineBuffer = "";
            this.pendingEsc = "";
        }
    }
    /**
     * Run a menu command.
     * @param {MenuAction} action Command selected by the parser.
     * @param {string} [key] Original character, for forwarded and unknown keys.
     * @returns {Promise<void>} Resolves when the command has been issued.
     */ async runMenu(action, key) {
        this.events.emit("menu", {
            action: action
        });
        switch(action){
            case "forward-menu-key":
                if (key) await this.writeDevice($43aed50567359e70$var$encoder.encode(key));
                return;
            case "help":
                this.note(this.parser.helpText());
                return;
            case "unknown":
                this.note(`Unknown menu character ${key ? (0, $e07a1b05df0bcdef$export$1893214c154a1b90)(key) : ""}`.trim());
                return;
            case "exit":
                await this.stop();
                return;
            case "reset":
                await this.performHardReset();
                return;
            case "bootloader":
                await this.performBootloader();
                return;
            case "flash":
            case "app-flash":
            case "flash-all":
                this.requestFlash(action);
                return;
            case "output":
                this.toggleOutput();
                return;
            case "log":
                this.toggleLog();
                return;
            case "timestamps":
                this.toggleTimestamps();
                return;
            default:
                return;
        }
    }
    /**
     * Pulse EN, or run the custom hard-reset sequence.
     * @returns {Promise<void>} Resolves when the lines have been restored.
     */ async performHardReset() {
        if (this.customHardReset) {
            const ok = await (0, $dfd7bf1a3e4e1c69$export$c631d2ae9f82788d)(this.signals(), this.customHardReset);
            if (!ok) {
                this.note("Invalid custom hard reset sequence");
                return;
            }
            this.events.emit("reset", {
                kind: "custom"
            });
            return;
        }
        await (0, $dfd7bf1a3e4e1c69$export$4ff35e5b1175d6f6)(this.signals());
        this.events.emit("reset", {
            kind: "hard"
        });
    }
    /**
     * Enter the bootloader with the classic, USB-JTAG, or custom sequence.
     * @returns {Promise<void>} Resolves when the sequence has finished.
     */ async performBootloader() {
        const kind = await (0, $dfd7bf1a3e4e1c69$export$806071a39b8bb76a)(this.signals(), this.target, this.safeInfo().usbProductId, this.customReset, this.revision);
        if (kind === "invalid") {
            this.note("Invalid custom reset sequence");
            return;
        }
        this.events.emit("reset", {
            kind: kind
        });
    }
    /**
     * Tell the page that the operator asked to flash. This package does not run esptool.
     * @param {"flash" | "app-flash" | "flash-all"} action Which flash command was chosen.
     * @returns {void}
     */ requestFlash(action) {
        let target;
        let full = false;
        if (action === "app-flash") target = this.encrypted ? "encrypted-app-flash" : "app-flash";
        else if (action === "flash-all") {
            target = this.encrypted ? "encrypted-flash" : "flash";
            full = !this.encrypted;
        } else target = this.encrypted ? "encrypted-flash" : "flash";
        this.events.emit("flash", {
            target: target,
            full: full,
            encrypted: this.encrypted
        });
        this.note(`Flash requested (${target}${full ? ", full" : ""})`);
    }
    /**
     * Decode one chip fragment. Detectors run before the print filter.
     * @param {string} fragment Text, including a trailing newline when it has one.
     * @param {boolean} newline True when the fragment ends a log line with LF.
     * @returns {void}
     */ handleFragment(fragment, newline) {
        var _a, _b;
        this.noteInteractiveConsole(fragment);
        const finished = newline && fragment.endsWith("\n");
        const stripped = fragment.replace(/\r|\n/g, "");
        this.remember(stripped);
        this.crash.push(stripped);
        if (this.decodeCoredumps) {
            const step = this.coredump.push(stripped);
            if ((step === null || step === void 0 ? void 0 : step.kind) === "prompt") {
                this.events.emit("coredump-prompt", {});
                this.send("");
            } else if ((step === null || step === void 0 ? void 0 : step.kind) === "start") this.events.emit("coredump-start", {});
            else if ((step === null || step === void 0 ? void 0 : step.kind) === "body") {
                this.events.emit("line", {
                    text: stripped,
                    printed: false
                });
                if (step.progress !== undefined) this.events.emit("coredump-progress", {
                    bytes: step.progress
                });
                return;
            } else if ((step === null || step === void 0 ? void 0 : step.kind) === "end") {
                this.events.emit("coredump", {
                    base64: step.base64,
                    progName: this.progName
                });
                this.printCoreDump(step.lines);
            }
        }
        let panicText = null;
        let unwound;
        if (this.decodePanic) {
            const panic = this.panic.push(stripped);
            if (panic === "start") {
                this.events.emit("panic-start", {});
                this.note("Stack dump detected");
            } else if (panic === "done") {
                panicText = this.panic.text();
                unwound = this.unwindCapturedPanic(panicText);
                if (unwound === undefined) this.replayStack(this.panic.stackLines);
                else this.writeTerminal((0, $97d8f1f4b444b35f$export$6df675c2d4fe52b9)(unwound));
            }
        }
        const gdb = this.gdb.push(stripped);
        this.printChip(fragment, finished, stripped, this.panic.suppressing);
        if (panicText !== null) {
            if (unwound !== undefined) this.events.emit("panic", {
                text: panicText,
                frames: unwound.map((frame)=>{
                    var _a;
                    return (_a = frame.locations[0]) !== null && _a !== void 0 ? _a : {
                        address: frame.pc,
                        func: "??"
                    };
                })
            });
            else {
                const hits = (_b = (_a = this.decoder) === null || _a === void 0 ? void 0 : _a.addressesIn(panicText)) !== null && _b !== void 0 ? _b : [];
                this.events.emit("panic", {
                    text: panicText,
                    frames: hits.map((hit)=>hit.trace[0])
                });
            }
        }
        if (gdb && "packet" in gdb) {
            this.paused = true;
            this.pauseGate = new Promise((resolve)=>{
                this.resolvePause = resolve;
            });
            this.events.emit("gdb_stub", {
                packet: gdb.packet,
                progName: this.progName
            });
            this.finishPause();
        } else if (gdb && "malformed" in gdb) this.note("Malformed gdb message");
    }
    /**
     * Filter, color, timestamp, and decorate one fragment.
     * @param {string} fragment Original fragment, including its newline.
     * @param {boolean} newline Whether the fragment ends a log line with LF.
     * @param {string} stripped Fragment without CR or LF.
     * @param {boolean} forceHide True while a panic stack dump is being captured.
     * @returns {void}
     */ printChip(fragment, newline, stripped, forceHide) {
        var _a;
        const flashed = (0, $1154f44d02ebc126$export$5d04e55b7c5f01e6)(stripped);
        if (flashed) {
            const compared = (0, $1154f44d02ebc126$export$60b435ea269b00)(flashed, this.digests);
            this.events.emit("elf-sha256", {
                flashed: flashed,
                match: compared.match,
                built: compared.built
            });
            if (this.digests.length === 0) this.note("ELF file not found. You need to build & flash the project before running 'monitor', and the binary on the device must match the one in the build directory exactly.");
            else if (!compared.match) this.note(`ELF SHA256 mismatch, flashed ${flashed}`);
        }
        const host = /IDF_MONITOR_EXECUTE_([A-Z0-9_]+)(?:\s+(.*))?/.exec(stripped);
        if (host) this.events.emit("host-command", {
            type: host[1],
            args: (_a = host[2]) !== null && _a !== void 0 ? _a : ""
        });
        const printed = this.outputEnabled && !forceHide && (this.forceLinePrint || this.matcher.match(stripped));
        this.forceLinePrint = !newline && printed;
        this.events.emit("line", {
            text: stripped,
            printed: printed
        });
        if (!printed) return;
        const visible = this.withoutSubmittedEcho(fragment);
        if (visible.length === 0) return;
        this.writeTerminal(this.stamper.apply(this.colorizer.apply(visible)));
        if (!this.decodeAddresses || !this.decoder) return;
        for (const hit of this.decoder.push(stripped, newline))this.emitAddress(hit);
    }
    /**
     * Parse a finished UART dump and print registers, threads, memory, and task backtraces.
     * On failure the muted base64 body is written back to the terminal.
     * @param {string[]} lines Printed dump lines, without the START and END markers.
     * @returns {Promise<void>} Resolves when the report or the reprinted body has been written.
     */ async printCoreDump(lines) {
        try {
            const text = await (0, $35ca6e5be09ab770$export$2de591218d46da3f)(lines, this.elves, this.digests);
            this.writeTerminal(text);
            this.stamper.forceStart();
        } catch  {
            for (const line of lines)this.writeTerminal(`${line}\n`);
            this.stamper.forceStart();
        }
    }
    /**
     * Unwind a RISC-V panic against every application ELF whose ranges cover `MEPC`.
     * Xtensa images are left to address annotation of `Backtrace:` PCs.
     * @param {string} panicText Captured dump.
     * @returns {UnwindFrame[] | undefined} Frames when unwind succeeds.
     */ unwindCapturedPanic(panicText) {
        return (0, $97d8f1f4b444b35f$export$e490b49427013652)(this.elves, panicText);
    }
    /**
     * Show a held stack dump after unwind failed.
     * @param {string[]} lines `Stack memory:` and the hex rows that followed it.
     * @returns {void}
     */ replayStack(lines) {
        for (const line of lines){
            const printed = this.outputEnabled && this.matcher.match(line);
            this.events.emit("line", {
                text: line,
                printed: printed
            });
            if (printed) this.writeTerminal(this.stamper.apply(this.colorizer.apply(`${line}\n`)));
        }
    }
    /**
     * Write a resolved address and its inline callers under the chip line, then emit the chain.
     * @param {AddressHit} hit Resolved program counter, innermost frame first.
     * @returns {void}
     */ emitAddress(hit) {
        this.events.emit("address", {
            address: hit.address,
            trace: hit.trace
        });
        const [inner, ...outers] = hit.trace;
        this.writeTerminal(`--- ${(0, $3a995f8f333ef543$export$9ab766ce7f4c1f3c)(inner)}\n`);
        for (const frame of outers)this.writeTerminal(`--- ${(0, $3a995f8f333ef543$export$e629ccd48ba457de)(frame)}\n`);
    }
    /**
     * Remember a line for `expect`, and complete a waiting `expect` when it matches.
     * @param {string} line Line without its newline.
     * @returns {void}
     */ remember(line) {
        this.lookback.push(line);
        if (this.lookback.length > $43aed50567359e70$var$LOOKBACK) this.lookback.shift();
        if (this.waiter && this.waiter.regex.test(line)) this.waiter.resolve(line);
    }
    /**
     * Write a monitor status block. Each line is prefixed with `--- `.
     * @param {string} text Status text. Newlines are preserved as separate status lines.
     * @returns {void}
     */ note(text) {
        const block = text.split("\n").map((line)=>`--- ${line}\n`).join("");
        this.writeTerminal(block);
        this.stamper.forceStart();
    }
    /**
     * Write to the terminal and, when capture is on, keep a copy.
     * @param {string} data Text, including ANSI sequences.
     * @returns {void}
     */ writeTerminal(data) {
        this.terminal.write(data);
        if (this.logCapture) this.logCapture.push(data);
    }
    /**
     * Queue a device write so keystrokes cannot interleave.
     * @param {Uint8Array} data Bytes to send.
     * @returns {Promise<void>} Resolves when this write finishes.
     */ writeDevice(data) {
        const copy = new Uint8Array(data);
        this.events.emit("write", {
            data: copy
        });
        this.writeQueue = this.writeQueue.then(async ()=>{
            if (!this.port.writable) throw new (0, $72ac21d1510dfdd7$export$2d93515331bae263)("Port is not writable");
            const writer = this.port.writable.getWriter();
            try {
                await writer.write(copy);
            } finally{
                writer.releaseLock();
            }
        }).catch((error)=>{
            const message = error instanceof Error ? error.message : String(error);
            this.note(`Write failed: ${message}`);
        });
        return this.writeQueue;
    }
    /**
     * Cancel the reader after `paused` is already set, then let {@link continueStub} proceed.
     * Called without awaiting so the read loop can leave `handleFragment` and notice `paused`.
     * @returns {Promise<void>} Resolves when the read loop has stopped.
     */ async finishPause() {
        var _a;
        try {
            await ((_a = this.reader) === null || _a === void 0 ? void 0 : _a.cancel());
        } catch  {
        // The in-flight read rejects when the reader is cancelled.
        }
        try {
            await this.loopPromise;
        } catch  {
        // Open failures are reported through the exit event.
        }
        this.resolvePause();
    }
    /**
     * Release a reader lock if this loop still holds it.
     * @param {ReadableStreamDefaultReader<Uint8Array> | undefined} reader Reader to release.
     * @returns {void}
     */ releaseReader(reader) {
        if (!reader) return;
        try {
            reader.releaseLock();
        } catch  {
        // cancel() already released the lock.
        }
        if (this.reader === reader) this.reader = undefined;
    }
    /**
     * Adapter passed to the reset sequences.
     * @returns {SignalControl} Line control bound to this port.
     */ signals() {
        return {
            setSignals: (signals)=>this.port.setSignals(signals),
            sleep: (ms)=>this.wait(ms)
        };
    }
    /**
     * USB identity, or an empty object when the port cannot report it.
     * @returns {SerialPortInfo} Vendor and product ids.
     */ safeInfo() {
        try {
            return this.port.getInfo();
        } catch  {
            return {};
        }
    }
    /**
     * Drop a waiting `expect` without resolving it. Used when the monitor stops.
     * @returns {void}
     */ clearExpect() {
        var _a;
        if ((_a = this.waiter) === null || _a === void 0 ? void 0 : _a.timer) clearTimeout(this.waiter.timer);
        this.waiter = null;
    }
    /**
     * Install a fresh ready promise for the next open.
     * @returns {void}
     */ resetReady() {
        this.readySettled = false;
        this.ready = new Promise((resolve, reject)=>{
            this.resolveReady = resolve;
            this.rejectReady = reject;
        });
    }
    /**
     * Resolve {@link start} or {@link continueStub} once the port is open.
     * @returns {void}
     */ settleReady() {
        if (this.readySettled) return;
        this.readySettled = true;
        this.resolveReady();
    }
    /**
     * Reject {@link start} because the port never opened.
     * @param {Error} error Open failure.
     * @returns {void}
     */ failReady(error) {
        if (this.readySettled) return;
        this.readySettled = true;
        this.rejectReady(error);
    }
    /**
     * Emit `exit` once per session.
     * @param {number} code Status code.
     * @returns {void}
     */ emitExit(code) {
        if (this.exitEmitted) return;
        this.exitEmitted = true;
        this.events.emit("exit", {
            code: code
        });
    }
}















/**
 * CDC ACM adapter so a WebUSB `USBDevice` can be passed to `IDFMonitor`.
 * The monitor only needs byte streams plus DTR and RTS.
 */ const $2f5e85f98af4bb30$var$CDC_COMM_CLASS = 0x02;
const $2f5e85f98af4bb30$var$CDC_DATA_CLASS = 0x0a;
const $2f5e85f98af4bb30$var$SET_LINE_CODING = 0x20;
const $2f5e85f98af4bb30$var$SET_CONTROL_LINE_STATE = 0x22;
function $2f5e85f98af4bb30$export$ab5e58679e1c5c3f() {
    return typeof navigator !== "undefined" && !!navigator.usb;
}
async function $2f5e85f98af4bb30$export$357ecc1e69d93684() {
    if (!navigator.usb) throw new Error("WebUSB is not available in this browser.");
    const device = await navigator.usb.requestDevice({
        filters: []
    });
    return new $2f5e85f98af4bb30$export$632fa07e7dd47be9(device);
}
class $2f5e85f98af4bb30$export$632fa07e7dd47be9 {
    /**
   * @param {USBDevice} device Device chosen with `navigator.usb.requestDevice`.
   */ constructor(device){
        this.device = device;
        this./** Byte stream from the device, or null while closed. */ readable = null;
        this./** Byte stream to the device, or null while closed. */ writable = null;
        this.closed = true;
        this.dtr = false;
        this.rts = false;
        this.commInterface = 0;
        this.dataInterface = 0;
        this.endpointIn = 0;
        this.endpointOut = 0;
        this.packetSize = 64;
    }
    /**
   * Vendor and product ids from the granted device.
   * @returns {SerialPortInfo} USB identity.
   */ getInfo() {
        return {
            usbVendorId: this.device.vendorId,
            usbProductId: this.device.productId
        };
    }
    /**
   * Open the CDC data interface and start bulk transfers.
   * @param {object} options Serial options. Only `baudRate` is applied.
   * @returns {Promise<void>} Resolves when the streams are ready.
   */ async open(options) {
        if (!this.device.opened) await this.device.open();
        if (this.device.configuration === null) {
            const configuration = this.device.configurations[0];
            if (!configuration) throw new Error("USB device has no configuration.");
            await this.device.selectConfiguration(configuration.configurationValue);
        }
        const cdc = $2f5e85f98af4bb30$var$findCdc(this.device);
        this.commInterface = cdc.commInterface;
        this.dataInterface = cdc.dataInterface;
        this.endpointIn = cdc.endpointIn;
        this.endpointOut = cdc.endpointOut;
        this.packetSize = cdc.packetSize;
        await this.claim(cdc.commInterface);
        if (cdc.dataInterface !== cdc.commInterface) await this.claim(cdc.dataInterface);
        if (cdc.dataAlternate !== 0) await this.device.selectAlternateInterface(cdc.dataInterface, cdc.dataAlternate);
        await this.setLineCoding(options.baudRate);
        this.dtr = false;
        this.rts = false;
        await this.writeControlLines();
        this.closed = false;
        this.readable = new ReadableStream({
            start: (controller)=>{
                this.readLoop(controller);
            },
            cancel: ()=>{
                this.closed = true;
            }
        });
        this.writable = new WritableStream({
            write: async (chunk)=>{
                const result = await this.device.transferOut(this.endpointOut, $2f5e85f98af4bb30$var$ownedBuffer(chunk));
                if (result.status !== "ok") throw new Error(`USB write failed: ${result.status}`);
            }
        });
    }
    /**
   * Stop transfers and release the interfaces.
   * @returns {Promise<void>} Resolves when the device is closed.
   */ async close() {
        this.closed = true;
        this.readable = null;
        this.writable = null;
        if (!this.device.opened) return;
        try {
            await this.device.releaseInterface(this.dataInterface);
            if (this.commInterface !== this.dataInterface) await this.device.releaseInterface(this.commInterface);
        } catch  {
        // The interface may already have been released.
        }
        await this.device.close();
    }
    /**
   * Set DTR and RTS. `true` is asserted. Unspecified lines keep their previous state.
   * @param {SerialOutputSignals} signals Line states to apply.
   * @returns {Promise<void>} Resolves when the control transfer finishes.
   */ async setSignals(signals) {
        if (signals.dataTerminalReady !== undefined) this.dtr = signals.dataTerminalReady;
        if (signals.requestToSend !== undefined) this.rts = signals.requestToSend;
        await this.writeControlLines();
    }
    /**
   * Claim one interface, including the case where a previous open still holds it.
   * @param {number} interfaceNumber Interface to claim.
   * @returns {Promise<void>} Resolves when the interface is claimed.
   */ async claim(interfaceNumber) {
        const already = this.device.configuration?.interfaces.some((iface)=>iface.interfaceNumber === interfaceNumber && iface.claimed);
        if (already) return;
        try {
            await this.device.claimInterface(interfaceNumber);
        } catch (error) {
            const message = error instanceof Error ? error.message : String(error);
            throw new Error(`Could not claim the USB interface (${message}). The operating system often owns this CDC interface on desktop; Web Serial is the reliable path there.`);
        }
    }
    /**
   * SET_LINE_CODING for 8N1 at the requested baud rate.
   * @param {number} baudRate Baud rate.
   * @returns {Promise<void>} Resolves when the device accepts the coding.
   */ async setLineCoding(baudRate) {
        const coding = new Uint8Array(7);
        new DataView(coding.buffer).setUint32(0, baudRate, true);
        coding[4] = 0;
        coding[5] = 0;
        coding[6] = 8;
        await this.controlOut($2f5e85f98af4bb30$var$SET_LINE_CODING, 0, coding);
    }
    /**
   * SET_CONTROL_LINE_STATE from the stored DTR and RTS bits.
   * @returns {Promise<void>} Resolves when the device accepts the lines.
   */ async writeControlLines() {
        const value = (this.dtr ? 0x1 : 0) | (this.rts ? 0x2 : 0);
        await this.controlOut($2f5e85f98af4bb30$var$SET_CONTROL_LINE_STATE, value);
    }
    /**
   * Class control transfer addressed to the CDC communication interface.
   * @param {number} request CDC request code.
   * @param {number} value Request value.
   * @param {Uint8Array} [data] Optional payload.
   * @returns {Promise<void>} Resolves when the transfer status is ok.
   */ async controlOut(request, value, data) {
        const result = await this.device.controlTransferOut({
            requestType: "class",
            recipient: "interface",
            request: request,
            value: value,
            index: this.commInterface
        }, data ? $2f5e85f98af4bb30$var$ownedBuffer(data) : undefined);
        if (result.status !== "ok") throw new Error(`USB control transfer ${request} failed: ${result.status}`);
    }
    /**
   * Copy bulk IN packets onto the readable stream until `close`.
   * @param {ReadableStreamDefaultController<Uint8Array>} controller Stream controller.
   * @returns {Promise<void>} Resolves when reading stops.
   */ async readLoop(controller) {
        try {
            while(!this.closed){
                const result = await this.device.transferIn(this.endpointIn, this.packetSize);
                if (this.closed) break;
                if (result.status === "stall") {
                    await this.device.clearHalt("in", this.endpointIn);
                    continue;
                }
                if (result.status !== "ok" || !result.data || result.data.byteLength === 0) continue;
                const copy = new Uint8Array(result.data.byteLength);
                copy.set(new Uint8Array(result.data.buffer, result.data.byteOffset, result.data.byteLength));
                controller.enqueue(copy);
            }
            if (!this.closed) controller.close();
        } catch (error) {
            if (!this.closed) controller.error(error);
        }
    }
}
/**
 * Find the CDC communication interface and the bulk data endpoints.
 * @param {USBDevice} device An opened device with a selected configuration.
 * @returns {CdcEndpoints} Interface and endpoint numbers.
 */ /**
 * Copy bytes into an ArrayBuffer the WebUSB transfer methods accept.
 * @param {Uint8Array} bytes Source bytes.
 * @returns {ArrayBuffer} A detached copy.
 */ function $2f5e85f98af4bb30$var$ownedBuffer(bytes) {
    const copy = new ArrayBuffer(bytes.byteLength);
    new Uint8Array(copy).set(bytes);
    return copy;
}
function $2f5e85f98af4bb30$var$findCdc(device) {
    const configuration = device.configuration;
    if (!configuration) throw new Error("USB device has no active configuration.");
    let commInterface = null;
    let data = null;
    for (const iface of configuration.interfaces)for (const alternate of iface.alternates){
        if (alternate.interfaceClass === $2f5e85f98af4bb30$var$CDC_COMM_CLASS && commInterface === null) commInterface = iface.interfaceNumber;
        if (alternate.interfaceClass !== $2f5e85f98af4bb30$var$CDC_DATA_CLASS) continue;
        const endpointIn = alternate.endpoints.find((endpoint)=>endpoint.type === "bulk" && endpoint.direction === "in");
        const endpointOut = alternate.endpoints.find((endpoint)=>endpoint.type === "bulk" && endpoint.direction === "out");
        if (!endpointIn || !endpointOut) continue;
        data = {
            commInterface: commInterface ?? iface.interfaceNumber,
            dataInterface: iface.interfaceNumber,
            dataAlternate: alternate.alternateSetting,
            endpointIn: endpointIn.endpointNumber,
            endpointOut: endpointOut.endpointNumber,
            packetSize: endpointIn.packetSize || 64
        };
    }
    if (!data) throw new Error("This USB device has no CDC ACM data interface. Use Web Serial when the operating system already exposes the board as a serial port.");
    data.commInterface = commInterface ?? data.dataInterface;
    return data;
}


const $382e02c9bbd5d50b$var$terminalElement = $382e02c9bbd5d50b$var$required("terminal");
const $382e02c9bbd5d50b$var$term = new Terminal({
    convertEol: true
});
$382e02c9bbd5d50b$var$term.open($382e02c9bbd5d50b$var$terminalElement);
$382e02c9bbd5d50b$var$fitTerminal();
window.addEventListener("resize", $382e02c9bbd5d50b$var$fitTerminal);
const $382e02c9bbd5d50b$var$connectButton = $382e02c9bbd5d50b$var$required("connectButton");
const $382e02c9bbd5d50b$var$startButton = $382e02c9bbd5d50b$var$required("startButton");
const $382e02c9bbd5d50b$var$stopButton = $382e02c9bbd5d50b$var$required("stopButton");
const $382e02c9bbd5d50b$var$useWebUsb = $382e02c9bbd5d50b$var$required("useWebUsb");
const $382e02c9bbd5d50b$var$portStatus = $382e02c9bbd5d50b$var$required("portStatus");
const $382e02c9bbd5d50b$var$events = $382e02c9bbd5d50b$var$required("events");
const $382e02c9bbd5d50b$var$webUsbNote = $382e02c9bbd5d50b$var$required("webUsbNote");
let $382e02c9bbd5d50b$var$port = null;
let $382e02c9bbd5d50b$var$monitor = null;
if (!(0, $2f5e85f98af4bb30$export$ab5e58679e1c5c3f)()) {
    $382e02c9bbd5d50b$var$useWebUsb.disabled = true;
    $382e02c9bbd5d50b$var$useWebUsb.checked = false;
    $382e02c9bbd5d50b$var$webUsbNote.textContent = "WebUSB is not available in this browser.";
} else $382e02c9bbd5d50b$var$webUsbNote.textContent = "WebUSB asks the browser for a USB device and uses its CDC ACM interface. If the operating system already owns that interface, the claim fails and Web Serial is the path to use.";
$382e02c9bbd5d50b$var$connectButton.addEventListener("click", ()=>{
    $382e02c9bbd5d50b$var$connect();
});
$382e02c9bbd5d50b$var$startButton.addEventListener("click", ()=>{
    $382e02c9bbd5d50b$var$start();
});
$382e02c9bbd5d50b$var$stopButton.addEventListener("click", ()=>{
    $382e02c9bbd5d50b$var$stopSession();
});
$382e02c9bbd5d50b$var$required("resetButton").addEventListener("click", ()=>{
    $382e02c9bbd5d50b$var$run((current)=>current.reset());
});
$382e02c9bbd5d50b$var$required("bootloaderButton").addEventListener("click", ()=>{
    $382e02c9bbd5d50b$var$run((current)=>current.bootloader());
});
$382e02c9bbd5d50b$var$required("outputButton").addEventListener("click", ()=>{
    $382e02c9bbd5d50b$var$run((current)=>{
        current.toggleOutput();
    });
});
$382e02c9bbd5d50b$var$required("timestampButton").addEventListener("click", ()=>{
    $382e02c9bbd5d50b$var$run((current)=>{
        current.toggleTimestamps();
    });
});
$382e02c9bbd5d50b$var$required("logButton").addEventListener("click", ()=>{
    $382e02c9bbd5d50b$var$run((current)=>{
        current.toggleLog();
    });
});
$382e02c9bbd5d50b$var$required("sendButton").addEventListener("click", ()=>{
    $382e02c9bbd5d50b$var$run((current)=>current.send($382e02c9bbd5d50b$var$required("sendText").value));
});
$382e02c9bbd5d50b$var$updateButtons();
/**
 * Grant a Web Serial port, or a WebUSB device wrapped as a monitor port.
 * @returns {Promise<void>} Resolves when the picker finishes.
 */ async function $382e02c9bbd5d50b$var$connect() {
    try {
        if ($382e02c9bbd5d50b$var$useWebUsb.checked) $382e02c9bbd5d50b$var$port = await (0, $2f5e85f98af4bb30$export$357ecc1e69d93684)();
        else if (!navigator.serial) throw new Error("Web Serial is not available in this browser.");
        else $382e02c9bbd5d50b$var$port = await navigator.serial.requestPort();
        const info = $382e02c9bbd5d50b$var$port.getInfo();
        const vendor = info.usbVendorId === undefined ? "unknown" : `0x${info.usbVendorId.toString(16)}`;
        const product = info.usbProductId === undefined ? "unknown" : `0x${info.usbProductId.toString(16)}`;
        $382e02c9bbd5d50b$var$portStatus.textContent = `Granted vendor ${vendor}, product ${product}.`;
    } catch (error) {
        $382e02c9bbd5d50b$var$note($382e02c9bbd5d50b$var$messageOf(error));
    }
    $382e02c9bbd5d50b$var$updateButtons();
}
/**
 * Read the form and start one monitor on the granted port.
 * @returns {Promise<void>} Resolves when the port is open, or when start fails.
 */ async function $382e02c9bbd5d50b$var$start() {
    if (!$382e02c9bbd5d50b$var$port) {
        $382e02c9bbd5d50b$var$note("Choose a serial port first.");
        return;
    }
    if ($382e02c9bbd5d50b$var$monitor) {
        $382e02c9bbd5d50b$var$note("Monitor is already running.");
        return;
    }
    const elfFiles = [];
    const app = await $382e02c9bbd5d50b$var$readFile($382e02c9bbd5d50b$var$required("appElf"));
    if (app) elfFiles.push(app);
    const rom = await $382e02c9bbd5d50b$var$readFile($382e02c9bbd5d50b$var$required("romElf"));
    const next = new (0, $43aed50567359e70$export$994cc3c82a007a0)({
        port: $382e02c9bbd5d50b$var$port,
        terminal: {
            write: (data)=>$382e02c9bbd5d50b$var$term.write(data),
            onData: (callback)=>$382e02c9bbd5d50b$var$term.onData(callback)
        },
        elfFiles: elfFiles,
        romElf: rom?.data,
        ...$382e02c9bbd5d50b$var$readSettings()
    });
    $382e02c9bbd5d50b$var$wire(next);
    $382e02c9bbd5d50b$var$monitor = next;
    $382e02c9bbd5d50b$var$updateButtons();
    try {
        await next.start();
    } catch (error) {
        $382e02c9bbd5d50b$var$monitor = null;
        $382e02c9bbd5d50b$var$note($382e02c9bbd5d50b$var$messageOf(error));
        $382e02c9bbd5d50b$var$updateButtons();
    }
}
/**
 * Stop the running monitor. The granted port object is kept for another start.
 * @returns {Promise<void>} Resolves when the port is closed.
 */ async function $382e02c9bbd5d50b$var$stopSession() {
    const current = $382e02c9bbd5d50b$var$monitor;
    if (!current) return;
    $382e02c9bbd5d50b$var$monitor = null;
    $382e02c9bbd5d50b$var$updateButtons();
    try {
        await current.stop();
    } catch (error) {
        $382e02c9bbd5d50b$var$note($382e02c9bbd5d50b$var$messageOf(error));
    }
}
/**
 * Run a session command, or tell the user to start first.
 * @param {function(IDFMonitor): Promise<void> | void} action Command to run.
 * @returns {Promise<void>} Resolves when the command finishes.
 */ async function $382e02c9bbd5d50b$var$run(action) {
    if (!$382e02c9bbd5d50b$var$monitor) {
        $382e02c9bbd5d50b$var$note("Start the monitor first.");
        return;
    }
    try {
        await action($382e02c9bbd5d50b$var$monitor);
    } catch (error) {
        $382e02c9bbd5d50b$var$note($382e02c9bbd5d50b$var$messageOf(error));
    }
}
/**
 * Subscribe to the events the page shows while testing.
 * @param {IDFMonitor} current Monitor that is about to start.
 * @returns {void}
 */ function $382e02c9bbd5d50b$var$wire(current) {
    current.on("open", (payload)=>$382e02c9bbd5d50b$var$log("open", payload));
    current.on("reset", (payload)=>$382e02c9bbd5d50b$var$log("reset", payload));
    current.on("line", (payload)=>{
        if (!payload.printed) $382e02c9bbd5d50b$var$log("line", payload);
    });
    current.on("address", (payload)=>$382e02c9bbd5d50b$var$log("address", payload));
    current.on("elf-sha256", (payload)=>$382e02c9bbd5d50b$var$log("elf-sha256", payload));
    current.on("elf-missing", (payload)=>$382e02c9bbd5d50b$var$log("elf-missing", payload));
    current.on("panic", (payload)=>$382e02c9bbd5d50b$var$log("panic", payload));
    current.on("crash-report", (payload)=>$382e02c9bbd5d50b$var$log("crash-report", payload.text));
    current.on("coredump", (payload)=>$382e02c9bbd5d50b$var$log("coredump", {
            chars: payload.base64.length,
            progName: payload.progName
        }));
    current.on("gdb_stub", (payload)=>{
        $382e02c9bbd5d50b$var$log("gdb_stub", payload);
        const button = document.createElement("button");
        button.type = "button";
        button.className = "btn btn-info btn-xs";
        button.textContent = "Continue stub";
        button.addEventListener("click", ()=>{
            $382e02c9bbd5d50b$var$run((active)=>active.continueStub());
        });
        $382e02c9bbd5d50b$var$events.appendChild(button);
    });
    current.on("flash", (payload)=>{
        $382e02c9bbd5d50b$var$log("flash", payload);
        $382e02c9bbd5d50b$var$note(`Flash requested (${payload.target}${payload.full ? ", full" : ""}). Stopped. Flash with esptool-js on this port.`);
        $382e02c9bbd5d50b$var$stopSession();
    });
    current.on("host-command", (payload)=>$382e02c9bbd5d50b$var$log("host-command", payload));
    current.on("reconnect-wait", (payload)=>$382e02c9bbd5d50b$var$log("reconnect-wait", payload));
    current.on("exit", (payload)=>$382e02c9bbd5d50b$var$log("exit", payload));
}
/**
 * Settings controlled by the form. Port, terminal, and ELF bytes are added by start.
 * @returns {Omit<IDFMonitorOptions, "port" | "terminal" | "elfFiles" | "romElf">} Monitor options.
 */ function $382e02c9bbd5d50b$var$readSettings() {
    const customReset = $382e02c9bbd5d50b$var$valueOf("customResetSequence");
    const customHardReset = $382e02c9bbd5d50b$var$valueOf("customHardResetSequence");
    return {
        baudRate: $382e02c9bbd5d50b$var$numberOf("baudRate", 115200),
        target: $382e02c9bbd5d50b$var$valueOf("target") || "esp32",
        noReset: $382e02c9bbd5d50b$var$checked("noReset"),
        printFilter: $382e02c9bbd5d50b$var$valueOf("printFilter"),
        eol: $382e02c9bbd5d50b$var$valueOf("eol"),
        timestamps: $382e02c9bbd5d50b$var$checked("timestamps"),
        timestampFormat: $382e02c9bbd5d50b$var$valueOf("timestampFormat") || "%Y-%m-%d %H:%M:%S",
        decodeAddresses: $382e02c9bbd5d50b$var$checked("decodeAddresses"),
        decodePanic: $382e02c9bbd5d50b$var$valueOf("decodePanic"),
        decodeCoredumps: $382e02c9bbd5d50b$var$valueOf("decodeCoredumps"),
        autoColor: $382e02c9bbd5d50b$var$checked("autoColor"),
        reconnectDelay: $382e02c9bbd5d50b$var$numberOf("reconnectDelay", 0.5),
        openPortAttempts: $382e02c9bbd5d50b$var$numberOf("openPortAttempts", 1),
        encrypted: $382e02c9bbd5d50b$var$checked("encrypted"),
        customResetSequence: customReset || undefined,
        customHardResetSequence: customHardReset || undefined,
        keys: {
            skipMenuKey: $382e02c9bbd5d50b$var$checked("skipMenuKey")
        }
    };
}
/**
 * Read one optional ELF file.
 * @param {HTMLInputElement} input File input.
 * @returns {Promise<{ name: string, data: ArrayBuffer } | undefined>} The file, when one is selected.
 */ async function $382e02c9bbd5d50b$var$readFile(input) {
    const file = input.files?.[0];
    if (!file) return undefined;
    return {
        name: file.name,
        data: await file.arrayBuffer()
    };
}
/**
 * Append one event to the on-page log. Long values are shortened.
 * @param {string} name Event id.
 * @param {unknown} payload Event payload.
 * @returns {void}
 */ function $382e02c9bbd5d50b$var$log(name, payload) {
    const line = document.createElement("div");
    const text = JSON.stringify(payload);
    line.textContent = `${name} ${text.length > 180 ? `${text.slice(0, 180)}\u{2026}` : text}`;
    $382e02c9bbd5d50b$var$events.appendChild(line);
    $382e02c9bbd5d50b$var$events.scrollTop = $382e02c9bbd5d50b$var$events.scrollHeight;
}
/**
 * Write a page message into the terminal.
 * @param {string} text Message without a newline.
 * @returns {void}
 */ function $382e02c9bbd5d50b$var$note(text) {
    $382e02c9bbd5d50b$var$term.write(`\r\n${text}\r\n`);
}
/**
 * Enable start only after a port is granted, and stop only while a session exists.
 * @returns {void}
 */ function $382e02c9bbd5d50b$var$updateButtons() {
    $382e02c9bbd5d50b$var$startButton.disabled = $382e02c9bbd5d50b$var$port === null || $382e02c9bbd5d50b$var$monitor !== null;
    $382e02c9bbd5d50b$var$stopButton.disabled = $382e02c9bbd5d50b$var$monitor === null;
    $382e02c9bbd5d50b$var$connectButton.disabled = $382e02c9bbd5d50b$var$monitor !== null;
}
/**
 * @param {string} id Element id.
 * @returns {T} The element.
 */ /** Size the terminal to the column so a fixed column count does not spill the page. */ function $382e02c9bbd5d50b$var$fitTerminal() {
    const probe = $382e02c9bbd5d50b$var$terminalElement.querySelector(".xterm-char-measure-element");
    if (!(probe instanceof HTMLElement)) return;
    const metrics = probe.getBoundingClientRect();
    if (metrics.width < 1 || metrics.height < 1) return;
    const cols = Math.max(40, Math.floor(($382e02c9bbd5d50b$var$terminalElement.clientWidth - 16) / metrics.width));
    const rows = Math.max(10, Math.floor(($382e02c9bbd5d50b$var$terminalElement.clientHeight - 16) / metrics.height));
    $382e02c9bbd5d50b$var$term.resize(cols, rows);
}
function $382e02c9bbd5d50b$var$required(id) {
    const found = document.getElementById(id);
    if (!found) throw new Error(`Missing #${id}`);
    return found;
}
/**
 * @param {string} id Input id.
 * @returns {string} Trimmed value.
 */ function $382e02c9bbd5d50b$var$valueOf(id) {
    return $382e02c9bbd5d50b$var$required(id).value.trim();
}
/**
 * @param {string} id Checkbox id.
 * @returns {boolean} Whether it is checked.
 */ function $382e02c9bbd5d50b$var$checked(id) {
    return $382e02c9bbd5d50b$var$required(id).checked;
}
/**
 * @param {string} id Numeric input id.
 * @param {number} fallback Value used when the field is empty or invalid.
 * @returns {number} Parsed number.
 */ function $382e02c9bbd5d50b$var$numberOf(id, fallback) {
    const parsed = Number($382e02c9bbd5d50b$var$valueOf(id));
    return Number.isFinite(parsed) ? parsed : fallback;
}
/**
 * @param {unknown} error Thrown value.
 * @returns {string} A message suitable for the terminal.
 */ function $382e02c9bbd5d50b$var$messageOf(error) {
    return error instanceof Error ? error.message : String(error);
}


//# sourceMappingURL=typescript.a0c8bdcf.js.map
