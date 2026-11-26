/**
 * 编辑器自带的 Graphviz 模块地址。
 *
 * 发布时 vendor/graphviz 会被复制到 dist/graphviz，与 momark-editor.js 同级，
 * 因此这里按当前模块地址解析，接入方整体部署 editor/ 即可离线渲染 DOT 图。
 * playground（dev / demo）通过 Vite define 注入 ./graphviz/viz-standalone.mjs。
 */
declare const __MOMARK_GRAPHVIZ_URL__: string | undefined

function bundledGraphvizUrl(): string {
  // 用运行时拼接，避免被 Vite 当成静态资源扫描
  const href = new URL(import.meta.url).href
  return `${href.slice(0, href.lastIndexOf('/') + 1)}graphviz/viz-standalone.mjs`
}

export const GRAPHVIZ_URL: string =
  typeof __MOMARK_GRAPHVIZ_URL__ === 'string' ? __MOMARK_GRAPHVIZ_URL__ : bundledGraphvizUrl()
