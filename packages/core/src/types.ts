export interface TocItem {
  level: number
  text: string
  id: string
}

export interface MomarkMeta {
  [key: string]: unknown
}

export interface MomarkStats {
  cjk: number
  words: number
  chars: number
  lines: number
  minutes: number
}

export interface RenderResult {
  html: string
  toc: TocItem[]
  meta: MomarkMeta
  frontmatter: string
  stats: MomarkStats
  title: string
}

export interface MomarkExtensions {
  mark?: boolean
  sup?: boolean
  sub?: boolean
  emoji?: boolean
  footnote?: boolean
  taskLists?: boolean
  attrs?: boolean
  deflist?: boolean
}

export interface MomarkCodeTheme {
  /** 亮色代码主题名，默认 github-light */
  light?: string
  /** 暗色代码主题名，默认 github-dark */
  dark?: string
}

export interface MomarkMermaidTheme {
  /** 亮色 Mermaid 主题，默认 default */
  light?: string
  /** 暗色 Mermaid 主题，默认 dark */
  dark?: string
}

export interface MomarkOptions {
  /** 是否允许 Markdown 中的原始 HTML，默认 false；htmlWhiteList 非空时自动开启 */
  allowHtml?: boolean
  /** HTML 白名单：这些标签即使默认被禁（如 style/iframe）也放行净化层，默认 [] */
  htmlWhiteList?: string[]
  allowHtml?: boolean
  /** GFM 单换行，默认 true */
  breaks?: boolean
  /** 代码高亮，默认 true */
  highlight?: boolean
  /** 输出净化，默认 true */
  sanitize?: boolean
  /** 外链自动加 target/rel，默认 true */
  externalLinks?: boolean
  /** 仅处理代码块之外的逐行替换规则，格式 `原文=>替换值` */
  customRules?: string
  /** KaTeX 数学公式（$行内$ 与 $$块级$$），默认 true */
  math?: boolean
  /** 渲染 ```drawio 代码块，默认 true */
  drawio?: boolean
  /** 是否显示 drawio「编辑」按钮（仅后台编辑器开启），默认 false */
  drawioEditable?: boolean
  /** drawio 静态资源目录（含 js/viewer-static.min.js、styles、stencils），默认 /drawio */
  drawioBaseUrl?: string
  /** drawio 编辑器地址，默认 `${drawioBaseUrl}/index.html` */
  drawioEditorUrl?: string
  /** abcjs 脚本地址，默认走 jsDelivr CDN */
  abcjsUrl?: string
  /** Graphviz 独立模块地址（含 WASM），默认走 jsDelivr CDN */
  graphvizUrl?: string
  /** ECharts 脚本地址（```chart 图表），默认走 jsDelivr CDN */
  echartsUrl?: string
  /** JSZip 脚本地址（docx-preview 的依赖），默认走 jsDelivr CDN */
  jszipUrl?: string
  /** docx-preview 脚本地址（Word 文件卡片预览），默认走 jsDelivr CDN */
  docxPreviewUrl?: string
  /** SheetJS xlsx 脚本地址（Excel 文件卡片预览），默认走 jsDelivr CDN */
  xlsxUrl?: string
  /** pptx-preview 脚本地址（PPT 文件卡片预览），默认走 jsDelivr CDN */
  pptxPreviewUrl?: string
  /** Shiki 代码主题，可选内置主题名 */
  codeTheme?: MomarkCodeTheme
  /** Mermaid 主题，可选 default / forest / dark / neutral / base */
  mermaidTheme?: MomarkMermaidTheme
  extensions?: MomarkExtensions
}

export interface ResolvedOptions {
  allowHtml: boolean
  htmlWhiteList: string[]
  breaks: boolean
  highlight: boolean
  sanitize: boolean
  externalLinks: boolean
  customRules: string
  math: boolean
  drawio: boolean
  drawioEditable: boolean
  drawioBaseUrl: string
  drawioEditorUrl: string
  abcjsUrl: string
  graphvizUrl: string
  echartsUrl: string
  jszipUrl: string
  docxPreviewUrl: string
  xlsxUrl: string
  pptxPreviewUrl: string
  codeTheme: Required<MomarkCodeTheme>
  mermaidTheme: Required<MomarkMermaidTheme>
  extensions: Required<MomarkExtensions>
}

export interface MomarkInstance {
  options: ResolvedOptions
  render: (source: string, override?: MomarkOptions) => Promise<RenderResult>
}

export interface MomarkEnhanceOptions {
  /** 允许点击图片打开 draw.io 编辑器，仅后台编辑器开启 */
  drawioEditable?: boolean
  /** drawio 静态资源目录（重新编辑图片时使用），默认 /drawio */
  drawioBaseUrl?: string
  /** abcjs 脚本地址，默认走 jsDelivr CDN */
  abcjsUrl?: string
  /** Graphviz 独立模块地址（含 WASM），默认走 jsDelivr CDN */
  graphvizUrl?: string
  /** ECharts 脚本地址（```chart 图表），默认走 jsDelivr CDN */
  echartsUrl?: string
  /** JSZip 脚本地址（docx-preview 的依赖），默认走 jsDelivr CDN */
  jszipUrl?: string
  /** docx-preview 脚本地址（Word 文件卡片预览），默认走 jsDelivr CDN */
  docxPreviewUrl?: string
  /** SheetJS xlsx 脚本地址（Excel 文件卡片预览），默认走 jsDelivr CDN */
  xlsxUrl?: string
  /** pptx-preview 脚本地址（PPT 文件卡片预览），默认走 jsDelivr CDN */
  pptxPreviewUrl?: string
}
