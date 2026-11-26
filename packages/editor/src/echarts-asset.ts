/**
 * 编辑器自带的 ECharts 脚本地址。
 *
 * 发布时 vendor/echarts 会被复制到 dist/echarts，与 momark-editor.js 同级，
 * 因此这里按当前模块地址解析，接入方整体部署 editor/ 即可离线渲染 ```chart 图表。
 * playground（dev / demo）通过 Vite define 注入 ./echarts/echarts.min.js。
 */
declare const __MOMARK_ECHARTS_URL__: string | undefined

function bundledEchartsUrl(): string {
  // 用运行时拼接，避免被 Vite 当成静态资源扫描
  const href = new URL(import.meta.url).href
  return `${href.slice(0, href.lastIndexOf('/') + 1)}echarts/echarts.min.js`
}

export const ECHARTS_URL: string =
  typeof __MOMARK_ECHARTS_URL__ === 'string' ? __MOMARK_ECHARTS_URL__ : bundledEchartsUrl()
