import MarkdownIt from 'markdown-it'
import anchor from 'markdown-it-anchor'
import attrs from 'markdown-it-attrs'
import container from 'markdown-it-container'
import deflist from 'markdown-it-deflist'
import { full as emoji } from 'markdown-it-emoji'
// markdown-it-emoji 的 full 词表（名称 → 字符），向外导出供所见模式复用同一份数据
// @ts-expect-error 该子路径没有类型声明
import emojiDefs from 'markdown-it-emoji/lib/data/full.mjs'
import footnote from 'markdown-it-footnote'
import linkAttributes from 'markdown-it-link-attributes'
import mark from 'markdown-it-mark'
import sub from 'markdown-it-sub'
import sup from 'markdown-it-sup'
import taskLists from 'markdown-it-task-lists'
import { fromHighlighter } from '@shikijs/markdown-it/core'
import { createHighlighterCore } from 'shiki/core'
import { createOnigurumaEngine } from 'shiki/engine/oniguruma'
import { getWasmInstance } from 'shiki/wasm'
import themeLight from '@shikijs/themes/github-light'
import themeDark from '@shikijs/themes/github-dark'
import DOMPurify from 'isomorphic-dompurify'

import { splitFrontmatter } from './frontmatter'
import { LANG_LOADERS } from './langs'
import { mathPlugin } from './math'
import { slugify } from './slugger'
import { countStats } from './stats'
import type {
  MomarkEnhanceOptions,
  MomarkExtensions,
  MomarkInstance,
  MomarkMermaidTheme,
  MomarkOptions,
  RenderResult,
  ResolvedOptions,
  TocItem
} from './types'

/** markdown-it-emoji 的 full 词表：`:name:` → emoji 字符 */
export { emojiDefs }

const CALLOUT_LABELS: Record<string, string> = {
  note: '注意',
  tip: '提示',
  warning: '警告',
  danger: '危险'
}

const CODE_SEGMENT = /(```[\s\S]*?```|~~~[\s\S]*?~~~|`[^`\n]*`)/g

function resolveOptions(options: MomarkOptions = {}): ResolvedOptions {
  const extensions: Required<MomarkExtensions> = {
    mark: true,
    sup: true,
    sub: true,
    emoji: true,
    footnote: true,
    taskLists: true,
    attrs: true,
    deflist: true,
    ...(options.extensions ?? {})
  }
  return {
    allowHtml: options.allowHtml ?? true,
    htmlWhiteList: options.htmlWhiteList ?? [],
    breaks: options.breaks ?? true,
    highlight: options.highlight ?? true,
    sanitize: options.sanitize ?? true,
    externalLinks: options.externalLinks ?? true,
    customRules: options.customRules ?? '',
    math: options.math ?? true,
    drawio: options.drawio ?? true,
    drawioEditable: options.drawioEditable ?? false,
    drawioBaseUrl: options.drawioBaseUrl || '/drawio',
    drawioEditorUrl: options.drawioEditorUrl || '',
    abcjsUrl: options.abcjsUrl || DEFAULT_ABCJS_URL,
    graphvizUrl: options.graphvizUrl || DEFAULT_GRAPHVIZ_URL,
    echartsUrl: options.echartsUrl || DEFAULT_ECHARTS_URL,
    jszipUrl: options.jszipUrl || DEFAULT_JSZIP_URL,
    docxPreviewUrl: options.docxPreviewUrl || DEFAULT_DOCX_PREVIEW_URL,
    xlsxUrl: options.xlsxUrl || DEFAULT_XLSX_URL,
    pptxPreviewUrl: options.pptxPreviewUrl || DEFAULT_PPTX_PREVIEW_URL,
    codeTheme: {
      light: options.codeTheme?.light || 'github-light',
      dark: options.codeTheme?.dark || 'github-dark'
    },
    mermaidTheme: {
      light: options.mermaidTheme?.light || 'default',
      dark: options.mermaidTheme?.dark || 'dark'
    },
    extensions
  }
}

function escapeHtml(value: string): string {
  return value.replace(/[&<>"]/g, (char) => {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[char] ?? char
  })
}

/** 只处理代码块之外的文本，避免把代码里的 `==`、`~` 改坏 */
function transformOutsideCode(text: string, transform: (segment: string) => string): string {
  let output = ''
  let lastIndex = 0
  CODE_SEGMENT.lastIndex = 0
  let matched: RegExpExecArray | null

  while ((matched = CODE_SEGMENT.exec(text)) !== null) {
    output += transform(text.slice(lastIndex, matched.index))
    output += matched[0]
    lastIndex = CODE_SEGMENT.lastIndex
  }

  output += transform(text.slice(lastIndex))
  return output
}

function applyCustomRules(text: string, rules: string): string {
  if (!rules.trim()) return text
  return transformOutsideCode(text, (segment) => {
    let output = segment
    for (const line of rules.split(/\r?\n/)) {
      const divider = line.indexOf('=>')
      if (divider <= 0) continue
      const from = line.slice(0, divider).trim()
      const to = line.slice(divider + 2).trim()
      if (from) output = output.split(from).join(to)
    }
    return output
  })
}

const ALERT_TYPES = new Set(['NOTE', 'TIP', 'IMPORTANT', 'WARNING', 'CAUTION'])

function alertsPlugin(md: MarkdownIt): void {
  md.core.ruler.after('block', 'momark_alerts', (state: any) => {
    const tokens = state.tokens
    for (let index = 0; index < tokens.length; index += 1) {
      if (tokens[index].type !== 'blockquote_open') continue
      const inline = tokens[index + 2]
      if (!inline || inline.type !== 'inline') continue
      const matched = /^\[!([A-Z]+)\]\s*\n?/.exec(inline.content)
      if (!matched || !ALERT_TYPES.has(matched[1])) continue

      const type = matched[1].toLowerCase()
      tokens[index].attrJoin('class', `callout callout-${type}`)
      inline.content = inline.content.slice(matched[0].length)
      const first = inline.children?.[0]
      if (first && first.type === 'text') {
        first.content = first.content.replace(/^\[![A-Z]+\]\s*\n?/, '')
      }
    }
  })
}

/**
 * `+++ 标题` … `+++` 折叠块（手风琴），渲染成 details/summary，内部仍按 Markdown 解析
 */
function accordionPlugin(md: MarkdownIt): void {
  const escapeHtml = (text: string): string =>
    text.replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[ch] ?? ch)

  md.block.ruler.before(
    'fence',
    'momark_accordion',
    (state: any, startLine: number, endLine: number, silent: boolean) => {
      const start = state.bMarks[startLine] + state.tShift[startLine]
      const max = state.eMarks[startLine]
      const opened = /^\+\+\+[ \t]*(.*)$/.exec(state.src.slice(start, max))
      if (!opened) return false
      if (silent) return true

      let nextLine = startLine + 1
      let closed = false
      for (; nextLine < endLine; nextLine += 1) {
        const from = state.bMarks[nextLine] + state.tShift[nextLine]
        const to = state.eMarks[nextLine]
        if (/^\+\+\+\s*$/.test(state.src.slice(from, to))) {
          closed = true
          break
        }
      }
      if (!closed) return false

      const title = opened[1].trim() || '点击展开'
      const openToken = state.push('html_block', '', 0)
      openToken.block = true
      openToken.map = [startLine, startLine + 1]
      openToken.content = `<details class="momark-accordion"><summary>${escapeHtml(title)}</summary>\n`

      if (startLine + 1 < nextLine) {
        const inner = state.src.slice(state.bMarks[startLine + 1], state.bMarks[nextLine])
        if (inner.trim()) state.md.block.parse(inner, state.md, state.env, state.tokens)
      }

      const closeToken = state.push('html_block', '', 0)
      closeToken.block = true
      closeToken.map = [nextLine, nextLine + 1]
      closeToken.content = '</details>\n'

      state.line = nextLine + 1
      return true
    },
    { alt: ['paragraph', 'reference', 'blockquote', 'list'] }
  )
}

const TIMELINE_STATUS_ALIAS: Record<string, string> = {
  x: 'done',
  '✓': 'done',
  '~': 'doing',
  '…': 'doing',
  '...': 'doing',
  '*': 'milestone',
  '★': 'milestone',
  '!': 'error',
  '×': 'error',
  '': 'todo',
  ' ': 'todo'
}
const TIMELINE_STATUSES = new Set(['done', 'doing', 'todo', 'milestone', 'error'])

function normalizeTimelineStatus(raw: string): string {
  const key = raw.trim().toLowerCase()
  if (TIMELINE_STATUS_ALIAS[key]) return TIMELINE_STATUS_ALIAS[key]
  return TIMELINE_STATUSES.has(key) ? key : 'todo'
}

/**
 * 允许 `<audio>` / `<video>` 标签即使 allowHtml=false 也渲染成播放器：
 * markdown-it 在 html 关闭时会把原始 HTML 转义成文本，这里先把独立成段的媒体标签转成 html_block。
 * 标签上可带 `align="center|right"` 控制对齐，默认靠左。
 */
function mediaPlugin(md: MarkdownIt): void {
  const MEDIA_TAG = /<(audio|video)\b[^>]*>[\s\S]*?<\/\1\s*>|<(audio|video)\b[^>]*\/>/
  const ALIGN_ATTR = /\balign\s*=\s*["'](left|center|right)["']/

  /** 去掉 align 属性并包一层对齐容器（align 不是标准属性，不能留在标签上） */
  function wrapMedia(raw: string): string {
    const align = ALIGN_ATTR.exec(raw)
    const tag = raw.replace(/\s+align\s*=\s*["'][^"']*["']/, '')
    return align
      ? `<div class="momark-media momark-media--${align[1]}">${tag}</div>`
      : `<div class="momark-media">${tag}</div>`
  }

  md.core.ruler.after('block', 'momark_media', (state: any) => {
    const tokens = state.tokens
    // 倒序遍历，splice 掉 paragraph_open / paragraph_close 不影响后面的索引
    for (let index = tokens.length - 1; index >= 0; index -= 1) {
      const token = tokens[index]
      if (token.type === 'inline') {
        if (!MEDIA_TAG.test(token.content)) continue
        const open = tokens[index - 1]
        const close = tokens[index + 1]
        if (!open || !close || open.type !== 'paragraph_open' || close.type !== 'paragraph_close') {
          continue
        }
        token.type = 'html_block'
        token.block = true
        token.map = open.map
        token.content = wrapMedia(token.content)
        tokens.splice(index - 1, 1)
        tokens.splice(index, 1)
        continue
      }
      // allowHtml=true 时 markdown-it 已经产出 html_block，这里补上对齐包装
      if (token.type === 'html_block' && !token.content.includes('class="momark-media') && MEDIA_TAG.test(token.content)) {
        token.content = wrapMedia(token.content.trimEnd())
      }
    }
  })
}

/**
 * 文件卡片图标：path 数据取自 lucide（ISC License）https://lucide.dev，
 * 渲染器是纯 TS，这里直接内联 svg 而不引入 vue 组件。
 */
const LUCIDE_FILE_PATHS = {
  fileText:
    '<path d="M6 22a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.704.706l3.588 3.588A2.4 2.4 0 0 1 20 8v12a2 2 0 0 1-2 2z"/>' +
    '<path d="M14 2v5a1 1 0 0 0 1 1h5"/>' +
    '<path d="M10 9H8"/>' +
    '<path d="M16 13H8"/>' +
    '<path d="M16 17H8"/>',
  fileSpreadsheet:
    '<path d="M6 22a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.704.706l3.588 3.588A2.4 2.4 0 0 1 20 8v12a2 2 0 0 1-2 2z"/>' +
    '<path d="M14 2v5a1 1 0 0 0 1 1h5"/>' +
    '<path d="M8 13h2"/><path d="M14 13h2"/><path d="M8 17h2"/><path d="M14 17h2"/>',
  presentation:
    '<path d="M2 3h20"/>' +
    '<path d="M21 3v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V3"/>' +
    '<path d="m7 21 5-5 5 5"/>',
  fileCode:
    '<path d="M6 22a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.704.706l3.588 3.588A2.4 2.4 0 0 1 20 8v12a2 2 0 0 1-2 2z"/>' +
    '<path d="M14 2v5a1 1 0 0 0 1 1h5"/>' +
    '<path d="M10 12.5 8 15l2 2.5"/>' +
    '<path d="m14 12.5 2 2.5-2 2.5"/>',
  fileArchive:
    '<path d="M13.659 22H18a2 2 0 0 0 2-2V8a2.4 2.4 0 0 0-.706-1.706l-3.588-3.588A2.4 2.4 0 0 0 14 2H6a2 2 0 0 0-2 2v11.5"/>' +
    '<path d="M14 2v5a1 1 0 0 0 1 1h5"/>' +
    '<path d="M8 12v-1"/><path d="M8 18v-2"/><path d="M8 7V6"/>' +
    '<circle cx="8" cy="20" r="2"/>',
  fileImage:
    '<path d="M6 22a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.704.706l3.588 3.588A2.4 2.4 0 0 1 20 8v12a2 2 0 0 1-2 2z"/>' +
    '<path d="M14 2v5a1 1 0 0 0 1 1h5"/>' +
    '<circle cx="10" cy="12" r="2"/>' +
    '<path d="m20 17-1.296-1.296a2.41 2.41 0 0 0-3.408 0L9 22"/>',
  fileMusic:
    '<path d="M11.65 22H18a2 2 0 0 0 2-2V8a2.4 2.4 0 0 0-.706-1.706l-3.588-3.588A2.4 2.4 0 0 0 14 2H6a2 2 0 0 0-2 2v10.35"/>' +
    '<path d="M14 2v5a1 1 0 0 0 1 1h5"/>' +
    '<path d="M8 20v-7l3 1.474"/>' +
    '<circle cx="6" cy="20" r="2"/>',
  filePlay:
    '<path d="M6 22a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.704.706l3.588 3.588A2.4 2.4 0 0 1 20 8v12a2 2 0 0 1-2 2z"/>' +
    '<path d="M14 2v5a1 1 0 0 0 1 1h5"/>' +
    '<path d="M15.033 13.44a.647.647 0 0 1 0 1.12l-4.065 2.352a.645.645 0 0 1-.968-.56v-4.704a.645.645 0 0 1 .967-.56z"/>',
  file:
    '<path d="M6 22a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.704.706l3.588 3.588A2.4 2.4 0 0 1 20 8v12a2 2 0 0 1-2 2z"/>' +
    '<path d="M14 2v5a1 1 0 0 0 1 1h5"/>',
  package:
    '<path d="M11 21.73a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73z"/>' +
    '<path d="M12 22V12"/>' +
    '<polyline points="3.29 7 12 12 20.71 7"/>' +
    '<path d="m7.5 4.27 9 5.15"/>',
  eye:
    '<path d="M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0"/>' +
    '<circle cx="12" cy="12" r="3"/>',
  x:
    '<path d="M18 6 6 18"/>' +
    '<path d="m6 6 12 12"/>',
  download:
    '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>' +
    '<polyline points="7 10 12 15 17 10"/>' +
    '<line x1="12" x2="12" y1="15" y2="3"/>'
} as const

/** 用 lucide 标准属性包一层 svg */
function lucideSvg(paths: string): string {
  return (
    '<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none"' +
    ' stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    paths +
    '</svg>'
  )
}

/** 文件卡片操作按钮里的小号图标（14px，随文字颜色） */
function actionSvg(paths: string): string {
  return (
    '<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none"' +
    ' stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    paths +
    '</svg>'
  )
}

/** 播放/暂停图标（实心填充，按钮用） */
function playSvg(paths: string): string {
  return (
    '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="currentColor"' +
    ' stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    paths +
    '</svg>'
  )
}

const AUDIO_PLAY_ICON =
  '<path d="M6 4.5a1 1 0 0 1 1.54-.84l11.2 7.5a1 1 0 0 1 0 1.68l-11.2 7.5A1 1 0 0 1 6 19.5z"/>'
const AUDIO_PAUSE_ICON = '<rect x="6" y="4" width="4" height="16" rx="1"/><rect x="14" y="4" width="4" height="16" rx="1"/>'

function formatAudioTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '--:--'
  const total = Math.floor(seconds)
  const m = Math.floor(total / 60)
  const s = total % 60
  return `${m}:${String(s).padStart(2, '0')}`
}

/**
 * 原生 <audio controls> 深度样式受限，替换成自定义迷你播放器：
 * 播放/暂停 + 可点击的进度条 + 时间；保留 controlsList="nodownload"。
 * 预览浮窗与 data-momark-ignore 区域除外。
 */
function enhanceAudioPlayers(root: ParentNode): void {
  const PLAY = playSvg(AUDIO_PLAY_ICON)
  const PAUSE = playSvg(AUDIO_PAUSE_ICON)
  root.querySelectorAll<HTMLAudioElement>('audio').forEach((audio) => {
    if (audio.dataset.momarkAudioBound) return
    if (audio.closest('.momark-audio')) return
    if (audio.closest('.momark-preview-modal')) return
    if (audio.closest('[data-momark-ignore]')) return
    audio.dataset.momarkAudioBound = '1'

    const srcName = (() => {
      try {
        return decodeURIComponent(audio.src.split('/').pop() ?? '')
      } catch {
        return ''
      }
    })()
    // 标题取文件名去扩展名；meta 显示时长
    const title = srcName.replace(/\.[^.]+$/, '')

    const wrap = document.createElement('div')
    wrap.className = 'momark-audio'
    if (srcName) wrap.title = srcName
    wrap.innerHTML =
      '<div class="momark-audio__row">' +
      '<div class="momark-audio__body">' +
      `<div class="momark-audio__title">${escapeHtml(title || '音频')}</div>` +
      '<div class="momark-audio__meta">--:--</div>' +
      '</div>' +
      `<button type="button" class="momark-audio__play" aria-label="播放">${PLAY}</button>` +
      '</div>' +
      '<div class="momark-audio__track">' +
      '<div class="momark-audio__bar"></div>' +
      '<div class="momark-audio__dot"></div>' +
      '</div>'

    audio.parentNode?.insertBefore(wrap, audio)
    wrap.appendChild(audio)
    audio.controls = false
    audio.preload = 'metadata'

    const playBtn = wrap.querySelector<HTMLButtonElement>('.momark-audio__play')
    const track = wrap.querySelector<HTMLElement>('.momark-audio__track')
    const bar = wrap.querySelector<HTMLElement>('.momark-audio__bar')
    const dot = wrap.querySelector<HTMLElement>('.momark-audio__dot')
    const meta = wrap.querySelector<HTMLElement>('.momark-audio__meta')
    if (!playBtn || !track || !bar || !dot || !meta) return

    // 轨道宽度用于把圆点换算成 px 位移；缓存一秒，避开每帧强制布局
    let trackWidth = 0
    let widthStamp = 0
    const getTrackWidth = (now: number): number => {
      if (!trackWidth || now - widthStamp > 1000) {
        trackWidth = track.clientWidth
        widthStamp = now
      }
      return trackWidth
    }

    // 进度只用 transform 推进（合成器线程即可完成），不再用 width + transition：
    // 每帧重启的过渡会让填充忽快忽慢，肉眼就是一顿一顿地挪。
    const paint = (ratio: number): void => {
      const value = Math.min(1, Math.max(0, ratio))
      const width = getTrackWidth(performance.now())
      bar.style.transform = `translateY(-50%) scaleX(${value})`
      dot.style.transform = `translateX(${value * width}px)`
    }

    let metaKey = ''
    const draw = (t: number): void => {
      const duration = Number.isFinite(audio.duration) ? audio.duration : 0
      paint(duration > 0 ? t / duration : 0)
      // 文案只在整秒变化时更新，避免每帧写 DOM
      const key = `${Math.floor(t)}|${Math.floor(duration)}`
      if (key !== metaKey) {
        metaKey = key
        meta.textContent = `${formatAudioTime(t)} / ${formatAudioTime(audio.duration)}`
      }
    }

    // timeupdate 每 ~250ms 才触发一次，直接驱动会一顿一顿。
    // 播放期间用 rAF 以音频时钟为锚点外推（锚点 + 流逝时间 × 速率），
    // 绘制值只前进不后退，与事件频率解耦。
    let stamp = performance.now()
    let rafId = 0
    let dragging = false
    let paintedTime = 0

    const tick = (): void => {
      rafId = 0
      if (dragging || audio.paused || !audio.duration) return
      const lead = Math.min(
        ((performance.now() - stamp) / 1000) * (audio.playbackRate || 1),
        0.5
      )
      paintedTime = Math.max(
        paintedTime,
        Math.min(audio.currentTime + lead, audio.duration)
      )
      draw(paintedTime)
      rafId = requestAnimationFrame(tick)
    }
    const stopTick = (): void => {
      if (rafId) cancelAnimationFrame(rafId)
      rafId = 0
    }
    const startTick = (): void => {
      stopTick()
      stamp = performance.now()
      paintedTime = audio.currentTime
      rafId = requestAnimationFrame(tick)
    }
    const setPlaying = (playing: boolean): void => {
      playBtn.innerHTML = playing ? PAUSE : PLAY
      playBtn.setAttribute('aria-label', playing ? '暂停' : '播放')
      wrap.classList.toggle('is-playing', playing)
      if (playing) {
        startTick()
      } else {
        stopTick()
        paintedTime = audio.currentTime
        draw(audio.currentTime)
      }
    }

    audio.addEventListener('timeupdate', () => {
      if (dragging) return
      stamp = performance.now()
      // 播放中由 rAF 接管；暂停时用事件值同步一次
      if (audio.paused || !rafId) draw(audio.currentTime)
    })
    audio.addEventListener('seeked', () => {
      if (dragging) return
      stamp = performance.now()
      paintedTime = audio.currentTime
      draw(audio.currentTime)
    })

    playBtn.addEventListener('click', () => {
      if (audio.paused) audio.play()
      else audio.pause()
    })
    audio.addEventListener('play', () => setPlaying(true))
    audio.addEventListener('pause', () => setPlaying(false))
    audio.addEventListener('ended', () => {
      audio.currentTime = 0
      setPlaying(false)
    })
    audio.addEventListener('loadedmetadata', () => {
      trackWidth = 0
      draw(audio.currentTime)
    })
    if (audio.readyState >= 1) draw(audio.currentTime)

    track.addEventListener('pointerdown', (event) => {
      if (!audio.duration) return
      const seek = (clientX: number): void => {
        const rect = track.getBoundingClientRect()
        if (!audio.duration || !rect.width) return
        const ratio = Math.min(1, Math.max(0, (clientX - rect.left) / rect.width))
        paintedTime = ratio * audio.duration
        audio.currentTime = paintedTime
        draw(paintedTime)
      }
      // 拖动期间暂停 rAF，避免与 timeupdate 互相抢夺进度
      dragging = true
      stopTick()
      seek(event.clientX)
      const onMove = (moveEvent: PointerEvent): void => seek(moveEvent.clientX)
      const onUp = (): void => {
        window.removeEventListener('pointermove', onMove)
        window.removeEventListener('pointerup', onUp)
        window.removeEventListener('pointercancel', onUp)
        dragging = false
        if (!audio.paused) startTick()
      }
      window.addEventListener('pointermove', onMove)
      window.addEventListener('pointerup', onUp)
      window.addEventListener('pointercancel', onUp)
    })
  })
}

type FileCardKind =
  | 'pdf'
  | 'word'
  | 'excel'
  | 'ppt'
  | 'text'
  | 'markdown'
  | 'code'
  | 'archive'
  | 'image'
  | 'audio'
  | 'video'
  | 'html'
  | 'app'
  | 'file'

interface FileCardType {
  kind: FileCardKind
  /** 类型说明（卡片 meta 文案） */
  label: string
  /** lucide 图标 key，见 LUCIDE_FILE_PATHS */
  icon: keyof typeof LUCIDE_FILE_PATHS
  /** 徽章短文案：已知类型用缩写，兜底类型用扩展名大写截 4 字符 */
  badge: string
}

/** 常见文件类型的卡片配置（kind 决定预览行为，同时决定图标与配色） */
const FILE_CARD_TYPES: Record<string, FileCardType> = {
  pdf: { kind: 'pdf', label: 'PDF 文档', icon: 'fileText', badge: 'PDF' },
  doc: { kind: 'word', label: 'Word 文档', icon: 'fileText', badge: 'DOC' },
  docx: { kind: 'word', label: 'Word 文档', icon: 'fileText', badge: 'DOC' },
  xls: { kind: 'excel', label: 'Excel 表格', icon: 'fileSpreadsheet', badge: 'XLS' },
  xlsx: { kind: 'excel', label: 'Excel 表格', icon: 'fileSpreadsheet', badge: 'XLS' },
  csv: { kind: 'excel', label: 'CSV 表格', icon: 'fileSpreadsheet', badge: 'CSV' },
  ppt: { kind: 'ppt', label: 'PPT 演示', icon: 'presentation', badge: 'PPT' },
  pptx: { kind: 'ppt', label: 'PPT 演示', icon: 'presentation', badge: 'PPT' },
  txt: { kind: 'text', label: '文本文件', icon: 'fileText', badge: 'TXT' },
  log: { kind: 'text', label: '文本文件', icon: 'fileText', badge: 'LOG' },
  md: { kind: 'markdown', label: 'Markdown', icon: 'fileText', badge: 'MD' },
  html: { kind: 'html', label: '网页文件', icon: 'fileCode', badge: 'HTML' },
  htm: { kind: 'html', label: '网页文件', icon: 'fileCode', badge: 'HTML' },
  json: { kind: 'code', label: '代码文件', icon: 'fileCode', badge: 'JSON' },
  xml: { kind: 'code', label: '代码文件', icon: 'fileCode', badge: 'XML' },
  yaml: { kind: 'code', label: '代码文件', icon: 'fileCode', badge: 'YAML' },
  yml: { kind: 'code', label: '代码文件', icon: 'fileCode', badge: 'YML' },
  js: { kind: 'code', label: '代码文件', icon: 'fileCode', badge: 'JS' },
  ts: { kind: 'code', label: '代码文件', icon: 'fileCode', badge: 'TS' },
  css: { kind: 'code', label: '代码文件', icon: 'fileCode', badge: 'CSS' },
  py: { kind: 'code', label: '代码文件', icon: 'fileCode', badge: 'PY' },
  java: { kind: 'code', label: '代码文件', icon: 'fileCode', badge: 'JAVA' },
  c: { kind: 'code', label: '代码文件', icon: 'fileCode', badge: 'C' },
  cpp: { kind: 'code', label: '代码文件', icon: 'fileCode', badge: 'CPP' },
  go: { kind: 'code', label: '代码文件', icon: 'fileCode', badge: 'GO' },
  rs: { kind: 'code', label: '代码文件', icon: 'fileCode', badge: 'RS' },
  sh: { kind: 'code', label: '代码文件', icon: 'fileCode', badge: 'SH' },
  bat: { kind: 'code', label: '代码文件', icon: 'fileCode', badge: 'BAT' },
  zip: { kind: 'archive', label: '压缩包', icon: 'fileArchive', badge: 'ZIP' },
  rar: { kind: 'archive', label: '压缩包', icon: 'fileArchive', badge: 'RAR' },
  '7z': { kind: 'archive', label: '压缩包', icon: 'fileArchive', badge: '7Z' },
  tar: { kind: 'archive', label: '压缩包', icon: 'fileArchive', badge: 'TAR' },
  gz: { kind: 'archive', label: '压缩包', icon: 'fileArchive', badge: 'GZ' },
  png: { kind: 'image', label: '图片', icon: 'fileImage', badge: 'PNG' },
  jpg: { kind: 'image', label: '图片', icon: 'fileImage', badge: 'JPG' },
  jpeg: { kind: 'image', label: '图片', icon: 'fileImage', badge: 'JPG' },
  gif: { kind: 'image', label: '图片', icon: 'fileImage', badge: 'GIF' },
  webp: { kind: 'image', label: '图片', icon: 'fileImage', badge: 'WEBP' },
  svg: { kind: 'image', label: '图片', icon: 'fileImage', badge: 'SVG' },
  bmp: { kind: 'image', label: '图片', icon: 'fileImage', badge: 'BMP' },
  mp3: { kind: 'audio', label: '音频', icon: 'fileMusic', badge: 'MP3' },
  wav: { kind: 'audio', label: '音频', icon: 'fileMusic', badge: 'WAV' },
  flac: { kind: 'audio', label: '音频', icon: 'fileMusic', badge: 'FLAC' },
  m4a: { kind: 'audio', label: '音频', icon: 'fileMusic', badge: 'M4A' },
  ogg: { kind: 'audio', label: '音频', icon: 'fileMusic', badge: 'OGG' },
  mp4: { kind: 'video', label: '视频', icon: 'filePlay', badge: 'MP4' },
  webm: { kind: 'video', label: '视频', icon: 'filePlay', badge: 'WEBM' },
  mov: { kind: 'video', label: '视频', icon: 'filePlay', badge: 'MOV' },
  mkv: { kind: 'video', label: '视频', icon: 'filePlay', badge: 'MKV' },
  avi: { kind: 'video', label: '视频', icon: 'filePlay', badge: 'AVI' },
  exe: { kind: 'app', label: '程序', icon: 'package', badge: 'EXE' },
  msi: { kind: 'app', label: '程序', icon: 'package', badge: 'MSI' },
  apk: { kind: 'app', label: '程序', icon: 'package', badge: 'APK' },
  dmg: { kind: 'app', label: '程序', icon: 'package', badge: 'DMG' }
}

/** 未知扩展名兜底：灰色「文件」卡片，徽章文字用扩展名大写截 4 字符 */
const FILE_CARD_FALLBACK: FileCardType = {
  kind: 'file',
  label: '文件',
  icon: 'file',
  badge: ''
}

/** 该文件是否支持本地预览（决定是否渲染「预览」按钮） */
function filePreviewable(type: FileCardType, ext: string): boolean {
  switch (type.kind) {
    case 'pdf':
    case 'image':
    case 'audio':
    case 'video':
      return true
    case 'word':
      return ext === 'docx' // .doc 老格式浏览器和 JS 库都不支持
    case 'excel':
      return ext !== 'xls' // .xlsx / .csv 可解析，.xls 老格式不支持
    case 'ppt':
      return ext === 'pptx' // .ppt 老格式不支持
    default:
      return false // text / markdown / code / archive / html / app / file
  }
}

function fileCardHtml(name: string, url: string): string {
  // 扩展名取自最后一段路径（去掉查询串）；没有扩展名的链接（普通网页）不转卡片
  const lastSegment = url.split(/[?#]/)[0].split('/').pop() ?? ''
  const dot = lastSegment.lastIndexOf('.')
  if (dot <= 0) return ''
  const ext = lastSegment.slice(dot + 1).toLowerCase()
  const type = FILE_CARD_TYPES[ext] ?? FILE_CARD_FALLBACK
  const badge =
    type.kind === 'file' ? ext.toUpperCase().slice(0, 4) || 'FILE' : type.badge
  const meta = type.kind === 'file' ? `${type.label} · ${badge}` : type.label
  const previewButton = filePreviewable(type, ext)
    ? `<button type="button" class="momark-file__btn" data-momark-action="preview" title="预览" aria-label="预览">${actionSvg(LUCIDE_FILE_PATHS.eye)}</button>`
    : ''
  // 文件名可能带空格（如「扫描全能王 2026-02-13.pdf」），属性里编码成 %20
  const href = url.replace(/ /g, '%20')
  return (
    `<div class="momark-file" data-momark-kind="${type.kind}" data-momark-src="${escapeHtml(href)}">` +
    `<span class="momark-file__icon momark-file__icon--${type.kind}">${lucideSvg(LUCIDE_FILE_PATHS[type.icon])}</span>` +
    '<div class="momark-file__body">' +
    `<div class="momark-file__name">${escapeHtml(name || url)}</div>` +
    `<div class="momark-file__meta">${escapeHtml(meta)}</div>` +
    '</div>' +
    '<div class="momark-file__actions">' +
    previewButton +
    `<a href="${escapeHtml(href)}" download title="下载" aria-label="下载">${actionSvg(LUCIDE_FILE_PATHS.download)}</a>` +
    '</div></div>'
  )
}

/** 独立成段的 `[xx.pdf](uploads/xx.pdf)` 链接渲染成文件卡片（本地预览在 enhance 管线完成） */
function fileCardPlugin(md: MarkdownIt): void {
  // 允许文件名里带空格；含引号（Markdown title 语法）的不当作卡片
  const FILE_LINK = /^\[([^\]]*)\]\(([^)"]+)\)$/
  md.core.ruler.after('momark_media', 'momark_file_card', (state: any) => {
    const tokens = state.tokens
    for (let index = tokens.length - 1; index >= 0; index -= 1) {
      const token = tokens[index]
      if (token.type !== 'inline') continue
      // breaks:true 时单换行只是段内 <br>，所以这里按行拆开：整段每行都是文件链接才转卡片
      const lines = token.content.split('\n').map((line: string) => line.trim())
      if (!lines.length || lines.some((line: string) => !FILE_LINK.test(line))) continue
      const cards: string[] = []
      for (const line of lines) {
        const matched = FILE_LINK.exec(line) as RegExpExecArray
        const card = fileCardHtml(matched[1], matched[2].trim())
        if (!card) {
          cards.length = 0
          break
        }
        cards.push(card)
      }
      if (!cards.length) continue
      const open = tokens[index - 1]
      const close = tokens[index + 1]
      if (!open || !close || open.type !== 'paragraph_open' || close.type !== 'paragraph_close') {
        continue
      }
      token.type = 'html_block'
      token.block = true
      token.map = open.map
      token.content = cards.join('\n')
      tokens.splice(index - 1, 1)
      tokens.splice(index, 1)
    }
  })
}

/**
 * `:::timeline 标题` … `:::` 时间线，节点用 `:: [状态] 日期 标题` 起头
 */
function timelinePlugin(md: MarkdownIt): void {
  const escapeHtml = (text: string): string =>
    text.replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[ch] ?? ch)

  md.block.ruler.before(
    'fence',
    'momark_timeline',
    (state: any, startLine: number, endLine: number, silent: boolean) => {
      const lineAt = (index: number): string =>
        state.src.slice(state.bMarks[index] + state.tShift[index], state.eMarks[index])

      const opened = /^:::\s*timeline\b[ \t]*(.*)$/.exec(lineAt(startLine))
      if (!opened) return false
      if (silent) return true

      let closeLine = startLine + 1
      let closed = false
      for (; closeLine < endLine; closeLine += 1) {
        if (/^:::\s*$/.test(lineAt(closeLine))) {
          closed = true
          break
        }
      }
      if (!closed) return false

      interface TimelineItem {
        status: string
        time: string
        title: string
        desc: string[]
      }
      const items: TimelineItem[] = []
      let current: TimelineItem | null = null
      for (let index = startLine + 1; index < closeLine; index += 1) {
        const text = lineAt(index)
        const node = /^::[ \t]+(.*)$/.exec(text)
        if (node) {
          const body = node[1].trim()
          const statusMatch = /^\[([^\]]*)\]\s*(.*)$/.exec(body)
          const status = normalizeTimelineStatus(statusMatch ? statusMatch[1] : '')
          const rest = statusMatch ? statusMatch[2].trim() : body
          const dateMatch = /^(\d{4}[-/.]\d{1,2}(?:[-/.]\d{1,2})?)\s*(.*)$/.exec(rest)
          current = {
            status,
            time: dateMatch ? dateMatch[1] : '',
            title: dateMatch ? dateMatch[2].trim() : rest,
            desc: []
          }
          items.push(current)
        } else if (current) {
          current.desc.push(text)
        }
      }

      const header = opened[1].trim()
      const body = items
        .map((item) => {
          const desc = item.desc.join('\n').trim()
          return (
            `<div class="momark-timeline__item momark-timeline__item--${item.status}">` +
            '<span class="momark-timeline__node"></span>' +
            '<div class="momark-timeline__content">' +
            (item.time ? `<div class="momark-timeline__time">${escapeHtml(item.time)}</div>` : '') +
            (item.title ? `<div class="momark-timeline__title">${escapeHtml(item.title)}</div>` : '') +
            (desc ? `<div class="momark-timeline__desc">${md.render(desc)}</div>` : '') +
            '</div></div>'
          )
        })
        .join('\n')

      const token = state.push('html_block', '', 0)
      token.block = true
      token.map = [startLine, closeLine + 1]
      token.content =
        '<div class="momark-timeline">' +
        (header ? `<div class="momark-timeline__header">${escapeHtml(header)}</div>` : '') +
        `<div class="momark-timeline__body">\n${body}\n</div></div>\n`

      state.line = closeLine + 1
      return true
    },
    { alt: ['paragraph', 'reference', 'blockquote', 'list'] }
  )
}

/** 对齐 / 多列 / 选项卡的关键字（与 Cherry 语法一致，支持简写） */
function normalizeLayoutAlign(raw: string): '' | 'left' | 'center' | 'right' | 'justify' {
  const first = raw.trim().split(/\s+/)[0]?.toLowerCase() ?? ''
  switch (first) {
    case 'left':
    case 'l':
      return 'left'
    case 'center':
    case 'c':
      return 'center'
    case 'right':
    case 'r':
      return 'right'
    case 'justify':
    case 'j':
      return 'justify'
    default:
      return ''
  }
}

/** 行内取纯文本行（去掉行首缩进） */
function blockLine(state: any, index: number): string {
  return state.src.slice(state.bMarks[index] + state.tShift[index], state.eMarks[index])
}

/** 找到与 ::: 开头匹配的独占一行 ::: 收尾；找不到返回 -1 */
function findPanelClose(state: any, startLine: number, endLine: number): number {
  for (let i = startLine + 1; i < endLine; i += 1) {
    if (/^:::[ \t]*$/.test(blockLine(state, i))) return i
  }
  return -1
}

/**
 * 多列排版（Cherry 语法）：`::: cols [left|center|right|justify]` … `:::`
 * 各列用独占一行的 `::` 分隔，列数由分隔符数量自动推断；旧别名 2cols / 3cols 固定列数
 */
function colsPlugin(md: MarkdownIt): void {
  md.block.ruler.before(
    'fence',
    'momark_cols',
    (state: any, startLine: number, endLine: number, silent: boolean) => {
      const opened = /^:::[ \t]*(cols|2cols|3cols)\b[ \t]*(.*)$/.exec(blockLine(state, startLine))
      if (!opened) return false
      if (silent) return true
      const closeLine = findPanelClose(state, startLine, endLine)
      if (closeLine < 0) return false

      const align = normalizeLayoutAlign(opened[2])
      const fixed = opened[1] === '2cols' ? 2 : opened[1] === '3cols' ? 3 : 0
      // 按独占一行的 :: 拆分各列
      const columns: string[][] = [[]]
      for (let i = startLine + 1; i < closeLine; i += 1) {
        const text = blockLine(state, i)
        if (/^[ \t]*::[ \t]*$/.test(text)) columns.push([])
        else columns[columns.length - 1].push(text)
      }
      while (columns.length > 1 && columns[columns.length - 1].join('').trim() === '') columns.pop()
      let parts = columns
      if (fixed > 0) {
        parts = parts.slice(0, fixed)
        while (parts.length < fixed) parts.push([])
      }
      const count = Math.max(parts.length, 1)
      const cols = parts
        .map((col) => `<div class="momark-cols__col">\n${md.render(col.join('\n').trim())}</div>`)
        .join('\n')
      const token = state.push('html_block', '', 0)
      token.block = true
      token.map = [startLine, closeLine + 1]
      token.content = `<div class="momark-cols${
        align && align !== 'left' ? ` momark-cols--${align}` : ''
      }" style="--cols:${count}">\n${cols}\n</div>\n`
      state.line = closeLine + 1
      return true
    },
    { alt: ['paragraph', 'reference', 'blockquote', 'list'] }
  )
}

/** tabs 组序号：同一页多次渲染（预览 / 所见）用不同 radio name，避免互相干扰 */
let tabsSeed = 0

/**
 * 选项卡（Cherry 语法）：`::: tabs [align]` … `:::`
 * 每个 tab 以行首 `:: 标题` 起头，其后行为面板内容；CSS-only（radio + label）切换，无需 JS
 */
function tabsPlugin(md: MarkdownIt): void {
  md.block.ruler.before(
    'fence',
    'momark_tabs',
    (state: any, startLine: number, endLine: number, silent: boolean) => {
      const opened = /^:::[ \t]*tabs\b[ \t]*(.*)$/.exec(blockLine(state, startLine))
      if (!opened) return false
      if (silent) return true
      const closeLine = findPanelClose(state, startLine, endLine)
      if (closeLine < 0) return false

      const align = normalizeLayoutAlign(opened[1])
      interface TabItem {
        title: string
        body: string[]
      }
      const items: TabItem[] = []
      let current: TabItem | null = null
      for (let i = startLine + 1; i < closeLine; i += 1) {
        const text = blockLine(state, i)
        const mark = /^[ \t]*::[ \t]*(.*)$/.exec(text)
        if (mark) {
          if (current) items.push(current)
          current = { title: mark[1].trim(), body: [] }
        } else if (current) {
          current.body.push(text)
        }
      }
      if (current) items.push(current)
      if (!items.length) items.push({ title: '选项卡', body: [] })

      tabsSeed += 1
      const group = `momark-tabs-${tabsSeed}`
      const inputs: string[] = []
      const labels: string[] = []
      const panels: string[] = []
      items.forEach((item, index) => {
        const id = `${group}-${index}`
        inputs.push(
          `<input type="radio" class="momark-tabs__radio" name="${group}" id="${id}"${
            index === 0 ? ' checked' : ''
          }>`
        )
        labels.push(`<label class="momark-tabs__label" for="${id}">${escapeHtml(item.title)}</label>`)
        panels.push(
          `<div class="momark-tabs__panel">\n${md.render(item.body.join('\n').trim())}</div>`
        )
      })

      const token = state.push('html_block', '', 0)
      token.block = true
      token.map = [startLine, closeLine + 1]
      token.content =
        `<div class="momark-tabs${
          align && align !== 'left' ? ` momark-tabs--${align}` : ''
        }" style="--tabs:${items.length}">` +
        inputs.join('') +
        `<div class="momark-tabs__labels">${labels.join('')}</div>` +
        `<div class="momark-tabs__panels">\n${panels.join('\n')}\n</div>` +
        '</div>\n'
      state.line = closeLine + 1
      return true
    },
    { alt: ['paragraph', 'reference', 'blockquote', 'list'] }
  )
}

interface CodeGroupTab {
  label: string
  index: number
}

/** `::: code-group` 多标签代码组：标签页在 enhance() 里绑定切换 */
function codeGroupPlugin(md: MarkdownIt): void {
  md.use(container, 'code-group', {
    render(tokens: any[], index: number) {
      if (tokens[index].nesting === 1) {
        const tabs: CodeGroupTab[] = tokens[index].meta?.tabs ?? []
        const buttons = tabs
          .map(
            (tab, i) =>
              `<button type="button" class="momark-code-group__tab${
                i === 0 ? ' is-active' : ''
              }" data-tab="${i}">${escapeHtml(tab.label)}</button>`
          )
          .join('')
        return `<div class="momark-code-group"><div class="momark-code-group__tabs" role="tablist">${buttons}</div>\n`
      }
      return '</div>\n'
    }
  })

  md.core.ruler.after('block', 'momark_code_groups', (state: any) => {
    const tokens = state.tokens
    for (let i = 0; i < tokens.length; i += 1) {
      if (tokens[i].type !== 'container_code-group_open') continue

      let depth = 0
      let close = -1
      for (let j = i; j < tokens.length; j += 1) {
        if (tokens[j].type === 'container_code-group_open') depth += 1
        else if (tokens[j].type === 'container_code-group_close') {
          depth -= 1
          if (depth === 0) {
            close = j
            break
          }
        }
      }
      if (close < 0) continue

      const tabs: CodeGroupTab[] = []
      for (let j = i + 1; j < close; j += 1) {
        const token = tokens[j]
        if (token.type !== 'fence') continue
        const info = token.info.trim()
        const matched = /^(\S+)?\s*\[([^\]]+)\]$/.exec(info)
        const language = matched ? matched[1] ?? '' : info
        const label = matched ? matched[2] : language || 'text'
        token.info = language
        token.meta = { ...(token.meta ?? {}), groupIndex: tabs.length, groupLabel: label }
        tabs.push({ label, index: tabs.length })
      }
      tokens[i].meta = { ...(tokens[i].meta ?? {}), tabs }
    }
  })
}

function mermaidBlock(source: string, theme: Required<MomarkMermaidTheme>): string {
  return `<div class="momark-mermaid" data-mermaid-light="${escapeHtml(
    theme.light
  )}" data-mermaid-dark="${escapeHtml(
    theme.dark
  )}"><pre class="momark-mermaid__source">${escapeHtml(
    source.trim()
  )}</pre><div class="momark-mermaid__canvas"></div></div>\n`
}

function abcBlock(source: string): string {
  return `<div class="momark-abc"><pre class="momark-abc__source">${escapeHtml(
    source.trim()
  )}</pre><div class="momark-abc__canvas"></div></div>\n`
}

function graphvizBlock(source: string): string {
  return `<div class="momark-graphviz"><pre class="momark-graphviz__source">${escapeHtml(
    source.trim()
  )}</pre><div class="momark-graphviz__canvas"></div></div>\n`
}

function chartBlock(source: string): string {
  return `<div class="momark-chart"><pre class="momark-chart__source">${escapeHtml(
    source.trim()
  )}</pre><div class="momark-chart__canvas"></div></div>\n`
}

interface DrawioRenderConfig {
  baseUrl: string
  editorUrl: string
  editable: boolean
}

function makeDrawioConfig(
  options: ResolvedOptions,
  override: MomarkOptions = {}
): DrawioRenderConfig | null {
  if (!options.drawio) return null
  const baseUrl = override.drawioBaseUrl || options.drawioBaseUrl
  return {
    baseUrl,
    editorUrl:
      override.drawioEditorUrl || options.drawioEditorUrl || `${baseUrl.replace(/\/+$/, '')}/index.html`,
    editable: override.drawioEditable ?? options.drawioEditable
  }
}

function drawioBlock(source: string, config: DrawioRenderConfig): string {
  const edit = config.editable
    ? '<button type="button" class="momark-drawio__edit" data-drawio-edit>编辑</button>'
    : ''
  return `<div class="momark-drawio" data-drawio-base="${escapeHtml(
    config.baseUrl
  )}" data-drawio-editor="${escapeHtml(
    config.editorUrl
  )}"><pre class="momark-drawio__source">${escapeHtml(
    source.trim()
  )}</pre><div class="momark-drawio__canvas"></div>${edit}</div>\n`
}

/** 包一层 fence 渲染：拦截 Mermaid，并给代码组面板加外壳 */
function wrapFence(
  md: MarkdownIt,
  isLanguageLoaded?: (lang: string) => boolean,
  mermaidTheme: Required<MomarkMermaidTheme> = { light: 'default', dark: 'dark' },
  drawio: DrawioRenderConfig | null = null
): void {
  const base = md.renderer.rules.fence
  md.renderer.rules.fence = (tokens, index, options, env, self) => {
    const token = tokens[index]
    const rawLanguage = token.info.trim().split(/\s+/)[0]
    // Shiki 的语言 id 区分大小写，```PHP 统一按 php 处理
    const displayed = rawLanguage.toLowerCase()
    if (displayed === 'mermaid') return mermaidBlock(token.content, mermaidTheme)
    if (displayed === 'abc' && token.content.trim()) return abcBlock(token.content)
    if ((displayed === 'dot' || displayed === 'graphviz') && token.content.trim()) {
      return graphvizBlock(token.content)
    }
    if ((displayed === 'chart' || displayed === 'echarts') && token.content.trim()) {
      return chartBlock(token.content)
    }
    if (displayed === 'drawio' && drawio && token.content.trim()) {
      return drawioBlock(token.content, drawio)
    }

    // Shiki 插件的语言列表是创建时快照，这里按实时加载状态决定真正用于高亮的 id
    const normalized = normalizeLanguage(displayed)
    const highlight = normalized && (!isLanguageLoaded || isLanguageLoaded(normalized)) ? normalized : ''
    const replacement = highlight || (displayed ? 'plaintext' : rawLanguage)
    if (rawLanguage && rawLanguage !== replacement) {
      token.info = token.info.replace(rawLanguage, replacement)
    }

    const meta = (token.meta ?? {}) as { groupIndex?: number }
    let rendered = base
      ? base(tokens, index, options, env, self)
      : self.renderToken(tokens, index, options)

    // 未命中高亮的语言也要保留原始语言标记，避免工具栏一律显示 text
    if (displayed && !rendered.includes('data-language')) {
      rendered = rendered.replace('<pre', `<pre data-language="${escapeHtml(displayed)}"`)
    }

    if (typeof meta.groupIndex === 'number') {
      return `<div class="momark-tab-panel${
        meta.groupIndex === 0 ? ' is-active' : ''
      }" data-panel="${meta.groupIndex}">${rendered}</div>\n`
    }
    return rendered
  }
}

interface ShikiRuntime {
  highlighter: any
  plugin: any
  ready: Set<string>
  loads: Map<string, Promise<void>>
}

const LANGUAGE_ALIASES: Record<string, string> = {
  'c++': 'cpp',
  'c#': 'csharp',
  'f#': 'fsharp',
  'objective-c++': 'objective-cpp',
  golang: 'go',
  node: 'javascript',
  js: 'javascript',
  ts: 'typescript',
  sh: 'shellscript',
  shell: 'shellscript',
  bash: 'shellscript',
  yml: 'yaml',
  py: 'python',
  rb: 'ruby',
  rs: 'rust',
  kt: 'kotlin',
  kts: 'kotlin',
  cs: 'csharp',
  md: 'markdown',
  docker: 'dockerfile',
  ps1: 'powershell',
  tex: 'latex',
  htm: 'html'
}

const shikiRuntimePromises = new Map<string, Promise<ShikiRuntime | null>>()

const THEME_LOADERS: Record<string, () => Promise<any>> = {
  'github-light': async () => themeLight,
  'github-dark': async () => themeDark,
  'github-light-default': () => import('@shikijs/themes/github-light-default'),
  'github-dark-default': () => import('@shikijs/themes/github-dark-default'),
  'github-dark-dimmed': () => import('@shikijs/themes/github-dark-dimmed'),
  'github-light-high-contrast': () => import('@shikijs/themes/github-light-high-contrast'),
  'github-dark-high-contrast': () => import('@shikijs/themes/github-dark-high-contrast'),
  'one-light': () => import('@shikijs/themes/one-light'),
  'one-dark-pro': () => import('@shikijs/themes/one-dark-pro'),
  'min-light': () => import('@shikijs/themes/min-light'),
  'min-dark': () => import('@shikijs/themes/min-dark'),
  'vitesse-light': () => import('@shikijs/themes/vitesse-light'),
  'vitesse-dark': () => import('@shikijs/themes/vitesse-dark'),
  'vitesse-black': () => import('@shikijs/themes/vitesse-black'),
  nord: () => import('@shikijs/themes/nord'),
  'night-owl': () => import('@shikijs/themes/night-owl'),
  monokai: () => import('@shikijs/themes/monokai'),
  dracula: () => import('@shikijs/themes/dracula'),
  'dracula-soft': () => import('@shikijs/themes/dracula-soft'),
  'material-theme': () => import('@shikijs/themes/material-theme'),
  'material-theme-darker': () => import('@shikijs/themes/material-theme-darker'),
  'material-theme-lighter': () => import('@shikijs/themes/material-theme-lighter'),
  'material-theme-ocean': () => import('@shikijs/themes/material-theme-ocean'),
  'material-theme-palenight': () => import('@shikijs/themes/material-theme-palenight'),
  'catppuccin-latte': () => import('@shikijs/themes/catppuccin-latte'),
  'catppuccin-frappe': () => import('@shikijs/themes/catppuccin-frappe'),
  'catppuccin-macchiato': () => import('@shikijs/themes/catppuccin-macchiato'),
  'catppuccin-mocha': () => import('@shikijs/themes/catppuccin-mocha'),
  'solarized-light': () => import('@shikijs/themes/solarized-light'),
  'solarized-dark': () => import('@shikijs/themes/solarized-dark'),
  'rose-pine': () => import('@shikijs/themes/rose-pine'),
  'rose-pine-dawn': () => import('@shikijs/themes/rose-pine-dawn'),
  'rose-pine-moon': () => import('@shikijs/themes/rose-pine-moon'),
  'everforest-light': () => import('@shikijs/themes/everforest-light'),
  'everforest-dark': () => import('@shikijs/themes/everforest-dark'),
  'kanagawa-wave': () => import('@shikijs/themes/kanagawa-wave'),
  'kanagawa-dragon': () => import('@shikijs/themes/kanagawa-dragon'),
  'kanagawa-lotus': () => import('@shikijs/themes/kanagawa-lotus'),
  'tokyo-night': () => import('@shikijs/themes/tokyo-night'),
  'synthwave-84': () => import('@shikijs/themes/synthwave-84'),
  poimandres: () => import('@shikijs/themes/poimandres'),
  'ayu-dark': () => import('@shikijs/themes/ayu-dark'),
  'snazzy-light': () => import('@shikijs/themes/snazzy-light'),
  laserwave: () => import('@shikijs/themes/laserwave'),
  vesper: () => import('@shikijs/themes/vesper'),
  houston: () => import('@shikijs/themes/houston')
}

async function loadTheme(name: string, fallback: any): Promise<any> {
  const loader = THEME_LOADERS[name]
  if (!loader) {
    console.warn(`[momark] 未收录代码主题 "${name}"，已回退`)
    return fallback
  }
  try {
    const mod: any = await loader()
    return mod?.default ?? mod
  } catch (error) {
    console.warn(`[momark] 代码主题 "${name}" 加载失败，已回退`, error)
    return fallback
  }
}

function loadShiki(theme: { light: string; dark: string }): Promise<ShikiRuntime | null> {
  const key = `${theme.light}|${theme.dark}`
  const cached = shikiRuntimePromises.get(key)
  if (cached) return cached

  const promise = (async () => {
    const [light, dark] = await Promise.all([
      loadTheme(theme.light, themeLight),
      loadTheme(theme.dark, themeDark)
    ])
    // Oniguruma 才能覆盖全部语法；JS 正则引擎会编译失败一小部分语言
    const engine = await createOnigurumaEngine(getWasmInstance)
    const highlighter = await createHighlighterCore({
      themes: [light, dark],
      langs: [],
      engine
    })
    return {
      highlighter,
      plugin: fromHighlighter(highlighter as any, {
        themes: { light: light.name || 'github-light', dark: dark.name || 'github-dark' },
        defaultColor: false,
        defaultLanguage: 'plaintext'
      }),
      ready: new Set<string>([...highlighter.getLoadedLanguages(), 'plaintext']),
      loads: new Map<string, Promise<void>>()
    }
  })().catch((error: unknown) => {
    console.warn('[momark] Shiki 初始化失败，已回退为纯文本代码块', error)
    return null
  })
  shikiRuntimePromises.set(key, promise)
  return promise
}

const FENCE_LANGUAGE = /^[ \t]*(?:`{3,}|~{3,})[ \t]*([^\s`~]+)/gm

function collectFenceLanguages(source: string): string[] {
  const names = new Set<string>()
  FENCE_LANGUAGE.lastIndex = 0
  let matched: RegExpExecArray | null
  while ((matched = FENCE_LANGUAGE.exec(source)) !== null) {
    const name = matched[1].toLowerCase()
    if (name && name !== 'mermaid' && name !== 'abc' && name !== 'dot' && name !== 'graphviz' && name !== 'chart' && name !== 'echarts') {
      names.add(name)
    }
  }
  return Array.from(names)
}

function normalizeLanguage(name: string): string | null {
  const id = name.trim().toLowerCase()
  if (!id || id === 'text' || id === 'plaintext' || id === 'txt') return null
  return LANGUAGE_ALIASES[id] ?? id
}

/** 渲染前把代码块用到的语言补进 highlighter，每种语言是独立 chunk */
async function ensureLanguages(runtime: ShikiRuntime, source: string): Promise<void> {
  for (const name of collectFenceLanguages(source)) {
    const id = normalizeLanguage(name)
    if (!id || runtime.ready.has(id)) continue

    let pending = runtime.loads.get(id)
    if (!pending) {
      pending = (async () => {
        const loader = LANG_LOADERS[id]
        if (!loader) return
        try {
          const mod = await loader()
          const grammar = mod?.default ?? mod
          await runtime.highlighter.loadLanguage(grammar)
          const aliases = [id, grammar?.name, ...(grammar?.aliases ?? [])]
          for (const alias of aliases) {
            if (alias) runtime.ready.add(alias)
          }
        } catch (error) {
          console.warn(`[momark] 语言 ${id} 加载失败，已回退纯文本`, error)
        }
      })()
      runtime.loads.set(id, pending)
    }
    await pending
  }
}

function plainHeading(content: string): string {
  return content
    .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/[*_`~]/g, '')
    .trim()
}

const HIGHLIGHT_PALETTE = new Set(['yellow', 'green', 'blue', 'pink', 'purple', 'orange', 'gray'])

function setupFootnoteOrder(md: MarkdownIt): void {
  md.core.ruler.before('footnote_tail', 'momark_footnote_order', (state: any) => {
    const footnotes = state.env?.footnotes
    const list = footnotes?.list
    if (!Array.isArray(list) || list.length < 2) return
    if (!list.every((item: any) => typeof item?.label === 'string' && /^\d+$/.test(item.label))) {
      return
    }

    const order = list
      .map((item: any, index: number) => ({ index, label: Number(item.label) }))
      .sort((a, b) => a.label - b.label)
    const idMap = new Map<number, number>()
    order.forEach((entry, newId) => idMap.set(entry.index, newId))

    footnotes.list = order.map((entry) => list[entry.index])
    if (footnotes.refs) {
      for (const key of Object.keys(footnotes.refs)) {
        const oldId = footnotes.refs[key]
        if (idMap.has(oldId)) footnotes.refs[key] = idMap.get(oldId)
      }
    }

    const remap = (tokens: any[]): void => {
      for (const token of tokens) {
        if (token.type === 'footnote_ref' && token.meta && idMap.has(token.meta.id)) {
          token.meta.id = idMap.get(token.meta.id)
        }
        if (token.children) remap(token.children)
      }
    }
    remap(state.tokens)
  })
}

const HEX_COLOR = /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i
const ALIGN_VALUE = /^(?:left|center|right)$/

function setupHighlightColors(md: MarkdownIt): void {
  md.renderer.rules.mark_open = (tokens, index) => {
    let color = 'yellow'
    let style = ''
    let consumed = false
    const inner = tokens[index + 1]
    if (inner && inner.type === 'text') {
      const matched = /^\{([^}]+)\}/.exec(inner.content)
      if (matched) {
        // spec 支持组合：{fs:32 fg:#ee675c blue bg:#fff}
        const parts = matched[1].trim().split(/[\s,]+/).filter(Boolean)
        const palette: string[] = []
        let ok = parts.length > 0
        for (const part of parts) {
          const divider = part.indexOf(':')
          const kind = divider > 0 ? part.slice(0, divider) : ''
          const value = divider > 0 ? part.slice(divider + 1) : part
          if (kind === 'fs' && /^\d{1,3}(px)?$/.test(value)) {
            style += `font-size:${Number.parseInt(value, 10)}px;`
          } else if (kind === 'align' && ALIGN_VALUE.test(value)) {
            // 对齐规格：由 setupAlignSpec 提升为段落样式，mark 自身不产生样式
          } else if (kind === 'fg' && HEX_COLOR.test(value)) {
            style += `color:${value};`
          } else if ((kind === 'bg' || divider < 0) && HEX_COLOR.test(value)) {
            // 裸色值按背景色处理（兼容旧语法）
            style += `background-color:${value};`
          } else if (divider < 0 && HIGHLIGHT_PALETTE.has(value)) {
            palette.push(value)
          } else {
            ok = false
            break
          }
        }
        if (ok) {
          inner.content = inner.content.slice(matched[0].length)
          consumed = true
          color = palette[0] ?? ''
        }
      }
    }
    const extra = tokens[index].attrGet('class')
    const classes = [
      'momark-hl',
      color ? `momark-hl-${color}` : '',
      style.includes('color:') ? 'momark-hl--fg' : '',
      style.includes('font-size:') ? 'momark-fs' : '',
      extra ?? ''
    ]
      .filter(Boolean)
      .join(' ')
    return `<mark class="${classes}"${style ? ` style="${style}"` : ''}>`
  }
}

/** 段落/标题尾部 {align:…} 规格，以及 mark 规格里的 align:… → 段落 text-align 样式。
 *  必须在 markdown-it-attrs 之前注册，避免 {…} 被它先行吃掉 */
function setupAlignSpec(md: MarkdownIt): void {
  md.core.ruler.before('linkify', 'ink_align', (state) => {
    const tokens = state.tokens
    for (let i = 0; i < tokens.length; i += 1) {
      const open = tokens[i]
      if (open.type !== 'paragraph_open' && !/^h[1-6]_open$/.test(open.type)) continue
      const inline = tokens[i + 1]
      if (inline?.type !== 'inline' || !inline.children?.length) continue
      const children = inline.children

      // mark 规格里的 align:…（如 =={bg:#fbbc04 fs:15 align:center}…==）
      for (let k = 0; k < children.length - 1; k += 1) {
        if (children[k].type !== 'mark_open') continue
        const specText = children[k + 1]
        if (!specText || specText.type !== 'text') continue
        const specMatch = /^\{([^}]*)\}/.exec(specText.content)
        if (!specMatch) continue
        const alignPart = specMatch[1]
          .trim()
          .split(/[\s,]+/)
          .find((part) => {
            const colon = part.indexOf(':')
            return colon > 0 && part.slice(0, colon) === 'align' && ALIGN_VALUE.test(part.slice(colon + 1))
          })
        if (!alignPart) continue
        open.attrSet('style', `text-align:${alignPart.slice('align:'.length)}`)
        break
      }

      // 段落尾部的 {align:…}（优先级更高）
      const last = children[children.length - 1]
      if (!last || last.type !== 'text') continue
      const matched = /\s*\{align:(left|center|right)\}\s*$/.exec(last.content)
      if (!matched) continue
      last.content = last.content.slice(0, matched.index)
      open.attrSet('style', `text-align:${matched[1]}`)
    }
  })
}

function setupPlugins(md: MarkdownIt, options: ResolvedOptions): void {
  const ext = options.extensions

  setupAlignSpec(md)
  if (ext.attrs) md.use(attrs)
  if (ext.footnote) {
    md.use(footnote)
    setupFootnoteOrder(md)
  }
  if (ext.taskLists) {
    md.use(taskLists, { enabled: true, label: true })
    // 行尾空格会被 markdown 解析器吃掉，空任务项 `- [ ]` 因此识别不了，这里补回空格
    md.core.ruler.before('github-task-lists', 'momark_task_list_pad', (state: any) => {
      for (const token of state.tokens) {
        if (token.type !== 'inline' || !/^\[[ xX]\]$/.test(token.content)) continue
        token.content += ' '
        const first = token.children?.[0]
        if (first?.type === 'text') first.content += ' '
      }
    })
  }
  if (ext.deflist) md.use(deflist)
  if (ext.mark) {
    md.use(mark)
    setupHighlightColors(md)
  }
  if (ext.sup) md.use(sup)
  if (ext.sub) md.use(sub)
  if (ext.emoji) md.use(emoji)

  for (const name of Object.keys(CALLOUT_LABELS)) {
    md.use(container, name, {
      render(tokens: any[], index: number) {
        if (tokens[index].nesting === 1) {
          return `<div class="callout callout-${name}"><p class="callout__title">${CALLOUT_LABELS[name]}</p>\n`
        }
        return '</div>\n'
      }
    })
  }

  // 对齐容器：::: left / ::: center / ::: right / ::: justify
  for (const name of ['left', 'center', 'right', 'justify'] as const) {
    md.use(container, name, {
      render(tokens: any[], index: number) {
        if (tokens[index].nesting === 1) {
          return `<div class="momark-align momark-align--${name}">\n`
        }
        return '</div>\n'
      }
    })
  }

  alertsPlugin(md)
  mediaPlugin(md)
  fileCardPlugin(md)
  codeGroupPlugin(md)
  accordionPlugin(md)
  timelinePlugin(md)
  colsPlugin(md)
  tabsPlugin(md)
  if (options.math) md.use(mathPlugin)

  md.use(anchor, {
    slugify,
    level: [1, 2, 3, 4],
    permalink: anchor.permalink.linkInsideHeader({
      symbol: '#',
      placement: 'after',
      ariaHidden: true
    })
  })

  if (options.externalLinks) {
    md.use(linkAttributes, {
      matcher: (href: string) => /^https?:\/\//i.test(href),
      attrs: { target: '_blank', rel: 'noopener noreferrer' }
    })
  }

  const defaultImage = md.renderer.rules.image
  md.renderer.rules.image = (tokens, index, renderOptions, env, self) => {
    tokens[index].attrSet('loading', 'lazy')
    tokens[index].attrSet('decoding', 'async')
    if (!defaultImage) return self.renderToken(tokens, index, renderOptions)
    return defaultImage(tokens, index, renderOptions, env, self)
  }

  // 单次渲染顺带收集目录，避免二次 parse
  md.renderer.rules.heading_open = (tokens, index, renderOptions, env, self) => {
    const token = tokens[index]
    const bucket = (env as any)?.toc as TocItem[] | undefined
    if (bucket && /^h[1-3]$/.test(token.tag)) {
      const inline = tokens[index + 1]
      bucket.push({
        level: Number(token.tag.slice(1)),
        text: plainHeading(inline?.content ?? ''),
        id: token.attrGet('id') ?? ''
      })
    }
    return self.renderToken(tokens, index, renderOptions)
  }

  // [TOC] 先渲染成占位符，等收集完标题再用 env.toc 填充
  md.core.ruler.after('inline', 'ink_toc', (state) => {
    for (let i = 0; i < state.tokens.length; i++) {
      if (state.tokens[i].type !== 'paragraph_open') continue
      const inline = state.tokens[i + 1]
      if (inline?.type !== 'inline' || inline.content.trim().toUpperCase() !== '[TOC]') continue
      const block = new state.Token('html_block', '', 0)
      block.content = TOC_SLOT
      state.tokens.splice(i, 3, block)
    }
  })
}

const TOC_SLOT = '<div class="momark-toc-slot"></div>'

/** 把 [TOC] 占位符替换成真正的目录 */
function renderToc(items: TocItem[]): string {
  if (!items.length) return ''
  const minLevel = Math.min(...items.map((item) => item.level))
  const rows = items
    .map((item) => {
      const depth = Math.max(0, item.level - minLevel)
      const href = item.id ? `#${item.id}` : '#'
      return `<li class="momark-toc-inline__item" style="padding-left:${depth * 14}px"><a href="${escapeHtml(
        href
      )}">${escapeHtml(item.text)}</a></li>`
    })
    .join('')
  return `<nav class="momark-toc-inline"><div class="momark-toc-inline__title">目录</div><ul class="momark-toc-inline__list">${rows}</ul></nav>`
}

function sanitizeHtml(html: string, htmlWhiteList: string[] = []): string {
  const extraTags = htmlWhiteList.map((tag) => tag.toLowerCase())
  return DOMPurify.sanitize(html, {
    ADD_ATTR: [
      'target',
      'rel',
      'controls',
      'download',
      'poster',
      'preload',
      'loop',
      'muted',
      'playsinline',
      'loading',
      'decoding',
      'tabindex',
      'checked',
      'disabled',
      'data-language',
      'data-line',
      'data-theme',
      'data-tab',
      'data-panel',
      'data-mermaid-light',
      'data-mermaid-dark',
      'data-drawio-base',
      'data-drawio-editor',
      'style',
      'aria-hidden',
      'aria-label',
      'xmlns',
      'display',
      'encoding',
      'mathvariant'
    ],
    ADD_TAGS: [
      'audio',
      'video',
      'source',
      'mark',
      'sup',
      'sub',
      'kbd',
      'details',
      'summary',
      'math',
      'semantics',
      'annotation',
      'annotation-xml',
      'mrow',
      'mi',
      'mo',
      'mn',
      'ms',
      'mtext',
      'mspace',
      'msup',
      'msub',
      'msubsup',
      'mfrac',
      'msqrt',
      'mroot',
      'mover',
      'munder',
      'munderover',
      'mtable',
      'mtr',
      'mtd',
      'mstyle',
      'mpadded',
      'mphantom',
      'menclose',
      'mmultiscripts',
      'mprescripts',
      'none',
      ...extraTags
    ],
    FORBID_TAGS: ['script', 'style', 'iframe', 'object', 'embed', 'form'].filter(
      (tag) => !extraTags.includes(tag)
    ),
    FORBID_ATTR: ['onerror', 'onload', 'onclick', 'onmouseover'],
    // data-momark-* 等数据属性（DOMPurify 默认放行，这里显式声明防止默认值变化）
    ALLOW_DATA_ATTR: true
  }) as unknown as string
}

function sourceLinePlugin(md: MarkdownIt): void {
  md.core.ruler.push('momark_source_lines', (state: any) => {
    for (const token of state.tokens) {
      if (!token.map) continue
      const isBlock =
        token.nesting === 1 || token.type === 'fence' || token.type === 'code_block' || token.type === 'hr'
      if (!isBlock) continue
      const offset = Number(state.env?.lineOffset ?? 0)
      token.attrSet('data-line', String(token.map[0] + 1 + offset))
    }
  })
}

function createMd(
  options: ResolvedOptions,
  withHighlight: boolean,
  plugin: any | null,
  isLanguageLoaded?: (lang: string) => boolean,
  mermaidTheme?: Required<MomarkMermaidTheme>,
  drawioConfig: DrawioRenderConfig | null = null
): MarkdownIt {
  const md = MarkdownIt({
    html: options.allowHtml || options.htmlWhiteList.length > 0,
    linkify: true,
    breaks: options.breaks,
    typographer: false
  })
  setupPlugins(md, options)
  sourceLinePlugin(md)
  if (withHighlight && plugin) md.use(plugin)
  wrapFence(md, isLanguageLoaded, mermaidTheme ?? options.mermaidTheme, drawioConfig)
  return md
}

export async function createMomark(options: MomarkOptions = {}): Promise<MomarkInstance> {
  const resolved = resolveOptions(options)
  let renderSeq = 0
  const runtimeCache = new Map<string, Promise<{ md: MarkdownIt; shiki: ShikiRuntime | null }>>()
  const fallbackMds = new Map<string, MarkdownIt>()

  const getRuntime = (
    override: MomarkOptions
  ): Promise<{ md: MarkdownIt; shiki: ShikiRuntime | null }> => {
    const codeTheme = { ...resolved.codeTheme, ...(override.codeTheme ?? {}) }
    const mermaidTheme = { ...resolved.mermaidTheme, ...(override.mermaidTheme ?? {}) }
    const drawioConfig = makeDrawioConfig(resolved, override)
    const key = `${codeTheme.light}|${codeTheme.dark}|${mermaidTheme.light}|${
      mermaidTheme.dark
    }|${drawioConfig?.editable ? '1' : '0'}`
    const cached = runtimeCache.get(key)
    if (cached) return cached

    const promise = (async () => {
      const shiki = resolved.highlight ? await loadShiki(codeTheme) : null
      const isLanguageLoaded = shiki ? (lang: string) => shiki.ready.has(lang) : undefined
      const md = createMd(
        resolved,
        resolved.highlight,
        shiki?.plugin ?? null,
        isLanguageLoaded,
        mermaidTheme,
        drawioConfig
      )
      return { md, shiki }
    })()
    runtimeCache.set(key, promise)
    return promise
  }

  const render = async (source: string, override: MomarkOptions = {}): Promise<RenderResult> => {
    const parsed = splitFrontmatter(source ?? '')
    const content = applyCustomRules(parsed.content, resolved.customRules)
    // 页面上可能同时存在多份渲染结果，给脚注 id 加前缀避免锚点串台
    const env: { toc: TocItem[]; docId: string; lineOffset: number } = {
      toc: [],
      docId: `i${(renderSeq = (renderSeq + 1) % 1296).toString(36)}`,
      lineOffset: parsed.lineOffset
    }
    let html = ''

    try {
      const runtime = await getRuntime(override)
      if (runtime.shiki) await ensureLanguages(runtime.shiki, content)
      html = await Promise.resolve(runtime.md.render(content, env) as unknown as string)
    } catch (error) {
      console.warn('[momark] 渲染失败，已回退为无高亮输出', error)
      const mermaidTheme = { ...resolved.mermaidTheme, ...(override.mermaidTheme ?? {}) }
      const drawioConfig = makeDrawioConfig(resolved, override)
      const key = `${mermaidTheme.light}|${mermaidTheme.dark}|${
        drawioConfig?.editable ? '1' : '0'
      }`
      let fallbackMd = fallbackMds.get(key)
      if (!fallbackMd) {
        fallbackMd = createMd(resolved, false, null, undefined, mermaidTheme, drawioConfig)
        fallbackMds.set(key, fallbackMd)
      }
      env.toc = []
      html = await Promise.resolve(fallbackMd.render(content, env) as unknown as string)
    }

    if (html.includes(TOC_SLOT)) html = html.split(TOC_SLOT).join(renderToc(env.toc))

    const shouldSanitize = override.sanitize ?? resolved.sanitize
    if (shouldSanitize) html = sanitizeHtml(html, override.htmlWhiteList ?? resolved.htmlWhiteList)

    const title =
      typeof parsed.meta.title === 'string' && parsed.meta.title.trim()
        ? parsed.meta.title.trim()
        : env.toc[0]?.text || '未命名文稿'

    return {
      html,
      toc: env.toc,
      meta: parsed.meta,
      frontmatter: parsed.frontmatter,
      stats: countStats(parsed.content),
      title
    }
  }

  return { options: resolved, render }
}

let singleton: Promise<MomarkInstance> | null = null

export function getMomark(options: MomarkOptions = {}): Promise<MomarkInstance> {
  if (!singleton) singleton = createMomark(options)
  return singleton
}

export async function render(source: string, options: MomarkOptions = {}): Promise<RenderResult> {
  const instance = await getMomark()
  return instance.render(source, options)
}

/* ---------------------------------------------------------------------------
   浏览器端增强：代码块 / 代码组 / 图片灯箱 / Mermaid
   ------------------------------------------------------------------------- */

function enhanceCodeGroups(root: ParentNode): void {
  root.querySelectorAll<HTMLElement>('.momark-code-group').forEach((group) => {
    if (group.dataset.enhanced === 'true') return
    const buttons = Array.from(group.querySelectorAll<HTMLElement>('.momark-code-group__tab'))
    const panels = Array.from(group.querySelectorAll<HTMLElement>('.momark-tab-panel'))
    if (!buttons.length || !panels.length) return

    group.dataset.enhanced = 'true'
    group.classList.add('is-enhanced')

    const activate = (index: number): void => {
      buttons.forEach((button, i) => button.classList.toggle('is-active', i === index))
      panels.forEach((panel, i) => panel.classList.toggle('is-active', i === index))
    }
    buttons.forEach((button, index) => {
      button.addEventListener('click', () => activate(index))
    })
  })
}

let lightbox: HTMLElement | null = null

function closeLightbox(): void {
  if (!lightbox) return
  lightbox.classList.remove('is-open')
  document.documentElement.style.removeProperty('overflow')
}

function openLightbox(source: string, alt: string): void {
  if (typeof document === 'undefined') return
  if (!lightbox || !document.body.contains(lightbox)) {
    const overlay = document.createElement('div')
    overlay.className = 'momark-lightbox'
    overlay.setAttribute('role', 'dialog')
    overlay.setAttribute('aria-modal', 'true')
    const image = document.createElement('img')
    image.className = 'momark-lightbox__image'
    overlay.appendChild(image)
    overlay.addEventListener('click', closeLightbox)
    document.body.appendChild(overlay)
    lightbox = overlay

    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') closeLightbox()
    })
  }

  const image = lightbox.querySelector<HTMLImageElement>('.momark-lightbox__image')
  if (!image) return
  image.src = source
  image.alt = alt
  lightbox.classList.add('is-open')
  document.documentElement.style.overflow = 'hidden'
}

function enhanceImages(root: ParentNode, options: MomarkEnhanceOptions): void {
  root.querySelectorAll<HTMLImageElement>('img').forEach((img) => {
    if (options.drawioEditable && img.dataset.type === 'drawio') return
    if (!img.hasAttribute('loading')) img.setAttribute('loading', 'lazy')
    if (img.dataset.momarkZoom === 'true') return
    if (img.closest('.momark-lightbox')) return
    img.dataset.momarkZoom = 'true'
    img.addEventListener('click', () => openLightbox(img.currentSrc || img.src, img.alt))
  })
}

let mermaidPromise: Promise<any | null> | null = null

function loadMermaid(): Promise<any | null> {
  if (!mermaidPromise) {
    const importer = new Function('url', 'return import(url)') as (url: string) => Promise<any>
    mermaidPromise = importer('https://cdn.jsdelivr.net/npm/mermaid@11/dist/mermaid.esm.min.mjs')
      .then((mod) => {
        const api = mod.default ?? mod
        api.initialize({
          startOnLoad: false,
          securityLevel: 'strict',
          theme: document.documentElement.dataset.theme === 'dark' ? 'dark' : 'default'
        })
        return api
      })
      .catch((error: unknown) => {
        console.warn('[momark] Mermaid 加载失败，保留源码展示', error)
        return null
      })
  }
  return mermaidPromise
}

const mermaidWaiting = new WeakMap<HTMLElement, ResizeObserver>()

/** 隐藏容器里没有布局尺寸，等它真正可见后再渲染，避免 NaN 坐标 */
function waitForVisible(
  node: HTMLElement,
  root: ParentNode,
  retry: (root: ParentNode) => void = (target) => void enhanceMermaid(target)
): void {
  if (typeof ResizeObserver === 'undefined') return
  if (mermaidWaiting.has(node)) return
  const observer = new ResizeObserver(() => {
    if (node.clientWidth < 40) return
    observer.disconnect()
    mermaidWaiting.delete(node)
    retry(root)
  })
  observer.observe(node)
  mermaidWaiting.set(node, observer)
}

const mermaidSizeWatch = new WeakMap<HTMLElement, ResizeObserver>()

/** gantt 一类图按容器宽度排版，容器宽度明显变化（首次布局没定宽/切分屏）后按新宽度重画 */
function watchMermaidWidth(node: HTMLElement, width: number): void {
  if (typeof ResizeObserver === 'undefined') return
  mermaidSizeWatch.get(node)?.disconnect()
  const observer = new ResizeObserver(() => {
    const next = node.clientWidth
    if (next < 40) return
    if (Math.abs(next - width) < Math.max(24, width * 0.15)) return
    observer.disconnect()
    mermaidSizeWatch.delete(node)
    node.classList.remove('is-rendered')
    const canvas = node.querySelector<HTMLElement>('.momark-mermaid__canvas')
    if (canvas) canvas.innerHTML = ''
    void enhanceMermaid(node.parentElement ?? node)
  })
  observer.observe(node)
  mermaidSizeWatch.set(node, observer)
}

/** 按当前页面的亮/暗主题与渲染时写入的属性，决定这张图用哪套 Mermaid 主题 */
function resolveMermaidTheme(node: HTMLElement): string {
  const holder = node.closest('[data-theme]') as HTMLElement | null
  const mode = holder?.dataset.theme ?? document.documentElement.dataset.theme
  const dark = mode === 'dark'
  const declared = (dark ? node.dataset.mermaidDark : node.dataset.mermaidLight)?.trim()
  return declared || (dark ? 'dark' : 'default')
}

async function enhanceMermaid(root: ParentNode): Promise<void> {
  const nodes = Array.from(root.querySelectorAll<HTMLElement>('.momark-mermaid:not(.is-rendered)'))
  if (!nodes.length) return
  const mermaid = await loadMermaid()
  if (!mermaid) return

  let seq = 0
  for (const node of nodes) {
    if (node.clientWidth < 40) {
      waitForVisible(node, root)
      continue
    }
    const canvas = node.querySelector<HTMLElement>('.momark-mermaid__canvas')
    const source = node.querySelector('.momark-mermaid__source')?.textContent ?? ''
    if (!canvas || !source.trim()) continue
    try {
      const id = `momark-mermaid-${Date.now().toString(36)}-${seq++}`
      // Mermaid 的主题是全局配置，逐图初始化以支持同页多种主题
      mermaid.initialize({
        startOnLoad: false,
        securityLevel: 'strict',
        theme: resolveMermaidTheme(node)
      })
      // 渲染用的临时容器挂到离屏宿主上：Mermaid 会往容器里塞测量用的 div，
      // 直接挂在 body 上会短暂撑大页面、闪现滚动条，异常时还会残留节点。
      // 宿主宽度必须和真实容器一致——gantt 等图会按容器宽度算尺寸，给 1px 会被压成 1px 宽
      const host = document.createElement('div')
      const hostWidth = canvas.clientWidth || 800
      host.style.cssText = `position:absolute;left:-10000px;top:0;width:${hostWidth}px;height:1px;overflow:hidden;pointer-events:none;`
      document.body.appendChild(host)
      try {
        const result = await mermaid.render(id, source, host)
        if (result.svg.includes('translate(undefined, NaN)')) {
          throw new Error('Mermaid 返回了无效坐标')
        }
        canvas.innerHTML = result.svg
        node.classList.add('is-rendered')
        watchMermaidWidth(node, hostWidth)
      } finally {
        host.remove()
      }
    } catch (error) {
      console.warn('[momark] Mermaid 渲染失败', error)
      node.classList.add('is-failed')
    }
  }
}

/* ------------------------------ ABC 五线谱 ------------------------------ */

let abcjsPromise: Promise<any | null> | null = null

/** 未指定本地 abcjs 时的兜底地址 */
const DEFAULT_ABCJS_URL = 'https://cdn.jsdelivr.net/npm/abcjs@6/dist/abcjs-basic-min.js'
/** 未指定本地 Graphviz 时的兜底地址（standalone 版，WASM 已内联） */
const DEFAULT_GRAPHVIZ_URL = 'https://cdn.jsdelivr.net/npm/@viz-js/viz@3/lib/viz-standalone.mjs'
/** 未指定本地 ECharts 时的兜底地址 */
const DEFAULT_ECHARTS_URL = 'https://cdn.jsdelivr.net/npm/echarts@5/dist/echarts.min.js'
/** 未指定本地 JSZip 时的兜底地址（docx-preview 依赖全局 JSZip） */
const DEFAULT_JSZIP_URL = 'https://cdn.jsdelivr.net/npm/jszip@3.10.1/dist/jszip.min.js'
/** 未指定本地 docx-preview 时的兜底地址 */
const DEFAULT_DOCX_PREVIEW_URL = 'https://cdn.jsdelivr.net/npm/docx-preview@0.3.2/dist/docx-preview.min.js'
/** 未指定本地 SheetJS xlsx 时的兜底地址 */
const DEFAULT_XLSX_URL = 'https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js'
/** 未指定本地 pptx-preview 时的兜底地址 */
const DEFAULT_PPTX_PREVIEW_URL = 'https://cdn.jsdelivr.net/npm/pptx-preview@1.0.7/dist/pptx-preview.umd.js'

/** 懒加载 abcjs（UMD 脚本），渲染 ```abc 代码块 */
function loadAbcjs(url: string = DEFAULT_ABCJS_URL): Promise<any | null> {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return Promise.resolve(null)
  }
  const scope = window as any
  if (scope.ABCJS) return Promise.resolve(scope.ABCJS)
  if (!abcjsPromise) {
    abcjsPromise = new Promise<any | null>((resolve) => {
      const script = document.createElement('script')
      script.src = url
      script.async = true
      script.onload = () => resolve(scope.ABCJS ?? null)
      script.onerror = () => resolve(null)
      document.head.appendChild(script)
    }).then((api) => {
      if (!api) console.warn('[momark] abcjs 加载失败，保留 ABC 源码展示')
      return api
    })
  }
  return abcjsPromise
}

async function enhanceAbc(root: ParentNode, url?: string): Promise<void> {
  const nodes = Array.from(root.querySelectorAll<HTMLElement>('.momark-abc:not(.is-rendered)'))
  if (!nodes.length) return
  const abcjs = await loadAbcjs(url)
  if (!abcjs) return

  for (const node of nodes) {
    if (node.clientWidth < 40) {
      waitForVisible(node, root, (target) => void enhanceAbc(target, url))
      continue
    }
    const canvas = node.querySelector<HTMLElement>('.momark-abc__canvas')
    const source = node.querySelector('.momark-abc__source')?.textContent ?? ''
    if (!canvas || !source.trim()) continue
    try {
      canvas.innerHTML = ''
      abcjs.renderAbc(canvas, source.trim(), {
        responsive: 'resize',
        add_classes: true,
        staffwidth: Math.max(300, Math.min(760, node.clientWidth - 48))
      })
      node.classList.add('is-rendered')
    } catch (error) {
      console.warn('[momark] ABC 渲染失败', error)
      node.classList.add('is-failed')
    }
  }
}

/* ------------------------------ Graphviz ------------------------------ */

let graphvizPromise: Promise<any | null> | null = null

/** 懒加载 @viz-js/viz（standalone ESM，WASM 内联），渲染 ```dot / ```graphviz */
function loadGraphviz(url: string = DEFAULT_GRAPHVIZ_URL): Promise<any | null> {
  if (typeof window === 'undefined') return Promise.resolve(null)
  if (!graphvizPromise) {
    const importer = new Function('url', 'return import(url)') as (url: string) => Promise<any>
    // new Function 里的相对路径会按调用模块解析，这里统一按页面地址转成绝对地址
    const target =
      typeof document !== 'undefined' ? new URL(url, document.baseURI).href : url
    graphvizPromise = importer(target)
      .then((mod) => (mod.instance ? mod.instance() : null))
      .catch((error: unknown) => {
        console.warn('[momark] Graphviz 加载失败，保留 DOT 源码展示', error)
        return null
      })
  }
  return graphvizPromise
}

async function enhanceGraphviz(root: ParentNode, url?: string): Promise<void> {
  const nodes = Array.from(
    root.querySelectorAll<HTMLElement>('.momark-graphviz:not(.is-rendered)')
  )
  if (!nodes.length) return
  const viz = await loadGraphviz(url)
  if (!viz) return

  for (const node of nodes) {
    if (node.clientWidth < 40) {
      waitForVisible(node, root, (target) => void enhanceGraphviz(target, url))
      continue
    }
    const canvas = node.querySelector<HTMLElement>('.momark-graphviz__canvas')
    const source = node.querySelector('.momark-graphviz__source')?.textContent ?? ''
    if (!canvas || !source.trim()) continue
    try {
      const svg = viz.renderSVGElement(source.trim())
      canvas.replaceChildren(svg)
      node.classList.add('is-rendered')
    } catch (error) {
      console.warn('[momark] Graphviz 渲染失败', error)
      node.classList.add('is-failed')
    }
  }
}

/* ------------------------------ 图表（ECharts） ------------------------------ */

let echartsPromise: Promise<any | null> | null = null

/** 懒加载 ECharts（UMD 脚本），渲染 ```chart / ```echarts 图表 */
function loadEcharts(url: string = DEFAULT_ECHARTS_URL): Promise<any | null> {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return Promise.resolve(null)
  }
  const scope = window as any
  if (scope.echarts) return Promise.resolve(scope.echarts)
  if (!echartsPromise) {
    echartsPromise = new Promise<any | null>((resolve) => {
      const script = document.createElement('script')
      script.src = url
      script.async = true
      script.onload = () => resolve(scope.echarts ?? null)
      script.onerror = () => resolve(null)
      document.head.appendChild(script)
    }).then((api) => {
      if (!api) console.warn('[momark] ECharts 加载失败，保留图表配置展示')
      return api
    })
  }
  return echartsPromise
}

/** 当前页面主题对应的 ECharts 主题名 */
function chartTheme(): string | undefined {
  if (typeof document === 'undefined') return undefined
  return document.documentElement.dataset.theme === 'dark' ? 'dark' : undefined
}

/** ECharts 地图数据地址：默认走 CDN，本地部署时取 echarts.min.js 同级的 map/ 目录 */
function chartMapUrl(name: string, echartsUrl: string): string {
  if (echartsUrl === DEFAULT_ECHARTS_URL) {
    return `https://cdn.jsdelivr.net/npm/echarts@4.9.0/map/json/${name}.json`
  }
  return `${echartsUrl.replace(/[^/]*$/, '')}map/${name}.json`
}

const chartMapPromises = new Map<string, Promise<void>>()

/** 按需拉取 geoJSON 并注册到 ECharts（同名地图只注册一次） */
function ensureChartMap(echarts: any, name: string, echartsUrl: string): Promise<void> {
  if (echarts.getMap(name)) return Promise.resolve()
  const target = chartMapUrl(name, echartsUrl)
  const cached = chartMapPromises.get(target)
  if (cached) return cached

  const promise = fetch(target)
    .then((response) => {
      if (!response.ok) throw new Error(`HTTP ${response.status}`)
      return response.json()
    })
    .then((geo) => {
      echarts.registerMap(name, geo)
    })
    .catch((error: unknown) => {
      chartMapPromises.delete(target)
      throw error
    })
  chartMapPromises.set(target, promise)
  return promise
}

/** 找出配置里用到的地图名（map 系列 / geo 组件），默认 china */
function collectChartMaps(option: any): string[] {
  const names = new Set<string>()
  const series = Array.isArray(option.series) ? option.series : option.series ? [option.series] : []
  for (const item of series) {
    if (item?.type === 'map') {
      names.add(typeof item.map === 'string' && item.map ? item.map : 'china')
    }
  }
  const geos = Array.isArray(option.geo) ? option.geo : option.geo ? [option.geo] : []
  for (const geo of geos) {
    if (typeof geo?.map === 'string' && geo.map) names.add(geo.map)
  }
  return Array.from(names)
}

/** 解析图表配置：标准 JSON，顺带容忍注释和尾逗号 */
function parseChartOption(source: string): Record<string, unknown> {
  const text = source.trim()
  if (!text) throw new Error('空的图表配置')
  try {
    return JSON.parse(text)
  } catch {
    const relaxed = text
      .replace(/\/\*[\s\S]*?\*\//g, '')
      .replace(/^\s*\/\/.*$/gm, '')
      .replace(/,\s*([}\]])/g, '$1')
    return JSON.parse(relaxed)
  }
}

/** 直角坐标系系列（有 grid，才需要压紧坐标轴留白） */
const CARTESIAN_SERIES = new Set([
  'line',
  'bar',
  'scatter',
  'effectScatter',
  'heatmap',
  'candlestick',
  'boxplot',
  'pictorialBar',
  'custom'
])

/**
 * 未显式写 grid 时收紧默认留白：ECharts 默认上下各留 60px（给标题/图例用），
 * 没有标题的图表会空出很大一条；containLabel 让轴标签也算进 grid 内。
 * 配了标题 / 图例 / 缩放 / 视觉映射时保持 ECharts 默认留白，避免元素重叠。
 */
function applyChartGridDefault(option: Record<string, unknown>): void {
  if (option.grid !== undefined) return
  if (
    option.title !== undefined ||
    option.legend !== undefined ||
    option.dataZoom !== undefined ||
    option.visualMap !== undefined
  ) {
    return
  }
  const raw = option.series as unknown
  const series: any[] = Array.isArray(raw) ? raw : raw ? [raw] : []
  if (!series.some((item) => item && CARTESIAN_SERIES.has(String(item.type)))) return
  option.grid = { top: 20, bottom: 8, left: 8, right: 16, containLabel: true }
}

async function enhanceChart(root: ParentNode, url?: string): Promise<void> {
  const nodes = Array.from(root.querySelectorAll<HTMLElement>('.momark-chart:not(.is-rendered)'))
  if (!nodes.length) return
  const echarts = await loadEcharts(url)
  if (!echarts) return

  for (const node of nodes) {
    if (node.clientWidth < 40) {
      waitForVisible(node, root, (target) => void enhanceChart(target, url))
      continue
    }
    const canvas = node.querySelector<HTMLElement>('.momark-chart__canvas')
    const source = node.querySelector('.momark-chart__source')?.textContent ?? ''
    if (!canvas || !source.trim()) continue
    try {
      const option = parseChartOption(source)
      applyChartGridDefault(option)
      for (const name of collectChartMaps(option)) {
        await ensureChartMap(echarts, name, url || DEFAULT_ECHARTS_URL)
      }
      const instance =
        echarts.getInstanceByDom(canvas) ?? echarts.init(canvas, chartTheme(), { renderer: 'canvas' })
      instance.setOption(option, true)
      instance.resize()
      node.classList.add('is-rendered')
      if (typeof ResizeObserver === 'function' && canvas.dataset.momarkChartObserved !== 'true') {
        canvas.dataset.momarkChartObserved = 'true'
        new ResizeObserver(() => instance.resize()).observe(canvas)
      }
    } catch (error) {
      console.warn('[momark] 图表渲染失败', error)
      node.classList.add('is-failed')
    }
  }
}

/* ------------------------------ draw.io ------------------------------ */

const drawioScripts = new Map<string, Promise<any | null>>()

function drawioDir(baseUrl: string): string {
  return baseUrl.replace(/\/+$/, '') || '/drawio'
}

/** 懒加载本地 draw.io viewer，并把样式、形状库、stencil 全部指向本地目录 */
function loadDrawioViewer(baseUrl: string): Promise<any | null> {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return Promise.resolve(null)
  }
  const base = drawioDir(baseUrl)
  const cached = drawioScripts.get(base)
  if (cached) return cached

  const promise = new Promise<any | null>((resolve) => {
    const scope = window as any
    scope.STYLE_PATH = scope.STYLE_PATH || `${base}/styles`
    scope.SHAPES_PATH = scope.SHAPES_PATH || `${base}/shapes`
    scope.STENCIL_PATH = scope.STENCIL_PATH || `${base}/stencils`
    scope.PROXY_URL = scope.PROXY_URL || `${base}/proxy`

    if (scope.GraphViewer) {
      resolve(scope.GraphViewer)
      return
    }

    const script = document.createElement('script')
    script.src = `${base}/js/viewer-static.min.js`
    script.async = true
    script.onload = () => resolve(scope.GraphViewer ?? null)
    script.onerror = () => {
      console.warn(`[momark] draw.io viewer 加载失败：${script.src}`)
      resolve(null)
    }
    document.head.appendChild(script)
  })

  drawioScripts.set(base, promise)
  return promise
}

export interface DrawioEditOptions {
  xml: string
  baseUrl?: string
  editorUrl?: string
  /** 图片模式：保存后额外导出 PNG 缩略图 */
  image?: boolean
}

export interface DrawioEditResult {
  xml: string
  image?: string
}

let closeDrawioEditor: (() => void) | null = null

/** 缩略图限制：宽度不超过 960、base64 不超过约 4 万字符，超出就重新导出更小的 */
const DRAWIO_THUMB_MAX_WIDTH = 960
const DRAWIO_THUMB_MAX_CHARS = 40000

function measureImageWidth(src: string): Promise<number> {
  return new Promise((resolve) => {
    if (typeof Image === 'undefined') {
      resolve(0)
      return
    }
    const image = new Image()
    image.onload = () => resolve(image.naturalWidth || 0)
    image.onerror = () => resolve(0)
    image.src = src
  })
}

/** 打开本地 draw.io 编辑器；返回 null 表示用户取消 */
export function editDrawio(options: DrawioEditOptions): Promise<DrawioEditResult | null> {
  if (typeof document === 'undefined' || typeof window === 'undefined') {
    return Promise.resolve(null)
  }
  closeDrawioEditor?.()

  const baseUrl = options.baseUrl || '/drawio'
  const editorUrl = options.editorUrl || `${drawioDir(baseUrl)}/index.html`
  const sourceXml = options.xml.trim()
  const wantImage = options.image === true

  return new Promise<DrawioEditResult | null>((resolve) => {
    const overlay = document.createElement('div')
    overlay.className = 'momark-drawio-modal'

    const frame = document.createElement('iframe')
    frame.className = 'momark-drawio-modal__frame'
    frame.title = 'draw.io 编辑器'
    const separator = editorUrl.includes('?') ? '&' : '?'
    // offline=1 关闭外部服务，lang=zh 使用本地中文语言包
    frame.src = `${editorUrl}${separator}offline=1&lang=zh&embed=1&proto=json&spin=1&saveAndExit=0&noSaveBtn=0&noExitBtn=1&libraries=1`

    const close = document.createElement('button')
    close.type = 'button'
    close.className = 'momark-drawio-modal__close'
    close.textContent = '关闭'

    overlay.append(frame, close)
    document.body.appendChild(overlay)
    document.documentElement.style.overflow = 'hidden'

    let savedXml = sourceXml
    let settled = false
    let pngScale = 1
    let pngAttempts = 0
    let saveButtonTimer: number | undefined

    const send = (payload: unknown): void => {
      frame.contentWindow?.postMessage(
        typeof payload === 'string' ? payload : JSON.stringify(payload),
        '*'
      )
    }

    /** 触发 draw.io 导出当前 XML（图片模式下随后导出 PNG），等同于编辑器内保存 */
    const requestSave = (xml?: string): void => {
      if (typeof xml === 'string' && xml.trim()) savedXml = xml.trim()
      if (wantImage) {
        send({ action: 'export', format: 'xml' })
      } else if (typeof xml === 'string' && xml.trim()) {
        finish({ xml: xml.trim() })
      } else {
        send({ action: 'export', format: 'xml', xml: savedXml })
      }
    }

    /** 在 draw.io 底部页签栏的 GitHub 图标旁注入「保存」按钮 */
    const mountSaveButton = (): void => {
      let inner: Document | null = null
      try {
        inner = frame.contentDocument
      } catch {
        inner = null
      }
      const bar = inner?.querySelector('.geTabContainer.geTabItem')
      if (!inner || !bar) return
      if (bar.querySelector('.momark-drawio-save')) return

      const style = inner.createElement('style')
      style.textContent =
        '.momark-drawio-save{display:flex;align-items:center;align-self:center;flex-shrink:0;height:24px;' +
        'margin:0 -15px 0 4px;padding:0 12px;border:0;border-radius:4px;background:#f08705;color:#fff;' +
        'font:12px/1 "PingFang SC","Microsoft YaHei",sans-serif;cursor:pointer}' +
        '.momark-drawio-save:hover{background:#df7c02}'
      inner.head.appendChild(style)

      const button = inner.createElement('button')
      button.type = 'button'
      button.className = 'momark-drawio-save'
      button.textContent = '保存'
      button.title = '保存并关闭'
      button.addEventListener('click', () => requestSave())
      const github = bar.querySelector('a[href*="github.com"]')
      if (github) github.after(button)
      else bar.appendChild(button)
    }

    const cleanup = (): void => {
      window.removeEventListener('message', onMessage)
      window.removeEventListener('keydown', onKeydown)
      window.clearInterval(saveButtonTimer)
      overlay.remove()
      document.documentElement.style.overflow = ''
      if (closeDrawioEditor === cleanup) closeDrawioEditor = null
    }

    const finish = (result: DrawioEditResult | null): void => {
      if (settled) return
      settled = true
      cleanup()
      resolve(result)
    }

    function exportImage(xml: string): void {
      savedXml = xml.trim() || savedXml
      send({ action: 'export', format: 'png', xml: savedXml })
    }

    /** 量宽度与 base64 体积，超标就按比例重新导出一张小图 */
    async function handlePng(image: string): Promise<void> {
      pngAttempts += 1
      const width = await measureImageWidth(image)
      const tooWide = width > DRAWIO_THUMB_MAX_WIDTH
      const tooHeavy = image.length > DRAWIO_THUMB_MAX_CHARS
      if ((!tooWide && !tooHeavy) || pngAttempts >= 3 || width <= 0) {
        finish({ xml: savedXml, image })
        return
      }

      let nextScale = pngScale
      if (tooWide) nextScale = Math.min(nextScale, pngScale * (DRAWIO_THUMB_MAX_WIDTH / width))
      if (tooHeavy) {
        nextScale = Math.min(
          nextScale,
          pngScale * Math.sqrt(DRAWIO_THUMB_MAX_CHARS / image.length) * 0.92
        )
      }
      if (nextScale >= pngScale - 0.01) {
        finish({ xml: savedXml, image })
        return
      }

      pngScale = nextScale
      send({ action: 'export', format: 'png', xml: savedXml, scale: pngScale })
    }

    function onMessage(event: MessageEvent): void {
      if (event.source !== frame.contentWindow) return
      let data: any = event.data
      if (typeof data === 'string') {
        try {
          data = JSON.parse(data)
        } catch {
          return
        }
      }
      if (!data || typeof data.event !== 'string') return

      if (data.event === 'init') {
        send({ action: 'load', xml: sourceXml, autosave: 1 })
        return
      }
      if (data.event === 'save') {
        requestSave(typeof data.xml === 'string' ? data.xml : undefined)
        return
      }
      if (data.event === 'export') {
        const payload = typeof data.data === 'string' ? data.data : data.xml
        if (wantImage) {
          if (data.format === 'png' && typeof payload === 'string' && payload) {
            const image = payload.startsWith('data:')
              ? payload
              : `data:image/png;base64,${payload}`
            void handlePng(image)
            return
          }
          if (typeof payload === 'string' && payload.trim()) {
            savedXml = payload.trim()
            exportImage(savedXml)
          }
          return
        }
        if (typeof payload === 'string' && payload.trim()) finish({ xml: payload.trim() })
        return
      }
      if (data.event === 'exit') finish(null)
    }

    function onKeydown(event: KeyboardEvent): void {
      if (event.key === 'Escape') finish(null)
    }

    // draw.io 的界面是动态构建的：等底部页签栏出现后再注入保存按钮
    frame.addEventListener('load', mountSaveButton)
    saveButtonTimer = window.setInterval(mountSaveButton, 500)

    window.addEventListener('message', onMessage)
    window.addEventListener('keydown', onKeydown)
    close.addEventListener('click', () => finish(null))
    closeDrawioEditor = () => finish(null)
  })
}

function decodeDrawioXml(value: string): string {
  if (!value) return ''
  try {
    return decodeURIComponent(value)
  } catch {
    return value
  }
}

/** draw.io 图片：在后台编辑器里点击可重新打开编辑器并更新缩略图 */
function enhanceDrawioImages(root: ParentNode, options: MomarkEnhanceOptions): void {
  if (!options.drawioEditable) return
  root.querySelectorAll<HTMLImageElement>('img[data-type="drawio"]').forEach((img) => {
    img.classList.add('momark-drawio-image--editable')
    if (img.dataset.drawioImageBound === 'true') return
    img.dataset.drawioImageBound = 'true'
    img.title = '点击编辑 draw.io 图表'

    img.addEventListener(
      'click',
      (event) => {
        event.preventDefault()
        event.stopImmediatePropagation()
        const xml = decodeDrawioXml(img.dataset.xml || '')
        if (!xml.trim()) return

        void editDrawio({ xml, image: true, baseUrl: options.drawioBaseUrl }).then((result) => {
          if (!result) return
          if (result.image) img.src = result.image
          img.dataset.xml = encodeURIComponent(result.xml)

          const scope = (img.closest('.momark-prose') as ParentNode | null) ?? document
          const all = Array.from(scope.querySelectorAll<HTMLImageElement>('img[data-type="drawio"]'))
          img.dispatchEvent(
            new CustomEvent('momark:drawio-save', {
              bubbles: true,
              composed: true,
              detail: {
                kind: 'image',
                xml: result.xml,
                image: result.image ?? '',
                index: all.indexOf(img)
              }
            })
          )
        })
      },
      true
    )
  })
}

/** 用新 XML 替换源码并重新渲染，同时广播事件供编辑器回写 Markdown */
function applyDrawioXml(node: HTMLElement, xml: string): void {
  const source = node.querySelector<HTMLElement>('.momark-drawio__source')
  if (source) source.textContent = xml
  const canvas = node.querySelector<HTMLElement>('.momark-drawio__canvas')
  if (canvas) {
    canvas.removeAttribute('data-mxgraph')
    canvas.innerHTML = ''
  }
  node.removeAttribute('data-drawio-ready')
  node.classList.remove('is-failed')
  void enhanceDrawio(node.parentElement ?? document)

  const scope = (node.closest('.momark-prose') as ParentNode | null) ?? document
  const all = Array.from(scope.querySelectorAll<HTMLElement>('.momark-drawio'))
  node.dispatchEvent(
    new CustomEvent('momark:drawio-save', {
      bubbles: true,
      composed: true,
      detail: { kind: 'block', xml, index: all.indexOf(node) }
    })
  )
}

const drawioWaiting = new WeakMap<HTMLElement, ResizeObserver>()

async function enhanceDrawio(root: ParentNode): Promise<void> {
  const nodes = Array.from(root.querySelectorAll<HTMLElement>('.momark-drawio:not([data-drawio-ready])'))
  if (!nodes.length) return

  for (const node of nodes) {
    if (node.clientWidth < 40) {
      if (typeof ResizeObserver === 'undefined' || drawioWaiting.has(node)) continue
      const observer = new ResizeObserver(() => {
        if (node.clientWidth < 40) return
        observer.disconnect()
        drawioWaiting.delete(node)
        void enhanceDrawio(root)
      })
      observer.observe(node)
      drawioWaiting.set(node, observer)
      continue
    }

    const baseUrl = node.dataset.drawioBase || '/drawio'
    const editorUrl = node.dataset.drawioEditor || `${drawioDir(baseUrl)}/index.html`
    const canvas = node.querySelector<HTMLElement>('.momark-drawio__canvas')
    const source = node.querySelector<HTMLElement>('.momark-drawio__source')
    const xml = source?.textContent?.trim() ?? ''
    if (!canvas || !xml) continue

    const viewer = await loadDrawioViewer(baseUrl)
    if (!viewer) {
      node.classList.add('is-failed')
      continue
    }

    canvas.innerHTML = ''
    canvas.classList.add('mxgraph')
    canvas.setAttribute(
      'data-mxgraph',
      JSON.stringify({
        xml,
        nav: true,
        resize: true,
        toolbar: 'zoom layers lightbox',
        'toolbar-nohide': true
      })
    )

    try {
      if (typeof viewer.createViewerForElement === 'function') {
        viewer.createViewerForElement(canvas)
      } else {
        viewer.processElements?.(node)
      }
      node.dataset.drawioReady = 'true'
      node.classList.remove('is-failed')
    } catch (error) {
      console.warn('[momark] draw.io 渲染失败', error)
      node.classList.add('is-failed')
      continue
    }

    const edit = node.querySelector<HTMLButtonElement>('[data-drawio-edit]')
    if (edit && edit.dataset.drawioBound !== 'true') {
      edit.dataset.drawioBound = 'true'
      edit.addEventListener('click', () => {
        const current = node.querySelector('.momark-drawio__source')?.textContent?.trim() ?? ''
        void editDrawio({ xml: current, baseUrl, editorUrl }).then((result) => {
          if (result) applyDrawioXml(node, result.xml)
        })
      })
    }
  }
}

const footnoteRoots = new WeakSet<EventTarget>()

/** 脚注锚点改为滚动居中，避免被吸顶栏遮挡或停在页面底部 */
function bindFootnoteNavigation(root: ParentNode): void {
  const host = root as unknown as EventTarget
  if (!host || typeof (host as any).addEventListener !== 'function') return
  if (footnoteRoots.has(host)) return
  footnoteRoots.add(host)
  host.addEventListener('click', (event) => {
    const link = (event.target as Element | null)?.closest?.('a[href^="#fn"]') as HTMLAnchorElement | null
    if (!link) return
    const href = link.getAttribute('href')
    if (!href || href.length < 2) return
    const target = document.getElementById(decodeURIComponent(href.slice(1)))
    if (!target) return
    event.preventDefault()
    const reduce =
      typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches
    target.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' })
    try {
      history.replaceState(null, '', href)
    } catch {
      /* 某些嵌入环境禁止改地址，忽略 */
    }
  })
}

const tocRoots = new WeakSet<EventTarget>()

/** 转义 id，供 querySelector 使用；环境无 CSS.escape 时退回字符级转义 */
function escapeId(id: string): string {
  const api = (globalThis as any).CSS
  if (api && typeof api.escape === 'function') return api.escape(id)
  return id.replace(/([^\w\u4e00-\u9fa5-])/g, '\\$1')
}

/** 内联目录 [TOC] 跳过锚点默认行为：平滑滚动，且不写入 location.hash */
function bindTocNavigation(root: ParentNode): void {
  const host = root as unknown as EventTarget
  if (!host || typeof (host as any).addEventListener !== 'function') return
  if (tocRoots.has(host)) return
  tocRoots.add(host)
  host.addEventListener('click', (event) => {
    // 外部已接管（编辑器预览、博客自定义跳转）时不再重复处理
    if (event.defaultPrevented) return
    const link = (event.target as Element | null)?.closest?.(
      '.momark-toc-inline a[href^="#"]'
    ) as HTMLAnchorElement | null
    if (!link) return
    const href = link.getAttribute('href')
    if (!href || href.length < 2) return
    let id = href.slice(1)
    try {
      id = decodeURIComponent(id)
    } catch {
      /* 编码异常按原文匹配 */
    }
    const target =
      (root as ParentNode).querySelector?.<HTMLElement>(`#${escapeId(id)}`) ??
      document.getElementById(id)
    if (!target) return
    event.preventDefault()
    const reduce =
      typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches
    target.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' })
  })
}

/* --------------------------- 文件卡片本地预览 --------------------------- */

/** 按 URL 缓存的脚本加载 Promise，同一地址只注入一次 */
const scriptPromises = new Map<string, Promise<boolean>>()

/** 注入 UMD 脚本（参考 loadAbcjs），成功 resolve(true)，失败 resolve(false) 不抛错 */
function loadScript(url: string): Promise<boolean> {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return Promise.resolve(false)
  }
  let promise = scriptPromises.get(url)
  if (!promise) {
    promise = new Promise<boolean>((resolve) => {
      const script = document.createElement('script')
      script.src = url
      script.async = true
      script.onload = () => resolve(true)
      script.onerror = () => resolve(false)
      document.head.appendChild(script)
    })
    scriptPromises.set(url, promise)
  }
  return promise
}

/** 确保某个 UMD 库挂在 window 上（已存在则跳过加载），返回全局对象或 null */
async function ensurePreviewLib(name: string, url: string): Promise<any | null> {
  const scope = window as any
  if (scope[name]) return scope[name]
  const loaded = await loadScript(url)
  if (!loaded || !scope[name]) {
    console.warn(`[momark] 预览库加载失败：${name}（${url}）`)
    return null
  }
  return scope[name]
}

/** 预览容器内的失败提示（fetch 404 / 库加载失败 / 解析失败共用） */
function showFilePreviewError(container: HTMLElement, message = '预览加载失败：文件不存在或格式不支持'): void {
  container.innerHTML = ''
  const tip = document.createElement('div')
  tip.className = 'momark-file__preview-error'
  tip.textContent = message
  container.appendChild(tip)
}

let pptxSvgSanitized = false

/**
 * pptx-preview 渲染个别形状时会算出 NaN 坐标，往 SVG 属性里写入非法值，
 * 浏览器会连续报 `<path> attribute d: Expected number`。
 * 这里在写入前拦掉含 NaN/Infinity 的属性值，损坏的形状本来也画不出来，不影响其余内容。
 */
function sanitizePptxSvg(): void {
  if (pptxSvgSanitized || typeof SVGElement === 'undefined') return
  pptxSvgSanitized = true
  const proto = SVGElement.prototype
  const rawSet = proto.setAttribute
  const rawSetNS = proto.setAttributeNS
  const invalid = (value: unknown): boolean =>
    typeof value === 'string' && (value.includes('NaN') || value.includes('Infinity'))
  proto.setAttribute = function (name: string, value: string) {
    if (invalid(value)) return
    return rawSet.call(this, name, value)
  }
  proto.setAttributeNS = function (namespace: string | null, name: string, value: string) {
    if (invalid(value)) return
    return rawSetNS.call(this, namespace, name, value)
  }
}

/** 按卡片 kind 构建预览内容，失败时容器内显示错误提示 */
async function buildFilePreview(
  card: HTMLElement,
  container: HTMLElement,
  options: MomarkEnhanceOptions
): Promise<void> {
  const kind = card.dataset.momarkKind ?? 'file'
  const src = card.dataset.momarkSrc ?? ''
  const name = card.querySelector('.momark-file__name')?.textContent ?? ''

  try {
    // 清掉「预览加载中…」占位，再按类型注入内容
    container.replaceChildren()
    // 浏览器原生能力：直接引用文件地址
    if (kind === 'pdf') {
      const embed = document.createElement('embed')
      embed.src = src
      embed.type = 'application/pdf'
      container.appendChild(embed)
      return
    }
    if (kind === 'image') {
      const img = document.createElement('img')
      img.src = src
      img.loading = 'lazy'
      img.alt = name
      container.appendChild(img)
      return
    }
    if (kind === 'audio') {
      const audio = document.createElement('audio')
      audio.controls = true
      audio.controlsList = 'nodownload'
      audio.src = src
      container.appendChild(audio)
      return
    }
    if (kind === 'video') {
      const video = document.createElement('video')
      video.controls = true
      video.controlsList = 'nodownload'
      video.src = src
      container.appendChild(video)
      return
    }

    // 其余格式需要先取到文件字节
    const response = await fetch(src)
    if (!response.ok) throw new Error(`HTTP ${response.status}`)
    const buffer = await response.arrayBuffer()

    if (kind === 'word') {
      // docx-preview 依赖全局 JSZip，先加载 jszip 再加载 docx-preview
      const jszip = await ensurePreviewLib('JSZip', options.jszipUrl || DEFAULT_JSZIP_URL)
      if (!jszip) throw new Error('JSZip 加载失败')
      const docx = await ensurePreviewLib('docx', options.docxPreviewUrl || DEFAULT_DOCX_PREVIEW_URL)
      if (!docx) throw new Error('docx-preview 加载失败')
      await docx.renderAsync(buffer, container)
      return
    }
    if (kind === 'excel') {
      const xlsx = await ensurePreviewLib('XLSX', options.xlsxUrl || DEFAULT_XLSX_URL)
      if (!xlsx) throw new Error('xlsx 加载失败')
      const workbook = xlsx.read(buffer, { type: 'array' })
      const sheetName = workbook.SheetNames?.[0]
      if (!sheetName) throw new Error('工作簿为空')
      const wrap = document.createElement('div')
      wrap.className = 'momark-file__sheet'
      wrap.innerHTML = xlsx.utils.sheet_to_html(workbook.Sheets[sheetName])
      container.appendChild(wrap)
      return
    }
    if (kind === 'ppt') {
      const pptx = await ensurePreviewLib(
        'pptxPreview',
        options.pptxPreviewUrl || DEFAULT_PPTX_PREVIEW_URL
      )
      if (!pptx) throw new Error('pptx-preview 加载失败')
      // 预留竖向滚动条宽度，避免 slide 比容器宽 15px 后又挤出一条横向滚动条
      const scrollbar =
        typeof window !== 'undefined'
          ? Math.max(0, window.innerWidth - document.documentElement.clientWidth)
          : 0
      const width = Math.max(320, Math.round((container.clientWidth || 800) - scrollbar))
      // 高度贴合浮窗内容区，避免外层再出现滚动条（多页滚动交给 pptx-preview 自己）
      const height = Math.max(240, Math.round(container.clientHeight || width * 0.5625))
      sanitizePptxSvg()
      pptx
        .init(container, { width, height, mode: 'inline' })
        .preview(buffer)
      return
    }
    throw new Error(`该类型不支持本地预览：${kind}`)
  } catch (error) {
    console.warn('[momark] 文件预览失败', error)
    // docx / xlsx / pptx 需要 fetch 读取字节，跨域被拦时只能提示
    const cors = error instanceof TypeError
    showFilePreviewError(
      container,
      cors ? '预览加载失败：无法读取文件，跨域受限或文件不存在' : '预览加载失败：文件不存在或格式不支持'
    )
  }
}

/* ---------- 文件预览浮窗 ---------- */

interface PreviewModal {
  root: HTMLElement
  title: HTMLElement
  download: HTMLAnchorElement
  body: HTMLElement
}

let previewModal: PreviewModal | null = null

function closeFilePreview(): void {
  if (!previewModal) return
  previewModal.root.classList.remove('is-open')
  // 关闭后卸载 embed / video，避免后台继续加载
  window.setTimeout(() => {
    if (previewModal && !previewModal.root.classList.contains('is-open')) {
      previewModal.body.replaceChildren()
    }
  }, 200)
}

/** 懒创建浮窗（挂在 body 上），同一时间只存在一个 */
function ensurePreviewModal(): PreviewModal {
  if (previewModal) return previewModal
  const root = document.createElement('div')
  root.className = 'momark-preview-modal'
  root.innerHTML =
    '<div class="momark-preview-modal__mask" data-momark-preview-close></div>' +
    '<div class="momark-preview-modal__dialog" role="dialog" aria-modal="true">' +
    '<div class="momark-preview-modal__bar">' +
    '<span class="momark-preview-modal__title"></span>' +
    `<a class="momark-preview-modal__download" download title="下载" aria-label="下载">${actionSvg(LUCIDE_FILE_PATHS.download)}</a>` +
    `<button type="button" class="momark-preview-modal__close" data-momark-preview-close title="关闭" aria-label="关闭">${actionSvg(LUCIDE_FILE_PATHS.x)}</button>` +
    '</div>' +
    '<div class="momark-preview-modal__body"></div>' +
    '</div>'
  document.body.appendChild(root)
  root.querySelectorAll('[data-momark-preview-close]').forEach((el) => {
    el.addEventListener('click', closeFilePreview)
  })
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && previewModal?.root.classList.contains('is-open')) {
      closeFilePreview()
    }
  })
  previewModal = {
    root,
    title: root.querySelector('.momark-preview-modal__title') as HTMLElement,
    download: root.querySelector('.momark-preview-modal__download') as HTMLAnchorElement,
    body: root.querySelector('.momark-preview-modal__body') as HTMLElement
  }
  return previewModal
}

/** 点击卡片「预览」：在浮窗里渲染文件内容 */
function openFilePreview(card: HTMLElement, options: MomarkEnhanceOptions): void {
  const name = card.querySelector('.momark-file__name')?.textContent ?? ''
  const src = card.dataset.momarkSrc ?? ''
  const kind = card.dataset.momarkKind ?? 'file'
  const modal = ensurePreviewModal()
  modal.title.textContent = name || '文件预览'
  modal.download.href = src
  modal.download.download = name
  // PDF / PPT 铺满浮窗内部，避免外层再出现滚动条（PPT 多页由 pptx-preview 内部滚动）
  modal.root.classList.toggle('momark-preview-modal--fill', kind === 'pdf' || kind === 'ppt')
  modal.body.innerHTML = '<div class="momark-file__preview-loading">预览加载中…</div>'
  modal.root.classList.add('is-open')
  void buildFilePreview(card, modal.body, options)
}

/* ---------- 卡片悬浮显示文件大小 ---------- */

const fileSizeCache = new Map<string, Promise<string>>()

function formatFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return ''
  const units = ['B', 'KB', 'MB', 'GB', 'TB']
  let value = bytes
  let unit = 0
  while (value >= 1024 && unit < units.length - 1) {
    value /= 1024
    unit += 1
  }
  return `${unit === 0 || value >= 100 ? Math.round(value) : value.toFixed(1)} ${units[unit]}`
}

/** 用 HEAD 探测文件大小（不支持 HEAD 时退回 Range 请求），同一地址只请求一次 */
function probeFileSize(url: string): Promise<string> {
  const cached = fileSizeCache.get(url)
  if (cached) return cached
  const task = (async () => {
    try {
      const response = await fetch(url, { method: 'HEAD' })
      if (response.ok) {
        const size = formatFileSize(Number(response.headers.get('content-length') ?? ''))
        if (size) return size
      }
    } catch {
      // 跨域或服务器不支持 HEAD，继续尝试 Range
    }
    try {
      // 只取第一个字节，从 Content-Range 里读总大小
      const response = await fetch(url, { headers: { Range: 'bytes=0-0' } })
      if (!response.ok) return ''
      const range = response.headers.get('content-range')
      const total = range ? Number(range.split('/').pop()) : Number(response.headers.get('content-length') ?? '')
      return formatFileSize(total)
    } catch {
      return ''
    }
  })()
  fileSizeCache.set(url, task)
  return task
}

/** 文件名放不下时先逐步缩字号（14 → 12px），还放不下就交给 CSS 省略号 */
/** 扫描 .momark-file:not(.is-bound)，绑定预览浮窗与悬浮探测文件大小 */
function enhanceFileCards(root: ParentNode, options: MomarkEnhanceOptions): void {
  const cards = Array.from(root.querySelectorAll<HTMLElement>('.momark-file:not(.is-bound)'))
  for (const card of cards) {
    card.classList.add('is-bound')
    // hover 时才探测，避免一次性发一堆 HEAD 请求
    card.addEventListener('pointerenter', () => {
      const src = card.dataset.momarkSrc ?? ''
      const meta = card.querySelector('.momark-file__meta')
      if (!src || !meta || card.dataset.momarkSized === '1') return
      card.dataset.momarkSized = '1'
      void probeFileSize(src).then((size) => {
        if (size) meta.textContent = `${meta.textContent} · ${size}`
      })
    })
    const button = card.querySelector<HTMLButtonElement>('[data-momark-action="preview"]')
    if (!button) continue
    button.addEventListener('click', () => openFilePreview(card, options))
  }
}

/** 浏览器端增强：代码块标题栏 + 复制按钮 + 代码组 + 图片灯箱 + Mermaid */
export function enhance(
  root: ParentNode = document,
  options: MomarkEnhanceOptions = {}
): void {
  if (typeof document === 'undefined' || !root) return

  bindFootnoteNavigation(root)
  bindTocNavigation(root)
  // 播放器隐藏「下载」按钮（Chrome 支持 controlsList，其余走 CSS 兜底）
  root.querySelectorAll<HTMLMediaElement>('video, audio').forEach((media) => {
    media.controlsList = 'nodownload'
    media.setAttribute('controlslist', 'nodownload')
  })
  enhanceAudioPlayers(root)
  root.querySelectorAll('pre.shiki, pre:not(.shiki)').forEach((node) => {
    const pre = node as HTMLPreElement
    if (pre.closest('.momark-code')) return
    if (pre.closest('.momark-mermaid')) return
    if (pre.closest('.momark-abc')) return
    if (pre.closest('.momark-graphviz')) return
    if (pre.closest('.momark-chart')) return
    if (pre.closest('.momark-drawio')) return
    if (pre.hasAttribute('data-momark-ignore')) return

    const language = pre.getAttribute('data-language') || 'text'
    const wrapper = document.createElement('div')
    wrapper.className = 'momark-code'

    const bar = document.createElement('div')
    bar.className = 'momark-code__bar'

    const label = document.createElement('span')
    label.className = 'momark-code__lang'
    label.textContent = language

    const button = document.createElement('button')
    button.type = 'button'
    button.className = 'momark-code__copy'
    button.textContent = '复制'

    bar.append(label, button)
    pre.parentNode?.insertBefore(wrapper, pre)
    wrapper.append(bar, pre)

    button.addEventListener('click', async () => {
      const code = pre.querySelector('code')?.textContent ?? ''
      try {
        await navigator.clipboard.writeText(code)
        button.textContent = '已复制'
      } catch {
        button.textContent = '复制失败'
      }
      window.setTimeout(() => {
        button.textContent = '复制'
      }, 1400)
    })
  })

  enhanceCodeGroups(root)
  enhanceImages(root, options)
  enhanceDrawioImages(root, options)
  void enhanceMermaid(root)
  void enhanceAbc(root, options.abcjsUrl)
  void enhanceGraphviz(root, options.graphvizUrl)
  void enhanceChart(root, options.echartsUrl)
  void enhanceDrawio(root)
  enhanceFileCards(root, options)
}

export interface ReadingOptions {
  article: Element
  toc?: Element | null
  progress?: boolean
}

/** 目录滚动高亮 + 顶部阅读进度，返回清理函数 */
export function observeReading(options: ReadingOptions): () => void {
  if (typeof window === 'undefined') return () => {}

  const { article } = options
  let frame = 0
  let progressBar: HTMLElement | null = null
  let holder: HTMLElement | null = null

  if (options.progress) {
    holder = document.createElement('div')
    holder.className = 'momark-progress'
    progressBar = document.createElement('div')
    progressBar.className = 'momark-progress__bar'
    holder.appendChild(progressBar)
    document.body.appendChild(holder)
  }

  const links = options.toc
    ? Array.from(options.toc.querySelectorAll<HTMLAnchorElement>('a[href^="#"]'))
    : []
  const headings = Array.from(article.querySelectorAll<HTMLElement>('h1, h2, h3, h4')).filter(
    (heading) => Boolean(heading.id)
  )

  // 侧栏目录锚点默认会写入 location.hash，这里改为仅滚动；外部已接管时跳过
  const onTocClick = (event: Event): void => {
    if (event.defaultPrevented) return
    const link = (event.target as Element | null)?.closest?.('a[href^="#"]') as HTMLAnchorElement | null
    if (!link) return
    const href = link.getAttribute('href')
    if (!href || href.length < 2) return
    let id = href.slice(1)
    try {
      id = decodeURIComponent(id)
    } catch {
      /* 编码异常按原文匹配 */
    }
    const target = article.querySelector<HTMLElement>(`#${escapeId(id)}`)
    if (!target) return
    event.preventDefault()
    const reduce =
      typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches
    target.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' })
  }
  options.toc?.addEventListener('click', onTocClick)

  const update = (): void => {
    frame = 0

    const rect = article.getBoundingClientRect()
    if (progressBar) {
      const total = rect.height - window.innerHeight
      const value = total > 0 ? Math.min(1, Math.max(0, -rect.top / total)) : 1
      progressBar.style.width = `${(value * 100).toFixed(2)}%`
    }

    if (!links.length) return
    let active = headings[0]?.id ?? ''
    for (const heading of headings) {
      if (heading.getBoundingClientRect().top <= 120) active = heading.id
      else break
    }
    links.forEach((link) => {
      link.classList.toggle('is-active', link.getAttribute('href') === `#${active}`)
    })
  }

  const onScroll = (): void => {
    if (frame) return
    frame = window.requestAnimationFrame(update)
  }

  window.addEventListener('scroll', onScroll, { passive: true })
  // 根滚动容器不一定是 window：body / 内嵌面板的 scroll 不会冒泡到 window，捕获阶段兜底
  document.addEventListener('scroll', onScroll, { passive: true, capture: true })
  window.addEventListener('resize', onScroll)
  update()

  return () => {
    window.removeEventListener('scroll', onScroll)
    document.removeEventListener('scroll', onScroll, true)
    window.removeEventListener('resize', onScroll)
    options.toc?.removeEventListener('click', onTocClick)
    if (frame) window.cancelAnimationFrame(frame)
    holder?.remove()
  }
}
