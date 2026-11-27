<template>
  <div class="momark-editor-shell momark-editor-single" :data-theme="resolvedTheme">
    <div class="momark-editor-wallpaper" aria-hidden="true"></div>

    <div class="momark-editor-body">
      <div class="momark-canvas momark-canvas--single">
        <EditorWindow
          class="is-mobile-current"
          :doc="currentDoc"
          :state="state"
          active
          :placeholder="placeholder"
          :upload="upload"
          :save-format="saveFormat"
          @save="save"
          @patch="patchState"
          @update:content="updateContent"
        />
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, reactive, ref, watch, type PropType } from 'vue'
import EditorWindow from './EditorWindow.vue'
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
  saveFormat: { type: String as PropType<MomarkSaveFormat>, default: 'md' }
})

const emit = defineEmits(['update:modelValue', 'change', 'save'])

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
  mode: 'split',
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

function save(payload: { markdown: string; html?: string }): void {
  const result: MomarkSavePayload = {
    id: doc.id,
    title: title.value || 'Momark',
    markdown: payload.markdown
  }
  if (payload.html !== undefined) result.html = payload.html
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

onMounted(() => {
  media = window.matchMedia('(prefers-color-scheme: dark)')
  syncSystemTheme()
  media.addEventListener('change', syncSystemTheme)
})

onBeforeUnmount(() => {
  media?.removeEventListener('change', syncSystemTheme)
})
</script>
