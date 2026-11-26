import katex from 'katex'
import type MarkdownIt from 'markdown-it'

function escapeHtml(value: string): string {
  return value.replace(/[&<>"]/g, (char) => {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[char] ?? char
  })
}

/** 单个公式渲染，出错时保留原文而不是整篇失败 */
export function renderMath(source: string, displayMode: boolean): string {
  try {
    return katex.renderToString(source.trim(), {
      displayMode,
      throwOnError: false,
      strict: 'ignore',
      trust: false,
      output: 'htmlAndMathml'
    })
  } catch {
    return `<code class="momark-math__error">${escapeHtml(source)}</code>`
  }
}

const DOLLAR = 0x24
const BACKSLASH = 0x5c
const NEWLINE = 0x0a

function mathInline(state: any, silent: boolean): boolean {
  const start = state.pos
  if (state.src.charCodeAt(start) !== DOLLAR) return false
  // $$ 交给块级规则，行内不处理
  if (state.src.charCodeAt(start + 1) === DOLLAR) return false

  let end = start + 1
  while (end < state.posMax) {
    const code = state.src.charCodeAt(end)
    if (code === BACKSLASH) {
      end += 2
      continue
    }
    if (code === NEWLINE) return false
    if (code === DOLLAR) break
    end += 1
  }

  if (end >= state.posMax || state.src.charCodeAt(end) !== DOLLAR) return false

  const content = state.src.slice(start + 1, end)
  // 开闭 $ 紧贴空白时视为普通美元符号，避免把「$5 到 $10」当成公式
  if (!content.trim() || /^\s/.test(content) || /\s$/.test(content)) return false

  if (!silent) {
    const token = state.push('math_inline', 'span', 0)
    token.content = content
    token.markup = '$'
  }

  state.pos = end + 1
  return true
}

function mathBlock(state: any, startLine: number, endLine: number, silent: boolean): boolean {
  const start = state.bMarks[startLine] + state.tShift[startLine]
  const max = state.eMarks[startLine]
  if (state.src.slice(start, start + 2) !== '$$') return false
  if (state.sCount[startLine] - state.blkIndent >= 4) return false

  const firstLine = state.src.slice(start + 2, max)
  const sameLine = firstLine.indexOf('$$')
  let content = ''
  let nextLine = startLine

  if (sameLine >= 0) {
    if (firstLine.slice(sameLine + 2).trim()) return false
    content = firstLine.slice(0, sameLine)
  } else {
    const buffer: string[] = [firstLine]
    let found = false
    nextLine = startLine + 1
    while (nextLine < endLine) {
      const lineStart = state.bMarks[nextLine] + state.tShift[nextLine]
      const lineEnd = state.eMarks[nextLine]
      const line = state.src.slice(lineStart, lineEnd)
      const index = line.indexOf('$$')
      if (index >= 0) {
        if (line.slice(index + 2).trim()) return false
        buffer.push(line.slice(0, index))
        found = true
        break
      }
      buffer.push(line)
      nextLine += 1
    }
    if (!found) return false
    content = buffer.join('\n')
  }

  if (!content.trim()) return false
  if (silent) return true

  const token = state.push('math_block', 'div', 0)
  token.block = true
  token.content = content
  token.markup = '$$'
  token.map = [startLine, nextLine + 1]
  state.line = nextLine + 1
  return true
}

export function mathPlugin(md: MarkdownIt): void {
  md.inline.ruler.after('escape', 'math_inline', mathInline)
  md.block.ruler.before('fence', 'math_block', mathBlock, {
    alt: ['paragraph', 'reference', 'blockquote', 'list']
  })

  md.renderer.rules.math_inline = (tokens, index) =>
    `<span class="momark-math momark-math--inline">${renderMath(tokens[index].content, false)}</span>`
  md.renderer.rules.math_block = (tokens, index) =>
    `<div class="momark-math momark-math--block">${renderMath(tokens[index].content, true)}</div>\n`
}
