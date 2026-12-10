/**
 * 解析随包发布的静态资源地址。
 *
 * 发布入口（momark-editor.js / index.js）会把实际代码拆进同级的 assets/ 目录，
 * 此时资源仍部署在包根，需要回退一级；未拆包时直接使用模块所在目录。
 */
export function bundledAssetUrl(relativePath: string): string {
  // 用运行时拼接，避免被 Vite 当成静态资源扫描
  const href = new URL(import.meta.url).href
  const dir = href.slice(0, href.lastIndexOf('/') + 1)
  const base = /\/assets\/$/.test(dir) ? new URL('../', dir).href : dir
  return `${base}${relativePath}`
}
