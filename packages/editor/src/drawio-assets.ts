/**
 * 编辑器自带的 draw.io 资源目录。
 *
 * 发布时 vendor/drawio 会被复制到 dist/drawio，与 momark-editor.js 同级，
 * 因此这里按当前模块地址解析，接入方只需整体部署 editor/ 目录，无需再单独准备 /drawio。
 * playground（dev / demo）通过 Vite define 注入 /drawio。
 */
declare const __MOMARK_DRAWIO_BASE__: string | undefined

function bundledDrawioBase(): string {
  // 用运行时拼接，避免被 Vite 当成静态资源扫描
  const href = new URL(import.meta.url).href
  return `${href.slice(0, href.lastIndexOf('/') + 1)}drawio/`
}

export const DRAWIO_BASE_URL: string =
  typeof __MOMARK_DRAWIO_BASE__ === 'string' ? __MOMARK_DRAWIO_BASE__ : bundledDrawioBase()
