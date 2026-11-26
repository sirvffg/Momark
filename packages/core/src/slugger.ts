/** 纯函数 slug：中文保留、空白转连字符，重名由 markdown-it-anchor 自行追加序号 */
export function slugify(text: string): string {
  const base = text
    .trim()
    .toLowerCase()
    .replace(/<[^>]+>/g, '')
    .replace(/[^\p{L}\p{N}\s-]/gu, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
  return base || 'section'
}
