import { RangeSetBuilder } from '@codemirror/state'
import {
  Decoration,
  ViewPlugin,
  type DecorationSet,
  type EditorView,
  type ViewUpdate
} from '@codemirror/view'

/**
 * 按 Cherry Markdown 的做法：给超长 base64 / data-xml 加标记，
 * 由 CSS（max-width + text-overflow: ellipsis）在编辑器里显示成省略号，
 * 文档内容本身保持完整，光标可以照常移动和编辑。
 */
const BASE64 = /base64,[A-Za-z0-9+/=]{64,}/g
const XML_VALUE = /data-xml=[^ )}]{64,}/g
const MARK = Decoration.mark({ class: 'momark-fold-token' })

function buildDecorations(view: EditorView): DecorationSet {
  const items: Array<{ from: number; to: number }> = []

  const collect = (text: string, offset: number, regex: RegExp): void => {
    regex.lastIndex = 0
    let match: RegExpExecArray | null
    while ((match = regex.exec(text)) !== null) {
      const from = offset + match.index
      items.push({ from, to: from + match[0].length })
    }
  }

  for (const { from, to } of view.visibleRanges) {
    const text = view.state.doc.sliceString(from, to)
    collect(text, from, BASE64)
    collect(text, from, XML_VALUE)
  }

  items.sort((a, b) => a.from - b.from)
  const builder = new RangeSetBuilder<Decoration>()
  for (const item of items) builder.add(item.from, item.to, MARK)
  return builder.finish()
}

export function collapseLongData() {
  return ViewPlugin.fromClass(
    class {
      decorations: DecorationSet

      constructor(view: EditorView) {
        this.decorations = buildDecorations(view)
      }

      update(update: ViewUpdate): void {
        if (update.docChanged || update.viewportChanged) {
          this.decorations = buildDecorations(update.view)
        }
      }
    },
    { decorations: (plugin) => plugin.decorations }
  )
}
