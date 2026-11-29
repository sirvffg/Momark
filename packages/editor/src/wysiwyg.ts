﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿/**
 * 所见即所得（所见模式）：基于 CodeMirror 装饰层把 Markdown 直接渲染成成品排版。
 * 输入方式不变（仍旧敲 Markdown 源码），语法一旦成立立即呈现渲染效果——
 * 观感与输入节奏对齐 Arya（Vditor WYSIWYG），但不引入 Vditor（momark 有自定义语法）。
 *
 * 机制约束：
 * - 跨行 replace / block 装饰只能由 StateField 经 facet 直接提供（ViewPlugin 会抛错），
 *   因此表格、多行公式全部走 StateField。
 * - 光标进入图片 / 链接 / 表格 / 公式范围时回显源码便于编辑；移开后重新渲染。
 * - 语法记号（**、#、>、`）始终隐藏，光标可在其间自由穿行输入。
 */
import { Decoration, EditorView, WidgetType, type DecorationSet } from '@codemirror/view'
import { ensureSyntaxTree, syntaxTree } from '@codemirror/language'
import {
  EditorState,
  RangeSet,
  StateEffect,
  StateField,
  type Extension,
  type Range,
  type Text
} from '@codemirror/state'
import type { Element, MarkdownConfig } from '@lezer/markdown'
import type { SyntaxNodeRef } from '@lezer/common'
import katex from 'katex'
import { emojiDefs } from '@momark/core'

/* ---------- lezer 扩展：手风琴（+++ 标题 … +++，规则同 core accordionPlugin） ---------- */
/**
 * 不认识 +++ 时，lezer 会把它当段落开头，内部的嵌套代码块等会被吞进段落渲染成行内代码。
 * 把 +++ 标题行和收尾 +++ 定义成独立块节点后，内部内容按正常 Markdown 块解析。
 */
const accordionExt: MarkdownConfig = {
  defineNodes: [{ name: 'AccordionHead', block: true }, { name: 'AccordionMark' }],
  parseBlock: [
    {
      name: 'Accordion',
      parse(cx, line) {
        const m = /^\+\+\+([ \t]*)(.*?)[ \t]*$/.exec(line.text.slice(line.pos))
        if (!m) return false
        const from = cx.lineStart + line.pos
        if (m[2].length > 0) {
          // 开始行：+++ 标题
          const to = cx.lineStart + line.text.length
          const titleFrom = from + 3 + m[1].length
          const children: Element[] = [cx.elt('AccordionMark', from, from + 3)]
          if (m[2].trim()) children.push(...cx.parser.parseInline(m[2], titleFrom))
          cx.nextLine()
          cx.addElement(cx.elt('AccordionHead', from, to, children))
        } else {
          // 收尾行：裸 +++
          cx.nextLine()
          cx.addElement(cx.elt('AccordionMark', from, from + 3))
        }
        return true
      }
    }
  ]
}

export { accordionExt }

/* ---------- 组件 ---------- */

/** 无序列表圆点（替代 - / * / + 记号，颜色随预览 marker 走主题色） */
class BulletWidget extends WidgetType {
  eq() {
    return true
  }
  toDOM() {
    const dot = document.createElement('span')
    dot.className = 'momark-wys-bullet'
    dot.textContent = '•'
    return dot
  }
}

/** 有序列表序号（保留原文数字，仅上预览的 marker 颜色） */
class NumWidget extends WidgetType {
  constructor(readonly label: string) {
    super()
  }
  eq(other: NumWidget) {
    return other.label === this.label
  }
  toDOM() {
    const span = document.createElement('span')
    span.className = 'momark-wys-num'
    span.textContent = this.label
    return span
  }
}

/** 代码块语言标签（预览是右上角小字） */
class LangWidget extends WidgetType {
  constructor(readonly lang: string) {
    super()
  }
  eq(other: LangWidget) {
    return other.lang === this.lang
  }
  toDOM() {
    const span = document.createElement('span')
    span.className = 'momark-wys-lang'
    span.textContent = this.lang
    return span
  }
}

/** 任务清单复选框：点击切换 [ ] / [x] */
class TaskWidget extends WidgetType {
  constructor(
    readonly checked: boolean,
    readonly from: number
  ) {
    super()
  }
  eq(other: TaskWidget) {
    return other.checked === this.checked && other.from === this.from
  }
  toDOM(view: EditorView) {
    const box = document.createElement('input')
    box.type = 'checkbox'
    box.className = 'momark-wys-task'
    box.checked = this.checked
    box.setAttribute('aria-label', '任务状态')
    // 阻止 CodeMirror 把按下当作移动光标，点击仅用于切换状态
    box.addEventListener('mousedown', (e) => e.preventDefault())
    box.addEventListener('click', (e) => {
      e.preventDefault()
      view.dispatch({
        changes: { from: this.from, to: this.from + 3, insert: this.checked ? '[ ]' : '[x]' }
      })
    })
    return box
  }
}

class ImageWidget extends WidgetType {
  constructor(
    readonly src: string,
    readonly alt: string,
    readonly standalone = false,
    /** 源码起点：点一下把光标放进来，装饰随之拆除、回显图片源码 */
    readonly from = -1
  ) {
    super()
  }
  eq(other: ImageWidget) {
    return (
      other.src === this.src &&
      other.alt === this.alt &&
      other.standalone === this.standalone &&
      other.from === this.from
    )
  }
  toDOM(view?: EditorView) {
    const img = document.createElement('img')
    img.className = this.standalone ? 'momark-wys-img momark-wys-img--standalone' : 'momark-wys-img'
    img.src = this.src
    img.alt = this.alt
    img.title = this.alt
    img.draggable = false
    // widget 内容默认会被 CodeMirror 忽略，必须自己接管按下事件，否则点图片没反应
    if (view && this.from >= 0) {
      img.addEventListener(
        'mousedown',
        (event) => {
          event.preventDefault()
          view.focus()
          view.dispatch({ selection: { anchor: this.from } })
        },
        true
      )
    }
    return img
  }
}

class EmojiWidget extends WidgetType {
  constructor(
    readonly char: string,
    /** 短代码起点：点一下把光标放进来，源码回显便于修改 */
    readonly from = -1
  ) {
    super()
  }
  eq(other: EmojiWidget) {
    return other.char === this.char && other.from === this.from
  }
  toDOM(view?: EditorView) {
    const span = document.createElement('span')
    span.className = 'momark-wys-emoji'
    span.textContent = this.char
    // widget 内容默认会被 CodeMirror 忽略，必须自己接管按下事件，否则点 emoji 没反应
    if (view && this.from >= 0) {
      span.addEventListener(
        'mousedown',
        (event) => {
          event.preventDefault()
          view.focus()
          view.dispatch({ selection: { anchor: this.from } })
        },
        true
      )
    }
    return span
  }
}

class HrWidget extends WidgetType {
  eq() {
    return true
  }
  toDOM() {
    const hr = document.createElement('span')
    hr.className = 'momark-wys-hr'
    hr.setAttribute('aria-hidden', 'true')
    return hr
  }
}

/** 段内 <br>：预览里就是换行，所见里也要断行，否则会显示成字面文本 */
class BrWidget extends WidgetType {
  eq() {
    return true
  }
  toDOM() {
    return document.createElement('br')
  }
}

class MathWidget extends WidgetType {
  constructor(
    readonly tex: string,
    readonly display: boolean,
    /** 源码起点：点一下把光标放进来，装饰随之拆除、回显 $$ 源码 */
    readonly from = -1
  ) {
    super()
  }
  eq(other: MathWidget) {
    return other.tex === this.tex && other.display === this.display && other.from === this.from
  }
  toDOM(view?: EditorView) {
    const span = document.createElement('span')
    span.className = this.display ? 'momark-wys-math momark-wys-math--block' : 'momark-wys-math'
    // widget 内容默认会被 CodeMirror 忽略，必须自己接管按下事件，否则点公式没反应
    if (view && this.from >= 0) {
      span.addEventListener('mousedown', (event) => {
        event.preventDefault()
        view.focus()
        view.dispatch({ selection: { anchor: this.from } })
      })
    }
    try {
      span.innerHTML = katex.renderToString(this.tex, {
        throwOnError: false,
        displayMode: this.display
      })
    } catch {
      span.textContent = this.tex
    }
    return span
  }
}

/** 脚注引用：预览里是 <sup class="footnote-ref"><a>[n]</a></sup>，这里渲染同样的上标 */
class FootnoteRefWidget extends WidgetType {
  constructor(
    /** 显示编号（与预览的脚注编号一致，不是源码里的标签） */
    readonly num: number,
    /** 源码起点：点一下回显 [^label] 便于修改 */
    readonly from: number
  ) {
    super()
  }
  eq(other: FootnoteRefWidget) {
    return other.num === this.num && other.from === this.from
  }
  toDOM(view?: EditorView) {
    const sup = document.createElement('span')
    sup.className = 'momark-wys-fnref'
    sup.textContent = `[${this.num}]`
    if (view && this.from >= 0) {
      sup.addEventListener(
        'mousedown',
        (event) => {
          event.preventDefault()
          view.focus()
          view.dispatch({ selection: { anchor: this.from } })
        },
        true
      )
    }
    return sup
  }
}

/* ---------- 装饰构建 ---------- */

/** 选区压在范围内时回显源码（与 Obsidian/Arya 的「点进去编辑源码」一致） */
/**
 * 编辑器是否聚焦：失焦（点预览、工具栏、窗口外）时不再回显源码，
 * 否则光标留在公式/图片里，渲染就再也回不来了。
 */
const focusEffect = StateEffect.define<boolean>()
const focusField = StateField.define<boolean>({
  // 默认按「聚焦」处理：页面初次渲染时还没收到 focus 事件，按未聚焦处理会让点击公式失效
  create: () => true,
  update(value, tr) {
    for (const effect of tr.effects) if (effect.is(focusEffect)) return effect.value
    return value
  }
})

function selOverlaps(state: EditorState, from: number, to: number): boolean {
  if (state.field(focusField, false) === false) return false
  return state.selection.ranges.some((r) => r.from <= to && r.to >= from)
}

/** 隐藏语法记号；eatSpaces 时连同其后的空白一起吃掉，让正文顶到行首 */
function hideMark(node: SyntaxNodeRef, doc: Text, ranges: Range<Decoration>[], eatSpaces: boolean): void {
  let end = node.to
  if (eatSpaces) {
    const line = doc.lineAt(node.from)
    while (end < line.to && /\s/.test(line.text[end - line.from])) end++
  }
  ranges.push(Decoration.replace({}).range(node.from, end))
}

/** 给多行范围逐行加行装饰 */
function addLineClass(from: number, to: number, cls: string, doc: Text, ranges: Range<Decoration>[]): void {
  for (let pos = from; pos <= to; ) {
    const line = doc.lineAt(pos)
    ranges.push(Decoration.line({ class: cls }).range(line.from))
    if (line.to >= to) break
    pos = line.to + 1
  }
}

/** 预览调色板（与 aemeath.css 的 .momark-hl-* 一致） */
const HL_PALETTE: Record<string, string> = {
  yellow: 'rgba(255, 214, 0, 0.38)',
  green: 'rgba(82, 196, 26, 0.26)',
  blue: 'rgba(64, 150, 255, 0.26)',
  pink: 'rgba(255, 105, 180, 0.26)',
  purple: 'rgba(146, 84, 222, 0.24)',
  orange: 'rgba(255, 140, 0, 0.28)',
  gray: 'rgba(140, 140, 140, 0.24)'
}
const HEX_COLOR_RE = /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i

/** 解析 =={fs:32 fg:#ee675c bg:#fff align:center}…== 规格；返回 null 表示非法（整体不消费，与 core 一致） */
function parseHlSpec(spec: string): {
  style: string
  palette: string
  fgMode: boolean
  fsMode: boolean
  align: string
} | null {
  const parts = spec.trim().split(/[\s,]+/).filter(Boolean)
  if (!parts.length) return null
  let style = ''
  let palette = ''
  let fgMode = false
  let fsMode = false
  let align = ''
  for (const part of parts) {
    const divider = part.indexOf(':')
    const kind = divider > 0 ? part.slice(0, divider) : ''
    const value = divider > 0 ? part.slice(divider + 1) : part
    if (kind === 'fs' && /^\d{1,3}(px)?$/.test(value)) {
      style += `font-size:${Number.parseInt(value, 10)}px;`
      fsMode = true
    } else if (kind === 'align' && /^(left|center|right)$/.test(value)) {
      align = value
    } else if (kind === 'fg' && HEX_COLOR_RE.test(value)) {
      style += `color:${value};`
      fgMode = true
    } else if ((kind === 'bg' || divider < 0) && HEX_COLOR_RE.test(value)) {
      // 裸色值按背景色处理（兼容旧语法）
      style += `background-color:${value};`
    } else if (divider < 0 && HL_PALETTE[value]) {
      palette = value
    } else {
      return null
    }
  }
  return { style, palette, fgMode, fsMode, align }
}

/** 单块渲染管线：由编辑器注入（与预览共用 core 的 Shiki / 图表渲染） */
export type BlockRenderer = (markdown: string) => Promise<string>
let renderBlockHook: BlockRenderer | null = null
let enhanceBlockHook: ((root: HTMLElement) => void) | null = null
/** 已渲染块的 HTML 缓存，避免每次重建装饰都重跑 Shiki / mermaid */
const blockHtmlCache = new Map<string, string>()

export function setWysiwygRenderers(
  render: BlockRenderer | null,
  enhance?: ((root: HTMLElement) => void) | null
): void {
  renderBlockHook = render
  enhanceBlockHook = enhance ?? null
  blockHtmlCache.clear()
}

export function clearWysiwygRenderCache(): void {
  blockHtmlCache.clear()
}

/** 整块渲染：代码块出 Shiki 高亮、图表出图形，观感与预览一致 */
class BlockRenderWidget extends WidgetType {
  constructor(readonly source: string, readonly from: number, readonly reveal = true) {
    super()
  }
  eq(other: BlockRenderWidget) {
    // 位置也要比较：文档改动后若沿用旧 widget 的 DOM 复用，事件闭包里是旧 from，
    // 点击渲染块会跳到错误位置
    return other.source === this.source && other.reveal === this.reveal && other.from === this.from
  }
  get estimatedHeight() {
    return 140
  }
  ignoreEvent() {
    return false
  }
  toDOM(view: EditorView) {
    const box = document.createElement('div')
    box.className = 'momark-prose momark-wys-rendered'
    // 点一下即把光标放进块首，装饰随之拆除、原样回显源码。
    // 必须用捕获阶段：图表（echarts/canvas）、表格内部的元素会吞掉事件，冒泡收不到
    if (this.reveal) {
      box.addEventListener(
        'mousedown',
        (event) => {
          // 选项卡标签允许原生点击切换：拦下事件不给 CodeMirror，避免把光标放进块内回显源码
          if ((event.target as HTMLElement | null)?.closest?.('.momark-tabs__label')) {
            event.stopPropagation()
            return
          }
          event.preventDefault()
          view.focus()
          view.dispatch({ selection: { anchor: this.from } })
        },
        true
      )
    }
    const cached = blockHtmlCache.get(this.source)
    const fill = (html: string): void => {
      box.innerHTML = html
      try {
        enhanceBlockHook?.(box)
      } catch {
        /* 图表增强失败时保留代码原文 */
      }
      // 视频/音频拿到元数据后才有真实高度，重新量高避免后续行错位
      box.querySelectorAll<HTMLMediaElement>('video, audio').forEach((media) => {
        if (measuredMedia.has(media)) return
        measuredMedia.add(media)
        const remeasure = (): void => {
          EditorView.findFromDOM(box)?.requestMeasure()
        }
        media.addEventListener('loadedmetadata', remeasure)
        media.addEventListener('loadeddata', remeasure)
      })
      // 选项卡切换后可见面板高度会变，需要重新量高
      box.querySelectorAll<HTMLInputElement>('.momark-tabs__radio').forEach((radio) => {
        radio.addEventListener('change', () => {
          EditorView.findFromDOM(box)?.requestMeasure()
        })
      })
      // 异步内容到位后让 CodeMirror 重新量高
      EditorView.findFromDOM(box)?.requestMeasure()
    }
    if (cached != null) {
      fill(cached)
      return box
    }
    if (!renderBlockHook) {
      box.removeAttribute('class')
      box.textContent = this.source
      return box
    }
    void renderBlockHook(this.source).then((html) => {
      blockHtmlCache.set(this.source, html)
      // 不判断 isConnected：渲染是异步的，widget 往往还没挂进 DOM，
      // 判空会让这一块永远留白（时间线、图表都踩过）
      fill(html)
    })
    return box
  }
}

/** 块级占位：在行与行之间插入预览的块间距（margin 语义，行盒本身贴住文字） */
class SpacerWidget extends WidgetType {
  constructor(readonly height: number) {
    super()
  }
  eq(other: SpacerWidget) {
    return other.height === this.height
  }
  toDOM() {
    const div = document.createElement('div')
    div.className = 'momark-wys-spacer'
    div.style.height = `${this.height}px`
    return div
  }
}

/** 媒体标签（规则同 core mediaPlugin）：独立成段的 <video>/<audio> 在预览里渲染成播放器 */
const MEDIA_TAG_RE = /<(audio|video)\b[^>]*>[\s\S]*?<\/\1\s*>|<(audio|video)\b[^>]*\/>/g

function isMediaLine(text: string): boolean {
  const trimmed = text.trim()
  if (!trimmed || !/<(?:audio|video)\b/i.test(trimmed)) return false
  return trimmed.replace(MEDIA_TAG_RE, '').trim() === ''
}

/** 整行只有一个带扩展名的链接（规则同 core fileCardPlugin）：预览里渲染成文件卡片 */
const FILE_LINK_LINE = /^\[([^\]]*)\]\(([^)"]+)\)$/

function isFileCardLine(text: string): boolean {
  const matched = FILE_LINK_LINE.exec(text.trim())
  if (!matched) return false
  const lastSegment = matched[2].trim().split(/[?#]/)[0].split('/').pop() ?? ''
  return lastSegment.lastIndexOf('.') > 0
}

/** 视频/音频加载元数据后高度会变，需要在到位后重新量高（否则后续行点击错位） */
const measuredMedia = new WeakSet<HTMLMediaElement>()

/** 标题前后的段间距（预览 margin 与段落 1.05em 塌陷合并后的值）：[前, 后] */
const HEADING_SPACERS: Record<number, [number, number]> = {
  1: [57.8, 21.3],
  2: [45.6, 16.8],
  3: [38, 16.8],
  4: [32.8, 16.8],
  5: [30.4, 16.8],
  6: [30.4, 16.8]
}

function buildDecorations(state: EditorState): DecorationSet {
  const doc = state.doc
  if (!doc.length) return Decoration.none
  const ranges: Range<Decoration>[] = []
  const tree = ensureSyntaxTree(state, doc.length, 120) ?? syntaxTree(state)
  const to = Math.min(tree.length, doc.length)

  interface CodeRange {
    from: number
    to: number
  }
  const codeRanges: CodeRange[] = []

  // frontmatter（文档以 --- 开头到下一条 --- 为止）：元数据区保持原样，不做任何装饰（预览也不渲染它）
  let fmBoundary = 0
  if (doc.line(1).text.trim() === '---') {
    for (let i = 2; i <= Math.min(doc.lines, 20); i++) {
      if (doc.line(i).text.trim() === '---') {
        fmBoundary = doc.line(i).to
        break
      }
    }
  }
  // 空行本身已占一行，紧邻空行的块间距不再叠加（对齐预览 margin 塌陷后的节奏）
  const prevBlank = (lineNo: number): boolean => lineNo > 1 && /^\s*$/.test(doc.line(lineNo - 1).text)
  const nextBlank = (lineNo: number): boolean =>
    lineNo < doc.lines && /^\s*$/.test(doc.line(lineNo + 1).text)
  // 独占一行的图片把上下留白记在图片行自身（padding），底部 25.6px 因此属于图片行。
  // 紧跟其后的块级元素的前置 spacer 需抵扣这 25.6px，否则留白翻倍，
  // 且点击图片下方的空白会被判定成下一块（看起来像「点图片激活了下一行」）
  const standaloneImgLines = new Set<number>()
  const pushBeforeSpacer = (lineNo: number, height: number): void => {
    const adjusted = standaloneImgLines.has(lineNo - 1) ? Math.max(0, height - 25.6) : height
    if (adjusted <= 0) return
    ranges.push(
      Decoration.replace({ widget: new SpacerWidget(adjusted), block: true }).range(doc.line(lineNo).from)
    )
  }
  // 纯引用空行（只有 > 标记没有内容）：预览里不会产生行盒，这里也不再叠加块间距
  const quoteOnlyBlank = (lineNo: number): boolean =>
    /^\s*(?:>[ \t]?)+[ \t]*$/.test(doc.line(lineNo).text)

  // 手风琴（+++ 标题 … +++）：整段交给 core 渲染成 <details> 折叠块（规则同 core accordionPlugin）。
  // rawLines 仍标记内部行，让树遍历与按行扫描都跳过块内内容，避免与整块渲染打架
  const rawLines = new Set<number>()
  const accordionBlocks: { from: number; to: number; source: string }[] = []
  for (let i = 1, open = 0; i <= doc.lines; i++) {
    if (!/^\+\+\+[ \t]*/.test(doc.line(i).text)) continue
    if (!open) {
      open = i
    } else if (/^\+\+\+[ \t]*$/.test(doc.line(i).text)) {
      for (let j = open; j <= i; j++) rawLines.add(j)
      const from = doc.line(open).from
      const to = doc.line(i).to
      accordionBlocks.push({ from, to, source: doc.sliceString(from, to) })
      // 内部不参与数学 / 高亮等按行扫描（与代码块一致）
      codeRanges.push({ from, to })
      open = 0
    }
  }

  // ::: 容器块（提示块 note/tip/warning/danger、对齐容器 left/center/right/justify、
  // 多列排版 cols、选项卡 tabs、代码组 code-group、时间线 timeline）：
  // 整段交给 core 渲染，编辑器里不再显示裸指令。
  // 嵌套的 ::: 逐层计数，找最外层闭合的单独 ::: 行。
  const CONTAINER_NAMES = 'note|tip|warning|danger|left|center|right|justify|cols|tabs|code-group|timeline'
  const containerOpen = new RegExp(`^\\s*:::\\s*(${CONTAINER_NAMES})\\b`)
  const containerLines = new Set<number>()
  const containerBlocks: { from: number; to: number; source: string; spacing: number }[] = []
  /** 预览里各容器块的外边距（em × 16）：提示块 1.5em、代码组 1.6em、时间线 1.4em、多列/选项卡 1em、对齐容器无边距 */
  const containerSpacing = (name: string): number => {
    if (name === 'timeline') return 22.4
    if (name === 'code-group') return 25.6
    if (name === 'cols' || name === 'tabs') return 16
    if (name === 'left' || name === 'center' || name === 'right' || name === 'justify') return 0
    return 24
  }
  for (let i = 1; i <= doc.lines; i++) {
    const open = containerOpen.exec(doc.line(i).text)
    if (!open) continue
    let depth = 1
    let j = i + 1
    for (; j <= doc.lines; j++) {
      const text = doc.line(j).text
      if (containerOpen.test(text)) depth++
      else if (/^\s*:::\s*$/.test(text) && --depth === 0) break
    }
    if (j > doc.lines) continue
    const from = doc.line(i).from
    const to = doc.line(j).to
    containerBlocks.push({
      from,
      to,
      source: doc.sliceString(from, to),
      spacing: containerSpacing(open[1])
    })
    // 内部不参与行内/数学/代码等任何装饰，避免与整块渲染打架
    codeRanges.push({ from, to })
    for (let k = i; k <= j; k++) containerLines.add(k)
    i = j
  }

  // 脚注：预览由 markdown-it-footnote 把定义搬到文末并统一编号，所见模式只能原位显示。
  // 注意 [^1] 里的 ^ 会被上标语法吃掉（同一行多个引用时 lezer 甚至把它们并进一个 Link），
  // 因此引用不能跟着语法树走，改为按文本扫描、再用语法树排除代码区。
  const fnDefLabels = new Set<string>()
  const fnDefLines = new Set<number>()
  const fnSkipRanges: CodeRange[] = []
  const fnTableRanges: CodeRange[] = []
  tree.iterate({
    from: 0,
    to,
    enter(node) {
      if (fmBoundary && node.to <= fmBoundary) return false
      if (rawLines.has(doc.lineAt(node.from).number)) return false
      if (containerLines.has(doc.lineAt(node.from).number)) return false
      if (node.name === 'FencedCode') {
        fnSkipRanges.push({ from: node.from, to: node.to })
        return false
      }
      if (node.name === 'Table') {
        fnTableRanges.push({ from: node.from, to: node.to })
        return false
      }
      if (node.name === 'LinkReference') {
        const m = /^\[\^([^\]\s]+)\]/.exec(doc.sliceString(node.from, node.to))
        if (m) {
          fnDefLabels.add(m[1])
          fnDefLines.add(doc.lineAt(node.from).number)
        }
        return false
      }
      if (node.name === 'Link') {
        const m = /^\[\^([^\]\s]+)\]$/.exec(doc.sliceString(node.from, node.to))
        if (!m) return
        // 行首且后面紧跟冒号的是定义（内容带空格时 lezer 不会解析成 LinkReference）
        if (doc.lineAt(node.from).from === node.from && doc.sliceString(node.to, node.to + 1) === ':') {
          fnDefLabels.add(m[1])
          fnDefLines.add(doc.lineAt(node.from).number)
        }
      }
    }
  })

  interface FnRef {
    from: number
    to: number
    label: string
  }
  const fnRefs: FnRef[] = []
  const inFnSkip = (pos: number): boolean =>
    fnSkipRanges.some((r) => pos >= r.from && pos <= r.to) ||
    fnTableRanges.some((r) => pos >= r.from && pos <= r.to)
  for (let i = 1; i <= doc.lines; i++) {
    if (rawLines.has(i) || containerLines.has(i)) continue
    const line = doc.line(i)
    if (fmBoundary && line.from < fmBoundary) continue
    if (inFnSkip(line.from)) continue
    // 行首的 [^label]: 是定义，不算引用
    const def = /^ {0,3}\[\^[^\]\s]+\]:/.exec(line.text)
    const re = /\[\^([^\]\s]+)\]/g
    let m: RegExpExecArray | null
    while ((m = re.exec(line.text))) {
      if (def && m.index === def[0].indexOf('[')) continue
      const from = line.from + m.index
      const to = from + m[0].length
      if (from > 0 && doc.sliceString(from - 1, from) === '\\') continue
      const inner = tree.resolveInner(from)
      if (inner.name === 'InlineCode' || inner.name === 'CodeBlock') continue
      fnRefs.push({ from, to, label: m[1] })
    }
  }

  /** 标签 → 预览里显示的编号（未被引用的定义不占号） */
  const fnRefLabels: string[] = []
  for (const ref of fnRefs) {
    if (!fnRefLabels.includes(ref.label)) fnRefLabels.push(ref.label)
  }
  const fnNumber = new Map<string, number>()
  const usedFnLabels = fnRefLabels.filter((label) => fnDefLabels.has(label))
  if (usedFnLabels.length > 1 && usedFnLabels.every((label) => /^\d+$/.test(label))) {
    ;[...usedFnLabels]
      .sort((a, b) => Number(a) - Number(b))
      .forEach((label, i) => fnNumber.set(label, i + 1))
  } else {
    usedFnLabels.forEach((label, i) => fnNumber.set(label, i + 1))
  }
  const fnRefTouching = (from: number, to: number): boolean =>
    fnRefs.some((r) => r.from < to && r.to > from)
  // 有定义的引用渲染成上标 [n]，与预览一致；光标停在引用内时保留源码可编辑
  for (const ref of fnRefs) {
    const num = fnNumber.get(ref.label)
    if (num == null || selOverlaps(state, ref.from, ref.to)) continue
    ranges.push(
      Decoration.replace({
        widget: new FootnoteRefWidget(num, ref.from)
      }).range(ref.from, ref.to)
    )
  }

  // 引用行层级：外层 / 内层 Blockquote 会为同一行重复下发行装饰，
  // 统一收集后在遍历结束后每行只放一次，嵌套层级按行首 `>` 的个数还原
  interface QuoteLine {
    depth: number
    first: boolean
    last: boolean
  }
  const quoteLines = new Map<number, QuoteLine>()
  const calloutLines = new Set<number>()

  tree.iterate({
    from: 0,
    to,
    enter(node) {
      const name = node.name

      if (fmBoundary && node.to <= fmBoundary) return false
      // 手风琴整段跳过：标题行、正文、收尾 +++ 一律按源码显示
      if (rawLines.has(doc.lineAt(node.from).number)) return false
      // 时间线整段跳过：由整块渲染接管
      if (containerLines.has(doc.lineAt(node.from).number)) return false
      // 顶层 HTML 块（<style> / <p> / <iframe> / <div> 等）：整块交给 core 渲染，
      // 与预览一致（style 全局生效、iframe 嵌入、内联样式生效），不再显示裸标签源码
      if (name === 'HTMLBlock') {
        if (node.node.parent?.name !== 'Document') return
        // 光标在块内：保持源码可编辑
        if (selOverlaps(state, node.from, node.to)) return false
        if (!renderBlockHook) return false
        const firstLine = doc.lineAt(node.from)
        const lastLine = doc.lineAt(Math.max(node.from, node.to - 1))
        ranges.push(
          Decoration.replace({
            widget: new BlockRenderWidget(state.sliceDoc(firstLine.from, lastLine.to), firstLine.from),
            block: true
          }).range(firstLine.from, lastLine.to)
        )
        // 后续按行扫描的逻辑不进入块内（避免把 HTML 里的字符当成高亮/规格等语法）
        codeRanges.push({ from: firstLine.from, to: lastLine.to })
        return false
      }
      // 独立成段的媒体标签（<video>/<audio>）与文件链接：整块交给 core 渲染，
      // 与预览的播放器 / 文件卡片保持逐像素一致（规则同 mediaPlugin、fileCardPlugin）。
      // 只处理顶层段落，避免列表、引用里的链接被提升成卡片
      if (name === 'Paragraph') {
        if (node.node.parent?.name !== 'Document') return
        const firstLine = doc.lineAt(node.from)
        const lastLine = doc.lineAt(Math.max(node.from, node.to - 1))
        const lines: string[] = []
        for (let i = firstLine.number; i <= lastLine.number; i++) lines.push(doc.line(i).text)
        // 段内所有行都是媒体标签或都是文件链接才整块渲染（预览按整段转换）
        const media = lines.every(isMediaLine)
        const fileCard = !media && lines.every(isFileCardLine)
        if (!media && !fileCard) return
        // 光标在块内：保持源码可编辑
        if (selOverlaps(state, node.from, node.to)) return false
        if (!renderBlockHook) return false
        ranges.push(
          Decoration.replace({
            widget: new BlockRenderWidget(state.sliceDoc(firstLine.from, lastLine.to), firstLine.from),
            block: true
          }).range(firstLine.from, lastLine.to)
        )
        // 块内已有的行内装饰全部跳过；后续按行扫描的逻辑也不进入（与代码块一致）
        codeRanges.push({ from: firstLine.from, to: lastLine.to })
        // 预览里 .momark-media / .momark-file 上下各 1em（16px）外边距，由行外 spacer 承接
        if (firstLine.number > 1 && !prevBlank(firstLine.number)) {
          pushBeforeSpacer(firstLine.number, 16)
        }
        if (lastLine.number < doc.lines && !nextBlank(lastLine.number)) {
          ranges.push(
            Decoration.replace({ widget: new SpacerWidget(16), block: true }).range(
              doc.line(lastLine.number + 1).from
            )
          )
        }
        return false
      }
      if (name === 'FencedCode') {
        codeRanges.push({ from: node.from, to: node.to })
        // 光标在块内：整块原样显示 Markdown（``` 围栏、语言标记都不隐藏），方便直接改代码
        if (selOverlaps(state, node.from, node.to)) return false
        const first = doc.lineAt(node.from).number
        const last = doc.lineAt(node.to).number
        const firstLine = doc.line(first)
        const lastLine = doc.line(last)
        const source = state.sliceDoc(node.from, node.to)
        const fenceInfo = /^`{3,}[ \t]*([^\s`]+)/.exec(firstLine.text)?.[1] ?? ''

        // 带语言标记的围栏：整块交给 core 渲染（Shiki 高亮 / mermaid、echarts、graphviz、drawio 等图表）
        if (renderBlockHook && fenceInfo) {
          ranges.push(
            Decoration.replace({
              widget: new BlockRenderWidget(source, node.from),
              block: true
            }).range(firstLine.from, lastLine.to)
          )
          if (first > 1 && !prevBlank(first)) pushBeforeSpacer(first, 25.6)
          if (last < doc.lines && !nextBlank(last)) {
            ranges.push(
              Decoration.replace({ widget: new SpacerWidget(25.6), block: true }).range(doc.line(last + 1).from)
            )
          }
          return false
        }

        // 无语言（或光标在块内）：按行做代码观感，保留可编辑性
        for (let i = first; i <= last; i++) {
          const line = doc.line(i)
          const extra = i === first ? ' momark-wys-code-first' : i === last ? ' momark-wys-code-last' : ''
          ranges.push(Decoration.line({ class: `momark-wys-code${extra}` }).range(line.from))
        }
        // pre 的 1.6em 外边距走行间占位；紧邻空行时不再叠加
        if (first > 1 && !prevBlank(first)) pushBeforeSpacer(first, 25.6)
        if (last < doc.lines && !nextBlank(last)) {
          ranges.push(
            Decoration.replace({ widget: new SpacerWidget(25.6), block: true }).range(doc.line(last + 1).from)
          )
        }
        return
      }
      if (name === 'CodeInfo') {
        const lang = state.sliceDoc(node.from, node.to)
        ranges.push(Decoration.replace({ widget: new LangWidget(lang) }).range(node.from, node.to))
        return
      }
      if (name === 'CodeMark') {
        // 围栏 ``` 与行内反引号统一隐藏
        hideMark(node, doc, ranges, false)
        return
      }
      if (name.startsWith('ATXHeading')) {
        const level = Math.min(Math.max(Number(name.slice(-1)) || 1, 1), 6)
        const line = doc.lineAt(node.from)
        addLineClass(node.from, node.to, `momark-wys-h${level}`, doc, ranges)
        // 段间距插在行外（与预览 margin 一致），行盒只包住文字；紧邻空行时不再叠加
        const [before, after] = HEADING_SPACERS[level]
        if (line.number > 1 && !prevBlank(line.number)) pushBeforeSpacer(line.number, before)
        if (line.number < doc.lines && !nextBlank(line.number)) {
          const next = doc.line(line.number + 1)
          ranges.push(
            Decoration.replace({ widget: new SpacerWidget(after), block: true }).range(next.from)
          )
        }
        return
      }
      if (name === 'HeaderMark') {
        // 仅隐藏 ATX 的 # 记号（Setext 下划线不动）
        const parent = node.node.parent
        if (parent && /^ATXHeading/.test(parent.name)) hideMark(node, doc, ranges, true)
        return
      }
      if (name === 'Blockquote') {
        const firstL = doc.lineAt(node.from)
        const lastL = doc.lineAt(node.to)
        // 提示块：首行 > [!TYPE] 时按 callout 渲染（左条颜色随类型，规则同 core alertsPlugin）
        const alertMatch = /^\s*>\s*\[!([A-Z]+)\][ \t]?/.exec(firstL.text)
        const alertType =
          alertMatch && ['NOTE', 'TIP', 'IMPORTANT', 'WARNING', 'CAUTION'].includes(alertMatch[1])
            ? alertMatch[1].toLowerCase()
            : ''
        if (alertType) {
          const blockClass = `momark-wys-callout momark-wys-callout-${alertType}`
          for (let i = firstL.number; i <= lastL.number; i++) {
            const line = doc.line(i)
            const suffix =
              i === firstL.number
                ? ' momark-wys-callout-first'
                : i === lastL.number
                  ? ' momark-wys-callout-last'
                  : ''
            ranges.push(Decoration.line({ class: `${blockClass}${suffix}` }).range(line.from))
            calloutLines.add(i)
          }
        } else {
          // 普通引用：记录每行的引用层级，遍历结束后统一上色（避免同一行重复加装饰）
          for (let i = firstL.number; i <= lastL.number; i++) {
            const line = doc.line(i)
            const markers = /^\s*((?:>[ \t]?)+)/.exec(line.text)?.[1].match(/>/g)?.length ?? 0
            const prev = quoteLines.get(i)
            quoteLines.set(i, {
              depth: Math.max(prev?.depth ?? 0, markers || 1),
              first: (prev?.first ?? false) || i === firstL.number,
              last: (prev?.last ?? false) || i === lastL.number
            })
          }
        }
        // 把 [!TYPE] 拆开处理：方括号和叹号直接隐藏，中间的类型名保留并套成小标签。
        // 不用 widget——replace widget 在选区变化后会被 CodeMirror 丢掉且不重建（标签会凭空消失）
        if (alertMatch) {
          const markFrom = firstL.from + alertMatch[0].indexOf('[!')
          const markTo = firstL.from + alertMatch[0].length
          const wordFrom = markFrom + 2
          const wordTo = markTo - 1
          ranges.push(Decoration.replace({}).range(markFrom, wordFrom))
          ranges.push(Decoration.replace({}).range(wordTo, markTo))
          ranges.push(
            Decoration.mark({
              class: `momark-wys-callout-label momark-wys-callout-label-${alertType}`
            }).range(wordFrom, wordTo)
          )
        }
        // 外边距改由相邻行的内边距承接：块级 spacer 与引用行装饰同位置时，
        // CodeMirror 会把行装饰丢掉（引用行失去左条/底色），并且 spacer 是白底，
        // 会把外层引用的连续底色截断
        const gapBefore = alertType ? 'momark-wys-callout-gap-before' : 'momark-wys-quote-gap-before'
        const gapAfter = alertType ? 'momark-wys-callout-gap-after' : 'momark-wys-quote-gap-after'
        if (firstL.number > 1 && !prevBlank(firstL.number) && !quoteOnlyBlank(firstL.number - 1)) {
          ranges.push(
            Decoration.line({ class: gapBefore }).range(doc.line(firstL.number - 1).from)
          )
        }
        if (
          lastL.number < doc.lines &&
          !nextBlank(lastL.number) &&
          !quoteOnlyBlank(lastL.number + 1)
        ) {
          ranges.push(
            Decoration.line({ class: gapAfter }).range(doc.line(lastL.number + 1).from)
          )
        }
        return
      }
      if (name === 'QuoteMark') {
        hideMark(node, doc, ranges, true)
        return
      }
      if (name === 'ListMark') {
        // 预览的列表缩进按嵌套层级走（每层 1.5em）
        const li = node.node.parent
        const listType = li?.parent?.name
        const line = doc.lineAt(node.from)
        let depth = 0
        for (let p = li?.parent; p; p = p.parent) {
          if (p.name === 'BulletList' || p.name === 'OrderedList') depth++
        }
        if (depth > 1) {
          ranges.push(Decoration.line({ class: `momark-wys-li${Math.min(depth, 3)}` }).range(line.from))
        }
        const eatSpace = (): number => {
          let end = node.to
          while (end < line.to && /\s/.test(line.text[end - line.from])) end++
          return end
        }
        if (listType === 'BulletList') {
          if (li.getChild('TaskMarker')) {
            // 任务清单在预览里没有项目符号，记号整体隐藏
            ranges.push(Decoration.replace({}).range(node.from, eatSpace()))
          } else {
            ranges.push(Decoration.replace({ widget: new BulletWidget() }).range(node.from, node.to))
          }
        } else if (listType === 'OrderedList') {
          ranges.push(
            Decoration.replace({ widget: new NumWidget(state.sliceDoc(node.from, node.to)) }).range(
              node.from,
              node.to
            )
          )
        }
        return
      }
      if (name === 'TaskMarker') {
        if (!selOverlaps(state, node.from, node.to)) {
          const checked = state.sliceDoc(node.from, node.to).includes('x')
          ranges.push(Decoration.replace({ widget: new TaskWidget(checked, node.from) }).range(node.from, node.to))
        }
        return
      }
      if (name === 'StrongEmphasis') {
        ranges.push(Decoration.mark({ class: 'momark-wys-strong' }).range(node.from, node.to))
        return
      }
      if (name === 'Emphasis') {
        ranges.push(Decoration.mark({ class: 'momark-wys-em' }).range(node.from, node.to))
        return
      }
      if (name === 'Strikethrough') {
        ranges.push(Decoration.mark({ class: 'momark-wys-strike' }).range(node.from, node.to))
        return
      }
      if (name === 'InlineCode') {
        ranges.push(Decoration.mark({ class: 'momark-wys-code-inline' }).range(node.from, node.to))
        return
      }
      if (name === 'Link') {
        // [TOC] 是目录占位标记（预览会展开成目录），所见里保持 [TOC] 源码原样
        if (/^\[toc\]$/i.test(doc.sliceString(node.from, node.to))) return false
        // 脚注引用所在范围：同一行的多个 [^x] 会被上标语法并进一个 Link，
        // 整段保持源码，由 FootnoteRefWidget 逐段接管
        if (fnRefTouching(node.from, node.to)) return false
        // 定义行的标签（[^label]: …）不是引用，保持源码原样供编辑
        if (
          /^\[\^[^\]\s]+\]$/.test(doc.sliceString(node.from, node.to)) &&
          doc.lineAt(node.from).from === node.from &&
          doc.sliceString(node.to, node.to + 1) === ':'
        ) {
          return false
        }
        // 光标在链接内：回显源码方便改 URL
        if (!selOverlaps(state, node.from, node.to)) {
          ranges.push(Decoration.mark({ class: 'momark-wys-link' }).range(node.from, node.to))
        }
        return
      }
      if (name === 'URL') {
        const parent = node.node.parent
        if (parent?.name === 'Link') {
          ranges.push(Decoration.replace({}).range(node.from, node.to))
          return false
        }
        return
      }
      if (name === 'Autolink') {
        ranges.push(Decoration.mark({ class: 'momark-wys-link' }).range(node.from, node.to))
        return
      }
      if (name === 'HTMLTag') {
        // 段内 <br>：光标不在其中时渲染成换行（与预览一致），定位到标记时回显源码
        if (
          /^<br\s*\/?>$/i.test(doc.sliceString(node.from, node.to)) &&
          !selOverlaps(state, node.from, node.to)
        ) {
          ranges.push(Decoration.replace({ widget: new BrWidget() }).range(node.from, node.to))
        }
        return
      }
      if (name === 'Image') {
        if (!selOverlaps(state, node.from, node.to)) {
          const text = state.sliceDoc(node.from, node.to)
          const m = /^!\[([^\]]*)\]\(\s*<?([^)>]+?)>?(?:\s+"[^"]*")?\s*\)/.exec(text)
          if (m) {
            const line = doc.lineAt(node.from)
            let contentEnd = node.to
            let specShown = false
            // 图片后的属性规格（如 drawio 缩略图的 {data-type=drawio data-xml=…}）：
            // 预览由 markdown-it-attrs 消费掉不显示，所见里同样隐藏；光标停在规格内时回显源码
            const spec = /^\{([^{}\n]+)\}/.exec(doc.sliceString(node.to, line.to))
            if (spec && /(^|\s)[\w:-]+=/.test(spec[1])) {
              const specFrom = node.to
              const specTo = node.to + spec[0].length
              contentEnd = specTo
              if (selOverlaps(state, specFrom, specTo)) {
                specShown = true
              } else {
                ranges.push(Decoration.replace({}).range(specFrom, specTo))
              }
            }
            // 独占一行的图片：行盒贴合图片本身，
            // 预览的 1.6em 上下外边距记在图片行自身、相邻行的内边距上，
            // 避免图片行比图片自身高出一大截。
            // 底边距必须记在图片行（padding-bottom）：记到下一行时，点击图片下方
            // 这段留白会被 CodeMirror 判定成下一行（紧邻容器时尤其明显）
            const standalone =
              !specShown &&
              doc.sliceString(line.from, node.from).trim() === '' &&
              doc.sliceString(contentEnd, line.to).trim() === ''
            ranges.push(
              Decoration.replace({
                widget: new ImageWidget(m[2], m[1], standalone, node.from)
              }).range(node.from, node.to)
            )
            if (standalone) {
              standaloneImgLines.add(line.number)
              const classes = ['momark-wys-img-line']
              if (line.number < doc.lines && !nextBlank(line.number)) classes.push('momark-wys-img-gap-after')
              ranges.push(Decoration.line({ class: classes.join(' ') }).range(line.from))
              if (line.number > 1 && !prevBlank(line.number)) {
                ranges.push(
                  Decoration.line({ class: 'momark-wys-img-gap-before' }).range(
                    doc.line(line.number - 1).from
                  )
                )
              }
            }
          }
        }
        return false
      }
      if (name === 'HorizontalRule') {
        // 行级标类：行盒收紧（预览里 hr 元素框只有 1px），2.4em 外边距走行间占位
        const line = doc.lineAt(node.from)
        ranges.push(Decoration.line({ class: 'momark-wys-hr-line' }).range(line.from))
        if (!selOverlaps(state, node.from, node.to)) {
          ranges.push(Decoration.replace({ widget: new HrWidget() }).range(node.from, node.to))
        }
        if (line.number > 1 && !prevBlank(line.number)) pushBeforeSpacer(line.number, 38.4)
        if (line.number < doc.lines && !nextBlank(line.number)) {
          ranges.push(
            Decoration.replace({ widget: new SpacerWidget(38.4), block: true }).range(
              doc.line(line.number + 1).from
            )
          )
        }
        return false
      }
      if (name === 'Table') {
        if (!selOverlaps(state, node.from, node.to)) {
          const startLine = doc.lineAt(node.from)
          const endLine = doc.lineAt(node.to)
          // 表格与代码块/图表一样整块交给 core 渲染：
          // 单元格内的自定义语法（高亮配色、行内代码、<br> 等）都由预览管线处理，保证观感一致
          if (renderBlockHook) {
            ranges.push(
              Decoration.replace({
                widget: new BlockRenderWidget(state.sliceDoc(node.from, node.to), node.from),
                block: true
              }).range(startLine.from, endLine.to)
            )
            // 预览里表格上下各 25.6px 外边距；widget 的 margin 不参与量高，
            // 会让后续行的高度映射整体偏小、点击串行，改由行外 spacer 承接
            if (startLine.number > 1 && !prevBlank(startLine.number)) {
              pushBeforeSpacer(startLine.number, 25.6)
            }
            if (endLine.number < doc.lines && !nextBlank(endLine.number)) {
              ranges.push(
                Decoration.replace({ widget: new SpacerWidget(25.6), block: true }).range(
                  doc.line(endLine.number + 1).from
                )
              )
            }
          }
        }
        return false
      }
      if (name === 'Escape') {
        ranges.push(Decoration.replace({}).range(node.from, node.from + 1))
        return false
      }
      if (/^(Emphasis|Strikethrough|Link|Image)Mark$/.test(name)) {
        // LinkReference 里的「:」是脚注定义的分隔符，不是链接记号，必须保留
        if (node.node.parent?.name === 'LinkReference') return
        hideMark(node, doc, ranges, false)
        return
      }
      if (name === 'Superscript' || name === 'Subscript') {
        // 脚注引用里的 ^ 被当成了上标记号，别给它套上标样式
        if (fnRefTouching(node.from, node.to)) return false
        ranges.push(Decoration.mark({ class: name === 'Superscript' ? 'momark-wys-sup' : 'momark-wys-sub' }).range(node.from, node.to))
        return
      }
      if (name === 'SuperscriptMark' || name === 'SubscriptMark') {
        hideMark(node, doc, ranges, false)
        return
      }
    }
  })

  // 引用行：每行只加一个行装饰；第二层及以上按预览的嵌套结构追加内边距与额外的左条
  for (const [lineNo, info] of quoteLines) {
    if (calloutLines.has(lineNo)) continue
    const line = doc.line(lineNo)
    const depth = Math.min(info.depth, 3)
    const classes = ['momark-wys-quote']
    if (depth > 1) classes.push(`momark-wys-quote-${depth}`)
    if (info.first) classes.push('momark-wys-quote-first')
    if (info.last) classes.push('momark-wys-quote-last')
    ranges.push(Decoration.line({ class: classes.join(' ') }).range(line.from))
  }

  // 脚注定义行：原位渲染，字号与柔和色对齐预览文末的 .footnotes；
  // [^label]: 保留源码（可以改标签），只做弱化标记
  for (const lineNo of fnDefLines) {
    const line = doc.line(lineNo)
    ranges.push(Decoration.line({ class: 'momark-wys-fn-def' }).range(line.from))
    const m = /^ {0,3}(\[\^[^\]\s]+\]):/.exec(line.text)
    if (m) {
      const labelFrom = line.from + m[0].indexOf('[')
      ranges.push(
        Decoration.mark({ class: 'momark-wys-fn-label' }).range(
          labelFrom,
          labelFrom + m[1].length
        )
      )
    }
  }

  const inCode = (pos: number): boolean => codeRanges.some((r) => pos >= r.from && pos < r.to)

  // 未闭合围栏兜底：敲 ``` 的当下立即进入代码观感（lezer 要等闭合才给出节点）
  let fenceOpen = false
  for (let i = 1; i <= doc.lines; i++) {
    // 手风琴整段与 frontmatter 区按源码显示，不参与兜底（否则会把后面整篇当代码）
    if (rawLines.has(i)) continue
    const line = doc.line(i)
    if (fmBoundary && line.from < fmBoundary) continue
    const m = /^\s{0,3}(```+|~~~+)/.exec(line.text)
    if (!m) continue
    if (!fenceOpen && !codeRanges.some((r) => r.from <= line.from && r.to >= line.to)) {
      codeRanges.push({ from: line.from, to: doc.length })
      addLineClass(line.from, doc.length, 'momark-wys-code', doc, ranges)
      ranges.push(Decoration.replace({}).range(line.from + m.index, line.from + m.index + m[0].length))
    }
    fenceOpen = !fenceOpen
  }

  // 数学公式（momark 自定义语法，lezer 不解析）：块级 $$...$$ 与行内 $...$
  interface MathBlock {
    from: number
    to: number
  }
  const mathBlocks: MathBlock[] = []
  const inMath = (pos: number): boolean => mathBlocks.some((b) => pos >= b.from && pos <= b.to)

  for (let i = 1; i <= doc.lines; i++) {
    const line = doc.line(i)
    if (inCode(line.from) || inMath(line.from)) continue
    const idx = line.text.indexOf('$$')
    if (idx === -1) continue
    const close = line.text.indexOf('$$', idx + 2)
    if (close !== -1) {
      const tex = line.text.slice(idx + 2, close)
      const from = line.from + idx
      const to = line.from + close + 2
      // 光标进块时回显 $$ 源码；失焦或光标离开后自动渲染回来
      if (tex.trim() && !selOverlaps(state, from, to)) {
        ranges.push(Decoration.replace({ widget: new MathWidget(tex, true, from) }).range(from, to))
      }
      mathBlocks.push({ from: line.from, to: line.to })
      continue
    }
    // 多行块级：向后找闭合 $$
    let j = i + 1
    while (j <= doc.lines && !doc.line(j).text.includes('$$')) j++
    if (j > doc.lines) continue
    const endLine = doc.line(j)
    const endIdx = endLine.text.indexOf('$$')
    const tex = doc.sliceString(line.from + idx + 2, endLine.from + endIdx)
    if (tex.trim() && !selOverlaps(state, line.from, endLine.to)) {
      ranges.push(
        Decoration.replace({ widget: new MathWidget(tex, true, line.from), block: true }).range(
          line.from,
          endLine.to
        )
      )
      // 预览里块级公式上下各 27.2px 外边距。widget 自身的 margin 不计入 CodeMirror
      // 的量高，会让后续所有行的高度映射整体偏小、点击串行，必须改由行外 spacer 承接
      if (line.number > 1 && !prevBlank(line.number)) pushBeforeSpacer(line.number, 27.2)
      if (endLine.number < doc.lines && !nextBlank(endLine.number)) {
        ranges.push(
          Decoration.replace({ widget: new SpacerWidget(27.2), block: true }).range(
            doc.line(endLine.number + 1).from
          )
        )
      }
    }
    mathBlocks.push({ from: line.from, to: endLine.to })
    i = j
  }

  for (let i = 1; i <= doc.lines; i++) {
    const line = doc.line(i)
    if (inCode(line.from) || inMath(line.from)) continue
    const text = line.text
    if (!text.includes('$') || text.includes('$$')) continue
    const re = /\$([^$\n]+?)\$/g
    let m: RegExpExecArray | null
    while ((m = re.exec(text))) {
      if (m.index > 0 && text[m.index - 1] === '\\') continue
      const tex = m[1]
      // 排除首尾空白的伪公式与 $5 … $10 这类金额误判
      if (/^\s/.test(tex) || /\s$/.test(tex)) continue
      const prev = m.index > 0 ? text[m.index - 1] : ''
      const next = text[m.index + m[0].length] ?? ''
      if (/\d/.test(prev) && /\d/.test(next)) continue
      const from = line.from + m.index
      const to = from + m[0].length
      // 行内公式：光标进入时同样回显源码
      if (selOverlaps(state, from, to)) continue
      ranges.push(Decoration.replace({ widget: new MathWidget(tex, false, from) }).range(from, to))
    }
  }

  // 定义列表（markdown-it-deflist，lezer 不解析）：定义行的 `: ` 标记隐藏，
  // 整行按预览 dd 的 40px 左缩进；后续定义行（同属一条定义列表）不再校验术语行
  // 术语行必须是段落行：先收集段落覆盖的行（不能对行首做 resolveInner——
  // 段落里挂了行内语法树，解析会落进 mounted 树，看不到外层 Paragraph）
  const paraLines = new Set<number>()
  tree.iterate({
    from: 0,
    to,
    enter(node) {
      if (node.name !== 'Paragraph') return
      const a = doc.lineAt(node.from).number
      const b = doc.lineAt(Math.min(node.to, doc.length)).number
      for (let k = a; k <= b; k++) paraLines.add(k)
      return false
    }
  })
  let prevDefLine = -1
  for (let i = 1; i <= doc.lines; i++) {
    if (rawLines.has(i) || containerLines.has(i)) continue
    const line = doc.line(i)
    if (fmBoundary && line.from < fmBoundary) continue
    if (inCode(line.from) || inMath(line.from)) continue
    const m = /^( {0,3})([:~])[ \t]+/.exec(line.text)
    if (!m) continue
    // 定义行必须紧跟术语行（段落）或上一条定义行；单独出现的 `: ` 在预览里只是普通段落
    if (prevDefLine !== i - 1) {
      if (i === 1 || !paraLines.has(i - 1)) continue
    }
    prevDefLine = i
    ranges.push(Decoration.line({ class: 'momark-wys-dd' }).range(line.from))
    const markFrom = line.from + m[1].length
    const markTo = line.from + m[0].length
    if (!selOverlaps(state, markFrom, markTo)) {
      ranges.push(Decoration.replace({}).range(markFrom, markTo))
    }
  }

  // ==高亮== 与 =={规格}高亮==（momark 自定义语法，lezer 不解析）。
  // 规格解析规则与 core 的 setupHighlightColors 完全一致，非法规格整体不消费。
  for (let i = 1; i <= doc.lines; i++) {
    const line = doc.line(i)
    if (inCode(line.from) || inMath(line.from)) continue
    const text = line.text
    if (!text.includes('==')) continue
    const re = /==([^=\n]+)==/g
    let m: RegExpExecArray | null
    while ((m = re.exec(text))) {
      const from = line.from + m.index
      const to = from + m[0].length
      if (selOverlaps(state, from, to)) continue
      const inner = m[1]
      const specMatch = /^\{([^}]+)\}/.exec(inner)
      const contentStart = from + 2 + (specMatch?.[0].length ?? 0)
      if (
        specMatch &&
        contentStart < to - 2 &&
        inner.slice(specMatch[0].length).trim() &&
        parseHlSpec(specMatch[1])
      ) {
        const spec = parseHlSpec(specMatch[1])!
        const classes = ['momark-wys-hl']
        if (spec.palette) classes.push(`momark-wys-hl-${spec.palette}`)
        if (spec.fgMode) classes.push('momark-wys-hl--fg')
        if (spec.fsMode) classes.push('momark-wys-hl-fs')
        ranges.push(
          Decoration.mark({
            class: classes.join(' '),
            attributes: spec.style ? { style: spec.style } : undefined
          }).range(contentStart, to - 2)
        )
        // =={规格} 与 == 记号隐藏
        ranges.push(Decoration.replace({}).range(from, contentStart))
        ranges.push(Decoration.replace({}).range(to - 2, to))
        if (spec.align) {
          // align 规格由段落承接（与 core 的 setupAlignSpec 一致）
          ranges.push(Decoration.line({ class: `momark-wys-align-${spec.align}` }).range(line.from))
        }
        continue
      }
      ranges.push(Decoration.mark({ class: 'momark-wys-hl' }).range(from + 2, to - 2))
      ranges.push(Decoration.replace({}).range(from, from + 2))
      ranges.push(Decoration.replace({}).range(to - 2, to))
    }
  }

  // emoji 短代码（markdown-it-emoji 的 full 词表）：与预览一致把 :name: 直接渲染成
  // emoji 字符；光标停在短代码内时回显源码便于修改。行内代码、链接地址里不转换。
  for (let i = 1; i <= doc.lines; i++) {
    if (rawLines.has(i) || containerLines.has(i)) continue
    const line = doc.line(i)
    if (fmBoundary && line.from < fmBoundary) continue
    if (inCode(line.from) || inMath(line.from)) continue
    if (!line.text.includes(':')) continue
    for (const m of line.text.matchAll(/:([a-z0-9_+-]+):/g)) {
      const char = emojiDefs[m[1]]
      if (!char) continue
      const from = line.from + (m.index ?? 0)
      const to = from + m[0].length
      const name = tree.resolveInner(from + 1).name
      if (name === 'InlineCode' || name === 'URL') continue
      if (selOverlaps(state, from, to)) continue
      ranges.push(Decoration.replace({ widget: new EmojiWidget(char, from) }).range(from, to))
    }
  }

  // 段落 / 标题末尾的 {align:…} 规格（与 core 的 setupAlignSpec 一致）：
  // 整行承接对齐，规格源码隐藏；光标停在规格内时回显便于修改
  for (let i = 1; i <= doc.lines; i++) {
    if (rawLines.has(i) || containerLines.has(i)) continue
    const line = doc.line(i)
    if (inCode(line.from) || inMath(line.from)) continue
    if (!line.text.includes('{align:')) continue
    // 列表项 / 表格行里的规格不提升为整行对齐（预览只处理段落与标题）
    if (/^\s*(?:[-*+]\s|\d+[.)]\s|\|)/.test(line.text)) continue
    const m = /\s*\{align:(left|center|right)\}\s*$/.exec(line.text)
    if (!m) continue
    const specFrom = line.from + m.index
    const specTo = specFrom + m[0].length
    if (tree.resolveInner(specFrom).name === 'InlineCode') continue
    ranges.push(Decoration.line({ class: `momark-wys-align-${m[1]}` }).range(line.from))
    if (!selOverlaps(state, specFrom, specTo)) {
      ranges.push(Decoration.replace({}).range(specFrom, specTo))
    }
  }

  // 块级属性规格（markdown-it-attrs）：段落/标题末尾的 {.cls #id key=value …}
  // 预览把它消费成块属性不再显示，所见里同样隐藏源码，并把 class 落到行上
  const ATTRS_END = /(^|\s)\{([^{}\n]*)\}\s*$/
  const isAttrsSpec = (content: string): boolean => {
    const stripped = content.trim().replace(/=\s*("[^"]*"|'[^']*')/g, '="v"')
    if (!stripped) return false
    return stripped
      .split(/\s+/)
      .every(
        (part) => /^[.#][\w-]+$/.test(part) || /^[\w-]+(=("[^"]*"|'[^']*'|\S+))?$/.test(part)
      )
  }
  for (let i = 1; i <= doc.lines; i++) {
    if (rawLines.has(i) || containerLines.has(i)) continue
    const line = doc.line(i)
    if (fmBoundary && line.from < fmBoundary) continue
    if (inCode(line.from) || inMath(line.from)) continue
    if (!line.text.includes('{')) continue
    const m = ATTRS_END.exec(line.text)
    if (!m || !isAttrsSpec(m[2])) continue
    // 列表项 / 表格行里的规格不提升为整行属性（预览只处理段落与标题）
    if (/^\s*(?:[-*+]\s|\d+[.)]\s|\|)/.test(line.text)) continue
    const specFrom = line.from + m.index + m[1].length
    const specTo = line.from + m.index + m[0].trimEnd().length
    if (tree.resolveInner(specFrom).name === 'InlineCode') continue
    const classes = Array.from(m[2].matchAll(/(?:^|\s)\.([\w-]+)/g), (x) => x[1])
    if (classes.length) ranges.push(Decoration.line({ class: classes.join(' ') }).range(line.from))
    if (!selOverlaps(state, specFrom, specTo)) {
      ranges.push(Decoration.replace({}).range(specFrom, specTo))
    }
  }

  // ::: 容器整块渲染。和其他块级 widget 一样：光标在块内时回显 ::: 源码，
  // 移开后再整块渲染回去
  if (renderBlockHook) {
    for (const block of containerBlocks) {
      if (selOverlaps(state, block.from, block.to)) continue
      ranges.push(
        Decoration.replace({
          widget: new BlockRenderWidget(block.source, block.from),
          block: true
        }).range(block.from, block.to)
      )
      // 预览里各容器块有专属上下外边距；块内首末子元素的外边距被清零，
      // 这里用行外 spacer 补回同样的呼吸感（对齐容器无边距，不需要）
      if (!block.spacing) continue
      const firstL = doc.lineAt(block.from).number
      const lastL = doc.lineAt(block.to).number
      if (firstL > 1 && !prevBlank(firstL)) pushBeforeSpacer(firstL, block.spacing)
      if (lastL < doc.lines && !nextBlank(lastL)) {
        ranges.push(
          Decoration.replace({ widget: new SpacerWidget(block.spacing), block: true }).range(
            doc.line(lastL + 1).from
          )
        )
      }
    }
    // 手风琴：整块渲染成 <details>（预览同款折叠块），光标在块内时回显 +++ 源码
    for (const block of accordionBlocks) {
      if (selOverlaps(state, block.from, block.to)) continue
      ranges.push(
        Decoration.replace({
          widget: new BlockRenderWidget(block.source, block.from),
          block: true
        }).range(block.from, block.to)
      )
      // 预览 .momark-accordion 上下各 1.2em（19.2px）外边距，由行外 spacer 承接
      const firstL = doc.lineAt(block.from).number
      const lastL = doc.lineAt(block.to).number
      if (firstL > 1 && !prevBlank(firstL)) pushBeforeSpacer(firstL, 19.2)
      if (lastL < doc.lines && !nextBlank(lastL)) {
        ranges.push(
          Decoration.replace({ widget: new SpacerWidget(19.2), block: true }).range(
            doc.line(lastL + 1).from
          )
        )
      }
    }
  }

  return RangeSet.of(ranges, true)
}

/**
 * 所见即所得装饰集：文档或选区变化时重建。
 * 由 StateField 经 facet 直接提供——这是跨行 replace / block 装饰的唯一合法通道
 * （ViewPlugin 与 compute 函数式提供会被 CodeMirror 拒绝）。
 */
const decorationsField = StateField.define<DecorationSet>({
  create: (state) => buildDecorations(state),
  update(value, tr) {
    // reconfigured：compartment 切换（模式开关/解析器换 GFM）时树会变，必须重建
    // focusEffect：失焦后要把光标回显的源码重新渲染回成品
    if (
      !tr.docChanged &&
      !tr.selection &&
      !tr.reconfigured &&
      !tr.effects.some((effect) => effect.is(focusEffect))
    ) {
      return value
    }
    return buildDecorations(tr.state)
  },
  provide: (f) => EditorView.decorations.from(f)
})

/** 收尾记号被隐藏的行内样式：点在文字右侧时光标会停在记号之前，需要挪到记号之后 */
const INLINE_MARK_END = new Set(['StrongEmphasis', 'Emphasis', 'Strikethrough'])

/**
 * 隐藏的收尾记号（**、*、~~）宽度为零，点在文字右侧空白处时 CodeMirror 会把光标
 * 算在「文字末尾、记号之前」，接着输入就跑到加粗 / 斜体里面。
 * 这里在单击结束时把落在文字右侧的光标挪到整组分隔记号之后；点在文字上仍保留原来的落点。
 */
function fixInlineMarkTailClick(view: EditorView, event: MouseEvent): void {
  if (event.button !== 0 || event.shiftKey || event.metaKey || event.ctrlKey || event.altKey) return
  const sel = view.state.selection.main
  if (!sel.empty) return
  const state = view.state
  const pos = sel.head
  const tree = syntaxTree(state)
  const inner = tree.resolveInner(pos, -1)
  if (!INLINE_MARK_END.has(inner.name) || pos !== inner.to - (inner.name === 'Emphasis' ? 1 : 2)) return
  // 点击位置在文字右边界内（点的是字本身）就保持不动，只在点右侧空白时外移
  const coords = view.coordsAtPos(pos)
  if (!coords || event.clientX <= coords.left) return
  // 粗斜体等嵌套样式：连同外层连续的分隔记号一起跳过
  let end = inner.to
  for (let parent = inner.parent; parent; parent = parent.parent) {
    if (!INLINE_MARK_END.has(parent.name) || parent.to <= end) break
    if (!/^[*_~]+$/.test(state.sliceDoc(end, parent.to))) break
    end = parent.to
  }
  view.dispatch({ selection: { anchor: end } })
}

export const wysiwyg: Extension = [
  focusField,
  decorationsField,
  EditorView.domEventHandlers({
    focus: (_event, view) => {
      view.dispatch({ effects: focusEffect.of(true) })
      return false
    },
    blur: (_event, view) => {
      view.dispatch({ effects: focusEffect.of(false) })
      return false
    },
    mouseup: (event, view) => {
      fixInlineMarkTailClick(view, event)
      return false
    }
  })
]

