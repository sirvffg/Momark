import { createApp, h, nextTick, ref, watch } from 'vue'
import { MomarkEditor } from '@momark/editor'
import type {
  MomarkHtmlMode,
  MomarkSaveFormat,
  MomarkSavePayload,
  MomarkUploadHandler
} from '@momark/editor'

type Theme = 'light' | 'dark'

const markdown = ref('')
const theme = ref<Theme>('light')
const saveFormat = ref<MomarkSaveFormat>('md')
const htmlMode = ref<MomarkHtmlMode>('both')
const defaultMode = ref<'edit' | 'wysiwyg' | 'split' | 'preview'>('split')
const renderOptions = ref<Record<string, unknown> | undefined>()
const uploadTimeout = 30_000

function toSaveFormat(value: unknown): MomarkSaveFormat {
  return value === 'html' || value === 'both' ? value : 'md'
}

function toHtmlMode(value: unknown): MomarkHtmlMode {
  return value === 'single' || value === 'sdk' ? value : 'both'
}

let lastInbound = ''
const pendingUploads = new Map<
  string,
  { resolve: (url: string) => void; reject: (error: Error) => void; timer: number }
>()

function post(type: string, payload?: unknown, requestId?: string): void {
  if (window.parent === window) return
  window.parent.postMessage({ type, payload, requestId }, '*')
}

const upload: MomarkUploadHandler = (file, kind) =>
  new Promise<string>((resolve, reject) => {
    const requestId = `up-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`
    const timer = window.setTimeout(() => {
      if (pendingUploads.delete(requestId)) reject(new Error('upload timeout'))
    }, uploadTimeout)
    pendingUploads.set(requestId, { resolve, reject, timer })
    post(
      'momark:upload-request',
      { file, kind, name: file.name, size: file.size, type: file.type },
      requestId
    )
  })

function applyValue(value: string): void {
  lastInbound = value
  markdown.value = value
}

window.addEventListener('message', (event) => {
  if (event.source !== window.parent) return
  const data = event.data as {
    type?: string
    payload?: any
    requestId?: string
  }
  if (!data || typeof data.type !== 'string') return

  switch (data.type) {
    case 'momark:init':
      applyValue(String(data.payload?.markdown ?? ''))
      theme.value = data.payload?.theme === 'dark' ? 'dark' : 'light'
      saveFormat.value = toSaveFormat(data.payload?.saveFormat)
      htmlMode.value = toHtmlMode(data.payload?.htmlMode)
      if (data.payload?.defaultMode) defaultMode.value = data.payload.defaultMode
      if (data.payload?.options) renderOptions.value = data.payload.options
      break
    case 'momark:setSaveFormat':
      saveFormat.value = toSaveFormat(data.payload?.saveFormat)
      break
    case 'momark:setHtmlMode':
      htmlMode.value = toHtmlMode(data.payload?.htmlMode)
      break
    case 'momark:setValue':
      applyValue(String(data.payload?.markdown ?? ''))
      break
    case 'momark:setTheme':
      theme.value = data.payload?.theme === 'dark' ? 'dark' : 'light'
      break
    case 'momark:upload-result': {
      if (!data.requestId) break
      const pending = pendingUploads.get(data.requestId)
      if (!pending) break
      pendingUploads.delete(data.requestId)
      window.clearTimeout(pending.timer)
      if (data.payload?.error) pending.reject(new Error(String(data.payload.error)))
      else pending.resolve(String(data.payload?.url ?? ''))
      break
    }
    default:
      break
  }
})

const app = createApp({
  setup() {
    return () =>
      h(MomarkEditor, {
        modelValue: markdown.value,
        theme: theme.value,
        autosave: false,
        persist: false,
        upload,
        saveFormat: saveFormat.value,
        htmlMode: htmlMode.value,
        defaultMode: defaultMode.value,
        options: renderOptions.value as never,
        'onUpdate:modelValue': (value: string) => {
          markdown.value = value
        },
        onChange: (value: string) => {
          if (value === lastInbound) {
            lastInbound = ''
            return
          }
          post('momark:change', { markdown: value })
        },
        onSave: (payload: MomarkSavePayload) => {
          post('momark:save', payload)
        }
      })
  }
})

app.mount('#embed')

watch(
  theme,
  (value) => {
    document.documentElement.dataset.theme = value
  },
  { immediate: true }
)

void nextTick().then(() => {
  post('momark:ready', { version: '0.1.0' })
})
