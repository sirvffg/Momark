import Oe from "markdown-it";
import re from "markdown-it-anchor";
import He from "markdown-it-attrs";
import Z from "markdown-it-container";
import Re from "markdown-it-deflist";
import { full as Be } from "markdown-it-emoji";
import De from "markdown-it-footnote";
import Fe from "markdown-it-link-attributes";
import We from "markdown-it-mark";
import Ge from "markdown-it-sub";
import Ve from "markdown-it-sup";
import Xe from "markdown-it-task-lists";
import { fromHighlighter as Je } from "@shikijs/markdown-it/core";
import { createHighlighterCore as Ye } from "shiki/core";
import { createOnigurumaEngine as Ze } from "shiki/engine/oniguruma";
import { getWasmInstance as Ke } from "shiki/wasm";
import Ee from "@shikijs/themes/github-light";
import Ae from "@shikijs/themes/github-dark";
import Qe from "isomorphic-dompurify";
import et from "katex";
function K(e) {
  const r = e.trim();
  return r ? r.startsWith("[") && r.endsWith("]") ? r.slice(1, -1).split(",").map((o) => K(o)).filter((o) => o !== "") : r.startsWith('"') && r.endsWith('"') || r.startsWith("'") && r.endsWith("'") ? r.slice(1, -1) : r === "true" ? !0 : r === "false" ? !1 : r === "null" || r === "~" ? null : /^-?\d+(\.\d+)?$/.test(r) ? Number(r) : r : "";
}
function tt(e) {
  const r = {}, o = e.split(/\r?\n/);
  let t = "";
  for (const n of o) {
    if (!n.trim() || n.trim().startsWith("#")) continue;
    const i = /^\s*-\s+(.*)$/.exec(n);
    if (i && t) {
      const s = r[t], c = Array.isArray(s) ? s : [];
      c.push(K(i[1])), r[t] = c;
      continue;
    }
    const a = /^([^:\s][^:]*):\s*(.*)$/.exec(n);
    a && (t = a[1].trim(), r[t] = K(a[2]));
  }
  return r;
}
function rt(e) {
  const r = (e ?? "").replace(/^\uFEFF/, ""), o = /^\s*---\r?\n([\s\S]*?)\r?\n---\r?\n?/.exec(r);
  return o ? {
    frontmatter: o[1],
    meta: tt(o[1]),
    content: r.slice(o[0].length),
    lineOffset: o[0].split(/\r?\n/).length - 1
  } : { frontmatter: "", meta: {}, content: r, lineOffset: 0 };
}
const ot = {
  "1c": () => import("@shikijs/langs/1c"),
  "1c-query": () => import("@shikijs/langs/1c-query"),
  abap: () => import("@shikijs/langs/abap"),
  "actionscript-3": () => import("@shikijs/langs/actionscript-3"),
  ada: () => import("@shikijs/langs/ada"),
  adoc: () => import("@shikijs/langs/adoc"),
  "angular-expression": () => import("@shikijs/langs/angular-expression"),
  "angular-html": () => import("@shikijs/langs/angular-html"),
  "angular-inline-style": () => import("@shikijs/langs/angular-inline-style"),
  "angular-inline-template": () => import("@shikijs/langs/angular-inline-template"),
  "angular-let-declaration": () => import("@shikijs/langs/angular-let-declaration"),
  "angular-template": () => import("@shikijs/langs/angular-template"),
  "angular-template-blocks": () => import("@shikijs/langs/angular-template-blocks"),
  "angular-ts": () => import("@shikijs/langs/angular-ts"),
  apache: () => import("@shikijs/langs/apache"),
  apex: () => import("@shikijs/langs/apex"),
  apl: () => import("@shikijs/langs/apl"),
  applescript: () => import("@shikijs/langs/applescript"),
  ara: () => import("@shikijs/langs/ara"),
  asciidoc: () => import("@shikijs/langs/asciidoc"),
  asm: () => import("@shikijs/langs/asm"),
  astro: () => import("@shikijs/langs/astro"),
  awk: () => import("@shikijs/langs/awk"),
  ballerina: () => import("@shikijs/langs/ballerina"),
  bash: () => import("@shikijs/langs/bash"),
  bat: () => import("@shikijs/langs/bat"),
  batch: () => import("@shikijs/langs/batch"),
  be: () => import("@shikijs/langs/be"),
  beancount: () => import("@shikijs/langs/beancount"),
  berry: () => import("@shikijs/langs/berry"),
  bibtex: () => import("@shikijs/langs/bibtex"),
  bicep: () => import("@shikijs/langs/bicep"),
  blade: () => import("@shikijs/langs/blade"),
  bsl: () => import("@shikijs/langs/bsl"),
  c: () => import("@shikijs/langs/c"),
  cadence: () => import("@shikijs/langs/cadence"),
  cairo: () => import("@shikijs/langs/cairo"),
  cdc: () => import("@shikijs/langs/cdc"),
  clarity: () => import("@shikijs/langs/clarity"),
  clj: () => import("@shikijs/langs/clj"),
  clojure: () => import("@shikijs/langs/clojure"),
  "closure-templates": () => import("@shikijs/langs/closure-templates"),
  cmake: () => import("@shikijs/langs/cmake"),
  cmd: () => import("@shikijs/langs/cmd"),
  cobol: () => import("@shikijs/langs/cobol"),
  codeowners: () => import("@shikijs/langs/codeowners"),
  codeql: () => import("@shikijs/langs/codeql"),
  coffee: () => import("@shikijs/langs/coffee"),
  coffeescript: () => import("@shikijs/langs/coffeescript"),
  "common-lisp": () => import("@shikijs/langs/common-lisp"),
  console: () => import("@shikijs/langs/console"),
  coq: () => import("@shikijs/langs/coq"),
  cpp: () => import("@shikijs/langs/cpp"),
  "cpp-macro": () => import("@shikijs/langs/cpp-macro"),
  cql: () => import("@shikijs/langs/cql"),
  crystal: () => import("@shikijs/langs/crystal"),
  cs: () => import("@shikijs/langs/cs"),
  csharp: () => import("@shikijs/langs/csharp"),
  css: () => import("@shikijs/langs/css"),
  csv: () => import("@shikijs/langs/csv"),
  cue: () => import("@shikijs/langs/cue"),
  cypher: () => import("@shikijs/langs/cypher"),
  d: () => import("@shikijs/langs/d"),
  dart: () => import("@shikijs/langs/dart"),
  dax: () => import("@shikijs/langs/dax"),
  desktop: () => import("@shikijs/langs/desktop"),
  diff: () => import("@shikijs/langs/diff"),
  docker: () => import("@shikijs/langs/docker"),
  dockerfile: () => import("@shikijs/langs/dockerfile"),
  dotenv: () => import("@shikijs/langs/dotenv"),
  "dream-maker": () => import("@shikijs/langs/dream-maker"),
  edge: () => import("@shikijs/langs/edge"),
  elisp: () => import("@shikijs/langs/elisp"),
  elixir: () => import("@shikijs/langs/elixir"),
  elm: () => import("@shikijs/langs/elm"),
  "emacs-lisp": () => import("@shikijs/langs/emacs-lisp"),
  erb: () => import("@shikijs/langs/erb"),
  erl: () => import("@shikijs/langs/erl"),
  erlang: () => import("@shikijs/langs/erlang"),
  "es-tag-css": () => import("@shikijs/langs/es-tag-css"),
  "es-tag-glsl": () => import("@shikijs/langs/es-tag-glsl"),
  "es-tag-html": () => import("@shikijs/langs/es-tag-html"),
  "es-tag-sql": () => import("@shikijs/langs/es-tag-sql"),
  "es-tag-xml": () => import("@shikijs/langs/es-tag-xml"),
  f: () => import("@shikijs/langs/f"),
  f03: () => import("@shikijs/langs/f03"),
  f08: () => import("@shikijs/langs/f08"),
  f18: () => import("@shikijs/langs/f18"),
  f77: () => import("@shikijs/langs/f77"),
  f90: () => import("@shikijs/langs/f90"),
  f95: () => import("@shikijs/langs/f95"),
  fennel: () => import("@shikijs/langs/fennel"),
  fish: () => import("@shikijs/langs/fish"),
  fluent: () => import("@shikijs/langs/fluent"),
  for: () => import("@shikijs/langs/for"),
  "fortran-fixed-form": () => import("@shikijs/langs/fortran-fixed-form"),
  "fortran-free-form": () => import("@shikijs/langs/fortran-free-form"),
  fs: () => import("@shikijs/langs/fs"),
  fsharp: () => import("@shikijs/langs/fsharp"),
  fsl: () => import("@shikijs/langs/fsl"),
  ftl: () => import("@shikijs/langs/ftl"),
  gdresource: () => import("@shikijs/langs/gdresource"),
  gdscript: () => import("@shikijs/langs/gdscript"),
  gdshader: () => import("@shikijs/langs/gdshader"),
  genie: () => import("@shikijs/langs/genie"),
  gherkin: () => import("@shikijs/langs/gherkin"),
  "git-commit": () => import("@shikijs/langs/git-commit"),
  "git-rebase": () => import("@shikijs/langs/git-rebase"),
  gjs: () => import("@shikijs/langs/gjs"),
  gleam: () => import("@shikijs/langs/gleam"),
  "glimmer-js": () => import("@shikijs/langs/glimmer-js"),
  "glimmer-ts": () => import("@shikijs/langs/glimmer-ts"),
  glsl: () => import("@shikijs/langs/glsl"),
  gnuplot: () => import("@shikijs/langs/gnuplot"),
  go: () => import("@shikijs/langs/go"),
  gql: () => import("@shikijs/langs/gql"),
  graphql: () => import("@shikijs/langs/graphql"),
  groovy: () => import("@shikijs/langs/groovy"),
  gts: () => import("@shikijs/langs/gts"),
  hack: () => import("@shikijs/langs/hack"),
  haml: () => import("@shikijs/langs/haml"),
  handlebars: () => import("@shikijs/langs/handlebars"),
  haskell: () => import("@shikijs/langs/haskell"),
  haxe: () => import("@shikijs/langs/haxe"),
  hbs: () => import("@shikijs/langs/hbs"),
  hcl: () => import("@shikijs/langs/hcl"),
  hjson: () => import("@shikijs/langs/hjson"),
  hlsl: () => import("@shikijs/langs/hlsl"),
  hs: () => import("@shikijs/langs/hs"),
  html: () => import("@shikijs/langs/html"),
  "html-derivative": () => import("@shikijs/langs/html-derivative"),
  http: () => import("@shikijs/langs/http"),
  hxml: () => import("@shikijs/langs/hxml"),
  hy: () => import("@shikijs/langs/hy"),
  imba: () => import("@shikijs/langs/imba"),
  ini: () => import("@shikijs/langs/ini"),
  jade: () => import("@shikijs/langs/jade"),
  java: () => import("@shikijs/langs/java"),
  javascript: () => import("@shikijs/langs/javascript"),
  jinja: () => import("@shikijs/langs/jinja"),
  "jinja-html": () => import("@shikijs/langs/jinja-html"),
  jison: () => import("@shikijs/langs/jison"),
  jl: () => import("@shikijs/langs/jl"),
  js: () => import("@shikijs/langs/js"),
  json: () => import("@shikijs/langs/json"),
  json5: () => import("@shikijs/langs/json5"),
  jsonc: () => import("@shikijs/langs/jsonc"),
  jsonl: () => import("@shikijs/langs/jsonl"),
  jsonnet: () => import("@shikijs/langs/jsonnet"),
  jssm: () => import("@shikijs/langs/jssm"),
  jsx: () => import("@shikijs/langs/jsx"),
  julia: () => import("@shikijs/langs/julia"),
  kotlin: () => import("@shikijs/langs/kotlin"),
  kql: () => import("@shikijs/langs/kql"),
  kt: () => import("@shikijs/langs/kt"),
  kts: () => import("@shikijs/langs/kts"),
  kusto: () => import("@shikijs/langs/kusto"),
  latex: () => import("@shikijs/langs/latex"),
  lean: () => import("@shikijs/langs/lean"),
  lean4: () => import("@shikijs/langs/lean4"),
  less: () => import("@shikijs/langs/less"),
  liquid: () => import("@shikijs/langs/liquid"),
  lisp: () => import("@shikijs/langs/lisp"),
  lit: () => import("@shikijs/langs/lit"),
  log: () => import("@shikijs/langs/log"),
  logo: () => import("@shikijs/langs/logo"),
  lua: () => import("@shikijs/langs/lua"),
  luau: () => import("@shikijs/langs/luau"),
  make: () => import("@shikijs/langs/make"),
  makefile: () => import("@shikijs/langs/makefile"),
  markdown: () => import("@shikijs/langs/markdown"),
  "markdown-vue": () => import("@shikijs/langs/markdown-vue"),
  marko: () => import("@shikijs/langs/marko"),
  matlab: () => import("@shikijs/langs/matlab"),
  md: () => import("@shikijs/langs/md"),
  mdc: () => import("@shikijs/langs/mdc"),
  mdx: () => import("@shikijs/langs/mdx"),
  mediawiki: () => import("@shikijs/langs/mediawiki"),
  mermaid: () => import("@shikijs/langs/mermaid"),
  mips: () => import("@shikijs/langs/mips"),
  mipsasm: () => import("@shikijs/langs/mipsasm"),
  mmd: () => import("@shikijs/langs/mmd"),
  mojo: () => import("@shikijs/langs/mojo"),
  move: () => import("@shikijs/langs/move"),
  nar: () => import("@shikijs/langs/nar"),
  narrat: () => import("@shikijs/langs/narrat"),
  nextflow: () => import("@shikijs/langs/nextflow"),
  nf: () => import("@shikijs/langs/nf"),
  nginx: () => import("@shikijs/langs/nginx"),
  nim: () => import("@shikijs/langs/nim"),
  nix: () => import("@shikijs/langs/nix"),
  nu: () => import("@shikijs/langs/nu"),
  nushell: () => import("@shikijs/langs/nushell"),
  objc: () => import("@shikijs/langs/objc"),
  "objective-c": () => import("@shikijs/langs/objective-c"),
  "objective-cpp": () => import("@shikijs/langs/objective-cpp"),
  ocaml: () => import("@shikijs/langs/ocaml"),
  pascal: () => import("@shikijs/langs/pascal"),
  perl: () => import("@shikijs/langs/perl"),
  perl6: () => import("@shikijs/langs/perl6"),
  php: () => import("@shikijs/langs/php"),
  plsql: () => import("@shikijs/langs/plsql"),
  po: () => import("@shikijs/langs/po"),
  polar: () => import("@shikijs/langs/polar"),
  postcss: () => import("@shikijs/langs/postcss"),
  pot: () => import("@shikijs/langs/pot"),
  potx: () => import("@shikijs/langs/potx"),
  powerquery: () => import("@shikijs/langs/powerquery"),
  powershell: () => import("@shikijs/langs/powershell"),
  prisma: () => import("@shikijs/langs/prisma"),
  prolog: () => import("@shikijs/langs/prolog"),
  properties: () => import("@shikijs/langs/properties"),
  proto: () => import("@shikijs/langs/proto"),
  protobuf: () => import("@shikijs/langs/protobuf"),
  ps: () => import("@shikijs/langs/ps"),
  ps1: () => import("@shikijs/langs/ps1"),
  pug: () => import("@shikijs/langs/pug"),
  puppet: () => import("@shikijs/langs/puppet"),
  purescript: () => import("@shikijs/langs/purescript"),
  py: () => import("@shikijs/langs/py"),
  python: () => import("@shikijs/langs/python"),
  ql: () => import("@shikijs/langs/ql"),
  qml: () => import("@shikijs/langs/qml"),
  qmldir: () => import("@shikijs/langs/qmldir"),
  qss: () => import("@shikijs/langs/qss"),
  r: () => import("@shikijs/langs/r"),
  racket: () => import("@shikijs/langs/racket"),
  raku: () => import("@shikijs/langs/raku"),
  razor: () => import("@shikijs/langs/razor"),
  rb: () => import("@shikijs/langs/rb"),
  reg: () => import("@shikijs/langs/reg"),
  regex: () => import("@shikijs/langs/regex"),
  regexp: () => import("@shikijs/langs/regexp"),
  rel: () => import("@shikijs/langs/rel"),
  riscv: () => import("@shikijs/langs/riscv"),
  rs: () => import("@shikijs/langs/rs"),
  rst: () => import("@shikijs/langs/rst"),
  ruby: () => import("@shikijs/langs/ruby"),
  rust: () => import("@shikijs/langs/rust"),
  sas: () => import("@shikijs/langs/sas"),
  sass: () => import("@shikijs/langs/sass"),
  scala: () => import("@shikijs/langs/scala"),
  scheme: () => import("@shikijs/langs/scheme"),
  scss: () => import("@shikijs/langs/scss"),
  sdbl: () => import("@shikijs/langs/sdbl"),
  sh: () => import("@shikijs/langs/sh"),
  shader: () => import("@shikijs/langs/shader"),
  shaderlab: () => import("@shikijs/langs/shaderlab"),
  shell: () => import("@shikijs/langs/shell"),
  shellscript: () => import("@shikijs/langs/shellscript"),
  shellsession: () => import("@shikijs/langs/shellsession"),
  smalltalk: () => import("@shikijs/langs/smalltalk"),
  solidity: () => import("@shikijs/langs/solidity"),
  soy: () => import("@shikijs/langs/soy"),
  sparql: () => import("@shikijs/langs/sparql"),
  spl: () => import("@shikijs/langs/spl"),
  splunk: () => import("@shikijs/langs/splunk"),
  sql: () => import("@shikijs/langs/sql"),
  "ssh-config": () => import("@shikijs/langs/ssh-config"),
  stata: () => import("@shikijs/langs/stata"),
  styl: () => import("@shikijs/langs/styl"),
  stylus: () => import("@shikijs/langs/stylus"),
  svelte: () => import("@shikijs/langs/svelte"),
  swift: () => import("@shikijs/langs/swift"),
  systemd: () => import("@shikijs/langs/systemd"),
  "system-verilog": () => import("@shikijs/langs/system-verilog"),
  talon: () => import("@shikijs/langs/talon"),
  talonscript: () => import("@shikijs/langs/talonscript"),
  tasl: () => import("@shikijs/langs/tasl"),
  tcl: () => import("@shikijs/langs/tcl"),
  templ: () => import("@shikijs/langs/templ"),
  terraform: () => import("@shikijs/langs/terraform"),
  tex: () => import("@shikijs/langs/tex"),
  tf: () => import("@shikijs/langs/tf"),
  tfvars: () => import("@shikijs/langs/tfvars"),
  toml: () => import("@shikijs/langs/toml"),
  ts: () => import("@shikijs/langs/ts"),
  tsp: () => import("@shikijs/langs/tsp"),
  "ts-tags": () => import("@shikijs/langs/ts-tags"),
  tsv: () => import("@shikijs/langs/tsv"),
  tsx: () => import("@shikijs/langs/tsx"),
  turtle: () => import("@shikijs/langs/turtle"),
  twig: () => import("@shikijs/langs/twig"),
  typ: () => import("@shikijs/langs/typ"),
  typescript: () => import("@shikijs/langs/typescript"),
  typespec: () => import("@shikijs/langs/typespec"),
  typst: () => import("@shikijs/langs/typst"),
  v: () => import("@shikijs/langs/v"),
  vala: () => import("@shikijs/langs/vala"),
  vb: () => import("@shikijs/langs/vb"),
  verilog: () => import("@shikijs/langs/verilog"),
  vhdl: () => import("@shikijs/langs/vhdl"),
  vim: () => import("@shikijs/langs/vim"),
  viml: () => import("@shikijs/langs/viml"),
  vimscript: () => import("@shikijs/langs/vimscript"),
  vue: () => import("@shikijs/langs/vue"),
  "vue-directives": () => import("@shikijs/langs/vue-directives"),
  "vue-html": () => import("@shikijs/langs/vue-html"),
  "vue-interpolations": () => import("@shikijs/langs/vue-interpolations"),
  "vue-sfc-style-variable-injection": () => import("@shikijs/langs/vue-sfc-style-variable-injection"),
  vy: () => import("@shikijs/langs/vy"),
  vyper: () => import("@shikijs/langs/vyper"),
  wasm: () => import("@shikijs/langs/wasm"),
  wenyan: () => import("@shikijs/langs/wenyan"),
  wgsl: () => import("@shikijs/langs/wgsl"),
  wiki: () => import("@shikijs/langs/wiki"),
  wikitext: () => import("@shikijs/langs/wikitext"),
  wl: () => import("@shikijs/langs/wl"),
  wolfram: () => import("@shikijs/langs/wolfram"),
  xml: () => import("@shikijs/langs/xml"),
  xsl: () => import("@shikijs/langs/xsl"),
  yaml: () => import("@shikijs/langs/yaml"),
  yml: () => import("@shikijs/langs/yml"),
  zenscript: () => import("@shikijs/langs/zenscript"),
  zig: () => import("@shikijs/langs/zig"),
  zsh: () => import("@shikijs/langs/zsh")
};
function nt(e) {
  return e.replace(/[&<>"]/g, (r) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[r] ?? r);
}
function oe(e, r) {
  try {
    return et.renderToString(e.trim(), {
      displayMode: r,
      throwOnError: !1,
      strict: "ignore",
      trust: !1,
      output: "htmlAndMathml"
    });
  } catch {
    return `<code class="momark-math__error">${nt(e)}</code>`;
  }
}
const I = 36, it = 92, at = 10;
function st(e, r) {
  const o = e.pos;
  if (e.src.charCodeAt(o) !== I || e.src.charCodeAt(o + 1) === I) return !1;
  let t = o + 1;
  for (; t < e.posMax; ) {
    const i = e.src.charCodeAt(t);
    if (i === it) {
      t += 2;
      continue;
    }
    if (i === at) return !1;
    if (i === I) break;
    t += 1;
  }
  if (t >= e.posMax || e.src.charCodeAt(t) !== I) return !1;
  const n = e.src.slice(o + 1, t);
  if (!n.trim() || /^\s/.test(n) || /\s$/.test(n)) return !1;
  if (!r) {
    const i = e.push("math_inline", "span", 0);
    i.content = n, i.markup = "$";
  }
  return e.pos = t + 1, !0;
}
function ct(e, r, o, t) {
  const n = e.bMarks[r] + e.tShift[r], i = e.eMarks[r];
  if (e.src.slice(n, n + 2) !== "$$" || e.sCount[r] - e.blkIndent >= 4) return !1;
  const a = e.src.slice(n + 2, i), s = a.indexOf("$$");
  let c = "", l = r;
  if (s >= 0) {
    if (a.slice(s + 2).trim()) return !1;
    c = a.slice(0, s);
  } else {
    const d = [a];
    let p = !1;
    for (l = r + 1; l < o; ) {
      const g = e.bMarks[l] + e.tShift[l], k = e.eMarks[l], u = e.src.slice(g, k), w = u.indexOf("$$");
      if (w >= 0) {
        if (u.slice(w + 2).trim()) return !1;
        d.push(u.slice(0, w)), p = !0;
        break;
      }
      d.push(u), l += 1;
    }
    if (!p) return !1;
    c = d.join(`
`);
  }
  if (!c.trim()) return !1;
  if (t) return !0;
  const m = e.push("math_block", "div", 0);
  return m.block = !0, m.content = c, m.markup = "$$", m.map = [r, l + 1], e.line = l + 1, !0;
}
function lt(e) {
  e.inline.ruler.after("escape", "math_inline", st), e.block.ruler.before("fence", "math_block", ct, {
    alt: ["paragraph", "reference", "blockquote", "list"]
  }), e.renderer.rules.math_inline = (r, o) => `<span class="momark-math momark-math--inline">${oe(r[o].content, !1)}</span>`, e.renderer.rules.math_block = (r, o) => `<div class="momark-math momark-math--block">${oe(r[o].content, !0)}</div>
`;
}
function mt(e) {
  return e.trim().toLowerCase().replace(/<[^>]+>/g, "").replace(/[^\p{L}\p{N}\s-]/gu, "").replace(/\s+/g, "-").replace(/-+/g, "-").replace(/^-|-$/g, "") || "section";
}
function dt(e) {
  const r = e ?? "", o = (r.match(/[\u3400-\u4dbf\u4e00-\u9fff]/g) ?? []).length, t = (r.match(/[A-Za-z0-9]+(?:['-][A-Za-z0-9]+)*/g) ?? []).length, n = r ? r.split(/\r?\n/).length : 0, i = o + t;
  return {
    cjk: o,
    words: t,
    chars: i,
    lines: n,
    minutes: Math.max(1, Math.round(i / 400))
  };
}
const ne = {
  note: "注意",
  tip: "提示",
  warning: "警告",
  danger: "危险"
}, B = /(```[\s\S]*?```|~~~[\s\S]*?~~~|`[^`\n]*`)/g;
function pt(e = {}) {
  const r = {
    mark: !0,
    sup: !0,
    sub: !0,
    emoji: !0,
    footnote: !0,
    taskLists: !0,
    attrs: !0,
    deflist: !0,
    ...e.extensions ?? {}
  };
  return {
    allowHtml: e.allowHtml ?? !0,
    htmlWhiteList: e.htmlWhiteList ?? [],
    breaks: e.breaks ?? !0,
    highlight: e.highlight ?? !0,
    sanitize: e.sanitize ?? !0,
    externalLinks: e.externalLinks ?? !0,
    customRules: e.customRules ?? "",
    math: e.math ?? !0,
    drawio: e.drawio ?? !0,
    drawioEditable: e.drawioEditable ?? !1,
    drawioBaseUrl: e.drawioBaseUrl || "/drawio",
    drawioEditorUrl: e.drawioEditorUrl || "",
    abcjsUrl: e.abcjsUrl || $e,
    graphvizUrl: e.graphvizUrl || Ce,
    echartsUrl: e.echartsUrl || O,
    jszipUrl: e.jszipUrl || Te,
    docxPreviewUrl: e.docxPreviewUrl || Pe,
    xlsxUrl: e.xlsxUrl || je,
    pptxPreviewUrl: e.pptxPreviewUrl || Ie,
    codeTheme: {
      light: e.codeTheme?.light || "github-light",
      dark: e.codeTheme?.dark || "github-dark"
    },
    mermaidTheme: {
      light: e.mermaidTheme?.light || "default",
      dark: e.mermaidTheme?.dark || "dark"
    },
    extensions: r
  };
}
function x(e) {
  return e.replace(/[&<>"]/g, (r) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[r] ?? r);
}
function ut(e, r) {
  let o = "", t = 0;
  B.lastIndex = 0;
  let n;
  for (; (n = B.exec(e)) !== null; )
    o += r(e.slice(t, n.index)), o += n[0], t = B.lastIndex;
  return o += r(e.slice(t)), o;
}
function ft(e, r) {
  return r.trim() ? ut(e, (o) => {
    let t = o;
    for (const n of r.split(/\r?\n/)) {
      const i = n.indexOf("=>");
      if (i <= 0) continue;
      const a = n.slice(0, i).trim(), s = n.slice(i + 2).trim();
      a && (t = t.split(a).join(s));
    }
    return t;
  }) : e;
}
const ht = /* @__PURE__ */ new Set(["NOTE", "TIP", "IMPORTANT", "WARNING", "CAUTION"]);
function gt(e) {
  e.core.ruler.after("block", "momark_alerts", (r) => {
    const o = r.tokens;
    for (let t = 0; t < o.length; t += 1) {
      if (o[t].type !== "blockquote_open") continue;
      const n = o[t + 2];
      if (!n || n.type !== "inline") continue;
      const i = /^\[!([A-Z]+)\]\s*\n?/.exec(n.content);
      if (!i || !ht.has(i[1])) continue;
      const a = i[1].toLowerCase();
      o[t].attrJoin("class", `callout callout-${a}`), n.content = n.content.slice(i[0].length);
      const s = n.children?.[0];
      s && s.type === "text" && (s.content = s.content.replace(/^\[![A-Z]+\]\s*\n?/, ""));
    }
  });
}
function kt(e) {
  const r = (o) => o.replace(/[&<>"]/g, (t) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[t] ?? t);
  e.block.ruler.before(
    "fence",
    "momark_accordion",
    (o, t, n, i) => {
      const a = o.bMarks[t] + o.tShift[t], s = o.eMarks[t], c = /^\+\+\+[ \t]*(.*)$/.exec(o.src.slice(a, s));
      if (!c) return !1;
      if (i) return !0;
      let l = t + 1, m = !1;
      for (; l < n; l += 1) {
        const k = o.bMarks[l] + o.tShift[l], u = o.eMarks[l];
        if (/^\+\+\+\s*$/.test(o.src.slice(k, u))) {
          m = !0;
          break;
        }
      }
      if (!m) return !1;
      const d = c[1].trim() || "点击展开", p = o.push("html_block", "", 0);
      if (p.block = !0, p.map = [t, t + 1], p.content = `<details class="momark-accordion"><summary>${r(d)}</summary>
`, t + 1 < l) {
        const k = o.src.slice(o.bMarks[t + 1], o.bMarks[l]);
        k.trim() && o.md.block.parse(k, o.md, o.env, o.tokens);
      }
      const g = o.push("html_block", "", 0);
      return g.block = !0, g.map = [l, l + 1], g.content = `</details>
`, o.line = l + 1, !0;
    },
    { alt: ["paragraph", "reference", "blockquote", "list"] }
  );
}
const ie = {
  x: "done",
  "✓": "done",
  "~": "doing",
  "…": "doing",
  "...": "doing",
  "*": "milestone",
  "★": "milestone",
  "!": "error",
  "×": "error",
  "": "todo",
  " ": "todo"
}, vt = /* @__PURE__ */ new Set(["done", "doing", "todo", "milestone", "error"]);
function bt(e) {
  const r = e.trim().toLowerCase();
  return ie[r] ? ie[r] : vt.has(r) ? r : "todo";
}
function wt(e) {
  const r = /<(audio|video)\b[^>]*>[\s\S]*?<\/\1\s*>|<(audio|video)\b[^>]*\/>/, o = /\balign\s*=\s*["'](left|center|right)["']/;
  function t(n) {
    const i = o.exec(n), a = n.replace(/\s+align\s*=\s*["'][^"']*["']/, "");
    return i ? `<div class="momark-media momark-media--${i[1]}">${a}</div>` : `<div class="momark-media">${a}</div>`;
  }
  e.core.ruler.after("block", "momark_media", (n) => {
    const i = n.tokens;
    for (let a = i.length - 1; a >= 0; a -= 1) {
      const s = i[a];
      if (s.type === "inline") {
        if (!r.test(s.content)) continue;
        const c = i[a - 1], l = i[a + 1];
        if (!c || !l || c.type !== "paragraph_open" || l.type !== "paragraph_close")
          continue;
        s.type = "html_block", s.block = !0, s.map = c.map, s.content = t(s.content), i.splice(a - 1, 1), i.splice(a, 1);
        continue;
      }
      s.type === "html_block" && !s.content.includes('class="momark-media') && r.test(s.content) && (s.content = t(s.content.trimEnd()));
    }
  });
}
const P = {
  fileText: '<path d="M6 22a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.704.706l3.588 3.588A2.4 2.4 0 0 1 20 8v12a2 2 0 0 1-2 2z"/><path d="M14 2v5a1 1 0 0 0 1 1h5"/><path d="M10 9H8"/><path d="M16 13H8"/><path d="M16 17H8"/>',
  fileSpreadsheet: '<path d="M6 22a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.704.706l3.588 3.588A2.4 2.4 0 0 1 20 8v12a2 2 0 0 1-2 2z"/><path d="M14 2v5a1 1 0 0 0 1 1h5"/><path d="M8 13h2"/><path d="M14 13h2"/><path d="M8 17h2"/><path d="M14 17h2"/>',
  presentation: '<path d="M2 3h20"/><path d="M21 3v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V3"/><path d="m7 21 5-5 5 5"/>',
  fileCode: '<path d="M6 22a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.704.706l3.588 3.588A2.4 2.4 0 0 1 20 8v12a2 2 0 0 1-2 2z"/><path d="M14 2v5a1 1 0 0 0 1 1h5"/><path d="M10 12.5 8 15l2 2.5"/><path d="m14 12.5 2 2.5-2 2.5"/>',
  fileArchive: '<path d="M13.659 22H18a2 2 0 0 0 2-2V8a2.4 2.4 0 0 0-.706-1.706l-3.588-3.588A2.4 2.4 0 0 0 14 2H6a2 2 0 0 0-2 2v11.5"/><path d="M14 2v5a1 1 0 0 0 1 1h5"/><path d="M8 12v-1"/><path d="M8 18v-2"/><path d="M8 7V6"/><circle cx="8" cy="20" r="2"/>',
  fileImage: '<path d="M6 22a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.704.706l3.588 3.588A2.4 2.4 0 0 1 20 8v12a2 2 0 0 1-2 2z"/><path d="M14 2v5a1 1 0 0 0 1 1h5"/><circle cx="10" cy="12" r="2"/><path d="m20 17-1.296-1.296a2.41 2.41 0 0 0-3.408 0L9 22"/>',
  fileMusic: '<path d="M11.65 22H18a2 2 0 0 0 2-2V8a2.4 2.4 0 0 0-.706-1.706l-3.588-3.588A2.4 2.4 0 0 0 14 2H6a2 2 0 0 0-2 2v10.35"/><path d="M14 2v5a1 1 0 0 0 1 1h5"/><path d="M8 20v-7l3 1.474"/><circle cx="6" cy="20" r="2"/>',
  filePlay: '<path d="M6 22a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.704.706l3.588 3.588A2.4 2.4 0 0 1 20 8v12a2 2 0 0 1-2 2z"/><path d="M14 2v5a1 1 0 0 0 1 1h5"/><path d="M15.033 13.44a.647.647 0 0 1 0 1.12l-4.065 2.352a.645.645 0 0 1-.968-.56v-4.704a.645.645 0 0 1 .967-.56z"/>',
  file: '<path d="M6 22a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.704.706l3.588 3.588A2.4 2.4 0 0 1 20 8v12a2 2 0 0 1-2 2z"/><path d="M14 2v5a1 1 0 0 0 1 1h5"/>',
  package: '<path d="M11 21.73a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73z"/><path d="M12 22V12"/><polyline points="3.29 7 12 12 20.71 7"/><path d="m7.5 4.27 9 5.15"/>',
  eye: '<path d="M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0"/><circle cx="12" cy="12" r="3"/>',
  x: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
  download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" x2="12" y1="15" y2="3"/>'
};
function yt(e) {
  return '<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + e + "</svg>";
}
function U(e) {
  return '<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + e + "</svg>";
}
function ae(e) {
  return '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + e + "</svg>";
}
const _t = '<path d="M6 4.5a1 1 0 0 1 1.54-.84l11.2 7.5a1 1 0 0 1 0 1.68l-11.2 7.5A1 1 0 0 1 6 19.5z"/>', xt = '<rect x="6" y="4" width="4" height="16" rx="1"/><rect x="14" y="4" width="4" height="16" rx="1"/>';
function se(e) {
  if (!Number.isFinite(e) || e < 0) return "--:--";
  const r = Math.floor(e), o = Math.floor(r / 60), t = r % 60;
  return `${o}:${String(t).padStart(2, "0")}`;
}
function Et(e) {
  const r = ae(_t), o = ae(xt);
  e.querySelectorAll("audio").forEach((t) => {
    if (t.dataset.momarkAudioBound || t.closest(".momark-audio") || t.closest(".momark-preview-modal") || t.closest("[data-momark-ignore]")) return;
    t.dataset.momarkAudioBound = "1";
    const n = (() => {
      try {
        return decodeURIComponent(t.src.split("/").pop() ?? "");
      } catch {
        return "";
      }
    })(), i = n.replace(/\.[^.]+$/, ""), a = document.createElement("div");
    a.className = "momark-audio", n && (a.title = n), a.innerHTML = `<div class="momark-audio__row"><div class="momark-audio__body"><div class="momark-audio__title">${x(i || "音频")}</div><div class="momark-audio__meta">--:--</div></div><button type="button" class="momark-audio__play" aria-label="播放">${r}</button></div><div class="momark-audio__track"><div class="momark-audio__bar"></div><div class="momark-audio__dot"></div></div>`, t.parentNode?.insertBefore(a, t), a.appendChild(t), t.controls = !1, t.preload = "metadata";
    const s = a.querySelector(".momark-audio__play"), c = a.querySelector(".momark-audio__track"), l = a.querySelector(".momark-audio__bar"), m = a.querySelector(".momark-audio__dot"), d = a.querySelector(".momark-audio__meta");
    if (!s || !c || !l || !m || !d) return;
    let p = 0, g = 0;
    const k = (h) => ((!p || h - g > 1e3) && (p = c.clientWidth, g = h), p), u = (h) => {
      const _ = Math.min(1, Math.max(0, h)), E = k(performance.now());
      l.style.transform = `translateY(-50%) scaleX(${_})`, m.style.transform = `translateX(${_ * E}px)`;
    };
    let w = "";
    const y = (h) => {
      const _ = Number.isFinite(t.duration) ? t.duration : 0;
      u(_ > 0 ? h / _ : 0);
      const E = `${Math.floor(h)}|${Math.floor(_)}`;
      E !== w && (w = E, d.textContent = `${se(h)} / ${se(t.duration)}`);
    };
    let S = performance.now(), b = 0, $ = !1, A = 0;
    const L = () => {
      if (b = 0, $ || t.paused || !t.duration) return;
      const h = Math.min(
        (performance.now() - S) / 1e3 * (t.playbackRate || 1),
        0.5
      );
      A = Math.max(
        A,
        Math.min(t.currentTime + h, t.duration)
      ), y(A), b = requestAnimationFrame(L);
    }, T = () => {
      b && cancelAnimationFrame(b), b = 0;
    }, f = () => {
      T(), S = performance.now(), A = t.currentTime, b = requestAnimationFrame(L);
    }, v = (h) => {
      s.innerHTML = h ? o : r, s.setAttribute("aria-label", h ? "暂停" : "播放"), a.classList.toggle("is-playing", h), h ? f() : (T(), A = t.currentTime, y(t.currentTime));
    };
    t.addEventListener("timeupdate", () => {
      $ || (S = performance.now(), (t.paused || !b) && y(t.currentTime));
    }), t.addEventListener("seeked", () => {
      $ || (S = performance.now(), A = t.currentTime, y(t.currentTime));
    }), s.addEventListener("click", () => {
      t.paused ? t.play() : t.pause();
    }), t.addEventListener("play", () => v(!0)), t.addEventListener("pause", () => v(!1)), t.addEventListener("ended", () => {
      t.currentTime = 0, v(!1);
    }), t.addEventListener("loadedmetadata", () => {
      p = 0, y(t.currentTime);
    }), t.readyState >= 1 && y(t.currentTime), c.addEventListener("pointerdown", (h) => {
      if (!t.duration) return;
      const _ = (H) => {
        const R = c.getBoundingClientRect();
        if (!t.duration || !R.width) return;
        A = Math.min(1, Math.max(0, (H - R.left) / R.width)) * t.duration, t.currentTime = A, y(A);
      };
      $ = !0, T(), _(h.clientX);
      const E = (H) => _(H.clientX), j = () => {
        window.removeEventListener("pointermove", E), window.removeEventListener("pointerup", j), window.removeEventListener("pointercancel", j), $ = !1, t.paused || f();
      };
      window.addEventListener("pointermove", E), window.addEventListener("pointerup", j), window.addEventListener("pointercancel", j);
    });
  });
}
const At = {
  pdf: { kind: "pdf", label: "PDF 文档", icon: "fileText", badge: "PDF" },
  doc: { kind: "word", label: "Word 文档", icon: "fileText", badge: "DOC" },
  docx: { kind: "word", label: "Word 文档", icon: "fileText", badge: "DOC" },
  xls: { kind: "excel", label: "Excel 表格", icon: "fileSpreadsheet", badge: "XLS" },
  xlsx: { kind: "excel", label: "Excel 表格", icon: "fileSpreadsheet", badge: "XLS" },
  csv: { kind: "excel", label: "CSV 表格", icon: "fileSpreadsheet", badge: "CSV" },
  ppt: { kind: "ppt", label: "PPT 演示", icon: "presentation", badge: "PPT" },
  pptx: { kind: "ppt", label: "PPT 演示", icon: "presentation", badge: "PPT" },
  txt: { kind: "text", label: "文本文件", icon: "fileText", badge: "TXT" },
  log: { kind: "text", label: "文本文件", icon: "fileText", badge: "LOG" },
  md: { kind: "markdown", label: "Markdown", icon: "fileText", badge: "MD" },
  html: { kind: "html", label: "网页文件", icon: "fileCode", badge: "HTML" },
  htm: { kind: "html", label: "网页文件", icon: "fileCode", badge: "HTML" },
  json: { kind: "code", label: "代码文件", icon: "fileCode", badge: "JSON" },
  xml: { kind: "code", label: "代码文件", icon: "fileCode", badge: "XML" },
  yaml: { kind: "code", label: "代码文件", icon: "fileCode", badge: "YAML" },
  yml: { kind: "code", label: "代码文件", icon: "fileCode", badge: "YML" },
  js: { kind: "code", label: "代码文件", icon: "fileCode", badge: "JS" },
  ts: { kind: "code", label: "代码文件", icon: "fileCode", badge: "TS" },
  css: { kind: "code", label: "代码文件", icon: "fileCode", badge: "CSS" },
  py: { kind: "code", label: "代码文件", icon: "fileCode", badge: "PY" },
  java: { kind: "code", label: "代码文件", icon: "fileCode", badge: "JAVA" },
  c: { kind: "code", label: "代码文件", icon: "fileCode", badge: "C" },
  cpp: { kind: "code", label: "代码文件", icon: "fileCode", badge: "CPP" },
  go: { kind: "code", label: "代码文件", icon: "fileCode", badge: "GO" },
  rs: { kind: "code", label: "代码文件", icon: "fileCode", badge: "RS" },
  sh: { kind: "code", label: "代码文件", icon: "fileCode", badge: "SH" },
  bat: { kind: "code", label: "代码文件", icon: "fileCode", badge: "BAT" },
  zip: { kind: "archive", label: "压缩包", icon: "fileArchive", badge: "ZIP" },
  rar: { kind: "archive", label: "压缩包", icon: "fileArchive", badge: "RAR" },
  "7z": { kind: "archive", label: "压缩包", icon: "fileArchive", badge: "7Z" },
  tar: { kind: "archive", label: "压缩包", icon: "fileArchive", badge: "TAR" },
  gz: { kind: "archive", label: "压缩包", icon: "fileArchive", badge: "GZ" },
  png: { kind: "image", label: "图片", icon: "fileImage", badge: "PNG" },
  jpg: { kind: "image", label: "图片", icon: "fileImage", badge: "JPG" },
  jpeg: { kind: "image", label: "图片", icon: "fileImage", badge: "JPG" },
  gif: { kind: "image", label: "图片", icon: "fileImage", badge: "GIF" },
  webp: { kind: "image", label: "图片", icon: "fileImage", badge: "WEBP" },
  svg: { kind: "image", label: "图片", icon: "fileImage", badge: "SVG" },
  bmp: { kind: "image", label: "图片", icon: "fileImage", badge: "BMP" },
  mp3: { kind: "audio", label: "音频", icon: "fileMusic", badge: "MP3" },
  wav: { kind: "audio", label: "音频", icon: "fileMusic", badge: "WAV" },
  flac: { kind: "audio", label: "音频", icon: "fileMusic", badge: "FLAC" },
  m4a: { kind: "audio", label: "音频", icon: "fileMusic", badge: "M4A" },
  ogg: { kind: "audio", label: "音频", icon: "fileMusic", badge: "OGG" },
  mp4: { kind: "video", label: "视频", icon: "filePlay", badge: "MP4" },
  webm: { kind: "video", label: "视频", icon: "filePlay", badge: "WEBM" },
  mov: { kind: "video", label: "视频", icon: "filePlay", badge: "MOV" },
  mkv: { kind: "video", label: "视频", icon: "filePlay", badge: "MKV" },
  avi: { kind: "video", label: "视频", icon: "filePlay", badge: "AVI" },
  exe: { kind: "app", label: "程序", icon: "package", badge: "EXE" },
  msi: { kind: "app", label: "程序", icon: "package", badge: "MSI" },
  apk: { kind: "app", label: "程序", icon: "package", badge: "APK" },
  dmg: { kind: "app", label: "程序", icon: "package", badge: "DMG" }
}, St = {
  kind: "file",
  label: "文件",
  icon: "file",
  badge: ""
};
function Lt(e, r) {
  switch (e.kind) {
    case "pdf":
    case "image":
    case "audio":
    case "video":
      return !0;
    case "word":
      return r === "docx";
    // .doc 老格式浏览器和 JS 库都不支持
    case "excel":
      return r !== "xls";
    // .xlsx / .csv 可解析，.xls 老格式不支持
    case "ppt":
      return r === "pptx";
    // .ppt 老格式不支持
    default:
      return !1;
  }
}
function Mt(e, r) {
  const o = r.split(/[?#]/)[0].split("/").pop() ?? "", t = o.lastIndexOf(".");
  if (t <= 0) return "";
  const n = o.slice(t + 1).toLowerCase(), i = At[n] ?? St, a = i.kind === "file" ? n.toUpperCase().slice(0, 4) || "FILE" : i.badge, s = i.kind === "file" ? `${i.label} · ${a}` : i.label, c = Lt(i, n) ? `<button type="button" class="momark-file__btn" data-momark-action="preview" title="预览" aria-label="预览">${U(P.eye)}</button>` : "", l = r.replace(/ /g, "%20");
  return `<div class="momark-file" data-momark-kind="${i.kind}" data-momark-src="${x(l)}"><span class="momark-file__icon momark-file__icon--${i.kind}">${yt(P[i.icon])}</span><div class="momark-file__body"><div class="momark-file__name">${x(e || r)}</div><div class="momark-file__meta">${x(s)}</div></div><div class="momark-file__actions">` + c + `<a href="${x(l)}" download title="下载" aria-label="下载">${U(P.download)}</a></div></div>`;
}
function $t(e) {
  const r = /^\[([^\]]*)\]\(([^)"]+)\)$/;
  e.core.ruler.after("momark_media", "momark_file_card", (o) => {
    const t = o.tokens;
    for (let n = t.length - 1; n >= 0; n -= 1) {
      const i = t[n];
      if (i.type !== "inline") continue;
      const a = i.content.split(`
`).map((m) => m.trim());
      if (!a.length || a.some((m) => !r.test(m))) continue;
      const s = [];
      for (const m of a) {
        const d = r.exec(m), p = Mt(d[1], d[2].trim());
        if (!p) {
          s.length = 0;
          break;
        }
        s.push(p);
      }
      if (!s.length) continue;
      const c = t[n - 1], l = t[n + 1];
      !c || !l || c.type !== "paragraph_open" || l.type !== "paragraph_close" || (i.type = "html_block", i.block = !0, i.map = c.map, i.content = s.join(`
`), t.splice(n - 1, 1), t.splice(n, 1));
    }
  });
}
function Ct(e) {
  const r = (o) => o.replace(/[&<>"]/g, (t) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[t] ?? t);
  e.block.ruler.before(
    "fence",
    "momark_timeline",
    (o, t, n, i) => {
      const a = (u) => o.src.slice(o.bMarks[u] + o.tShift[u], o.eMarks[u]), s = /^:::\s*timeline\b[ \t]*(.*)$/.exec(a(t));
      if (!s) return !1;
      if (i) return !0;
      let c = t + 1, l = !1;
      for (; c < n; c += 1)
        if (/^:::\s*$/.test(a(c))) {
          l = !0;
          break;
        }
      if (!l) return !1;
      const m = [];
      let d = null;
      for (let u = t + 1; u < c; u += 1) {
        const w = a(u), y = /^::[ \t]+(.*)$/.exec(w);
        if (y) {
          const S = y[1].trim(), b = /^\[([^\]]*)\]\s*(.*)$/.exec(S), $ = bt(b ? b[1] : ""), A = b ? b[2].trim() : S, L = /^(\d{4}[-/.]\d{1,2}(?:[-/.]\d{1,2})?)\s*(.*)$/.exec(A);
          d = {
            status: $,
            time: L ? L[1] : "",
            title: L ? L[2].trim() : A,
            desc: []
          }, m.push(d);
        } else d && d.desc.push(w);
      }
      const p = s[1].trim(), g = m.map((u) => {
        const w = u.desc.join(`
`).trim();
        return `<div class="momark-timeline__item momark-timeline__item--${u.status}"><span class="momark-timeline__node"></span><div class="momark-timeline__content">` + (u.time ? `<div class="momark-timeline__time">${r(u.time)}</div>` : "") + (u.title ? `<div class="momark-timeline__title">${r(u.title)}</div>` : "") + (w ? `<div class="momark-timeline__desc">${e.render(w)}</div>` : "") + "</div></div>";
      }).join(`
`), k = o.push("html_block", "", 0);
      return k.block = !0, k.map = [t, c + 1], k.content = '<div class="momark-timeline">' + (p ? `<div class="momark-timeline__header">${r(p)}</div>` : "") + `<div class="momark-timeline__body">
${g}
</div></div>
`, o.line = c + 1, !0;
    },
    { alt: ["paragraph", "reference", "blockquote", "list"] }
  );
}
function Tt(e) {
  e.use(Z, "code-group", {
    render(r, o) {
      return r[o].nesting === 1 ? `<div class="momark-code-group"><div class="momark-code-group__tabs" role="tablist">${(r[o].meta?.tabs ?? []).map(
        (i, a) => `<button type="button" class="momark-code-group__tab${a === 0 ? " is-active" : ""}" data-tab="${a}">${x(i.label)}</button>`
      ).join("")}</div>
` : `</div>
`;
    }
  }), e.core.ruler.after("block", "momark_code_groups", (r) => {
    const o = r.tokens;
    for (let t = 0; t < o.length; t += 1) {
      if (o[t].type !== "container_code-group_open") continue;
      let n = 0, i = -1;
      for (let s = t; s < o.length; s += 1)
        if (o[s].type === "container_code-group_open") n += 1;
        else if (o[s].type === "container_code-group_close" && (n -= 1, n === 0)) {
          i = s;
          break;
        }
      if (i < 0) continue;
      const a = [];
      for (let s = t + 1; s < i; s += 1) {
        const c = o[s];
        if (c.type !== "fence") continue;
        const l = c.info.trim(), m = /^(\S+)?\s*\[([^\]]+)\]$/.exec(l), d = m ? m[1] ?? "" : l, p = m ? m[2] : d || "text";
        c.info = d, c.meta = { ...c.meta ?? {}, groupIndex: a.length, groupLabel: p }, a.push({ label: p, index: a.length });
      }
      o[t].meta = { ...o[t].meta ?? {}, tabs: a };
    }
  });
}
function Pt(e, r) {
  return `<div class="momark-mermaid" data-mermaid-light="${x(
    r.light
  )}" data-mermaid-dark="${x(
    r.dark
  )}"><pre class="momark-mermaid__source">${x(
    e.trim()
  )}</pre><div class="momark-mermaid__canvas"></div></div>
`;
}
function jt(e) {
  return `<div class="momark-abc"><pre class="momark-abc__source">${x(
    e.trim()
  )}</pre><div class="momark-abc__canvas"></div></div>
`;
}
function It(e) {
  return `<div class="momark-graphviz"><pre class="momark-graphviz__source">${x(
    e.trim()
  )}</pre><div class="momark-graphviz__canvas"></div></div>
`;
}
function zt(e) {
  return `<div class="momark-chart"><pre class="momark-chart__source">${x(
    e.trim()
  )}</pre><div class="momark-chart__canvas"></div></div>
`;
}
function ce(e, r = {}) {
  if (!e.drawio) return null;
  const o = r.drawioBaseUrl || e.drawioBaseUrl;
  return {
    baseUrl: o,
    editorUrl: r.drawioEditorUrl || e.drawioEditorUrl || `${o.replace(/\/+$/, "")}/index.html`,
    editable: r.drawioEditable ?? e.drawioEditable
  };
}
function qt(e, r) {
  const o = r.editable ? '<button type="button" class="momark-drawio__edit" data-drawio-edit>编辑</button>' : "";
  return `<div class="momark-drawio" data-drawio-base="${x(
    r.baseUrl
  )}" data-drawio-editor="${x(
    r.editorUrl
  )}"><pre class="momark-drawio__source">${x(
    e.trim()
  )}</pre><div class="momark-drawio__canvas"></div>${o}</div>
`;
}
function Ut(e, r, o = { light: "default", dark: "dark" }, t = null) {
  const n = e.renderer.rules.fence;
  e.renderer.rules.fence = (i, a, s, c, l) => {
    const m = i[a], d = m.info.trim().split(/\s+/)[0], p = d.toLowerCase();
    if (p === "mermaid") return Pt(m.content, o);
    if (p === "abc" && m.content.trim()) return jt(m.content);
    if ((p === "dot" || p === "graphviz") && m.content.trim())
      return It(m.content);
    if ((p === "chart" || p === "echarts") && m.content.trim())
      return zt(m.content);
    if (p === "drawio" && t && m.content.trim())
      return qt(m.content, t);
    const g = Se(p), u = (g && (!r || r(g)) ? g : "") || (p ? "plaintext" : d);
    d && d !== u && (m.info = m.info.replace(d, u));
    const w = m.meta ?? {};
    let y = n ? n(i, a, s, c, l) : l.renderToken(i, a, s);
    return p && !y.includes("data-language") && (y = y.replace("<pre", `<pre data-language="${x(p)}"`)), typeof w.groupIndex == "number" ? `<div class="momark-tab-panel${w.groupIndex === 0 ? " is-active" : ""}" data-panel="${w.groupIndex}">${y}</div>
` : y;
  };
}
const Nt = {
  "c++": "cpp",
  "c#": "csharp",
  "f#": "fsharp",
  "objective-c++": "objective-cpp",
  golang: "go",
  node: "javascript",
  js: "javascript",
  ts: "typescript",
  sh: "shellscript",
  shell: "shellscript",
  bash: "shellscript",
  yml: "yaml",
  py: "python",
  rb: "ruby",
  rs: "rust",
  kt: "kotlin",
  kts: "kotlin",
  cs: "csharp",
  md: "markdown",
  docker: "dockerfile",
  ps1: "powershell",
  tex: "latex",
  htm: "html"
}, le = /* @__PURE__ */ new Map(), Ot = {
  "github-light": async () => Ee,
  "github-dark": async () => Ae,
  "github-light-default": () => import("@shikijs/themes/github-light-default"),
  "github-dark-default": () => import("@shikijs/themes/github-dark-default"),
  "github-dark-dimmed": () => import("@shikijs/themes/github-dark-dimmed"),
  "github-light-high-contrast": () => import("@shikijs/themes/github-light-high-contrast"),
  "github-dark-high-contrast": () => import("@shikijs/themes/github-dark-high-contrast"),
  "one-light": () => import("@shikijs/themes/one-light"),
  "one-dark-pro": () => import("@shikijs/themes/one-dark-pro"),
  "min-light": () => import("@shikijs/themes/min-light"),
  "min-dark": () => import("@shikijs/themes/min-dark"),
  "vitesse-light": () => import("@shikijs/themes/vitesse-light"),
  "vitesse-dark": () => import("@shikijs/themes/vitesse-dark"),
  "vitesse-black": () => import("@shikijs/themes/vitesse-black"),
  nord: () => import("@shikijs/themes/nord"),
  "night-owl": () => import("@shikijs/themes/night-owl"),
  monokai: () => import("@shikijs/themes/monokai"),
  dracula: () => import("@shikijs/themes/dracula"),
  "dracula-soft": () => import("@shikijs/themes/dracula-soft"),
  "material-theme": () => import("@shikijs/themes/material-theme"),
  "material-theme-darker": () => import("@shikijs/themes/material-theme-darker"),
  "material-theme-lighter": () => import("@shikijs/themes/material-theme-lighter"),
  "material-theme-ocean": () => import("@shikijs/themes/material-theme-ocean"),
  "material-theme-palenight": () => import("@shikijs/themes/material-theme-palenight"),
  "catppuccin-latte": () => import("@shikijs/themes/catppuccin-latte"),
  "catppuccin-frappe": () => import("@shikijs/themes/catppuccin-frappe"),
  "catppuccin-macchiato": () => import("@shikijs/themes/catppuccin-macchiato"),
  "catppuccin-mocha": () => import("@shikijs/themes/catppuccin-mocha"),
  "solarized-light": () => import("@shikijs/themes/solarized-light"),
  "solarized-dark": () => import("@shikijs/themes/solarized-dark"),
  "rose-pine": () => import("@shikijs/themes/rose-pine"),
  "rose-pine-dawn": () => import("@shikijs/themes/rose-pine-dawn"),
  "rose-pine-moon": () => import("@shikijs/themes/rose-pine-moon"),
  "everforest-light": () => import("@shikijs/themes/everforest-light"),
  "everforest-dark": () => import("@shikijs/themes/everforest-dark"),
  "kanagawa-wave": () => import("@shikijs/themes/kanagawa-wave"),
  "kanagawa-dragon": () => import("@shikijs/themes/kanagawa-dragon"),
  "kanagawa-lotus": () => import("@shikijs/themes/kanagawa-lotus"),
  "tokyo-night": () => import("@shikijs/themes/tokyo-night"),
  "synthwave-84": () => import("@shikijs/themes/synthwave-84"),
  poimandres: () => import("@shikijs/themes/poimandres"),
  "ayu-dark": () => import("@shikijs/themes/ayu-dark"),
  "snazzy-light": () => import("@shikijs/themes/snazzy-light"),
  laserwave: () => import("@shikijs/themes/laserwave"),
  vesper: () => import("@shikijs/themes/vesper"),
  houston: () => import("@shikijs/themes/houston")
};
async function me(e, r) {
  const o = Ot[e];
  if (!o)
    return console.warn(`[momark] 未收录代码主题 "${e}"，已回退`), r;
  try {
    const t = await o();
    return t?.default ?? t;
  } catch (t) {
    return console.warn(`[momark] 代码主题 "${e}" 加载失败，已回退`, t), r;
  }
}
function Ht(e) {
  const r = `${e.light}|${e.dark}`, o = le.get(r);
  if (o) return o;
  const t = (async () => {
    const [n, i] = await Promise.all([
      me(e.light, Ee),
      me(e.dark, Ae)
    ]), a = await Ze(Ke), s = await Ye({
      themes: [n, i],
      langs: [],
      engine: a
    });
    return {
      highlighter: s,
      plugin: Je(s, {
        themes: { light: n.name || "github-light", dark: i.name || "github-dark" },
        defaultColor: !1,
        defaultLanguage: "plaintext"
      }),
      ready: /* @__PURE__ */ new Set([...s.getLoadedLanguages(), "plaintext"]),
      loads: /* @__PURE__ */ new Map()
    };
  })().catch((n) => (console.warn("[momark] Shiki 初始化失败，已回退为纯文本代码块", n), null));
  return le.set(r, t), t;
}
const de = /^[ \t]*(?:`{3,}|~{3,})[ \t]*([^\s`~]+)/gm;
function Rt(e) {
  const r = /* @__PURE__ */ new Set();
  de.lastIndex = 0;
  let o;
  for (; (o = de.exec(e)) !== null; ) {
    const t = o[1].toLowerCase();
    t && t !== "mermaid" && t !== "abc" && t !== "dot" && t !== "graphviz" && t !== "chart" && t !== "echarts" && r.add(t);
  }
  return Array.from(r);
}
function Se(e) {
  const r = e.trim().toLowerCase();
  return !r || r === "text" || r === "plaintext" || r === "txt" ? null : Nt[r] ?? r;
}
async function Bt(e, r) {
  for (const o of Rt(r)) {
    const t = Se(o);
    if (!t || e.ready.has(t)) continue;
    let n = e.loads.get(t);
    n || (n = (async () => {
      const i = ot[t];
      if (i)
        try {
          const a = await i(), s = a?.default ?? a;
          await e.highlighter.loadLanguage(s);
          const c = [t, s?.name, ...s?.aliases ?? []];
          for (const l of c)
            l && e.ready.add(l);
        } catch (a) {
          console.warn(`[momark] 语言 ${t} 加载失败，已回退纯文本`, a);
        }
    })(), e.loads.set(t, n)), await n;
  }
}
function Dt(e) {
  return e.replace(/!\[[^\]]*\]\([^)]*\)/g, "").replace(/\[([^\]]*)\]\([^)]*\)/g, "$1").replace(/[*_`~]/g, "").trim();
}
const Ft = /* @__PURE__ */ new Set(["yellow", "green", "blue", "pink", "purple", "orange", "gray"]);
function Wt(e) {
  e.core.ruler.before("footnote_tail", "momark_footnote_order", (r) => {
    const o = r.env?.footnotes, t = o?.list;
    if (!Array.isArray(t) || t.length < 2 || !t.every((s) => typeof s?.label == "string" && /^\d+$/.test(s.label)))
      return;
    const n = t.map((s, c) => ({ index: c, label: Number(s.label) })).sort((s, c) => s.label - c.label), i = /* @__PURE__ */ new Map();
    if (n.forEach((s, c) => i.set(s.index, c)), o.list = n.map((s) => t[s.index]), o.refs)
      for (const s of Object.keys(o.refs)) {
        const c = o.refs[s];
        i.has(c) && (o.refs[s] = i.get(c));
      }
    const a = (s) => {
      for (const c of s)
        c.type === "footnote_ref" && c.meta && i.has(c.meta.id) && (c.meta.id = i.get(c.meta.id)), c.children && a(c.children);
    };
    a(r.tokens);
  });
}
const pe = /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i, Le = /^(?:left|center|right)$/;
function Gt(e) {
  e.renderer.rules.mark_open = (r, o) => {
    let t = "yellow", n = "";
    const i = r[o + 1];
    if (i && i.type === "text") {
      const c = /^\{([^}]+)\}/.exec(i.content);
      if (c) {
        const l = c[1].trim().split(/[\s,]+/).filter(Boolean), m = [];
        let d = l.length > 0;
        for (const p of l) {
          const g = p.indexOf(":"), k = g > 0 ? p.slice(0, g) : "", u = g > 0 ? p.slice(g + 1) : p;
          if (k === "fs" && /^\d{1,3}(px)?$/.test(u))
            n += `font-size:${Number.parseInt(u, 10)}px;`;
          else if (!(k === "align" && Le.test(u))) if (k === "fg" && pe.test(u))
            n += `color:${u};`;
          else if ((k === "bg" || g < 0) && pe.test(u))
            n += `background-color:${u};`;
          else if (g < 0 && Ft.has(u))
            m.push(u);
          else {
            d = !1;
            break;
          }
        }
        d && (i.content = i.content.slice(c[0].length), t = m[0] ?? "");
      }
    }
    const a = r[o].attrGet("class");
    return `<mark class="${[
      "momark-hl",
      t ? `momark-hl-${t}` : "",
      n.includes("color:") ? "momark-hl--fg" : "",
      n.includes("font-size:") ? "momark-fs" : "",
      a ?? ""
    ].filter(Boolean).join(" ")}"${n ? ` style="${n}"` : ""}>`;
  };
}
function Vt(e) {
  e.core.ruler.before("linkify", "ink_align", (r) => {
    const o = r.tokens;
    for (let t = 0; t < o.length; t += 1) {
      const n = o[t];
      if (n.type !== "paragraph_open" && !/^h[1-6]_open$/.test(n.type)) continue;
      const i = o[t + 1];
      if (i?.type !== "inline" || !i.children?.length) continue;
      const a = i.children;
      for (let l = 0; l < a.length - 1; l += 1) {
        if (a[l].type !== "mark_open") continue;
        const m = a[l + 1];
        if (!m || m.type !== "text") continue;
        const d = /^\{([^}]*)\}/.exec(m.content);
        if (!d) continue;
        const p = d[1].trim().split(/[\s,]+/).find((g) => {
          const k = g.indexOf(":");
          return k > 0 && g.slice(0, k) === "align" && Le.test(g.slice(k + 1));
        });
        if (p) {
          n.attrSet("style", `text-align:${p.slice(6)}`);
          break;
        }
      }
      const s = a[a.length - 1];
      if (!s || s.type !== "text") continue;
      const c = /\s*\{align:(left|center|right)\}\s*$/.exec(s.content);
      c && (s.content = s.content.slice(0, c.index), n.attrSet("style", `text-align:${c[1]}`));
    }
  });
}
function Xt(e, r) {
  const o = r.extensions;
  Vt(e), o.attrs && e.use(He), o.footnote && (e.use(De), Wt(e)), o.taskLists && (e.use(Xe, { enabled: !0, label: !0 }), e.core.ruler.before("github-task-lists", "momark_task_list_pad", (n) => {
    for (const i of n.tokens) {
      if (i.type !== "inline" || !/^\[[ xX]\]$/.test(i.content)) continue;
      i.content += " ";
      const a = i.children?.[0];
      a?.type === "text" && (a.content += " ");
    }
  })), o.deflist && e.use(Re), o.mark && (e.use(We), Gt(e)), o.sup && e.use(Ve), o.sub && e.use(Ge), o.emoji && e.use(Be);
  for (const n of Object.keys(ne))
    e.use(Z, n, {
      render(i, a) {
        return i[a].nesting === 1 ? `<div class="callout callout-${n}"><p class="callout__title">${ne[n]}</p>
` : `</div>
`;
      }
    });
  for (const n of ["left", "center", "right"])
    e.use(Z, n, {
      render(i, a) {
        return i[a].nesting === 1 ? `<div class="momark-align momark-align--${n}">
` : `</div>
`;
      }
    });
  gt(e), wt(e), $t(e), Tt(e), kt(e), Ct(e), r.math && e.use(lt), e.use(re, {
    slugify: mt,
    level: [1, 2, 3, 4],
    permalink: re.permalink.linkInsideHeader({
      symbol: "#",
      placement: "after",
      ariaHidden: !0
    })
  }), r.externalLinks && e.use(Fe, {
    matcher: (n) => /^https?:\/\//i.test(n),
    attrs: { target: "_blank", rel: "noopener noreferrer" }
  });
  const t = e.renderer.rules.image;
  e.renderer.rules.image = (n, i, a, s, c) => (n[i].attrSet("loading", "lazy"), n[i].attrSet("decoding", "async"), t ? t(n, i, a, s, c) : c.renderToken(n, i, a)), e.renderer.rules.heading_open = (n, i, a, s, c) => {
    const l = n[i], m = s?.toc;
    if (m && /^h[1-3]$/.test(l.tag)) {
      const d = n[i + 1];
      m.push({
        level: Number(l.tag.slice(1)),
        text: Dt(d?.content ?? ""),
        id: l.attrGet("id") ?? ""
      });
    }
    return c.renderToken(n, i, a);
  }, e.core.ruler.after("inline", "ink_toc", (n) => {
    for (let i = 0; i < n.tokens.length; i++) {
      if (n.tokens[i].type !== "paragraph_open") continue;
      const a = n.tokens[i + 1];
      if (a?.type !== "inline" || a.content.trim().toUpperCase() !== "[TOC]") continue;
      const s = new n.Token("html_block", "", 0);
      s.content = Q, n.tokens.splice(i, 3, s);
    }
  });
}
const Q = '<div class="momark-toc-slot"></div>';
function Jt(e) {
  if (!e.length) return "";
  const r = Math.min(...e.map((t) => t.level));
  return `<nav class="momark-toc-inline"><div class="momark-toc-inline__title">目录</div><ul class="momark-toc-inline__list">${e.map((t) => {
    const n = Math.max(0, t.level - r), i = t.id ? `#${t.id}` : "#";
    return `<li class="momark-toc-inline__item" style="padding-left:${n * 14}px"><a href="${x(
      i
    )}">${x(t.text)}</a></li>`;
  }).join("")}</ul></nav>`;
}
function Yt(e, r = []) {
  const o = r.map((t) => t.toLowerCase());
  return Qe.sanitize(e, {
    ADD_ATTR: [
      "target",
      "rel",
      "controls",
      "download",
      "poster",
      "preload",
      "loop",
      "muted",
      "playsinline",
      "loading",
      "decoding",
      "tabindex",
      "checked",
      "disabled",
      "data-language",
      "data-line",
      "data-theme",
      "data-tab",
      "data-panel",
      "data-mermaid-light",
      "data-mermaid-dark",
      "data-drawio-base",
      "data-drawio-editor",
      "style",
      "aria-hidden",
      "aria-label",
      "xmlns",
      "display",
      "encoding",
      "mathvariant"
    ],
    ADD_TAGS: [
      "audio",
      "video",
      "source",
      "mark",
      "sup",
      "sub",
      "kbd",
      "details",
      "summary",
      "math",
      "semantics",
      "annotation",
      "annotation-xml",
      "mrow",
      "mi",
      "mo",
      "mn",
      "ms",
      "mtext",
      "mspace",
      "msup",
      "msub",
      "msubsup",
      "mfrac",
      "msqrt",
      "mroot",
      "mover",
      "munder",
      "munderover",
      "mtable",
      "mtr",
      "mtd",
      "mstyle",
      "mpadded",
      "mphantom",
      "menclose",
      "mmultiscripts",
      "mprescripts",
      "none",
      ...o
    ],
    FORBID_TAGS: ["script", "style", "iframe", "object", "embed", "form"].filter(
      (t) => !o.includes(t)
    ),
    FORBID_ATTR: ["onerror", "onload", "onclick", "onmouseover"],
    // data-momark-* 等数据属性（DOMPurify 默认放行，这里显式声明防止默认值变化）
    ALLOW_DATA_ATTR: !0
  });
}
function Zt(e) {
  e.core.ruler.push("momark_source_lines", (r) => {
    for (const o of r.tokens) {
      if (!o.map || !(o.nesting === 1 || o.type === "fence" || o.type === "code_block" || o.type === "hr")) continue;
      const n = Number(r.env?.lineOffset ?? 0);
      o.attrSet("data-line", String(o.map[0] + 1 + n));
    }
  });
}
function ue(e, r, o, t, n, i = null) {
  const a = Oe({
    html: e.allowHtml || e.htmlWhiteList.length > 0,
    linkify: !0,
    breaks: e.breaks,
    typographer: !1
  });
  return Xt(a, e), Zt(a), r && o && a.use(o), Ut(a, t, n ?? e.mermaidTheme, i), a;
}
async function Kt(e = {}) {
  const r = pt(e);
  let o = 0;
  const t = /* @__PURE__ */ new Map(), n = /* @__PURE__ */ new Map(), i = (s) => {
    const c = { ...r.codeTheme, ...s.codeTheme ?? {} }, l = { ...r.mermaidTheme, ...s.mermaidTheme ?? {} }, m = ce(r, s), d = `${c.light}|${c.dark}|${l.light}|${l.dark}|${m?.editable ? "1" : "0"}`, p = t.get(d);
    if (p) return p;
    const g = (async () => {
      const k = r.highlight ? await Ht(c) : null, u = k ? (y) => k.ready.has(y) : void 0;
      return { md: ue(
        r,
        r.highlight,
        k?.plugin ?? null,
        u,
        l,
        m
      ), shiki: k };
    })();
    return t.set(d, g), g;
  };
  return { options: r, render: async (s, c = {}) => {
    const l = rt(s ?? ""), m = ft(l.content, r.customRules), d = {
      toc: [],
      docId: `i${(o = (o + 1) % 1296).toString(36)}`,
      lineOffset: l.lineOffset
    };
    let p = "";
    try {
      const u = await i(c);
      u.shiki && await Bt(u.shiki, m), p = await Promise.resolve(u.md.render(m, d));
    } catch (u) {
      console.warn("[momark] 渲染失败，已回退为无高亮输出", u);
      const w = { ...r.mermaidTheme, ...c.mermaidTheme ?? {} }, y = ce(r, c), S = `${w.light}|${w.dark}|${y?.editable ? "1" : "0"}`;
      let b = n.get(S);
      b || (b = ue(r, !1, null, void 0, w, y), n.set(S, b)), d.toc = [], p = await Promise.resolve(b.render(m, d));
    }
    p.includes(Q) && (p = p.split(Q).join(Jt(d.toc))), (c.sanitize ?? r.sanitize) && (p = Yt(p, c.htmlWhiteList ?? r.htmlWhiteList));
    const k = typeof l.meta.title == "string" && l.meta.title.trim() ? l.meta.title.trim() : d.toc[0]?.text || "未命名文稿";
    return {
      html: p,
      toc: d.toc,
      meta: l.meta,
      frontmatter: l.frontmatter,
      stats: dt(l.content),
      title: k
    };
  } };
}
let D = null;
function Qt(e = {}) {
  return D || (D = Kt(e)), D;
}
async function Yr(e, r = {}) {
  return (await Qt()).render(e, r);
}
function er(e) {
  e.querySelectorAll(".momark-code-group").forEach((r) => {
    if (r.dataset.enhanced === "true") return;
    const o = Array.from(r.querySelectorAll(".momark-code-group__tab")), t = Array.from(r.querySelectorAll(".momark-tab-panel"));
    if (!o.length || !t.length) return;
    r.dataset.enhanced = "true", r.classList.add("is-enhanced");
    const n = (i) => {
      o.forEach((a, s) => a.classList.toggle("is-active", s === i)), t.forEach((a, s) => a.classList.toggle("is-active", s === i));
    };
    o.forEach((i, a) => {
      i.addEventListener("click", () => n(a));
    });
  });
}
let C = null;
function fe() {
  C && (C.classList.remove("is-open"), document.documentElement.style.removeProperty("overflow"));
}
function tr(e, r) {
  if (typeof document > "u") return;
  if (!C || !document.body.contains(C)) {
    const t = document.createElement("div");
    t.className = "momark-lightbox", t.setAttribute("role", "dialog"), t.setAttribute("aria-modal", "true");
    const n = document.createElement("img");
    n.className = "momark-lightbox__image", t.appendChild(n), t.addEventListener("click", fe), document.body.appendChild(t), C = t, document.addEventListener("keydown", (i) => {
      i.key === "Escape" && fe();
    });
  }
  const o = C.querySelector(".momark-lightbox__image");
  o && (o.src = e, o.alt = r, C.classList.add("is-open"), document.documentElement.style.overflow = "hidden");
}
function rr(e, r) {
  e.querySelectorAll("img").forEach((o) => {
    r.drawioEditable && o.dataset.type === "drawio" || (o.hasAttribute("loading") || o.setAttribute("loading", "lazy"), o.dataset.momarkZoom !== "true" && (o.closest(".momark-lightbox") || (o.dataset.momarkZoom = "true", o.addEventListener("click", () => tr(o.currentSrc || o.src, o.alt)))));
  });
}
let F = null;
function or() {
  return F || (F = new Function("url", "return import(url)")("https://cdn.jsdelivr.net/npm/mermaid@11/dist/mermaid.esm.min.mjs").then((r) => {
    const o = r.default ?? r;
    return o.initialize({
      startOnLoad: !1,
      securityLevel: "strict",
      theme: document.documentElement.dataset.theme === "dark" ? "dark" : "default"
    }), o;
  }).catch((r) => (console.warn("[momark] Mermaid 加载失败，保留源码展示", r), null))), F;
}
const W = /* @__PURE__ */ new WeakMap();
function N(e, r, o = (t) => {
  Me(t);
}) {
  if (typeof ResizeObserver > "u" || W.has(e)) return;
  const t = new ResizeObserver(() => {
    e.clientWidth < 40 || (t.disconnect(), W.delete(e), o(r));
  });
  t.observe(e), W.set(e, t);
}
function nr(e) {
  const t = (e.closest("[data-theme]")?.dataset.theme ?? document.documentElement.dataset.theme) === "dark";
  return (t ? e.dataset.mermaidDark : e.dataset.mermaidLight)?.trim() || (t ? "dark" : "default");
}
async function Me(e) {
  const r = Array.from(e.querySelectorAll(".momark-mermaid:not(.is-rendered)"));
  if (!r.length) return;
  const o = await or();
  if (!o) return;
  let t = 0;
  for (const n of r) {
    if (n.clientWidth < 40) {
      N(n, e);
      continue;
    }
    const i = n.querySelector(".momark-mermaid__canvas"), a = n.querySelector(".momark-mermaid__source")?.textContent ?? "";
    if (!(!i || !a.trim()))
      try {
        const s = `momark-mermaid-${Date.now().toString(36)}-${t++}`;
        o.initialize({
          startOnLoad: !1,
          securityLevel: "strict",
          theme: nr(n)
        });
        const c = await o.render(s, a);
        if (c.svg.includes("translate(undefined, NaN)"))
          throw new Error("Mermaid 返回了无效坐标");
        i.innerHTML = c.svg, n.classList.add("is-rendered");
      } catch (s) {
        console.warn("[momark] Mermaid 渲染失败", s), n.classList.add("is-failed");
      }
  }
}
let G = null;
const $e = "https://cdn.jsdelivr.net/npm/abcjs@6/dist/abcjs-basic-min.js", Ce = "https://cdn.jsdelivr.net/npm/@viz-js/viz@3/lib/viz-standalone.mjs", O = "https://cdn.jsdelivr.net/npm/echarts@5/dist/echarts.min.js", Te = "https://cdn.jsdelivr.net/npm/jszip@3.10.1/dist/jszip.min.js", Pe = "https://cdn.jsdelivr.net/npm/docx-preview@0.3.2/dist/docx-preview.min.js", je = "https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js", Ie = "https://cdn.jsdelivr.net/npm/pptx-preview@1.0.7/dist/pptx-preview.umd.js";
function ir(e = $e) {
  if (typeof window > "u" || typeof document > "u")
    return Promise.resolve(null);
  const r = window;
  return r.ABCJS ? Promise.resolve(r.ABCJS) : (G || (G = new Promise((o) => {
    const t = document.createElement("script");
    t.src = e, t.async = !0, t.onload = () => o(r.ABCJS ?? null), t.onerror = () => o(null), document.head.appendChild(t);
  }).then((o) => (o || console.warn("[momark] abcjs 加载失败，保留 ABC 源码展示"), o))), G);
}
async function ze(e, r) {
  const o = Array.from(e.querySelectorAll(".momark-abc:not(.is-rendered)"));
  if (!o.length) return;
  const t = await ir(r);
  if (t)
    for (const n of o) {
      if (n.clientWidth < 40) {
        N(n, e, (s) => {
          ze(s, r);
        });
        continue;
      }
      const i = n.querySelector(".momark-abc__canvas"), a = n.querySelector(".momark-abc__source")?.textContent ?? "";
      if (!(!i || !a.trim()))
        try {
          i.innerHTML = "", t.renderAbc(i, a.trim(), {
            responsive: "resize",
            add_classes: !0,
            staffwidth: Math.max(300, Math.min(760, n.clientWidth - 48))
          }), n.classList.add("is-rendered");
        } catch (s) {
          console.warn("[momark] ABC 渲染失败", s), n.classList.add("is-failed");
        }
    }
}
let V = null;
function ar(e = Ce) {
  if (typeof window > "u") return Promise.resolve(null);
  if (!V) {
    const r = new Function("url", "return import(url)"), o = typeof document < "u" ? new URL(e, document.baseURI).href : e;
    V = r(o).then((t) => t.instance ? t.instance() : null).catch((t) => (console.warn("[momark] Graphviz 加载失败，保留 DOT 源码展示", t), null));
  }
  return V;
}
async function qe(e, r) {
  const o = Array.from(
    e.querySelectorAll(".momark-graphviz:not(.is-rendered)")
  );
  if (!o.length) return;
  const t = await ar(r);
  if (t)
    for (const n of o) {
      if (n.clientWidth < 40) {
        N(n, e, (s) => {
          qe(s, r);
        });
        continue;
      }
      const i = n.querySelector(".momark-graphviz__canvas"), a = n.querySelector(".momark-graphviz__source")?.textContent ?? "";
      if (!(!i || !a.trim()))
        try {
          const s = t.renderSVGElement(a.trim());
          i.replaceChildren(s), n.classList.add("is-rendered");
        } catch (s) {
          console.warn("[momark] Graphviz 渲染失败", s), n.classList.add("is-failed");
        }
    }
}
let X = null;
function sr(e = O) {
  if (typeof window > "u" || typeof document > "u")
    return Promise.resolve(null);
  const r = window;
  return r.echarts ? Promise.resolve(r.echarts) : (X || (X = new Promise((o) => {
    const t = document.createElement("script");
    t.src = e, t.async = !0, t.onload = () => o(r.echarts ?? null), t.onerror = () => o(null), document.head.appendChild(t);
  }).then((o) => (o || console.warn("[momark] ECharts 加载失败，保留图表配置展示"), o))), X);
}
function cr() {
  if (!(typeof document > "u"))
    return document.documentElement.dataset.theme === "dark" ? "dark" : void 0;
}
function lr(e, r) {
  return r === O ? `https://cdn.jsdelivr.net/npm/echarts@4.9.0/map/json/${e}.json` : `${r.replace(/[^/]*$/, "")}map/${e}.json`;
}
const J = /* @__PURE__ */ new Map();
function mr(e, r, o) {
  if (e.getMap(r)) return Promise.resolve();
  const t = lr(r, o), n = J.get(t);
  if (n) return n;
  const i = fetch(t).then((a) => {
    if (!a.ok) throw new Error(`HTTP ${a.status}`);
    return a.json();
  }).then((a) => {
    e.registerMap(r, a);
  }).catch((a) => {
    throw J.delete(t), a;
  });
  return J.set(t, i), i;
}
function dr(e) {
  const r = /* @__PURE__ */ new Set(), o = Array.isArray(e.series) ? e.series : e.series ? [e.series] : [];
  for (const n of o)
    n?.type === "map" && r.add(typeof n.map == "string" && n.map ? n.map : "china");
  const t = Array.isArray(e.geo) ? e.geo : e.geo ? [e.geo] : [];
  for (const n of t)
    typeof n?.map == "string" && n.map && r.add(n.map);
  return Array.from(r);
}
function pr(e) {
  const r = e.trim();
  if (!r) throw new Error("空的图表配置");
  try {
    return JSON.parse(r);
  } catch {
    const o = r.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "").replace(/,\s*([}\]])/g, "$1");
    return JSON.parse(o);
  }
}
const ur = /* @__PURE__ */ new Set([
  "line",
  "bar",
  "scatter",
  "effectScatter",
  "heatmap",
  "candlestick",
  "boxplot",
  "pictorialBar",
  "custom"
]);
function fr(e) {
  if (e.grid !== void 0 || e.title !== void 0 || e.legend !== void 0 || e.dataZoom !== void 0 || e.visualMap !== void 0)
    return;
  const r = e.series;
  (Array.isArray(r) ? r : r ? [r] : []).some((t) => t && ur.has(String(t.type))) && (e.grid = { top: 20, bottom: 8, left: 8, right: 16, containLabel: !0 });
}
async function Ue(e, r) {
  const o = Array.from(e.querySelectorAll(".momark-chart:not(.is-rendered)"));
  if (!o.length) return;
  const t = await sr(r);
  if (t)
    for (const n of o) {
      if (n.clientWidth < 40) {
        N(n, e, (s) => {
          Ue(s, r);
        });
        continue;
      }
      const i = n.querySelector(".momark-chart__canvas"), a = n.querySelector(".momark-chart__source")?.textContent ?? "";
      if (!(!i || !a.trim()))
        try {
          const s = pr(a);
          fr(s);
          for (const l of dr(s))
            await mr(t, l, r || O);
          const c = t.getInstanceByDom(i) ?? t.init(i, cr(), { renderer: "canvas" });
          c.setOption(s, !0), c.resize(), n.classList.add("is-rendered"), typeof ResizeObserver == "function" && i.dataset.momarkChartObserved !== "true" && (i.dataset.momarkChartObserved = "true", new ResizeObserver(() => c.resize()).observe(i));
        } catch (s) {
          console.warn("[momark] 图表渲染失败", s), n.classList.add("is-failed");
        }
    }
}
const he = /* @__PURE__ */ new Map();
function ee(e) {
  return e.replace(/\/+$/, "") || "/drawio";
}
function hr(e) {
  if (typeof window > "u" || typeof document > "u")
    return Promise.resolve(null);
  const r = ee(e), o = he.get(r);
  if (o) return o;
  const t = new Promise((n) => {
    const i = window;
    if (i.STYLE_PATH = i.STYLE_PATH || `${r}/styles`, i.SHAPES_PATH = i.SHAPES_PATH || `${r}/shapes`, i.STENCIL_PATH = i.STENCIL_PATH || `${r}/stencils`, i.PROXY_URL = i.PROXY_URL || `${r}/proxy`, i.GraphViewer) {
      n(i.GraphViewer);
      return;
    }
    const a = document.createElement("script");
    a.src = `${r}/js/viewer-static.min.js`, a.async = !0, a.onload = () => n(i.GraphViewer ?? null), a.onerror = () => {
      console.warn(`[momark] draw.io viewer 加载失败：${a.src}`), n(null);
    }, document.head.appendChild(a);
  });
  return he.set(r, t), t;
}
let z = null;
const ge = 960, ke = 4e4;
function gr(e) {
  return new Promise((r) => {
    if (typeof Image > "u") {
      r(0);
      return;
    }
    const o = new Image();
    o.onload = () => r(o.naturalWidth || 0), o.onerror = () => r(0), o.src = e;
  });
}
function Ne(e) {
  if (typeof document > "u" || typeof window > "u")
    return Promise.resolve(null);
  z?.();
  const r = e.baseUrl || "/drawio", o = e.editorUrl || `${ee(r)}/index.html`, t = e.xml.trim(), n = e.image === !0;
  return new Promise((i) => {
    const a = document.createElement("div");
    a.className = "momark-drawio-modal";
    const s = document.createElement("iframe");
    s.className = "momark-drawio-modal__frame", s.title = "draw.io 编辑器";
    const c = o.includes("?") ? "&" : "?";
    s.src = `${o}${c}offline=1&lang=zh&embed=1&proto=json&spin=1&saveAndExit=0&noSaveBtn=0&noExitBtn=1&libraries=1`;
    const l = document.createElement("button");
    l.type = "button", l.className = "momark-drawio-modal__close", l.textContent = "关闭", a.append(s, l), document.body.appendChild(a), document.documentElement.style.overflow = "hidden";
    let m = t, d = !1, p = 1, g = 0, k;
    const u = (f) => {
      s.contentWindow?.postMessage(
        typeof f == "string" ? f : JSON.stringify(f),
        "*"
      );
    }, w = (f) => {
      typeof f == "string" && f.trim() && (m = f.trim()), n ? u({ action: "export", format: "xml" }) : typeof f == "string" && f.trim() ? b({ xml: f.trim() }) : u({ action: "export", format: "xml", xml: m });
    }, y = () => {
      let f = null;
      try {
        f = s.contentDocument;
      } catch {
        f = null;
      }
      const v = f?.querySelector(".geTabContainer.geTabItem");
      if (!f || !v || v.querySelector(".momark-drawio-save")) return;
      const h = f.createElement("style");
      h.textContent = '.momark-drawio-save{display:flex;align-items:center;align-self:center;flex-shrink:0;height:24px;margin:0 -15px 0 4px;padding:0 12px;border:0;border-radius:4px;background:#f08705;color:#fff;font:12px/1 "PingFang SC","Microsoft YaHei",sans-serif;cursor:pointer}.momark-drawio-save:hover{background:#df7c02}', f.head.appendChild(h);
      const _ = f.createElement("button");
      _.type = "button", _.className = "momark-drawio-save", _.textContent = "保存", _.title = "保存并关闭", _.addEventListener("click", () => w());
      const E = v.querySelector('a[href*="github.com"]');
      E ? E.after(_) : v.appendChild(_);
    }, S = () => {
      window.removeEventListener("message", L), window.removeEventListener("keydown", T), window.clearInterval(k), a.remove(), document.documentElement.style.overflow = "", z === S && (z = null);
    }, b = (f) => {
      d || (d = !0, S(), i(f));
    };
    function $(f) {
      m = f.trim() || m, u({ action: "export", format: "png", xml: m });
    }
    async function A(f) {
      g += 1;
      const v = await gr(f), h = v > ge, _ = f.length > ke;
      if (!h && !_ || g >= 3 || v <= 0) {
        b({ xml: m, image: f });
        return;
      }
      let E = p;
      if (h && (E = Math.min(E, p * (ge / v))), _ && (E = Math.min(
        E,
        p * Math.sqrt(ke / f.length) * 0.92
      )), E >= p - 0.01) {
        b({ xml: m, image: f });
        return;
      }
      p = E, u({ action: "export", format: "png", xml: m, scale: p });
    }
    function L(f) {
      if (f.source !== s.contentWindow) return;
      let v = f.data;
      if (typeof v == "string")
        try {
          v = JSON.parse(v);
        } catch {
          return;
        }
      if (!(!v || typeof v.event != "string")) {
        if (v.event === "init") {
          u({ action: "load", xml: t, autosave: 1 });
          return;
        }
        if (v.event === "save") {
          w(typeof v.xml == "string" ? v.xml : void 0);
          return;
        }
        if (v.event === "export") {
          const h = typeof v.data == "string" ? v.data : v.xml;
          if (n) {
            if (v.format === "png" && typeof h == "string" && h) {
              const _ = h.startsWith("data:") ? h : `data:image/png;base64,${h}`;
              A(_);
              return;
            }
            typeof h == "string" && h.trim() && (m = h.trim(), $(m));
            return;
          }
          typeof h == "string" && h.trim() && b({ xml: h.trim() });
          return;
        }
        v.event === "exit" && b(null);
      }
    }
    function T(f) {
      f.key === "Escape" && b(null);
    }
    s.addEventListener("load", y), k = window.setInterval(y, 500), window.addEventListener("message", L), window.addEventListener("keydown", T), l.addEventListener("click", () => b(null)), z = () => b(null);
  });
}
function kr(e) {
  if (!e) return "";
  try {
    return decodeURIComponent(e);
  } catch {
    return e;
  }
}
function vr(e, r) {
  r.drawioEditable && e.querySelectorAll('img[data-type="drawio"]').forEach((o) => {
    o.classList.add("momark-drawio-image--editable"), o.dataset.drawioImageBound !== "true" && (o.dataset.drawioImageBound = "true", o.title = "点击编辑 draw.io 图表", o.addEventListener(
      "click",
      (t) => {
        t.preventDefault(), t.stopImmediatePropagation();
        const n = kr(o.dataset.xml || "");
        n.trim() && Ne({ xml: n, image: !0, baseUrl: r.drawioBaseUrl }).then((i) => {
          if (!i) return;
          i.image && (o.src = i.image), o.dataset.xml = encodeURIComponent(i.xml);
          const a = o.closest(".momark-prose") ?? document, s = Array.from(a.querySelectorAll('img[data-type="drawio"]'));
          o.dispatchEvent(
            new CustomEvent("momark:drawio-save", {
              bubbles: !0,
              composed: !0,
              detail: {
                kind: "image",
                xml: i.xml,
                image: i.image ?? "",
                index: s.indexOf(o)
              }
            })
          );
        });
      },
      !0
    ));
  });
}
function br(e, r) {
  const o = e.querySelector(".momark-drawio__source");
  o && (o.textContent = r);
  const t = e.querySelector(".momark-drawio__canvas");
  t && (t.removeAttribute("data-mxgraph"), t.innerHTML = ""), e.removeAttribute("data-drawio-ready"), e.classList.remove("is-failed"), te(e.parentElement ?? document);
  const n = e.closest(".momark-prose") ?? document, i = Array.from(n.querySelectorAll(".momark-drawio"));
  e.dispatchEvent(
    new CustomEvent("momark:drawio-save", {
      bubbles: !0,
      composed: !0,
      detail: { kind: "block", xml: r, index: i.indexOf(e) }
    })
  );
}
const Y = /* @__PURE__ */ new WeakMap();
async function te(e) {
  const r = Array.from(e.querySelectorAll(".momark-drawio:not([data-drawio-ready])"));
  if (r.length)
    for (const o of r) {
      if (o.clientWidth < 40) {
        if (typeof ResizeObserver > "u" || Y.has(o)) continue;
        const m = new ResizeObserver(() => {
          o.clientWidth < 40 || (m.disconnect(), Y.delete(o), te(e));
        });
        m.observe(o), Y.set(o, m);
        continue;
      }
      const t = o.dataset.drawioBase || "/drawio", n = o.dataset.drawioEditor || `${ee(t)}/index.html`, i = o.querySelector(".momark-drawio__canvas"), s = o.querySelector(".momark-drawio__source")?.textContent?.trim() ?? "";
      if (!i || !s) continue;
      const c = await hr(t);
      if (!c) {
        o.classList.add("is-failed");
        continue;
      }
      i.innerHTML = "", i.classList.add("mxgraph"), i.setAttribute(
        "data-mxgraph",
        JSON.stringify({
          xml: s,
          nav: !0,
          resize: !0,
          toolbar: "zoom layers lightbox",
          "toolbar-nohide": !0
        })
      );
      try {
        typeof c.createViewerForElement == "function" ? c.createViewerForElement(i) : c.processElements?.(o), o.dataset.drawioReady = "true", o.classList.remove("is-failed");
      } catch (m) {
        console.warn("[momark] draw.io 渲染失败", m), o.classList.add("is-failed");
        continue;
      }
      const l = o.querySelector("[data-drawio-edit]");
      l && l.dataset.drawioBound !== "true" && (l.dataset.drawioBound = "true", l.addEventListener("click", () => {
        const m = o.querySelector(".momark-drawio__source")?.textContent?.trim() ?? "";
        Ne({ xml: m, baseUrl: t, editorUrl: n }).then((d) => {
          d && br(o, d.xml);
        });
      }));
    }
}
const ve = /* @__PURE__ */ new WeakSet();
function wr(e) {
  const r = e;
  !r || typeof r.addEventListener != "function" || ve.has(r) || (ve.add(r), r.addEventListener("click", (o) => {
    const t = o.target?.closest?.('a[href^="#fn"]');
    if (!t) return;
    const n = t.getAttribute("href");
    if (!n || n.length < 2) return;
    const i = document.getElementById(decodeURIComponent(n.slice(1)));
    if (!i) return;
    o.preventDefault();
    const a = typeof matchMedia == "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
    i.scrollIntoView({ behavior: a ? "auto" : "smooth", block: "center" });
    try {
      history.replaceState(null, "", n);
    } catch {
    }
  }));
}
const be = /* @__PURE__ */ new Map();
function yr(e) {
  if (typeof window > "u" || typeof document > "u")
    return Promise.resolve(!1);
  let r = be.get(e);
  return r || (r = new Promise((o) => {
    const t = document.createElement("script");
    t.src = e, t.async = !0, t.onload = () => o(!0), t.onerror = () => o(!1), document.head.appendChild(t);
  }), be.set(e, r)), r;
}
async function q(e, r) {
  const o = window;
  return o[e] ? o[e] : !await yr(r) || !o[e] ? (console.warn(`[momark] 预览库加载失败：${e}（${r}）`), null) : o[e];
}
function _r(e, r = "预览加载失败：文件不存在或格式不支持") {
  e.innerHTML = "";
  const o = document.createElement("div");
  o.className = "momark-file__preview-error", o.textContent = r, e.appendChild(o);
}
let we = !1;
function xr() {
  if (we || typeof SVGElement > "u") return;
  we = !0;
  const e = SVGElement.prototype, r = e.setAttribute, o = e.setAttributeNS, t = (n) => typeof n == "string" && (n.includes("NaN") || n.includes("Infinity"));
  e.setAttribute = function(n, i) {
    if (!t(i))
      return r.call(this, n, i);
  }, e.setAttributeNS = function(n, i, a) {
    if (!t(a))
      return o.call(this, n, i, a);
  };
}
async function Er(e, r, o) {
  const t = e.dataset.momarkKind ?? "file", n = e.dataset.momarkSrc ?? "", i = e.querySelector(".momark-file__name")?.textContent ?? "";
  try {
    if (r.replaceChildren(), t === "pdf") {
      const c = document.createElement("embed");
      c.src = n, c.type = "application/pdf", r.appendChild(c);
      return;
    }
    if (t === "image") {
      const c = document.createElement("img");
      c.src = n, c.loading = "lazy", c.alt = i, r.appendChild(c);
      return;
    }
    if (t === "audio") {
      const c = document.createElement("audio");
      c.controls = !0, c.controlsList = "nodownload", c.src = n, r.appendChild(c);
      return;
    }
    if (t === "video") {
      const c = document.createElement("video");
      c.controls = !0, c.controlsList = "nodownload", c.src = n, r.appendChild(c);
      return;
    }
    const a = await fetch(n);
    if (!a.ok) throw new Error(`HTTP ${a.status}`);
    const s = await a.arrayBuffer();
    if (t === "word") {
      if (!await q("JSZip", o.jszipUrl || Te)) throw new Error("JSZip 加载失败");
      const l = await q("docx", o.docxPreviewUrl || Pe);
      if (!l) throw new Error("docx-preview 加载失败");
      await l.renderAsync(s, r);
      return;
    }
    if (t === "excel") {
      const c = await q("XLSX", o.xlsxUrl || je);
      if (!c) throw new Error("xlsx 加载失败");
      const l = c.read(s, { type: "array" }), m = l.SheetNames?.[0];
      if (!m) throw new Error("工作簿为空");
      const d = document.createElement("div");
      d.className = "momark-file__sheet", d.innerHTML = c.utils.sheet_to_html(l.Sheets[m]), r.appendChild(d);
      return;
    }
    if (t === "ppt") {
      const c = await q(
        "pptxPreview",
        o.pptxPreviewUrl || Ie
      );
      if (!c) throw new Error("pptx-preview 加载失败");
      const l = typeof window < "u" ? Math.max(0, window.innerWidth - document.documentElement.clientWidth) : 0, m = Math.max(320, Math.round((r.clientWidth || 800) - l)), d = Math.max(240, Math.round(r.clientHeight || m * 0.5625));
      xr(), c.init(r, { width: m, height: d, mode: "inline" }).preview(s);
      return;
    }
    throw new Error(`该类型不支持本地预览：${t}`);
  } catch (a) {
    console.warn("[momark] 文件预览失败", a);
    const s = a instanceof TypeError;
    _r(
      r,
      s ? "预览加载失败：无法读取文件，跨域受限或文件不存在" : "预览加载失败：文件不存在或格式不支持"
    );
  }
}
let M = null;
function ye() {
  M && (M.root.classList.remove("is-open"), window.setTimeout(() => {
    M && !M.root.classList.contains("is-open") && M.body.replaceChildren();
  }, 200));
}
function Ar() {
  if (M) return M;
  const e = document.createElement("div");
  return e.className = "momark-preview-modal", e.innerHTML = `<div class="momark-preview-modal__mask" data-momark-preview-close></div><div class="momark-preview-modal__dialog" role="dialog" aria-modal="true"><div class="momark-preview-modal__bar"><span class="momark-preview-modal__title"></span><a class="momark-preview-modal__download" download title="下载" aria-label="下载">${U(P.download)}</a><button type="button" class="momark-preview-modal__close" data-momark-preview-close title="关闭" aria-label="关闭">${U(P.x)}</button></div><div class="momark-preview-modal__body"></div></div>`, document.body.appendChild(e), e.querySelectorAll("[data-momark-preview-close]").forEach((r) => {
    r.addEventListener("click", ye);
  }), document.addEventListener("keydown", (r) => {
    r.key === "Escape" && M?.root.classList.contains("is-open") && ye();
  }), M = {
    root: e,
    title: e.querySelector(".momark-preview-modal__title"),
    download: e.querySelector(".momark-preview-modal__download"),
    body: e.querySelector(".momark-preview-modal__body")
  }, M;
}
function Sr(e, r) {
  const o = e.querySelector(".momark-file__name")?.textContent ?? "", t = e.dataset.momarkSrc ?? "", n = e.dataset.momarkKind ?? "file", i = Ar();
  i.title.textContent = o || "文件预览", i.download.href = t, i.download.download = o, i.root.classList.toggle("momark-preview-modal--fill", n === "pdf" || n === "ppt"), i.body.innerHTML = '<div class="momark-file__preview-loading">预览加载中…</div>', i.root.classList.add("is-open"), Er(e, i.body, r);
}
const _e = /* @__PURE__ */ new Map();
function xe(e) {
  if (!Number.isFinite(e) || e <= 0) return "";
  const r = ["B", "KB", "MB", "GB", "TB"];
  let o = e, t = 0;
  for (; o >= 1024 && t < r.length - 1; )
    o /= 1024, t += 1;
  return `${t === 0 || o >= 100 ? Math.round(o) : o.toFixed(1)} ${r[t]}`;
}
function Lr(e) {
  const r = _e.get(e);
  if (r) return r;
  const o = (async () => {
    try {
      const t = await fetch(e, { method: "HEAD" });
      if (t.ok) {
        const n = xe(Number(t.headers.get("content-length") ?? ""));
        if (n) return n;
      }
    } catch {
    }
    try {
      const t = await fetch(e, { headers: { Range: "bytes=0-0" } });
      if (!t.ok) return "";
      const n = t.headers.get("content-range"), i = Number(n ? n.split("/").pop() : t.headers.get("content-length") ?? "");
      return xe(i);
    } catch {
      return "";
    }
  })();
  return _e.set(e, o), o;
}
function Mr(e, r) {
  const o = Array.from(e.querySelectorAll(".momark-file:not(.is-bound)"));
  for (const t of o) {
    t.classList.add("is-bound"), t.addEventListener("pointerenter", () => {
      const i = t.dataset.momarkSrc ?? "", a = t.querySelector(".momark-file__meta");
      !i || !a || t.dataset.momarkSized === "1" || (t.dataset.momarkSized = "1", Lr(i).then((s) => {
        s && (a.textContent = `${a.textContent} · ${s}`);
      }));
    });
    const n = t.querySelector('[data-momark-action="preview"]');
    n && n.addEventListener("click", () => Sr(t, r));
  }
}
function Zr(e = document, r = {}) {
  typeof document > "u" || !e || (wr(e), e.querySelectorAll("video, audio").forEach((o) => {
    o.controlsList = "nodownload", o.setAttribute("controlslist", "nodownload");
  }), Et(e), e.querySelectorAll("pre.shiki, pre:not(.shiki)").forEach((o) => {
    const t = o;
    if (t.closest(".momark-code") || t.closest(".momark-mermaid") || t.closest(".momark-abc") || t.closest(".momark-graphviz") || t.closest(".momark-chart") || t.closest(".momark-drawio") || t.hasAttribute("data-momark-ignore")) return;
    const n = t.getAttribute("data-language") || "text", i = document.createElement("div");
    i.className = "momark-code";
    const a = document.createElement("div");
    a.className = "momark-code__bar";
    const s = document.createElement("span");
    s.className = "momark-code__lang", s.textContent = n;
    const c = document.createElement("button");
    c.type = "button", c.className = "momark-code__copy", c.textContent = "复制", a.append(s, c), t.parentNode?.insertBefore(i, t), i.append(a, t), c.addEventListener("click", async () => {
      const l = t.querySelector("code")?.textContent ?? "";
      try {
        await navigator.clipboard.writeText(l), c.textContent = "已复制";
      } catch {
        c.textContent = "复制失败";
      }
      window.setTimeout(() => {
        c.textContent = "复制";
      }, 1400);
    });
  }), er(e), rr(e, r), vr(e, r), Me(e), ze(e, r.abcjsUrl), qe(e, r.graphvizUrl), Ue(e, r.echartsUrl), te(e), Mr(e, r));
}
function Kr(e) {
  if (typeof window > "u") return () => {
  };
  const { article: r } = e;
  let o = 0, t = null, n = null;
  e.progress && (n = document.createElement("div"), n.className = "momark-progress", t = document.createElement("div"), t.className = "momark-progress__bar", n.appendChild(t), document.body.appendChild(n));
  const i = e.toc ? Array.from(e.toc.querySelectorAll('a[href^="#"]')) : [], a = Array.from(r.querySelectorAll("h1, h2, h3, h4")).filter(
    (l) => !!l.id
  ), s = () => {
    o = 0;
    const l = r.getBoundingClientRect();
    if (t) {
      const d = l.height - window.innerHeight, p = d > 0 ? Math.min(1, Math.max(0, -l.top / d)) : 1;
      t.style.width = `${(p * 100).toFixed(2)}%`;
    }
    if (!i.length) return;
    let m = a[0]?.id ?? "";
    for (const d of a)
      if (d.getBoundingClientRect().top <= 120) m = d.id;
      else break;
    i.forEach((d) => {
      d.classList.toggle("is-active", d.getAttribute("href") === `#${m}`);
    });
  }, c = () => {
    o || (o = window.requestAnimationFrame(s));
  };
  return window.addEventListener("scroll", c, { passive: !0 }), document.addEventListener("scroll", c, { passive: !0, capture: !0 }), window.addEventListener("resize", c), s(), () => {
    window.removeEventListener("scroll", c), document.removeEventListener("scroll", c, !0), window.removeEventListener("resize", c), o && window.cancelAnimationFrame(o), n?.remove();
  };
}
export {
  dt as countStats,
  Kt as createMomark,
  Ne as editDrawio,
  Zr as enhance,
  Qt as getMomark,
  Kr as observeReading,
  Yr as render,
  mt as slugify,
  rt as splitFrontmatter
};
