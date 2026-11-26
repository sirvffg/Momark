import 'katex/dist/katex.min.css'
import '@momark/theme/aemeath.css'
import { enhance, getMomark } from '@momark/core'
import type { MomarkOptions, RenderResult } from '@momark/core'

export type MomarkTheme = 'light' | 'dark' | 'auto'

declare const __MOMARK_ABCJS_URL__: string | undefined
declare const __MOMARK_GRAPHVIZ_URL__: string | undefined
declare const __MOMARK_ECHARTS_URL__: string | undefined
declare const __MOMARK_JSZIP_URL__: string | undefined
declare const __MOMARK_DOCXPREVIEW_URL__: string | undefined
declare const __MOMARK_XLSX_URL__: string | undefined
declare const __MOMARK_PPTXPREVIEW_URL__: string | undefined

/** 与 momark.js 同级的 abcjs/、graphviz/、echarts/、preview/ 目录（发布包 / demo 都按这种方式附带） */
function bundledAsset(name: string): string {
  const href = new URL(import.meta.url).href
  return `${href.slice(0, href.lastIndexOf('/') + 1)}${name}`
}

const ABCJS_URL: string =
  typeof __MOMARK_ABCJS_URL__ === 'string'
    ? __MOMARK_ABCJS_URL__
    : bundledAsset('abcjs/abcjs-basic-min.js')

const GRAPHVIZ_URL: string =
  typeof __MOMARK_GRAPHVIZ_URL__ === 'string'
    ? __MOMARK_GRAPHVIZ_URL__
    : bundledAsset('graphviz/viz-standalone.mjs')

const ECHARTS_URL: string =
  typeof __MOMARK_ECHARTS_URL__ === 'string'
    ? __MOMARK_ECHARTS_URL__
    : bundledAsset('echarts/echarts.min.js')

const JSZIP_URL: string =
  typeof __MOMARK_JSZIP_URL__ === 'string' ? __MOMARK_JSZIP_URL__ : bundledAsset('preview/jszip.min.js')

const DOCX_PREVIEW_URL: string =
  typeof __MOMARK_DOCXPREVIEW_URL__ === 'string'
    ? __MOMARK_DOCXPREVIEW_URL__
    : bundledAsset('preview/docx-preview.min.js')

const XLSX_URL: string =
  typeof __MOMARK_XLSX_URL__ === 'string' ? __MOMARK_XLSX_URL__ : bundledAsset('preview/xlsx.full.min.js')

const PPTX_PREVIEW_URL: string =
  typeof __MOMARK_PPTXPREVIEW_URL__ === 'string'
    ? __MOMARK_PPTXPREVIEW_URL__
    : bundledAsset('preview/pptx-preview.min.js')

function applyTheme(theme: MomarkTheme): void {
  if (typeof document === 'undefined') return
  const root = document.documentElement
  if (theme === 'auto') {
    const dark = window.matchMedia('(prefers-color-scheme: dark)').matches
    root.dataset.theme = dark ? 'dark' : 'light'
    return
  }
  root.dataset.theme = theme
}

/** 把 Markdown 渲染进指定容器，返回完整结果 */
export async function render(
  target: string | Element,
  markdown: string,
  options: MomarkOptions = {}
): Promise<RenderResult> {
  const element = typeof target === 'string' ? document.querySelector(target) : target
  if (!element) throw new Error(`[momark] 找不到容器：${String(target)}`)

  const momark = await getMomark()
  const result = await momark.render(markdown, {
    abcjsUrl: ABCJS_URL,
    graphvizUrl: GRAPHVIZ_URL,
    echartsUrl: ECHARTS_URL,
    jszipUrl: JSZIP_URL,
    docxPreviewUrl: DOCX_PREVIEW_URL,
    xlsxUrl: XLSX_URL,
    pptxPreviewUrl: PPTX_PREVIEW_URL,
    ...options
  })
  element.classList.add('momark-prose')
  element.innerHTML = result.html
  enhance(element, {
    abcjsUrl: ABCJS_URL,
    graphvizUrl: GRAPHVIZ_URL,
    echartsUrl: ECHARTS_URL,
    jszipUrl: JSZIP_URL,
    docxPreviewUrl: DOCX_PREVIEW_URL,
    xlsxUrl: XLSX_URL,
    pptxPreviewUrl: PPTX_PREVIEW_URL
  })
  return result
}

/** 扫描 [data-momark] 节点：支持内联原文或 data-src 远端文件 */
export async function autoRender(root: ParentNode = document): Promise<void> {
  const nodes = Array.from(root.querySelectorAll<HTMLElement>('[data-momark]'))
  for (const element of nodes) {
    if (element.dataset.momark === 'done') continue
    const source = element.dataset.src
    const markdown = source
      ? await fetch(source).then((response) => response.text())
      : element.dataset.markdown ?? element.textContent ?? ''
    await render(element, markdown)
    element.dataset.momark = 'done'
  }
}

/** 补齐代码块复制按钮、图片懒加载等交互 */
export function enhanceAll(root: ParentNode = document): void {
  enhance(root)
}

const api = { render, autoRender, enhance: enhanceAll, applyTheme }

if (typeof window !== 'undefined') {
  ;(window as any).Momark = api
  applyTheme('auto')

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
      void autoRender()
    })
  } else {
    void autoRender()
  }
}
