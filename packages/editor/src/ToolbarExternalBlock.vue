<template>
  <template v-for="(entry, index) in renderableEntries" :key="entry.id ?? `sep-${index}`">
    <span
      v-if="isSeparator(entry)"
      class="momark-toolbar__sep"
      role="separator"
      aria-orientation="vertical"
    ></span>
    <div v-else-if="!hideByReadonly(entry)" class="momark-tool-slot">
      <button
        class="momark-tool"
        :class="toolClasses(entry)"
        type="button"
        :data-momark-tool="entry.id"
        :aria-label="entry.label"
        :data-tip="toolTooltip(entry)"
        :disabled="toolDisabled(entry)"
        :aria-pressed="entry.active ? 'true' : undefined"
        :aria-expanded="hasPanel(entry) ? String(panel === entry.id) : undefined"
        :aria-haspopup="hasPanel(entry) ? 'menu' : undefined"
        @click.stop="onToolClick(entry, $event)"
        @keydown.down.prevent="onTriggerDown(entry, $event)"
      >
        <LoaderCircle
          v-if="entry.loading || isToolRunning(entry.id)"
          class="momark-tool__spinner"
          :size="16"
          :stroke-width="2"
        />
        <component
          v-else-if="iconKind(entry.icon) === 'component'"
          :is="entry.icon"
          :size="16"
          :stroke-width="2"
        />
        <span
          v-else-if="iconKind(entry.icon) === 'svg'"
          class="momark-tool__icon"
          v-html="safeIcon(entry)"
        ></span>
        <span v-else class="momark-tool__label">{{ entry.label }}</span>
        <ChevronDown v-if="hasPanel(entry)" class="momark-tool__caret" :size="15" />
      </button>

      <div
        v-if="hasPanel(entry) && panel === entry.id"
        class="momark-toolbar__panel"
        :class="panelClasses(entry)"
        :style="{ left: `${panelLeft}px` }"
        role="menu"
        :aria-label="entry.label"
        :data-momark-panel="entry.id"
        @click="onPanelClick(entry, $event)"
        @keydown="onPanelKeydown(entry, $event)"
      >
        <component
          v-if="customKind(entry) === 'component'"
          :is="entry.panelComponent"
          :tool-id="entry.id"
          :ctx="ctxFor(entry)"
        />
        <div
          v-else-if="customKind(entry) === 'html'"
          class="momark-toolbar__panel-body"
          v-html="safePanel(entry)"
        ></div>
        <template v-else>
          <template v-for="(item, itemIndex) in visibleItems(entry)" :key="item.id ?? `msep-${itemIndex}`">
            <div v-if="isSeparator(item)" class="momark-toolbar__panel__sep"></div>
            <button
              v-else
              type="button"
              role="menuitem"
              :class="itemClasses(entry, item)"
              :disabled="itemDisabled(entry, item)"
              :aria-current="item.active ? 'true' : undefined"
              @click.stop="onItemClick(entry, item)"
            >
              <LoaderCircle
                v-if="item.loading || isItemRunning(entry.id, item.id)"
                class="momark-tool__spinner"
                :size="16"
                :stroke-width="2"
              />
              <component
                v-else-if="iconKind(item.icon) === 'component'"
                :is="item.icon"
                :size="16"
                :stroke-width="2"
              />
              <span
                v-else-if="iconKind(item.icon) === 'svg'"
                class="momark-toolbar__panel__icon"
                v-html="safeItemIcon(item)"
              ></span>
              <span class="momark-toolbar__panel__label">{{ item.label }}</span>
              <span v-if="item.shortcut" class="momark-toolbar__panel__shortcut">
                {{ formatShortcut(item.shortcut) }}
              </span>
            </button>
          </template>
        </template>
      </div>

      <ToolbarExternalBlock
        v-if="afterMap[entry.id] && afterMap[entry.id].length"
        v-bind="blockProps"
        :entries="afterMap[entry.id]"
      />
    </div>
  </template>
</template>

<script setup lang="ts">
import { computed, nextTick, ref } from 'vue'
import { ChevronDown, LoaderCircle } from 'lucide-vue-next'
import {
  dedupeSeparators,
  formatShortcut,
  iconKind,
  isSeparator,
  sanitizePanelHtml,
  sanitizeSvg,
  tooltipWithShortcut,
  type MomarkToolbarContext,
  type MomarkToolbarEntry,
  type MomarkToolbarItem,
  type MomarkToolbarMenuItem
} from './toolbar'

defineOptions({ name: 'ToolbarExternalBlock' })

const props = defineProps<{
  entries: MomarkToolbarEntry[]
  afterMap: Record<string, MomarkToolbarEntry[]>
  ctxFor: (tool: MomarkToolbarItem, item?: MomarkToolbarMenuItem) => MomarkToolbarContext
  panel: string | null
  onOpenPanel: (key: string | null) => void
  toolbarEl?: HTMLElement | null
  readonly?: boolean
}>()

const emit = defineEmits<{
  (e: 'tool', id: string): void
  (e: 'tool-item', toolId: string, itemId: string): void
  (e: 'panel-action', toolId: string, action: string, close: boolean): void
  (e: 'tool-error', id: string, error: unknown): void
  (e: 'activate'): void
}>()

const panelLeft = ref(0)
const running = ref<string[]>([])
const itemRunning = ref<string[]>([])

const DEV = (() => {
  try {
    return Boolean((import.meta as unknown as { env?: { DEV?: boolean } }).env?.DEV)
  } catch {
    return false
  }
})()

const blockProps = computed(() => ({
  afterMap: props.afterMap,
  ctxFor: props.ctxFor,
  panel: props.panel,
  onOpenPanel: props.onOpenPanel,
  toolbarEl: props.toolbarEl,
  readonly: props.readonly,
  onTool: (id: string): void => {
    emit('tool', id)
  },
  onToolItem: (toolId: string, itemId: string): void => {
    emit('tool-item', toolId, itemId)
  },
  onPanelAction: (toolId: string, action: string, close: boolean): void => {
    emit('panel-action', toolId, action, close)
  },
  onToolError: (id: string, error: unknown): void => {
    emit('tool-error', id, error)
  },
  onActivate: (): void => {
    emit('activate')
  }
}))

const renderableEntries = computed(() =>
  dedupeSeparators(
    props.entries.filter(
      (entry) => !hideByReadonly(entry) && (isSeparator(entry) || entry.visible !== false)
    )
  )
)

function hideByReadonly(entry: MomarkToolbarEntry): boolean {
  if (isSeparator(entry)) return false
  return Boolean(props.readonly) && (entry.readonlyBehavior ?? 'disable') === 'hide'
}

function readonlyDisabled(tool: MomarkToolbarItem): boolean {
  return Boolean(props.readonly) && (tool.readonlyBehavior ?? 'disable') === 'disable'
}

function toolDisabled(tool: MomarkToolbarItem): boolean {
  return Boolean(tool.disabled) || readonlyDisabled(tool) || isToolRunning(tool.id)
}

function isToolRunning(id: string): boolean {
  return running.value.includes(id)
}

function setToolRunning(id: string, value: boolean): void {
  running.value = value
    ? running.value.includes(id) ? running.value : [...running.value, id]
    : running.value.filter((item) => item !== id)
}

function itemKey(toolId: string, itemId: string): string {
  return `${toolId}\u0000${itemId}`
}

function isItemRunning(toolId: string, itemId: string): boolean {
  return itemRunning.value.includes(itemKey(toolId, itemId))
}

function setItemRunning(toolId: string, itemId: string, value: boolean): void {
  const key = itemKey(toolId, itemId)
  itemRunning.value = value
    ? itemRunning.value.includes(key) ? itemRunning.value : [...itemRunning.value, key]
    : itemRunning.value.filter((item) => item !== key)
}

const iconCache = new Map<string, string>()
const panelCache = new Map<string, string>()

function cached(source: string, cache: Map<string, string>, sanitize: (value: string) => string): string {
  if (!source) return ''
  if (!cache.has(source)) cache.set(source, sanitize(source))
  return cache.get(source) ?? ''
}

function safeIcon(tool: MomarkToolbarItem): string {
  return typeof tool.icon === 'string' ? cached(tool.icon, iconCache, sanitizeSvg) : ''
}

function safeItemIcon(item: MomarkToolbarMenuItem): string {
  return typeof item.icon === 'string' ? cached(item.icon, iconCache, sanitizeSvg) : ''
}

function safePanel(tool: MomarkToolbarItem): string {
  return typeof tool.panelHtml === 'string' ? cached(tool.panelHtml, panelCache, sanitizePanelHtml) : ''
}

function hasPanel(tool: MomarkToolbarItem): boolean {
  if (tool.items && tool.items.length) return true
  return tool.panel === 'custom' && Boolean(tool.panelComponent || tool.panelHtml)
}

function customKind(tool: MomarkToolbarItem): 'component' | 'html' | 'none' {
  if (tool.items && tool.items.length) return 'none'
  if (tool.panel !== 'custom') return 'none'
  if (tool.panelComponent) return 'component'
  if (tool.panelHtml) return 'html'
  return 'none'
}

function panelClasses(tool: MomarkToolbarItem): string {
  if (tool.items && tool.items.length) {
    return tool.panel === 'grid'
      ? 'momark-toolbar__panel--grid'
      : 'momark-toolbar__panel--menu'
  }
  return 'momark-toolbar__panel--custom'
}

function toolClasses(tool: MomarkToolbarItem): Record<string, boolean> {
  const disabled = toolDisabled(tool)
  return {
    'momark-tool--text': iconKind(tool.icon) === 'text',
    'momark-tool--danger': Boolean(tool.danger),
    'is-active': Boolean(tool.active) && !disabled,
    'is-open': props.panel === tool.id,
    'is-loading': Boolean(tool.loading) || isToolRunning(tool.id),
    'is-disabled': disabled
  }
}

function itemClasses(tool: MomarkToolbarItem, item: MomarkToolbarMenuItem): Record<string, boolean> {
  return {
    'is-active': Boolean(item.active),
    'is-disabled': Boolean(item.disabled) || isItemRunning(tool.id, item.id),
    'is-loading': Boolean(item.loading) || isItemRunning(tool.id, item.id),
    'momark-toolbar__panel__item--danger': Boolean(item.danger)
  }
}

function itemDisabled(tool: MomarkToolbarItem, item: MomarkToolbarMenuItem): boolean {
  return Boolean(item.disabled) || Boolean(item.loading) || isItemRunning(tool.id, item.id)
}

function toolTooltip(tool: MomarkToolbarItem): string {
  return tooltipWithShortcut(tool.tooltip ?? tool.label, tool.shortcut)
}

function visibleItems(tool: MomarkToolbarItem): MomarkToolbarEntry[] {
  return (tool.items ?? []).filter((item) => isSeparator(item) || item.visible !== false)
}

function isPromise(value: unknown): value is Promise<void> {
  return Boolean(value) && typeof (value as Promise<void>).then === 'function'
}

function handleError(id: string, error: unknown): void {
  if (DEV) console.error(`[Momark toolbar] 工具「${id}」执行失败`, error)
  emit('tool-error', id, error)
}

function open(tool: MomarkToolbarItem, event: Event, focusFirst = false): void {
  const button = event.currentTarget as HTMLElement | null
  const toolbar = props.toolbarEl
  if (button && toolbar) {
    panelLeft.value = Math.max(
      4,
      button.getBoundingClientRect().left - toolbar.getBoundingClientRect().left
    )
  }
  props.onOpenPanel(tool.id)
  void nextTick(() => {
    requestAnimationFrame(() => {
      clampPanel(tool.id)
      if (!focusFirst) return
      findPanel(tool.id)?.querySelector<HTMLButtonElement>('button:not(:disabled)')?.focus()
    })
  })
}

function findPanel(toolId: string): HTMLElement | null {
  return props.toolbarEl?.querySelector<HTMLElement>(`[data-momark-panel="${toolId}"]`) ?? null
}

function clampPanel(toolId: string): void {
  const panel = findPanel(toolId)
  const toolbar = props.toolbarEl
  if (!panel || !toolbar) return
  const win = toolbar.closest('.momark-window') as HTMLElement | null
  const limit = (win ?? toolbar).getBoundingClientRect().right - 6
  const overflow = panel.getBoundingClientRect().right - limit
  if (overflow > 0) panelLeft.value = Math.max(4, panelLeft.value - overflow)
}

function onTriggerDown(tool: MomarkToolbarItem, event: Event): void {
  if (!hasPanel(tool) || toolDisabled(tool)) return
  open(tool, event, true)
}

function onToolClick(tool: MomarkToolbarItem, event: MouseEvent): void {
  emit('activate')
  if (toolDisabled(tool)) return
  if (hasPanel(tool)) {
    if (props.panel === tool.id) props.onOpenPanel(null)
    else open(tool, event, true)
    return
  }
  props.onOpenPanel(null)
  runTool(tool)
}

function runTool(tool: MomarkToolbarItem): void {
  const handler = tool.onClick
  if (!handler) {
    emit('tool', tool.id)
    return
  }
  const ctx = props.ctxFor(tool)
  let result: unknown
  try {
    result = handler(ctx)
  } catch (error) {
    handleError(tool.id, error)
    return
  }
  if (isPromise(result)) {
    setToolRunning(tool.id, true)
    result
      .catch((error) => handleError(tool.id, error))
      .finally(() => setToolRunning(tool.id, false))
  }
}

function onItemClick(tool: MomarkToolbarItem, item: MomarkToolbarMenuItem): void {
  if (itemDisabled(tool, item) || readonlyDisabled(tool)) return
  const handler = item.onClick
  const closeOnClick = item.closeOnClick ?? tool.closeOnItemClick ?? true
  if (!handler) {
    if (closeOnClick) props.onOpenPanel(null)
    emit('tool-item', tool.id, item.id)
    return
  }
  const ctx = props.ctxFor(tool, item)
  let result: unknown
  try {
    result = handler(ctx)
  } catch (error) {
    handleError(tool.id, error)
    return
  }
  if (isPromise(result)) {
    setItemRunning(tool.id, item.id, true)
    result
      .then(() => {
        if (closeOnClick) props.onOpenPanel(null)
      })
      .catch((error) => handleError(tool.id, error))
      .finally(() => setItemRunning(tool.id, item.id, false))
    return
  }
  if (closeOnClick) props.onOpenPanel(null)
}

function onPanelClick(tool: MomarkToolbarItem, event: MouseEvent): void {
  if (customKind(tool) === 'none') return
  const target = event.target as Element | null
  if (!target) return
  const actionEl = target.closest('[data-momark-action]')
  const closeEl = target.closest('[data-momark-close]')
  if (actionEl) {
    const action = actionEl.getAttribute('data-momark-action') ?? ''
    emit('panel-action', tool.id, action, Boolean(closeEl))
  }
  if (closeEl) props.onOpenPanel(null)
}

function onPanelKeydown(tool: MomarkToolbarItem, event: KeyboardEvent): void {
  const panel = event.currentTarget as HTMLElement
  const buttons = Array.from(panel.querySelectorAll<HTMLButtonElement>('button:not(:disabled)'))
  if (!buttons.length) return
  const current = buttons.indexOf(document.activeElement as HTMLButtonElement)
  const move = (delta: number): void => {
    event.preventDefault()
    const next = (current + delta + buttons.length) % buttons.length
    buttons[next]?.focus()
  }
  switch (event.key) {
    case 'ArrowDown':
      move(1)
      break
    case 'ArrowUp':
      move(-1)
      break
    case 'Home':
      event.preventDefault()
      buttons[0]?.focus()
      break
    case 'End':
      event.preventDefault()
      buttons[buttons.length - 1]?.focus()
      break
    case 'Escape':
      event.preventDefault()
      props.onOpenPanel(null)
      focusTrigger(tool)
      break
    case 'Tab':
      props.onOpenPanel(null)
      break
  }
}

function focusTrigger(tool: MomarkToolbarItem): void {
  props.toolbarEl
    ?.querySelector<HTMLElement>(`[data-momark-tool="${tool.id}"]`)
    ?.focus()
}
</script>
