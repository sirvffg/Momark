import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createMomark } from '../../../packages/core/dist/index.js'

const here = dirname(fileURLToPath(import.meta.url))
const repoRoot = resolve(here, '../../..')

const source = await readFile(resolve(repoRoot, 'apps/playground/src/demo.md'), 'utf8')
const css = await readFile(resolve(repoRoot, 'packages/theme/src/aemeath.css'), 'utf8')

const momark = await createMomark()
const { html, toc, meta, stats } = await momark.render(source)

const escapeHtml = (value) =>
  String(value).replace(/[&<>"]/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[char])

const title = escapeHtml(meta.title ?? toc[0]?.text ?? 'Momark')
const tocHtml = toc
  .map(
    (item) =>
      `<li class="lv-${item.level}"><a href="#${escapeHtml(item.id)}">${escapeHtml(item.text)}</a></li>`
  )
  .join('\n')

const page = `<!DOCTYPE html>
<html lang="zh-CN" data-theme="light">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>${title} · Momark SSR</title>
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/katex@0.16.11/dist/katex.min.css" />
<style>${css}</style>
<style>
  body { margin: 0; padding: 40px 20px 90px; background: var(--momark-bg); }
  .ssr-layout { display: grid; grid-template-columns: minmax(0, 1fr) 236px; gap: 24px; align-items: start; max-width: 1180px; margin: 0 auto; }
  .ssr-note { max-width: 820px; margin: -18px auto 22px; padding-left: 4px; color: var(--momark-text-soft); font: 12px/1.7 var(--momark-sans); }
  @media (max-width: 900px) { .ssr-layout { grid-template-columns: 1fr; } .momark-toc { position: static; max-height: none; } }
</style>
</head>
<body>
  <p class="ssr-note">SSR 产物 · ${stats.chars} 字 · 约 ${stats.minutes} 分钟 · 构建期生成，前台无需 JavaScript</p>
  <div class="ssr-layout">
    <article class="momark-article">
      <div class="momark-prose">${html}</div>
    </article>
    <aside class="momark-toc">
      <p class="momark-toc__title">本文目录</p>
      <ol>${tocHtml}</ol>
    </aside>
  </div>
</body>
</html>`

const outputDir = resolve(repoRoot, 'apps/playground/ssr-output')
await mkdir(outputDir, { recursive: true })
await writeFile(resolve(outputDir, 'index.html'), page, 'utf8')

console.log(`[momark] SSR 产物已写入 apps/playground/ssr-output/index.html（${html.length} 字符 HTML）`)
