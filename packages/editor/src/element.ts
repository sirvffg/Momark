import 'katex/dist/katex.min.css'
import '@momark/theme/momark.css'
import '@momark/theme/aemeath.css'
import { createApp, h, reactive, type App } from 'vue'
import type { MomarkOptions } from '@momark/core'
import MomarkEditor from './MomarkEditor.vue'
import type {
  MomarkSaveFormat,
  MomarkSavePayload,
  MomarkUploadHandler,
  MomarkViewMode
} from './types'

const STYLE = 'display:block;width:100%;height:100%;min-height:620px;'

/**
 * 注册 `<momark-editor>` 自定义元素。
 * 任意后台（PHP / Java / 静态页）只需引入打包产物即可使用。
 */
export function defineMomarkElement(tagName = 'momark-editor'): void {
  if (typeof window === 'undefined' || customElements.get(tagName)) return

  class MomarkEditorElement extends HTMLElement {
    static get observedAttributes(): string[] {
      return ['value', 'theme', 'title', 'save-format', 'default-mode']
    }

    private app: App | null = null
    private state = reactive<{
      value: string
      theme: 'light' | 'dark' | 'auto'
      title: string
      saveFormat: MomarkSaveFormat
      defaultMode: MomarkViewMode
      options?: Partial<MomarkOptions>
      upload?: MomarkUploadHandler
    }>({
      value: '',
      theme: 'auto',
      title: '',
      saveFormat: 'md',
      defaultMode: 'split'
    })

    /** 渲染参数覆盖：el.options = { allowHtml: false, codeTheme: {...} } */
    set renderOptions(value: Partial<MomarkOptions> | undefined) {
      this.state.options = value
    }

    get renderOptions(): Partial<MomarkOptions> | undefined {
      return this.state.options
    }

    /** 保存内容格式：el.saveFormat = 'md' | 'html' | 'htmlBody' */
    set saveFormat(value: MomarkSaveFormat) {
      this.state.saveFormat = value
    }

    get saveFormat(): MomarkSaveFormat {
      return this.state.saveFormat
    }

    /** 供宿主脚本注入上传实现：el.uploadFile = (file, kind) => Promise<url> */
    set uploadFile(handler: MomarkUploadHandler | undefined) {
      this.state.upload = handler
    }

    get uploadFile(): MomarkUploadHandler | undefined {
      return this.state.upload
    }

    connectedCallback(): void {
      this.state.value = this.getAttribute('value') ?? ''
      this.state.theme = (this.getAttribute('theme') as 'light' | 'dark' | 'auto') || 'auto'
      this.state.title = this.getAttribute('title') ?? ''
      this.state.saveFormat =
        (this.getAttribute('save-format') as MomarkSaveFormat | null) || 'md'
      this.state.defaultMode =
        (this.getAttribute('default-mode') as MomarkViewMode | null) || 'split'

      const mountPoint = document.createElement('div')
      mountPoint.setAttribute('style', STYLE)
      this.appendChild(mountPoint)

      const element = this
      this.app = createApp({
        render() {
          return h(MomarkEditor, {
            modelValue: element.state.value,
            theme: element.state.theme,
            title: element.state.title,
            saveFormat: element.state.saveFormat,
            defaultMode: element.state.defaultMode,
            options: element.state.options,
            upload: element.state.upload,
            'onUpdate:modelValue': (markdown: string) => {
              element.state.value = markdown
              element.dispatchEvent(
                new CustomEvent('momark:change', {
                  detail: { markdown },
                  bubbles: true,
                  composed: true
                })
              )
            },
            onSave: (payload: MomarkSavePayload) => {
              element.dispatchEvent(
                new CustomEvent('momark:save', {
                  detail: payload,
                  bubbles: true,
                  composed: true
                })
              )
            }
          })
        }
      })
      this.app.mount(mountPoint)
    }

    attributeChangedCallback(name: string, _oldValue: string | null, value: string | null): void {
      if (name === 'value' && value !== null && value !== this.state.value) {
        this.state.value = value
      }
      if (name === 'theme') {
        this.state.theme = (value as 'light' | 'dark' | 'auto') || 'auto'
      }
      if (name === 'title') {
        this.state.title = value ?? ''
      }
      if (name === 'save-format') {
        this.state.saveFormat = (value as MomarkSaveFormat | null) || 'md'
      }
      if (name === 'default-mode') {
        this.state.defaultMode = (value as MomarkViewMode | null) || 'split'
      }
    }

    disconnectedCallback(): void {
      this.app?.unmount()
      this.app = null
      this.innerHTML = ''
    }
  }

  customElements.define(tagName, MomarkEditorElement)
}
