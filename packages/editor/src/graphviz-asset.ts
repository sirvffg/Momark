/**
 * 编辑器自带的 Graphviz 模块地址。
 *
 * 发布时 vendor/graphviz 会被复制到 dist/graphviz，与 momark-editor.js 同级，
 * 因此这里按当前模块地址解析，接入方整体部署 editor/ 即可离线渲染 DOT 图。
 * playground（dev / demo）通过 Vite define 注入 ./graphviz/viz-standalone.mjs。
 */
import { bundledAssetUrl } from './asset-url'

declare const __MOMARK_GRAPHVIZ_URL__: string | undefined

export const GRAPHVIZ_URL: string =
  typeof __MOMARK_GRAPHVIZ_URL__ === 'string'
    ? __MOMARK_GRAPHVIZ_URL__
    : bundledAssetUrl('graphviz/viz-standalone.mjs')
