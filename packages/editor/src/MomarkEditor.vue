<template>
  <div class="momark-editor-shell momark-editor-single" :data-theme="resolvedTheme">
    <div class="momark-editor-wallpaper" aria-hidden="true"></div>

    <div class="momark-editor-body">
      <div class="momark-canvas momark-canvas--single">
        <EditorWindow
          ref="editorRef"
          class="is-mobile-current"
          :doc="currentDoc"
          :state="state"
          active
          :placeholder="placeholder"
          :upload="upload"
          :save-format="saveFormat"
          :options="options"
          :theme="resolvedTheme"
          :tools="tools"
          :groups="groups"
          :readonly="readonly"
          @save="save"
          @patch="patchState"
          @update:content="updateContent"
          @tool="(detail) => emit('tool', detail)"
          @tool-item="(detail) => emit('tool-item', detail)"
          @panel-action="(detail) => emit('panel-action', detail)"
          @tool-error="(detail) => emit('tool-error', detail)"
        />
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, reactive, ref, watch, type PropType } from 'vue'
import type { MomarkOptions } from '@momark/core'
import EditorWindow from './EditorWindow.vue'
import type {
  MomarkToolbarApi,
  MomarkToolbarEntry,
  MomarkToolbarGroup,
  MomarkToolbarItem,
  MomarkToolbarItemState
} from './toolbar'
import type {
  MomarkDocument,
  MomarkSaveFormat,
  MomarkSavePayload,
  MomarkUploadHandler,
  MomarkViewMode,
  MomarkWindowState
} from './types'

const props = defineProps({
  modelValue: { type: String, default: '' },
  theme: { type: String as PropType<'light' | 'dark' | 'auto'>, default: 'auto' },
  title: { type: String, default: '' },
  placeholder: { type: String, default: '从这里开始书写…' },
  upload: { type: Function as PropType<MomarkUploadHandler>, default: undefined },
  saveFormat: { type: String as PropType<MomarkSaveFormat>, default: 'md' },
  /** 覆盖预览 / 导出的渲染参数（安全策略、代码主题、图表资源地址等） */
  options: { type: Object as PropType<Partial<MomarkOptions>>, default: undefined },
  /** 首屏视图模式，默认分屏 */
  defaultMode: { type: String as PropType<MomarkViewMode>, default: 'split' },
  /** 只读模式 */
  readonly: { type: Boolean, default: false },
  /** 外部工具栏条目 */
  tools: { type: Array as PropType<MomarkToolbarEntry[]>, default: () => [] },
  /** 外部自定义分组 */
  groups: { type: Array as PropType<MomarkToolbarGroup[]>, default: () => [] }
})

const emit = defineEmits([
  'update:modelValue',
  'change',
  'save',
  'tool',
  'tool-item',
  'panel-action',
  'tool-error'
])

const editorRef = ref<InstanceType<typeof EditorWindow> | null>(null)

const doc = reactive<MomarkDocument>({ id: 'post', title: '', content: props.modelValue })

/** 博客传入才显示，未传时窗口标题栏保持空的中间区域 */
const title = computed(() => props.title.trim())

const currentDoc = computed<MomarkDocument>(() => ({
  id: doc.id,
  title: title.value,
  content: doc.content
}))

const state = reactive<MomarkWindowState>({
  x: 0,
  y: 0,
  width: 0,
  height: 0,
  z: 1,
  mode: props.defaultMode,
  open: true,
  minimized: false,
  maximized: true,
  detachedPreview: false
})

const upload = computed(() => props.upload)
const systemDark = ref(false)

let media: MediaQueryList | null = null

const resolvedTheme = computed(() =>
  props.theme === 'auto' ? (systemDark.value ? 'dark' : 'light') : props.theme
)

/** 单文稿只允许在编辑 / 分屏 / 预览之间切换，窗口始终铺满 */
function patchState(patch: Partial<MomarkWindowState>): void {
  if (patch.mode) state.mode = patch.mode as MomarkViewMode
  state.maximized = true
  state.minimized = false
  state.detachedPreview = false
}

function updateContent(text: string): void {
  if (doc.content !== text) doc.content = text
}

function save(payload: { markdown: string; html?: string; htmlBody?: string }): void {
  const result: MomarkSavePayload = {
    id: doc.id,
    title: title.value || 'Momark',
    markdown: payload.markdown
  }
  if (payload.html !== undefined) result.html = payload.html
  if (payload.htmlBody !== undefined) result.htmlBody = payload.htmlBody
  emit('save', result)
}

function syncSystemTheme(): void {
  systemDark.value = media?.matches ?? false
}

watch(
  () => doc.content,
  (value) => {
    emit('update:modelValue', value)
    emit('change', value)
  }
)

watch(
  () => props.modelValue,
  (value) => {
    if (value !== doc.content) doc.content = value
  }
)

watch(
  () => props.defaultMode,
  (mode) => {
    state.mode = mode
  }
)

onMounted(() => {
  media = window.matchMedia('(prefers-color-scheme: dark)')
  syncSystemTheme()
  media.addEventListener('change', syncSystemTheme)
})

onBeforeUnmount(() => {
  media?.removeEventListener('change', syncSystemTheme)
})

/* ---------- 对外工具栏 API 与元素级编辑方法 ---------- */

const toolbar = computed<MomarkToolbarApi | undefined>(() => editorRef.value?.toolbar)

function addTool(tool: MomarkToolbarItem, after?: string): boolean {
  return editorRef.value?.addTool(tool, after) ?? false
}

function removeTool(id: string): boolean {
  return editorRef.value?.removeTool(id) ?? false
}

function updateTool(id: string, patch: Partial<Omit<MomarkToolbarItem, 'id'>>): boolean {
  return editorRef.value?.updateTool(id, patch) ?? false
}

function setToolState(id: string, state: Partial<MomarkToolbarItemState>): boolean {
  return editorRef.value?.setToolState(id, state) ?? false
}

function setItemState(
  toolId: string,
  itemId: string,
  state: Partial<MomarkToolbarItemState>
): boolean {
  return editorRef.value?.setItemState(toolId, itemId, state) ?? false
}

function getTools(): readonly MomarkToolbarEntry[] {
  return editorRef.value?.getTools() ?? []
}

function addGroup(group: MomarkToolbarGroup): boolean {
  return editorRef.value?.addGroup(group) ?? false
}

function removeGroup(id: string): boolean {
  return editorRef.value?.removeGroup(id) ?? false
}

function updateGroup(
  id: string,
  patch: Partial<Omit<MomarkToolbarGroup, 'id' | 'tools'>>
): boolean {
  return editorRef.value?.updateGroup(id, patch) ?? false
}

function insertText(text: string): boolean {
  return editorRef.value?.insertText(text) ?? false
}

function replaceSelection(text: string): boolean {
  return editorRef.value?.replaceSelection(text) ?? false
}

function getSelection(): { from: number; to: number; text: string } {
  return editorRef.value?.getSelection() ?? { from: 0, to: 0, text: '' }
}

function getText(): string {
  return editorRef.value?.getText() ?? ''
}

function focusEditor(): void {
  editorRef.value?.focus()
}

defineExpose({
  toolbar,
  addTool,
  removeTool,
  updateTool,
  setToolState,
  setItemState,
  getTools,
  addGroup,
  removeGroup,
  updateGroup,
  insertText,
  replaceSelection,
  getSelection,
  getText,
  focus: focusEditor
})
</script>
