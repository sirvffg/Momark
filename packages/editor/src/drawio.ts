const DRAWIO_FENCE =
  /(^|\n)([ \t]*)(`{3,}|~{3,})[ \t]*drawio[^\n]*\n([\s\S]*?)\n?([ \t]*)\3[ \t]*(?=\r?\n|$)/g

/**
 * 把 Markdown 中第 index 个 ```drawio 代码块的内容替换成新的 XML。
 * index 与渲染结果里 .momark-drawio 的顺序一致。
 */
export function replaceDrawioBlock(markdown: string, index: number, xml: string): string {
  if (!Number.isFinite(index) || index < 0) return markdown
  let current = -1
  let done = false

  return markdown.replace(
    DRAWIO_FENCE,
    (match, lead: string, indent: string, fence: string) => {
      current += 1
      if (done || current !== index) return match
      done = true
      const body = xml.trim()
      return `${lead}${indent}${fence}drawio\n${body}\n${indent}${fence}`
    }
  )
}

const DRAWIO_IMAGE =
  /!\[([^\]]*)\]\((data:image\/[^)]+)\)\{([^}]*data-type=drawio[^}]*)\}/g

const DRAWIO_ALT = '在预览区点击图片重新编辑draw.io'

function encodeXml(xml: string): string {
  return encodeURIComponent(xml).replace(/[()]/g, (char) => (char === '(' ? '%28' : '%29'))
}

/** 生成腾讯文档那种「图片 + data-xml」形式的 draw.io 节点 */
export function createDrawioImageMarkdown(xml: string, image: string, alt = DRAWIO_ALT): string {
  return `![${alt}](${image}){data-type=drawio data-xml=${encodeXml(xml)}}`
}

/** 替换第 index 个 draw.io 图片的缩略图和 XML */
export function replaceDrawioImage(
  markdown: string,
  index: number,
  image: string,
  xml: string
): string {
  if (!Number.isFinite(index) || index < 0) return markdown
  let current = -1
  let done = false

  return markdown.replace(
    DRAWIO_IMAGE,
    (match, alt: string) => {
      current += 1
      if (done || current !== index) return match
      done = true
      return createDrawioImageMarkdown(xml, image, alt || DRAWIO_ALT)
    }
  )
}
