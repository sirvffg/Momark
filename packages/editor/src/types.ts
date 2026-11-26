export interface MomarkDocument {
  id: string
  title: string
  content: string
}

export type MomarkViewMode = 'edit' | 'wysiwyg' | 'split' | 'preview'

/** 图片上传适配器：返回可写入 Markdown 的 URL（http / data URL） */
export type MomarkUploadHandler = (file: File) => Promise<string> | string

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

export interface MomarkEditorProps {
  modelValue?: string
  theme?: 'light' | 'dark' | 'auto'
  /** 博客加载前传入的文章标题，未传时显示 Momark */
  title?: string
  placeholder?: string
  upload?: MomarkUploadHandler
}

export interface MomarkSavePayload {
  id: string
  title: string
  markdown: string
}
