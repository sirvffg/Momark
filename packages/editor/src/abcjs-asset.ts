/**
 * 编辑器自带的 abcjs 脚本地址。
 *
 * 发布时 vendor/abcjs 会被复制到 dist/abcjs，与 momark-editor.js 同级，
 * 因此这里按当前模块地址解析，接入方整体部署 editor/ 即可离线渲染五线谱。
 * playground（dev / demo）通过 Vite define 注入 ./abcjs/abcjs-basic-min.js。
 */
import { bundledAssetUrl } from './asset-url'

declare const __MOMARK_ABCJS_URL__: string | undefined

export const ABCJS_URL: string =
  typeof __MOMARK_ABCJS_URL__ === 'string'
    ? __MOMARK_ABCJS_URL__
    : bundledAssetUrl('abcjs/abcjs-basic-min.js')
