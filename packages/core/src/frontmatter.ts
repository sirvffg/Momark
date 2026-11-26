import type { MomarkMeta } from './types'

interface FrontmatterResult {
  frontmatter: string
  meta: MomarkMeta
  content: string
  /** 被剥离的 frontmatter 行数，用于把 Markdown 行号还原到原文 */
  lineOffset: number
}

function parseScalar(raw: string): unknown {
  const value = raw.trim()
  if (!value) return ''
  if (value.startsWith('[') && value.endsWith(']')) {
    return value
      .slice(1, -1)
      .split(',')
      .map((item) => parseScalar(item))
      .filter((item) => item !== '')
  }
  if (
    (value.startsWith('"') && value.endsWith('"')) ||
    (value.startsWith("'") && value.endsWith("'"))
  ) {
    return value.slice(1, -1)
  }
  if (value === 'true') return true
  if (value === 'false') return false
  if (value === 'null' || value === '~') return null
  if (/^-?\d+(\.\d+)?$/.test(value)) return Number(value)
  return value
}

/** 轻量 YAML 子集解析：标量、行内数组、`- ` 列表，够博客 frontmatter 使用 */
function parseYamlLite(source: string): MomarkMeta {
  const meta: MomarkMeta = {}
  const lines = source.split(/\r?\n/)
  let currentKey = ''

  for (const line of lines) {
    if (!line.trim() || line.trim().startsWith('#')) continue

    const listItem = /^\s*-\s+(.*)$/.exec(line)
    if (listItem && currentKey) {
      const existing = meta[currentKey]
      const list = Array.isArray(existing) ? existing : []
      list.push(parseScalar(listItem[1]))
      meta[currentKey] = list
      continue
    }

    const pair = /^([^:\s][^:]*):\s*(.*)$/.exec(line)
    if (!pair) continue
    currentKey = pair[1].trim()
    meta[currentKey] = parseScalar(pair[2])
  }

  return meta
}

export function splitFrontmatter(source: string): FrontmatterResult {
  const text = (source ?? '').replace(/^\uFEFF/, '')
  const matched = /^\s*---\r?\n([\s\S]*?)\r?\n---\r?\n?/.exec(text)
  if (!matched) {
    return { frontmatter: '', meta: {}, content: text, lineOffset: 0 }
  }
  return {
    frontmatter: matched[1],
    meta: parseYamlLite(matched[1]),
    content: text.slice(matched[0].length),
    lineOffset: matched[0].split(/\r?\n/).length - 1
  }
}
