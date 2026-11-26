/**
 * 编辑器自带的文件卡片预览库脚本地址（JSZip / docx-preview / SheetJS xlsx / pptx-preview）。
 *
 * 发布时 vendor/preview 会被复制到 dist/preview，与 momark-editor.js 同级，
 * 因此这里按当前模块地址解析，接入方整体部署 editor/ 即可离线预览文件卡片。
 * playground（dev / demo）通过 Vite define 注入 ./preview/<文件名>。
 */
declare const __MOMARK_JSZIP_URL__: string | undefined
declare const __MOMARK_DOCXPREVIEW_URL__: string | undefined
declare const __MOMARK_XLSX_URL__: string | undefined
declare const __MOMARK_PPTXPREVIEW_URL__: string | undefined

function bundledPreviewUrl(file: string): string {
  // 用运行时拼接，避免被 Vite 当成静态资源扫描
  const href = new URL(import.meta.url).href
  return `${href.slice(0, href.lastIndexOf('/') + 1)}preview/${file}`
}

function resolveAssetUrl(defineValue: string | undefined, file: string): string {
  return typeof defineValue === 'string' ? defineValue : bundledPreviewUrl(file)
}

export const JSZIP_URL: string = resolveAssetUrl(__MOMARK_JSZIP_URL__, 'jszip.min.js')

export const DOCX_PREVIEW_URL: string = resolveAssetUrl(
  __MOMARK_DOCXPREVIEW_URL__,
  'docx-preview.min.js'
)

export const XLSX_URL: string = resolveAssetUrl(__MOMARK_XLSX_URL__, 'xlsx.full.min.js')

export const PPTX_PREVIEW_URL: string = resolveAssetUrl(
  __MOMARK_PPTXPREVIEW_URL__,
  'pptx-preview.min.js'
)
