/**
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
  StateField,
  type Extension,
  type Range,
  type Text
} from '@codemirror/state'
import type { Element, MarkdownConfig } from '@lezer/markdown'
import type { SyntaxNodeRef } from '@lezer/common'
import katex from 'katex'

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
    readonly alt: string
  ) {
    super()
  }
  eq(other: ImageWidget) {
    return other.src === this.src && other.alt === this.alt
  }
  toDOM() {
    const img = document.createElement('img')
    img.className = 'momark-wys-img'
    img.src = this.src
    img.alt = this.alt
    img.title = this.alt
    img.draggable = false
    return img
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

class MathWidget extends WidgetType {
  constructor(
    readonly tex: string,
    readonly display: boolean
  ) {
    super()
  }
  eq(other: MathWidget) {
    return other.tex === this.tex && other.display === this.display
  }
  toDOM() {
    const span = document.createElement('span')
    span.className = this.display ? 'momark-wys-math momark-wys-math--block' : 'momark-wys-math'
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

interface TableData {
  header: string[]
  rows: string[][]
  aligns: string[]
}

class TableWidget extends WidgetType {
  constructor(readonly data: TableData) {
    super()
  }
  eq(other: TableWidget) {
    return JSON.stringify(other.data) === JSON.stringify(this.data)
  }
  toDOM() {
    const wrap = document.createElement('div')
    wrap.className = 'momark-wys-table-wrap'
    const table = document.createElement('table')
    table.className = 'momark-wys-table'
    const thead = document.createElement('thead')
    const headRow = document.createElement('tr')
    this.data.header.forEach((cell, i) => {
      const th = document.createElement('th')
      th.textContent = cell
      if (this.data.aligns[i]) th.style.textAlign = this.data.aligns[i]
      headRow.appendChild(th)
    })
    thead.appendChild(headRow)
    const tbody = document.createElement('tbody')
    for (const row of this.data.rows) {
      const tr = document.createElement('tr')
      this.data.header.forEach((_, i) => {
        const td = document.createElement('td')
        td.textContent = row[i] ?? ''
        if (this.data.aligns[i]) td.style.textAlign = this.data.aligns[i]
        tr.appendChild(td)
      })
      tbody.appendChild(tr)
    }
    table.appendChild(thead)
    table.appendChild(tbody)
    wrap.appendChild(table)
    return wrap
  }
}

/* ---------- 装饰构建 ---------- */

/** 选区压在范围内时回显源码（与 Obsidian/Arya 的「点进去编辑源码」一致） */
function selOverlaps(state: EditorState, from: number, to: number): boolean {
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
    } else if ((kind === 'bg' || !divider) && HEX_COLOR_RE.test(value)) {
      // 裸色值按背景色处理（兼容旧语法）
      style += `background-color:${value};`
    } else if (!divider && HL_PALETTE[value]) {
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
  constructor(readonly source: string, readonly from: number) {
    super()
  }
  eq(other: BlockRenderWidget) {
    return other.source === this.source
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
    // 点一下即把光标放进块首，装饰随之拆除、原样回显源码
    box.addEventListener('mousedown', (event) => {
      event.preventDefault()
      view.focus()
      view.dispatch({ selection: { anchor: this.from } })
    })
    const cached = blockHtmlCache.get(this.source)
    const fill = (html: string): void => {
      box.innerHTML = html
      try {
        enhanceBlockHook?.(box)
      } catch {
        /* 图表增强失败时保留代码原文 */
      }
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
      if (box.isConnected) fill(html)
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

/** 标题前后的段间距（预览 margin 与段落 1.05em 塌陷合并后的值）：[前, 后] */
const HEADING_SPACERS: Record<number, [number, number]> = {
  1: [57.8, 21.3],
  2: [45.6, 16.8],
  3: [38, 16.8],
  4: [32.8, 16.8],
  5: [30.4, 16.8],
  6: [30.4, 16.8]
}

function parsePipeTable(text: string): TableData | null {  const lines = text.split('\n').filter((l) => l.trim().length > 0)
  if (lines.length < 2) return null
  const splitRow = (l: string): string[] =>
    l
      .trim()
      .replace(/^\|/, '')
      .replace(/\|$/, '')
      .split('|')
      .map((c) => c.trim())
  const header = splitRow(lines[0])
  const aligns = splitRow(lines[1]).map((c) => {
    const left = c.startsWith(':')
    const right = c.endsWith(':')
    return left && right ? 'center' : left ? 'left' : right ? 'right' : ''
  })
  const rows = lines.slice(2).map(splitRow)
  return { header, rows, aligns }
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

  // 手风琴（+++ 标题 … +++）：开合规则同 core accordionPlugin。
  // 标题行渲染成 summary（三角 + 加粗 + 淡底），正文照常渲染，收尾 +++ 隐藏。
  const accHead = new Set<number>()
  const accTail = new Set<number>()
  for (let i = 1, open = 0; i <= doc.lines; i++) {
    const text = doc.line(i).text
    if (!/^\+\+\+[ \t]*/.test(text)) continue
    // 裸 +++ 一律当收尾；没有配对的开头时才当标题行
    if (open && /^\+\+\+[ \t]*$/.test(text)) {
      accTail.add(i)
      open = 0
    } else if (!open) {
      open = i
      accHead.add(i)
    }
  }

  tree.iterate({
    from: 0,
    to,
    enter(node) {
      const name = node.name

      if (fmBoundary && node.to <= fmBoundary) return false
      // 手风琴的标题行 / 收尾行由下面统一处理，这里不再生成装饰
      const lineNo = doc.lineAt(node.from).number
      if (accHead.has(lineNo) || accTail.has(lineNo)) return false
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
          if (first > 1 && !prevBlank(first)) {
            ranges.push(
              Decoration.replace({ widget: new SpacerWidget(25.6), block: true }).range(firstLine.from)
            )
          }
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
        if (first > 1 && !prevBlank(first)) {
          ranges.push(
            Decoration.replace({ widget: new SpacerWidget(25.6), block: true }).range(firstLine.from)
          )
        }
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
        if (line.number > 1 && !prevBlank(line.number)) {
          ranges.push(
            Decoration.replace({ widget: new SpacerWidget(before), block: true }).range(line.from)
          )
        }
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
        const blockClass = alertType ? `momark-wys-callout momark-wys-callout-${alertType}` : 'momark-wys-quote'
        for (let i = firstL.number; i <= lastL.number; i++) {
          const line = doc.line(i)
          const suffix =
            i === firstL.number
              ? alertType
                ? ' momark-wys-callout-first'
                : ' momark-wys-quote-first'
              : i === lastL.number
                ? alertType
                  ? ' momark-wys-callout-last'
                  : ' momark-wys-quote-last'
                : ''
          ranges.push(Decoration.line({ class: `${blockClass}${suffix}` }).range(line.from))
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
        // 外边距走行间占位（callout 1.5em / 引用 1.4em）；紧邻空行时不再叠加
        const margin = alertType ? 24 : 22.4
        if (firstL.number > 1 && !prevBlank(firstL.number)) {
          ranges.push(
            Decoration.replace({ widget: new SpacerWidget(margin), block: true }).range(firstL.from)
          )
        }
        if (lastL.number < doc.lines && !nextBlank(lastL.number)) {
          const next = doc.line(lastL.number + 1)
          ranges.push(
            Decoration.replace({ widget: new SpacerWidget(margin), block: true }).range(next.from)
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
      if (name === 'Image') {
        if (!selOverlaps(state, node.from, node.to)) {
          const text = state.sliceDoc(node.from, node.to)
          const m = /^!\[([^\]]*)\]\(\s*<?([^)>]+?)>?(?:\s+"[^"]*")?\s*\)/.exec(text)
          if (m) {
            ranges.push(
              Decoration.replace({ widget: new ImageWidget(m[2], m[1]) }).range(node.from, node.to)
            )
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
        if (line.number > 1 && !prevBlank(line.number)) {
          ranges.push(
            Decoration.replace({ widget: new SpacerWidget(38.4), block: true }).range(line.from)
          )
        }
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
          const data = parsePipeTable(state.sliceDoc(node.from, node.to))
          if (data) {
            const startLine = doc.lineAt(node.from)
            const endLine = doc.lineAt(node.to)
            ranges.push(
              Decoration.replace({ widget: new TableWidget(data), block: true }).range(
                startLine.from,
                endLine.to
              )
            )
          }
        }
        return false
      }
      if (name === 'Escape') {
        ranges.push(Decoration.replace({}).range(node.from, node.from + 1))
        return false
      }
      if (/^(Emphasis|Strikethrough|Link|Image)Mark$/.test(name)) {
        hideMark(node, doc, ranges, false)
        return
      }
      if (name === 'Superscript' || name === 'Subscript') {
        ranges.push(Decoration.mark({ class: name === 'Superscript' ? 'momark-wys-sup' : 'momark-wys-sub' }).range(node.from, node.to))
        return
      }
      if (name === 'SuperscriptMark' || name === 'SubscriptMark') {
        hideMark(node, doc, ranges, false)
        return
      }
    }
  })

  const inCode = (pos: number): boolean => codeRanges.some((r) => pos >= r.from && pos < r.to)

  // 未闭合围栏兜底：敲 ``` 的当下立即进入代码观感（lezer 要等闭合才给出节点）
  let fenceOpen = false
  for (let i = 1; i <= doc.lines; i++) {
    // 标题行 / 收尾行不参与兜底扫描
    if (accHead.has(i) || accTail.has(i)) continue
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
      // 单行块级公式：始终渲染（不随光标拆除——replace widget 被拆掉后
      // CodeMirror 不会重建，公式会永久退回 $$ 源码）
      if (tex.trim()) {
        ranges.push(Decoration.replace({ widget: new MathWidget(tex, true) }).range(from, to))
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
    if (tex.trim()) {
      ranges.push(
        Decoration.replace({ widget: new MathWidget(tex, true), block: true }).range(
          line.from,
          endLine.to
        )
      )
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
      // 行内公式同样始终渲染，避免 replace widget 被光标拆掉后不再重建
      ranges.push(Decoration.replace({ widget: new MathWidget(tex, false) }).range(from, to))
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

  // 手风琴标题 / 收尾：标题行隐藏 +++ 记号并套 summary 样式，收尾行整行隐藏
  for (const n of accHead) {
    const line = doc.line(n)
    const head = /^\+\+\+[ \t]*/.exec(line.text)
    if (!head) continue
    ranges.push(Decoration.line({ class: 'momark-wys-acc-head' }).range(line.from))
    ranges.push(Decoration.replace({}).range(line.from, line.from + head[0].length))
  }
  for (const n of accTail) {
    const line = doc.line(n)
    ranges.push(Decoration.replace({}).range(line.from, line.to))
    ranges.push(Decoration.line({ class: 'momark-wys-acc-tail' }).range(line.from))
  }

  return RangeSet.of(ranges, true)
}

/**
 * 所见即所得装饰集：文档或选区变化时重建。
 * 由 StateField 经 facet 直接提供——这是跨行 replace / block 装饰的唯一合法通道
 * （ViewPlugin 与 compute 函数式提供会被 CodeMirror 拒绝）。
 */
export const wysiwyg: Extension = StateField.define<DecorationSet>({
  create: (state) => buildDecorations(state),
  update(value, tr) {
    // reconfigured：compartment 切换（模式开关/解析器换 GFM）时树会变，必须重建
    if (!tr.docChanged && !tr.selection && !tr.reconfigured) return value
    return buildDecorations(tr.state)
  },
  provide: (f) => EditorView.decorations.from(f)
})
