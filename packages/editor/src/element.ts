import 'katex/dist/katex.min.css'
import '@momark/theme/momark.css'
import '@momark/theme/aemeath.css'
import { createApp, h, reactive, ref, type App, type ComponentPublicInstance } from 'vue'
import type { MomarkOptions } from '@momark/core'
import MomarkEditor from './MomarkEditor.vue'
import {
  warn,
  type MomarkPanelActionEventDetail,
  type MomarkToolErrorEventDetail,
  type MomarkToolEventDetail,
  type MomarkToolItemEventDetail,
  type MomarkToolbarEntry,
  type MomarkToolbarGroup,
  type MomarkToolbarItem,
  type MomarkToolbarItemState
} from './toolbar'
import type {
  MomarkSaveFormat,
  MomarkSavePayload,
  MomarkUploadHandler,
  MomarkViewMode
} from './types'

const STYLE = 'display:block;width:100%;height:100%;min-height:620px;'
const MAX_ATTRIBUTE = 64 * 1024

interface MomarkEditorInstance {
  insertText: (text: string) => boolean
  replaceSelection: (text: string) => boolean
  getSelection: () => { from: number; to: number; text: string }
  getText: () => string
  focus: () => void
  setItemState: (toolId: string, itemId: string, state: Partial<MomarkToolbarItemState>) => boolean
  addTool: (tool: MomarkToolbarItem, after?: string) => boolean
  removeTool: (id: string) => boolean
  updateTool: (id: string, patch: Partial<Omit<MomarkToolbarItem, 'id'>>) => boolean
  setToolState: (id: string, state: Partial<MomarkToolbarItemState>) => boolean
  getTools: () => readonly MomarkToolbarEntry[]
  addGroup: (group: MomarkToolbarGroup) => boolean
  removeGroup: (id: string) => boolean
  updateGroup: (id: string, patch: Partial<Omit<MomarkToolbarGroup, 'id' | 'tools'>>) => boolean
}

/**
 * 注册 `<momark-editor>` 自定义元素。
 * 任意后台（PHP / Java / 静态页）只需引入打包产物即可使用。
 */
export function defineMomarkElement(tagName = 'momark-editor'): void {
  if (typeof window === 'undefined' || customElements.get(tagName)) return

  class MomarkEditorElement extends HTMLElement {
    static get observedAttributes(): string[] {
      return ['value', 'theme', 'title', 'save-format', 'default-mode', 'tools', 'groups', 'readonly']
    }

    private app: App | null = null
    private editorRef = ref<ComponentPublicInstance | null>(null)
    private toolsFromProperty = false
    private groupsFromProperty = false
    private readonlyFromProperty = false

    private state = reactive<{
      value: string
      theme: 'light' | 'dark' | 'auto'
      title: string
      saveFormat: MomarkSaveFormat
      defaultMode: MomarkViewMode
      options?: Partial<MomarkOptions>
      upload?: MomarkUploadHandler
      tools: MomarkToolbarEntry[]
      groups: MomarkToolbarGroup[]
      readonly: boolean
    }>({
      value: '',
      theme: 'auto',
      title: '',
      saveFormat: 'md',
      defaultMode: 'split',
      tools: [],
      groups: [],
      readonly: false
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

    /** 外部工具栏条目；赋值优先于 attribute，赋 undefined 回落 attribute */
    set tools(value: MomarkToolbarEntry[] | undefined) {
      if (value === undefined) {
        this.toolsFromProperty = false
        this.state.tools = this.readToolbarAttribute('tools', [])
        return
      }
      this.toolsFromProperty = true
      this.state.tools = value
    }

    get tools(): MomarkToolbarEntry[] {
      return this.state.tools
    }

    /** 外部自定义分组 */
    set groups(value: MomarkToolbarGroup[] | undefined) {
      if (value === undefined) {
        this.groupsFromProperty = false
        this.state.groups = this.readToolbarAttribute('groups', [])
        return
      }
      this.groupsFromProperty = true
      this.state.groups = value
    }

    get groups(): MomarkToolbarGroup[] {
      return this.state.groups
    }

    /** 只读模式；property 优先于 attribute */
    set readonly(value: boolean) {
      this.readonlyFromProperty = true
      this.state.readonly = Boolean(value)
    }

    get readonly(): boolean {
      return this.state.readonly
    }

    connectedCallback(): void {
      this.applyAttributes()

      const mountPoint = document.createElement('div')
      mountPoint.setAttribute('style', STYLE)
      this.appendChild(mountPoint)

      const element = this
      this.app = createApp({
        render() {
          return h(MomarkEditor, {
            ref: element.editorRef,
            modelValue: element.state.value,
            theme: element.state.theme,
            title: element.state.title,
            saveFormat: element.state.saveFormat,
            defaultMode: element.state.defaultMode,
            options: element.state.options,
            upload: element.state.upload,
            tools: element.state.tools,
            groups: element.state.groups,
            readonly: element.state.readonly,
            'onUpdate:modelValue': (markdown: string) => {
              element.state.value = markdown
              element.dispatch('momark:change', { markdown })
            },
            onSave: (payload: MomarkSavePayload) => {
              element.dispatch('momark:save', payload)
            },
            onTool: (detail: MomarkToolEventDetail) => {
              element.dispatch('momark:tool', detail)
            },
            onToolItem: (detail: MomarkToolItemEventDetail) => {
              element.dispatch('momark:tool-item', detail)
            },
            onPanelAction: (detail: MomarkPanelActionEventDetail) => {
              element.dispatch('momark:panel-action', detail)
            },
            onToolError: (detail: MomarkToolErrorEventDetail) => {
              element.dispatch('momark:tool-error', detail)
            }
          })
        }
      })
      this.app.mount(mountPoint)
    }

    attributeChangedCallback(name: string): void {
      if (!this.isConnected) return
      this.applyAttribute(name)
    }

    disconnectedCallback(): void {
      this.app?.unmount()
      this.app = null
      this.editorRef.value = null
      this.innerHTML = ''
    }

    /** 元素级编辑方法：与 ctx 一一对应，语义复用规格 6.6 */
    insertText(text: string): boolean {
      return this.editor()?.insertText(text) ?? false
    }

    replaceSelection(text: string): boolean {
      return this.editor()?.replaceSelection(text) ?? false
    }

    getSelection(): { from: number; to: number; text: string } {
      return this.editor()?.getSelection() ?? { from: 0, to: 0, text: '' }
    }

    getText(): string {
      return this.editor()?.getText() ?? ''
    }

    focus(): void {
      this.editor()?.focus()
    }

    setItemState(
      toolId: string,
      itemId: string,
      state: Partial<MomarkToolbarItemState>
    ): boolean {
      return this.editor()?.setItemState(toolId, itemId, state) ?? false
    }

    addTool(tool: MomarkToolbarItem, after?: string): boolean {
      return this.editor()?.addTool(tool, after) ?? false
    }

    removeTool(id: string): boolean {
      return this.editor()?.removeTool(id) ?? false
    }

    updateTool(id: string, patch: Partial<Omit<MomarkToolbarItem, 'id'>>): boolean {
      return this.editor()?.updateTool(id, patch) ?? false
    }

    setToolState(id: string, state: Partial<MomarkToolbarItemState>): boolean {
      return this.editor()?.setToolState(id, state) ?? false
    }

    getTools(): readonly MomarkToolbarEntry[] {
      return this.editor()?.getTools() ?? []
    }

    addGroup(group: MomarkToolbarGroup): boolean {
      return this.editor()?.addGroup(group) ?? false
    }

    removeGroup(id: string): boolean {
      return this.editor()?.removeGroup(id) ?? false
    }

    updateGroup(
      id: string,
      patch: Partial<Omit<MomarkToolbarGroup, 'id' | 'tools'>>
    ): boolean {
      return this.editor()?.updateGroup(id, patch) ?? false
    }

    private editor(): MomarkEditorInstance | null {
      return (this.editorRef.value as unknown as MomarkEditorInstance | null) ?? null
    }

    private dispatch(name: string, detail: unknown): void {
      this.dispatchEvent(
        new CustomEvent(name, { detail, bubbles: true, composed: true })
      )
    }

    private readToolbarAttribute<T>(name: string, fallback: T[]): T[] {
      const raw = this.getAttribute(name)
      if (raw === null) return fallback
      if (raw.length > MAX_ATTRIBUTE) {
        warn(`${name} attribute 超过 64 KiB，已忽略`, { length: raw.length })
        return fallback
      }
      try {
        const parsed = JSON.parse(raw)
        if (!Array.isArray(parsed)) {
          warn(`${name} attribute 必须是 JSON 数组，已忽略`)
          return fallback
        }
        return parsed as T[]
      } catch (error) {
        warn(`${name} attribute 解析失败，已忽略`, error)
        return fallback
      }
    }

    private applyAttributes(): void {
      this.state.value = this.getAttribute('value') ?? ''
      this.state.theme = (this.getAttribute('theme') as 'light' | 'dark' | 'auto') || 'auto'
      this.state.title = this.getAttribute('title') ?? ''
      this.state.saveFormat =
        (this.getAttribute('save-format') as MomarkSaveFormat | null) || 'md'
      this.state.defaultMode =
        (this.getAttribute('default-mode') as MomarkViewMode | null) || 'split'
      if (!this.toolsFromProperty) {
        this.state.tools = this.readToolbarAttribute<MomarkToolbarEntry>('tools', this.state.tools)
      }
      if (!this.groupsFromProperty) {
        this.state.groups = this.readToolbarAttribute<MomarkToolbarGroup>('groups', this.state.groups)
      }
      if (!this.readonlyFromProperty) {
        this.state.readonly = this.hasAttribute('readonly')
      }
    }

    private applyAttribute(name: string): void {
      if (name === 'value') {
        const value = this.getAttribute('value') ?? ''
        if (value !== this.state.value) this.state.value = value
      }
      if (name === 'theme') {
        this.state.theme = (this.getAttribute('theme') as 'light' | 'dark' | 'auto') || 'auto'
      }
      if (name === 'title') {
        this.state.title = this.getAttribute('title') ?? ''
      }
      if (name === 'save-format') {
        this.state.saveFormat =
          (this.getAttribute('save-format') as MomarkSaveFormat | null) || 'md'
      }
      if (name === 'default-mode') {
        this.state.defaultMode =
          (this.getAttribute('default-mode') as MomarkViewMode | null) || 'split'
      }
      if (name === 'tools' && !this.toolsFromProperty) {
        this.state.tools = this.readToolbarAttribute<MomarkToolbarEntry>('tools', this.state.tools)
      }
      if (name === 'groups' && !this.groupsFromProperty) {
        this.state.groups = this.readToolbarAttribute<MomarkToolbarGroup>('groups', this.state.groups)
      }
      if (name === 'readonly' && !this.readonlyFromProperty) {
        this.state.readonly = this.hasAttribute('readonly')
      }
    }
  }

  customElements.define(tagName, MomarkEditorElement)
}
