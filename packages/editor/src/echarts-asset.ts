/**
 * 编辑器自带的 ECharts 脚本地址。
 *
 * 发布时 vendor/echarts 会被复制到 dist/echarts，与 momark-editor.js 同级，
 * 因此这里按当前模块地址解析，接入方整体部署 editor/ 即可离线渲染 ```chart 图表。
 * playground（dev / demo）通过 Vite define 注入 ./echarts/echarts.min.js。
 */
import { bundledAssetUrl } from './asset-url'

declare const __MOMARK_ECHARTS_URL__: string | undefined

export const ECHARTS_URL: string =
  typeof __MOMARK_ECHARTS_URL__ === 'string'
    ? __MOMARK_ECHARTS_URL__
    : bundledAssetUrl('echarts/echarts.min.js')
