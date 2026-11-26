import s from "./lang-typescript.js";
import t from "./lang-es-tag-css.js";
import e from "./lang-es-tag-glsl.js";
import a from "./lang-es-tag-html.js";
import r from "./lang-es-tag-sql.js";
import m from "./lang-es-tag-xml.js";
const g = Object.freeze(JSON.parse('{"displayName":"TypeScript with Tags","name":"ts-tags","patterns":[{"include":"source.ts"}],"scopeName":"source.ts.tags","embeddedLangs":["typescript","es-tag-css","es-tag-glsl","es-tag-html","es-tag-sql","es-tag-xml"],"aliases":["lit"]}')), f = [
  ...s,
  ...t,
  ...e,
  ...a,
  ...r,
  ...m,
  g
];
export {
  f as default
};
