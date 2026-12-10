/**
 * 编辑器自带的文件卡片预览库脚本地址（JSZip / docx-preview / SheetJS xlsx / pptx-preview）。
 *
 * 发布时 vendor/preview 会被复制到 dist/preview，与 momark-editor.js 同级，
 * 因此这里按当前模块地址解析，接入方整体部署 editor/ 即可离线预览文件卡片。
 * playground（dev / demo）通过 Vite define 注入 ./preview/<文件名>。
 */
import { bundledAssetUrl } from './asset-url'

declare const __MOMARK_JSZIP_URL__: string | undefined
declare const __MOMARK_DOCXPREVIEW_URL__: string | undefined
declare const __MOMARK_XLSX_URL__: string | undefined
declare const __MOMARK_PPTXPREVIEW_URL__: string | undefined

export const JSZIP_URL: string =
  typeof __MOMARK_JSZIP_URL__ === 'string'
    ? __MOMARK_JSZIP_URL__
    : bundledAssetUrl('preview/jszip.min.js')

export const DOCX_PREVIEW_URL: string =
  typeof __MOMARK_DOCXPREVIEW_URL__ === 'string'
    ? __MOMARK_DOCXPREVIEW_URL__
    : bundledAssetUrl('preview/docx-preview.min.js')

export const XLSX_URL: string =
  typeof __MOMARK_XLSX_URL__ === 'string'
    ? __MOMARK_XLSX_URL__
    : bundledAssetUrl('preview/xlsx.full.min.js')

export const PPTX_PREVIEW_URL: string =
  typeof __MOMARK_PPTXPREVIEW_URL__ === 'string'
    ? __MOMARK_PPTXPREVIEW_URL__
    : bundledAssetUrl('preview/pptx-preview.min.js')
