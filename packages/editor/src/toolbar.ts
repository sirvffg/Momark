import DOMPurify from 'dompurify'
import type { Component } from 'vue'

/** 内置工具 id（渲染与常量为同一份数据） */
export const MOMARK_TOOLBAR_TOOL_IDS = [
  'outline', 'undo', 'redo',
  'heading',
  'bold', 'italic', 'strike', 'textcolor', 'insert',
  'fontsize', 'align',
  'ul', 'ol', 'task', 'timeline', 'table', 'callout', 'accordion',
  'formula', 'chart', 'graph', 'layout',
  'files', 'code', 'drawio', 'emoji',
  'indent', 'outdent',
  'export'
] as const

export const MOMARK_TOOLBAR_GROUP_IDS = [
  'pin', 'heading', 'inline', 'format', 'list', 'diagram', 'media', 'block', 'extra', 'export'
] as const

export const MOMARK_BUILTIN_SHORTCUTS = ['Mod+Z', 'Mod+Shift+Z', 'Mod+B', 'Mod+I'] as const

export type MomarkBuiltinToolId = (typeof MOMARK_TOOLBAR_TOOL_IDS)[number]
export type MomarkBuiltinGroupId = (typeof MOMARK_TOOLBAR_GROUP_IDS)[number]

/** 内置工具所属分组，由同一份数据生成 */
export const MOMARK_BUILTIN_TOOL_GROUP: Record<MomarkBuiltinToolId, MomarkBuiltinGroupId> = {
  outline: 'pin',
  undo: 'pin',
  redo: 'pin',
  heading: 'heading',
  bold: 'inline',
  italic: 'inline',
  strike: 'inline',
  textcolor: 'inline',
  insert: 'inline',
  fontsize: 'format',
  align: 'format',
  ul: 'list',
  ol: 'list',
  task: 'list',
  timeline: 'list',
  table: 'list',
  callout: 'list',
  accordion: 'list',
  formula: 'diagram',
  chart: 'diagram',
  graph: 'diagram',
  layout: 'diagram',
  files: 'media',
  code: 'media',
  drawio: 'media',
  emoji: 'media',
  indent: 'block',
  outdent: 'block',
  export: 'export'
}

export interface MomarkToolbarItemState {
  active: boolean
  disabled: boolean
  visible: boolean
  loading: boolean
}

export interface MomarkToolbarContext {
  /** 在当前光标处插入 Markdown 文本；返回是否写入成功 */
  insert(text: string): boolean
  /** 替换当前选区；无选区时等同插入；返回是否写入成功 */
  replaceSelection(text: string): boolean
  /** 读取当前选区（Markdown 源码偏移） */
  getSelection(): { from: number; to: number; text: string }
  /** 读取当前全文 */
  getText(): string
  /** 聚焦编辑器并恢复其最后一次选区 */
  focus(): void
  /** 更新当前工具的运行时状态 */
  setState(state: Partial<MomarkToolbarItemState>): void
  /** 更新当前工具某个菜单项的运行时状态 */
  setItemState(itemId: string, state: Partial<MomarkToolbarItemState>): void
  readonly readonly: boolean
  readonly mode: 'edit' | 'wysiwyg' | 'split' | 'preview'
}

export interface MomarkToolbarMenuItem {
  type?: 'item'
  id: string
  label: string
  /** Vue 端传 lucide 组件；HTML / Web Component 端传完整 SVG 字符串 */
  icon?: Component | string
  active?: boolean
  disabled?: boolean
  visible?: boolean
  loading?: boolean
  shortcut?: string
  danger?: boolean
  /** 点击后是否关闭面板，默认 true */
  closeOnClick?: boolean
  onClick?: (ctx: MomarkToolbarContext) => void | Promise<void>
}

export interface MomarkToolbarMenuSeparator {
  type: 'separator'
  id?: string
}

export type MomarkToolbarMenuEntry = MomarkToolbarMenuItem | MomarkToolbarMenuSeparator

export interface MomarkToolbarItem {
  type?: 'tool'
  id: string
  label: string
  icon?: Component | string

  active?: boolean
  disabled?: boolean
  visible?: boolean
  loading?: boolean

  /** 悬浮提示，缺省取 label */
  tooltip?: string
  /** 快捷键，如 Mod+Shift+P */
  shortcut?: string
  /** 危险操作，使用危险色强调 */
  danger?: boolean

  /** 插到指定工具之后；缺省追加到 extra 组 */
  after?: MomarkBuiltinToolId | string

  /** 面板形态，默认 menu；custom 需配合 panelComponent 或 panelHtml */
  panel?: 'menu' | 'grid' | 'custom'
  items?: MomarkToolbarMenuEntry[]
  panelComponent?: Component
  panelHtml?: string
  closeOnItemClick?: boolean

  /** 只读模式行为，默认 disable */
  readonlyBehavior?: 'disable' | 'hide' | 'always'

  /** 有 items 时渲染为下拉按钮，onClick 不再触发 */
  onClick?: (ctx: MomarkToolbarContext) => void | Promise<void>
}

export interface MomarkToolbarSeparator {
  type: 'separator'
  id?: string
  /** 顶层 tools 中必填；组内 tools 中被忽略 */
  after?: MomarkBuiltinToolId | string
}

export type MomarkToolbarEntry = MomarkToolbarItem | MomarkToolbarSeparator

export interface MomarkToolbarGroup {
  id: string
  label?: string
  after?: MomarkBuiltinGroupId | MomarkBuiltinToolId | string
  before?: MomarkBuiltinGroupId | MomarkBuiltinToolId | string
  tools: MomarkToolbarEntry[]
}

export interface MomarkToolbarApi {
  addTool(tool: MomarkToolbarItem, after?: string): boolean
  removeTool(id: string): boolean
  updateTool(id: string, patch: Partial<Omit<MomarkToolbarItem, 'id'>>): boolean
  setToolState(id: string, state: Partial<MomarkToolbarItemState>): boolean
  setItemState(toolId: string, itemId: string, state: Partial<MomarkToolbarItemState>): boolean
  getTools(): readonly MomarkToolbarEntry[]
  addGroup(group: MomarkToolbarGroup): boolean
  removeGroup(id: string): boolean
  updateGroup(id: string, patch: Partial<Omit<MomarkToolbarGroup, 'id' | 'tools'>>): boolean
}

export interface MomarkToolEventDetail {
  id: string
}

export interface MomarkToolItemEventDetail {
  toolId: string
  itemId: string
}

export interface MomarkPanelActionEventDetail {
  toolId: string
  action: string
  close: boolean
}

export interface MomarkToolErrorEventDetail {
  id: string
  error: unknown
}

const DEV = (() => {
  try {
    const meta = import.meta as unknown as { env?: { DEV?: boolean } }
    if (typeof meta.env?.DEV === 'boolean') return meta.env.DEV
  } catch {
    /* 非 Vite 环境 */
  }
  try {
    return (process.env.NODE_ENV ?? 'production') !== 'production'
  } catch {
    return false
  }
})()

/** 开发环境警告；生产环境为空实现 */
export function warn(message: string, detail?: unknown): void {
  if (!DEV) return
  if (detail === undefined) console.warn(`[Momark toolbar] ${message}`)
  else console.warn(`[Momark toolbar] ${message}`, detail)
}

export const ID_PATTERN = /^[a-z][a-z0-9-]*$/

export function isValidId(id: unknown): id is string {
  return typeof id === 'string' && ID_PATTERN.test(id)
}

export function isBuiltinToolId(id: string): id is MomarkBuiltinToolId {
  return (MOMARK_TOOLBAR_TOOL_IDS as readonly string[]).includes(id)
}

export function isBuiltinGroupId(id: string): id is MomarkBuiltinGroupId {
  return (MOMARK_TOOLBAR_GROUP_IDS as readonly string[]).includes(id)
}

export function isSeparator(entry: MomarkToolbarEntry | MomarkToolbarMenuEntry | undefined): entry is MomarkToolbarSeparator | MomarkToolbarMenuSeparator {
  return !!entry && entry.type === 'separator'
}

export function isToolEntry(entry: MomarkToolbarEntry | MomarkToolbarMenuEntry): entry is MomarkToolbarItem | MomarkToolbarMenuItem {
  return !isSeparator(entry)
}

/* ---------- 净化 ---------- */

const SVG_TAGS = [
  'svg', 'g', 'path', 'circle', 'rect', 'line', 'polyline', 'polygon', 'ellipse',
  'defs', 'lineargradient', 'radialgradient', 'stop', 'clippath', 'mask', 'title'
]

const SVG_ATTRS = [
  'viewBox', 'width', 'height', 'fill', 'stroke', 'stroke-width', 'stroke-linecap',
  'stroke-linejoin', 'fill-rule', 'clip-rule', 'd', 'cx', 'cy', 'r', 'rx', 'ry', 'x', 'y',
  'x1', 'x2', 'y1', 'y2', 'points', 'transform', 'opacity', 'fill-opacity', 'stroke-opacity',
  'stop-color', 'stop-opacity', 'offset', 'gradientUnits', 'class', 'aria-hidden',
  'focusable', 'role'
]

const HTML_TAGS = [
  'div', 'span', 'p', 'label', 'button', 'input', 'select', 'option', 'textarea',
  'ul', 'ol', 'li', ...SVG_TAGS
]

const HTML_ATTRS = [
  'class', 'type', 'value', 'placeholder', 'disabled', 'checked', 'selected', 'for',
  'data-momark-action', 'data-momark-close', ...SVG_ATTRS
]

const STYLE_PREFIXES = ['display', 'flex', 'gap', 'width', 'height', 'padding', 'margin', 'align-', 'justify-', 'grid-']

function sanitize(source: string, profile: 'svg' | 'html'): string {
  if (typeof window === 'undefined' || !source) return ''
  try {
    const config: Record<string, unknown> =
      profile === 'svg'
        ? {
            USE_PROFILES: { svg: true },
            ALLOWED_TAGS: SVG_TAGS,
            ALLOWED_ATTR: SVG_ATTRS,
            ALLOW_DATA_ATTR: false
          }
        : {
            ALLOWED_TAGS: HTML_TAGS,
            ALLOWED_ATTR: HTML_ATTRS,
            ALLOW_DATA_ATTR: false,
            ADD_ATTR: ['data-momark-action', 'data-momark-close']
          }
    const dirty = profile === 'html' ? source : source
    const cleaned = DOMPurify.sanitize(dirty, config as never) as unknown as string
    if (cleaned !== source) warn('已移除图标 / 面板中的非法内容')
    return cleaned
  } catch (error) {
    warn('净化失败，内容已降级', error)
    return ''
  }
}

/** 净化 SVG 字符串；失败或无需净化时返回安全结果 */
export function sanitizeSvg(source: string): string {
  const cleaned = sanitize(source, 'svg')
  if (!cleaned) return ''
  return filterInlineStyles(cleaned) || cleaned
}

/** 净化 panelHtml 字符串 */
export function sanitizePanelHtml(source: string): string {
  const cleaned = sanitize(source, 'html')
  if (!cleaned) return ''
  return filterInlineStyles(cleaned)
}

/** 只保留布局类内联样式，去掉 position / url() / expression / @import */
function filterInlineStyles(html: string): string {
  if (typeof document === 'undefined' || !html) return html
  const template = document.createElement('template')
  template.innerHTML = html
  template.content.querySelectorAll<HTMLElement>('[style]').forEach((el) => {
    const raw = el.getAttribute('style') ?? ''
    if (/url\s*\(|expression\s*\(|@import|position\s*:/i.test(raw)) {
      el.removeAttribute('style')
      return
    }
    const kept: string[] = []
    for (let index = 0; index < el.style.length; index += 1) {
      const prop = el.style.item(index)
      if (STYLE_PREFIXES.some((prefix) => prop.startsWith(prefix))) {
        kept.push(`${prop}:${el.style.getPropertyValue(prop)}`)
      }
    }
    if (kept.length) el.setAttribute('style', kept.join(';'))
    else el.removeAttribute('style')
  })
  return template.innerHTML
}

/* ---------- 图标 ---------- */

export type MomarkIconKind = 'component' | 'svg' | 'text'

export function iconKind(icon: Component | string | undefined): MomarkIconKind {
  if (typeof icon === 'string') return 'svg'
  if (icon) return 'component'
  return 'text'
}

/* ---------- 快捷键 ---------- */

const IS_MAC =
  typeof navigator !== 'undefined' && /Mac|iPhone|iPad|iPod/i.test(navigator.platform || navigator.userAgent)

const KEY_ALIASES: Record<string, string> = {
  esc: 'Escape',
  space: 'Space',
  ' ': 'Space',
  up: 'ArrowUp',
  down: 'ArrowDown',
  left: 'ArrowLeft',
  right: 'ArrowRight',
  plus: '+'
}

function normalizeKey(raw: string): string {
  const value = raw.trim()
  const alias = KEY_ALIASES[value.toLowerCase()]
  if (alias) return alias
  if (value.length === 1) return value.toUpperCase()
  if (/^f([1-9]|1[0-2])$/i.test(value)) return value.toUpperCase()
  return value.charAt(0).toUpperCase() + value.slice(1)
}

const MODIFIER_ORDER = ['Ctrl', 'Meta', 'Alt', 'Shift'] as const

/** 规范化快捷键；非法时返回 null */
export function normalizeShortcut(input: string | undefined): string | null {
  if (!input || typeof input !== 'string') return null
  const parts = input.split('+').map((part) => part.trim()).filter(Boolean)
  if (!parts.length) return null
  const mods = new Set<string>()
  let key = ''
  for (const part of parts) {
    const lower = part.toLowerCase()
    if (lower === 'mod') mods.add(IS_MAC ? 'Meta' : 'Ctrl')
    else if (lower === 'ctrl' || lower === 'control') mods.add('Ctrl')
    else if (lower === 'meta' || lower === 'cmd' || lower === 'command') mods.add('Meta')
    else if (lower === 'alt' || lower === 'option') mods.add('Alt')
    else if (lower === 'shift') mods.add('Shift')
    else key = normalizeKey(part)
  }
  if (!key) return null
  return [...MODIFIER_ORDER.filter((mod) => mods.has(mod)), key].join('+')
}

export function shortcutFromEvent(event: KeyboardEvent): string | null {
  const key = event.key
  if (!key || ['Control', 'Meta', 'Alt', 'Shift', 'CapsLock'].includes(key)) return null
  const mods: string[] = []
  if (event.ctrlKey) mods.push('Ctrl')
  if (event.metaKey) mods.push('Meta')
  if (event.altKey) mods.push('Alt')
  if (event.shiftKey) mods.push('Shift')
  return [...MODIFIER_ORDER.filter((mod) => mods.includes(mod)), normalizeKey(key)].join('+')
}

export function formatShortcut(shortcut: string): string {
  const normalized = normalizeShortcut(shortcut)
  if (!normalized) return shortcut
  if (!IS_MAC) return normalized
  return normalized.replace(/^Meta\+/, 'Cmd+')
}

/** 悬浮提示：有快捷键且尚未包含时追加 */
export function tooltipWithShortcut(tooltip: string, shortcut?: string): string {
  if (!shortcut) return tooltip
  const display = formatShortcut(shortcut)
  if (!display) return tooltip
  if (tooltip.includes(display)) return tooltip
  return `${tooltip}（${display}）`
}

/** 平台是否为 macOS（提供给外部只读展示） */
export const MOMARK_IS_MAC = IS_MAC

/* ---------- 布局解析 ---------- */

export interface MomarkResolvedGroup {
  id: string
  label?: string
  entries: MomarkToolbarEntry[]
}

export interface MomarkToolbarLayout {
  /** 锚点工具 id → 紧跟其后的外部条目（含分隔线） */
  afterTool: Record<string, MomarkToolbarEntry[]>
  /** 内置分组末尾追加的条目（默认落点为 extra） */
  groupTail: Record<string, MomarkToolbarEntry[]>
  /** 渲染在某内置分组之前的外部自定义分组 */
  before: Record<string, MomarkResolvedGroup[]>
  /** 渲染在某内置分组之后的外部自定义分组 */
  after: Record<string, MomarkResolvedGroup[]>
  /** 当前生效的外部工具（含分组内工具），用于 getTools 与快捷键 */
  allTools: MomarkToolbarItem[]
  /** 顶层外部条目快照 */
  entries: MomarkToolbarEntry[]
}

interface RegisteredTool {
  tool: MomarkToolbarItem
  /** 所属自定义分组 id；顶层工具为 undefined */
  groupId?: string
  order: number
}

function isVisibleTool(tool: MomarkToolbarItem): boolean {
  return tool.visible !== false
}

function pushRecord<T>(record: Record<string, T[]>, key: string, value: T): void {
  if (!record[key]) record[key] = []
  record[key].push(value)
}

/** 去掉组首 / 组尾以及相邻分隔线 */
export function trimSeparators(entries: MomarkToolbarEntry[]): MomarkToolbarEntry[] {
  return trimTrailing(dedupeSeparators(entries).filter((entry, index, list) => {
    return !(index === 0 && isSeparator(entry))
  }))
}

/** 仅去掉相邻的重复分隔线，保留锚点工具后紧跟的分隔线 */
export function dedupeSeparators(entries: MomarkToolbarEntry[]): MomarkToolbarEntry[] {
  const kept: MomarkToolbarEntry[] = []
  for (const entry of entries) {
    if (isSeparator(entry) && kept.length && isSeparator(kept[kept.length - 1])) continue
    kept.push(entry)
  }
  return kept
}

function trimTrailing(entries: MomarkToolbarEntry[]): MomarkToolbarEntry[] {
  while (entries.length && isSeparator(entries[entries.length - 1])) entries.pop()
  return entries
}

/**
 * 解析外部工具与分组的落点。所有非法配置降级到 extra 并输出开发警告，不抛异常。
 * 返回的布局由内置模板按槽位渲染，外部永远不直接操作 DOM。
 */
export function resolveToolbarLayout(
  tools: MomarkToolbarEntry[] | undefined,
  groups: MomarkToolbarGroup[] | undefined
): MomarkToolbarLayout {
  const layout: MomarkToolbarLayout = {
    afterTool: {},
    groupTail: {},
    before: {},
    after: {},
    allTools: [],
    entries: []
  }
  const topTools = Array.isArray(tools) ? tools : []
  const rawGroups = Array.isArray(groups) ? groups : []

  const registered = new Map<string, RegisteredTool>()
  const groupOrder: MomarkToolbarGroup[] = []
  const groupIds = new Set<string>()
  let order = 0

  // 分组校验
  for (const group of rawGroups) {
    if (!group || typeof group !== 'object') continue
    if (!isValidId(group.id)) {
      warn(`分组 id「${String(group.id)}」不合法，已忽略`, { valid: MOMARK_TOOLBAR_GROUP_IDS })
      continue
    }
    if (isBuiltinGroupId(group.id)) {
      warn(`分组 id「${group.id}」与内置分组重名，已忽略`)
      continue
    }
    if (groupIds.has(group.id)) {
      warn(`分组 id「${group.id}」重复，保留先声明者`)
      continue
    }
    if (group.after && group.before) {
      warn(`分组「${group.id}」同时设置了 after 与 before，整组忽略`)
      continue
    }
    groupIds.add(group.id)
    groupOrder.push(group)
  }

  // 先登记分组内工具，再登记顶层工具：同一锚点先排分组内工具
  const acceptedGroupTools = new Set<MomarkToolbarEntry>()
  const acceptedTopTools = new Set<MomarkToolbarEntry>()
  for (const group of groupOrder) {
    for (const entry of group.tools ?? []) {
      if (isSeparator(entry)) continue
      if (!isValidId(entry.id)) {
        warn(`工具 id「${String(entry.id)}」不合法，已忽略`, { valid: MOMARK_TOOLBAR_TOOL_IDS })
        continue
      }
      if (isBuiltinToolId(entry.id) || registered.has(entry.id)) {
        warn(`工具 id「${entry.id}」重复或与内置冲突，保留先声明者`)
        continue
      }
      registered.set(entry.id, { tool: entry, groupId: group.id, order: order++ })
      acceptedGroupTools.add(entry)
    }
  }
  for (const entry of topTools) {
    if (isSeparator(entry)) continue
    if (!isValidId(entry.id)) {
      warn(`工具 id「${String(entry.id)}」不合法，已忽略`, { valid: MOMARK_TOOLBAR_TOOL_IDS })
      continue
    }
    if (isBuiltinToolId(entry.id) || registered.has(entry.id)) {
      warn(`工具 id「${entry.id}」重复或与内置冲突，保留先声明者`)
      continue
    }
    registered.set(entry.id, { tool: entry, order: order++ })
    acceptedTopTools.add(entry)
  }

  /** 内置工具 / 分组 id → 渲染分组 */
  const groupOfTool = (id: string): string | null => {
    if (isBuiltinToolId(id)) return MOMARK_BUILTIN_TOOL_GROUP[id]
    const item = registered.get(id)
    if (!item) return null
    if (item.groupId) return item.groupId
    return resolveTopGroup(id) ?? null
  }

  // 顶层工具的最终分组；链式锚定递归解析，循环回落 extra
  const topGroupCache = new Map<string, string>()
  const resolving = new Set<string>()
  function resolveTopGroup(id: string): string | null {
    if (topGroupCache.has(id)) return topGroupCache.get(id) ?? null
    if (resolving.has(id)) {
      warn(`工具「${id}」存在循环锚定，回落到 extra`)
      topGroupCache.set(id, 'extra')
      return 'extra'
    }
    const item = registered.get(id)
    if (!item) return null
    if (item.groupId) {
      topGroupCache.set(id, item.groupId)
      return item.groupId
    }
    const anchor = item.tool.after
    if (!anchor) {
      topGroupCache.set(id, 'extra')
      return 'extra'
    }
    if (isInvalidAnchor(anchor)) {
      warn(`工具「${id}」的锚点「${anchor}」不可用，回落到 extra`)
      topGroupCache.set(id, 'extra')
      return 'extra'
    }
    if (isBuiltinToolId(anchor)) {
      const group = MOMARK_BUILTIN_TOOL_GROUP[anchor]
      topGroupCache.set(id, group)
      return group
    }
    const target = registered.get(anchor)
    if (!target) {
      warn(`工具「${id}」锚定的「${anchor}」不存在，回落到 extra`)
      topGroupCache.set(id, 'extra')
      return 'extra'
    }
    if (!isVisibleTool(target.tool)) {
      warn(`工具「${id}」锚定的「${anchor}」不可见，回落到 extra`)
      topGroupCache.set(id, 'extra')
      return 'extra'
    }
    resolving.add(id)
    const group = resolveTopGroup(anchor) ?? 'extra'
    resolving.delete(id)
    topGroupCache.set(id, group)
    return group
  }

  /** 锚点链是否会回到自身（自引用 / 循环） */
  function anchorReachesSelf(id: string, anchor: string): boolean {
    const seen = new Set<string>()
    let current: string | undefined = anchor
    while (current) {
      if (current === id) return true
      if (seen.has(current) || isBuiltinToolId(current)) return false
      seen.add(current)
      const item = registered.get(current)
      if (!item) return false
      current = item.groupId ? undefined : item.tool.after
    }
    return false
  }

  // 顶层条目落点
  for (const entry of topTools) {
    if (isSeparator(entry)) {
      const anchor = entry.after
      if (!anchor) {
        warn('顶层分隔线缺少 after，已忽略')
        continue
      }
      if (isInvalidAnchor(anchor)) {
        warn(`分隔线锚点「${anchor}」不可用，已忽略`)
        continue
      }
      const group = groupOfTool(anchor)
      if (!group) {
        warn(`分隔线锚点「${anchor}」不存在，已忽略`)
        continue
      }
      pushRecord(layout.afterTool, anchor, entry)
      continue
    }
    if (!registered.has(entry.id)) continue
    if (!acceptedTopTools.has(entry)) continue
    const anchor = entry.after
    if (!anchor) {
      pushRecord(layout.groupTail, 'extra', entry)
      continue
    }
    if (isInvalidAnchor(anchor)) {
      warn(`工具「${entry.id}」的锚点「${anchor}」不可用，回落到 extra`)
      pushRecord(layout.groupTail, 'extra', entry)
      continue
    }
    const exists = isBuiltinToolId(anchor) || registered.has(anchor)
    if (!exists) {
      warn(`工具「${entry.id}」锚定的「${anchor}」不存在，回落到 extra`)
      pushRecord(layout.groupTail, 'extra', entry)
      continue
    }
    if (registered.has(anchor) && !isVisibleTool(registered.get(anchor)!.tool)) {
      warn(`工具「${entry.id}」锚定的「${anchor}」不可见，回落到 extra`)
      pushRecord(layout.groupTail, 'extra', entry)
      continue
    }
    if (anchorReachesSelf(entry.id, anchor)) {
      warn(`工具「${entry.id}」存在循环锚定，回落到 extra`)
      pushRecord(layout.groupTail, 'extra', entry)
      continue
    }
    pushRecord(layout.afterTool, anchor, entry)
  }

  // 分组内工具快照（顶层与分组内都算生效工具）
  layout.entries = topTools.filter((entry) => {
    return isSeparator(entry) || registered.has(entry.id)
  })
  layout.allTools = [...registered.values()].sort((a, b) => a.order - b.order).map((item) => item.tool)

  // 自定义分组落点
  const resolveGroupAnchor = (group: MomarkToolbarGroup): string | null => {
    const anchor = group.after ?? group.before
    if (!anchor) return null
    if (isBuiltinGroupId(anchor)) {
      if (anchor === 'pin' && group.before) {
        warn(`分组「${group.id}」不能注入 pin 组之前，回落到默认位置`)
        return null
      }
      if (anchor === 'export' && group.after) {
        warn(`分组「${group.id}」不能排在导出组之后，回落到默认位置`)
        return null
      }
      return anchor
    }
    if (isBuiltinToolId(anchor)) {
      if (isInvalidAnchor(anchor)) {
        warn(`分组「${group.id}」锚点「${anchor}」不可用，回落到默认位置`)
        return null
      }
      return MOMARK_BUILTIN_TOOL_GROUP[anchor]
    }
    if (groupIds.has(anchor)) {
      warn(`分组「${group.id}」不能锚定到另一个自定义分组，回落到默认位置`)
      return null
    }
    if (registered.has(anchor)) {
      const target = groupOfTool(anchor)
      if (target && isBuiltinGroupId(target)) return target
      warn(`分组「${group.id}」锚点「${anchor}」不在内置分组内，回落到默认位置`)
      return null
    }
    warn(`分组「${group.id}」锚点「${anchor}」不存在，回落到默认位置`)
    return null
  }

  for (const group of groupOrder) {
    const hasVisibleTool = (group.tools ?? []).some(
      (entry) => !isSeparator(entry) && registered.has(entry.id) && isVisibleTool(entry as MomarkToolbarItem)
    )
    if (!hasVisibleTool) continue
    const anchor = resolveGroupAnchor(group)
    const mode: 'after' | 'before' = group.before ? 'before' : 'after'
    const resolved: MomarkResolvedGroup = {
      id: group.id,
      label: group.label,
      entries: trimSeparators(
        (group.tools ?? []).filter(
          (entry) => isSeparator(entry) || acceptedGroupTools.has(entry)
        )
      )
    }
    if (!anchor) {
      pushRecord(layout.after, 'extra', resolved)
    } else if (mode === 'before') {
      pushRecord(layout.before, anchor, resolved)
    } else {
      pushRecord(layout.after, anchor, resolved)
    }
  }

  // 所有槽位去掉相邻分隔线；组尾与自定义组额外去掉首尾
  for (const key of Object.keys(layout.afterTool)) {
    layout.afterTool[key] = dedupeSeparators(layout.afterTool[key])
  }
  for (const key of Object.keys(layout.groupTail)) {
    layout.groupTail[key] = trimSeparators(layout.groupTail[key])
  }

  return layout
}

/** pin 组工具与导出组之后的位置不允许作为锚点 */
function isInvalidAnchor(anchor: string): boolean {
  if (anchor === 'export') return true
  if (isBuiltinToolId(anchor) && MOMARK_BUILTIN_TOOL_GROUP[anchor] === 'pin') return true
  return false
}

/** 汇总需要注册的快捷键（内置优先、先注册者优先） */
export function collectShortcuts(
  tools: MomarkToolbarItem[]
): Map<string, MomarkToolbarItem> {
  const map = new Map<string, MomarkToolbarItem>()
  const builtin = new Set<string>(
    MOMARK_BUILTIN_SHORTCUTS.map((shortcut) => normalizeShortcut(shortcut)).filter(
      (shortcut): shortcut is string => Boolean(shortcut)
    )
  )
  for (const tool of tools) {
    if (!tool.shortcut || tool.visible === false || tool.disabled) continue
    const normalized = normalizeShortcut(tool.shortcut)
    if (!normalized) {
      warn(`工具「${tool.id}」的快捷键「${tool.shortcut}」格式非法，已忽略`)
      continue
    }
    if (builtin.has(normalized)) {
      warn(`工具「${tool.id}」的快捷键与内置冲突，已忽略`)
      continue
    }
    if (map.has(normalized)) {
      warn(`快捷键「${normalized}」已被先注册的工具占用，已忽略`)
      continue
    }
    map.set(normalized, tool)
  }
  return map
}
