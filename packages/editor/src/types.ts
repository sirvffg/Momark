export interface MomarkDocument {
  id: string
  title: string
  content: string
}

import type { MomarkToolbarEntry, MomarkToolbarGroup } from './toolbar'

export type MomarkViewMode = 'edit' | 'wysiwyg' | 'split' | 'preview'

/** 上传文件类型：对应插入菜单里用户选择的类别 */
export type MomarkUploadKind = 'image' | 'audio' | 'video' | 'pdf' | 'word' | 'file'

/** 文件上传适配器：返回可写入 Markdown 的 URL（http / data URL），kind 为用户选择的文件类型 */
export type MomarkUploadHandler = (
  file: File,
  kind: MomarkUploadKind
) => Promise<string> | string

export interface MomarkWindowState {
  x: number
  y: number
  width: number
  height: number
  z: number
  mode: MomarkViewMode
  open: boolean
  minimized: boolean
  maximized: boolean
  detachedPreview: boolean
}

export interface MomarkWindowGeometry {
  x: number
  y: number
  width: number
  height: number
}

/** 保存内容：仅 markdown / markdown + 单文件 HTML / markdown + 待增强的正文片段 */
export type MomarkSaveFormat = 'md' | 'html' | 'htmlBody'

export interface MomarkEditorProps {
  modelValue?: string
  theme?: 'light' | 'dark' | 'auto'
  /** 博客加载前传入的文章标题，未传时显示 Momark */
  title?: string
  placeholder?: string
  upload?: MomarkUploadHandler
  /** 点保存时回传的内容：markdown / markdown + 单文件 html / markdown + 待增强 htmlBody */
  saveFormat?: MomarkSaveFormat
  /** 只读模式 */
  readonly?: boolean
  /** 外部工具栏条目 */
  tools?: MomarkToolbarEntry[]
  /** 外部自定义分组 */
  groups?: MomarkToolbarGroup[]
}

export interface MomarkSavePayload {
  id: string
  title: string
  markdown: string
  /** saveFormat 为 html 时提供，完整可直接保存的 HTML 文档（图表已静态化） */
  html?: string
  /** saveFormat 为 htmlBody 时提供，仅正文片段；图表保留占位结构，适合存库后由 @momark/sdk 的 enhance 挂载 */
  htmlBody?: string
}
