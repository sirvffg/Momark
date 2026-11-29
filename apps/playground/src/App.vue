<template>
  <div class="app">
    <header class="topbar">
      <div class="brand">
        <span class="brand__mark"><img :src="siteIcon" alt="Momark 图标"></span>
        <span class="brand__name">Momark</span>
        <span class="brand__badge">0.1</span>
      </div>

      <nav class="tabs" aria-label="演示切换">
        <button
          v-for="item in tabs"
          :key="item.id"
          type="button"
          class="tabs__item"
          :class="{ 'is-active': tab === item.id }"
          @click="tab = item.id"
        >
          {{ item.label }}
        </button>
      </nav>

      <button type="button" class="theme-toggle" @click="toggleTheme">
        {{ theme === 'dark' ? '浅色' : '深色' }}
      </button>
    </header>

    <main>
      <section v-show="tab === 'editor'" class="editor-stage">
        <MomarkEditor v-model="markdown" :theme="theme" @save="onSave" />
      </section>

      <section v-if="tab === 'render'" class="render-stage">
        <div class="render-theme-bar">
          <div class="render-theme-bar__group">
            <label class="render-theme-bar__label" for="momark-code-theme">代码配色</label>
            <select id="momark-code-theme" v-model="codeThemeKey" class="render-theme-bar__select">
              <option v-for="item in codeThemePresets" :key="item.id" :value="item.id">
                {{ item.label }}
              </option>
            </select>
          </div>
          <div class="render-theme-bar__group">
            <label class="render-theme-bar__label" for="momark-mermaid-theme">图表配色</label>
            <select id="momark-mermaid-theme" v-model="mermaidThemeKey" class="render-theme-bar__select">
              <option v-for="item in mermaidThemePresets" :key="item.id" :value="item.id">
                {{ item.label }}
              </option>
            </select>
          </div>
          <p class="render-theme-bar__hint">页面亮暗用右上角切换，代码与图表主题随渲染选项实时生效。</p>
        </div>

        <article ref="renderArticle" class="momark-article" @click="onArticleClick">
          <div class="momark-prose" v-html="result?.html ?? ''"></div>
        </article>

        <aside ref="renderToc" class="momark-toc">
          <p class="momark-toc__title">本文目录</p>
          <ol v-if="result?.toc.length">
            <li v-for="item in result.toc" :key="item.id" :class="`lv-${item.level}`">
              <a :href="`#${item.id}`" @click.prevent="jumpTo(item.id)">{{ item.text }}</a>
            </li>
          </ol>
          <p v-else class="momark-toc__empty">暂无标题</p>

          <div class="momark-toc__stats">
            <span>{{ result?.stats.chars ?? 0 }} 字</span>
            <span>{{ result?.stats.minutes ?? 1 }} 分钟</span>
          </div>
        </aside>
      </section>

      <section v-show="tab === 'iframe'" class="iframe-stage">
        <div class="iframe-panel">
          <header class="iframe-panel__head">
            <div>
              <h2 class="iframe-panel__title">iframe 嵌入演示</h2>
              <p class="iframe-panel__hint">
                这个编辑器运行在独立的 <code>embed.html</code> 里，通过 postMessage 与当前页面通信。
              </p>
            </div>
            <span class="snippet__tag">postMessage</span>
          </header>
          <iframe
            ref="iframeEl"
            class="iframe-panel__frame"
            src="/embed.html"
            title="Momark iframe 编辑器"
            @load="syncIframe"
          ></iframe>
        </div>

        <aside class="iframe-side">
          <p class="iframe-side__status">{{ iframeState }}</p>
          <button class="iframe-side__action" type="button" @click="pushDemoToIframe">
            推送示例内容
          </button>
          <button class="iframe-side__action" type="button" @click="pushThemeToIframe">
            同步当前主题
          </button>
          <p class="iframe-side__label">协议</p>
          <pre class="iframe-side__code"><code>{{ iframeProtocol }}</code></pre>
        </aside>
      </section>

      <section v-if="tab === 'integrate'" class="integrate-stage">
        <p class="stage-intro">
          同一套内核，五种接入方式。下面几段代码都可以直接拷到你的博客项目里。
        </p>

        <article v-for="snippet in snippets" :key="snippet.id" class="snippet">
          <header class="snippet__head">
            <div>
              <h2 class="snippet__title">{{ snippet.title }}</h2>
              <p class="snippet__hint">{{ snippet.hint }}</p>
            </div>
            <span class="snippet__tag">{{ snippet.tag }}</span>
          </header>
          <pre class="snippet__code"><code>{{ snippet.code }}</code></pre>
        </article>
      </section>
    </main>

    <div v-if="toast" class="toast">{{ toast }}</div>
  </div>
</template>

<script setup lang="ts">
import { nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { MomarkEditor } from '@momark/editor'
import { enhance, getMomark, observeReading } from '@momark/core'
import type { RenderResult } from '@momark/core'
import demoMarkdown from './demo.md?raw'
import siteIcon from './assets/site.png'

type TabId = 'editor' | 'render' | 'iframe' | 'integrate'

const tabs: Array<{ id: TabId; label: string }> = [
  { id: 'editor', label: '编辑器' },
  { id: 'render', label: '前台渲染' },
  { id: 'iframe', label: 'iframe 接入' },
  { id: 'integrate', label: '接入方式' }
]

interface ThemePreset {
  id: string
  label: string
  light: string
  dark: string
}

/** 代码配色预设：亮/暗各取一个 Shiki 主题 */
const codeThemePresets: ThemePreset[] = [
  { id: 'github', label: 'GitHub', light: 'github-light', dark: 'github-dark' },
  { id: 'min', label: 'Min', light: 'min-light', dark: 'min-dark' },
  { id: 'vitesse', label: 'Vitesse', light: 'vitesse-light', dark: 'vitesse-dark' },
  { id: 'one', label: 'One', light: 'one-light', dark: 'one-dark-pro' },
  { id: 'nord', label: 'Nord', light: 'nord', dark: 'nord' },
  { id: 'dracula', label: 'Dracula', light: 'dracula-soft', dark: 'dracula' },
  { id: 'catppuccin', label: 'Catppuccin', light: 'catppuccin-latte', dark: 'catppuccin-mocha' },
  { id: 'solarized', label: 'Solarized', light: 'solarized-light', dark: 'solarized-dark' },
  { id: 'everforest', label: 'Everforest', light: 'everforest-light', dark: 'everforest-dark' },
  { id: 'tokyo', label: 'Tokyo Night', light: 'snazzy-light', dark: 'tokyo-night' }
]

/** Mermaid 只内置五种主题，这里给亮暗各配一个 */
const mermaidThemePresets: ThemePreset[] = [
  { id: 'default', label: '默认', light: 'default', dark: 'dark' },
  { id: 'forest', label: '森林', light: 'forest', dark: 'forest' },
  { id: 'neutral', label: '中性', light: 'neutral', dark: 'neutral' },
  { id: 'base', label: '基础', light: 'base', dark: 'base' },
  { id: 'dark', label: '暗色', light: 'neutral', dark: 'dark' }
]

const tab = ref<TabId>('editor')
const theme = ref<'light' | 'dark'>('light')
const codeThemeKey = ref(codeThemePresets[0].id)
const mermaidThemeKey = ref(mermaidThemePresets[0].id)
const markdown = ref(demoMarkdown)
const result = ref<RenderResult | null>(null)
const toast = ref('')
const renderArticle = ref<HTMLElement | null>(null)
const renderToc = ref<HTMLElement | null>(null)

const iframeEl = ref<HTMLIFrameElement | null>(null)
const iframeState = ref('等待 iframe 握手…')
const iframeValue = ref('')

const iframeProtocol = `// 宿主 → iframe
{ type: 'momark:init',     payload: { markdown, theme } }
{ type: 'momark:setValue', payload: { markdown } }
{ type: 'momark:setTheme', payload: { theme } }
{ type: 'momark:upload-result', requestId, payload: { url } }

// iframe → 宿主
{ type: 'momark:ready' }
{ type: 'momark:change', payload: { markdown } }
{ type: 'momark:save',   payload: { id, title, markdown } }
{ type: 'momark:upload-request', requestId, payload: { file, kind } }`

let toastTimer: ReturnType<typeof setTimeout> | undefined
let stopReading: (() => void) | null = null
let iframeReady = false

const snippets = [
  {
    id: 'vue',
    tag: '后台编辑器',
    title: 'Vue 3 组件',
    hint: 'v-model 回填 Markdown；save 事件同时拿到 htmlBody，存库后前台交给 SDK 渲染。',
    code: `<script setup lang="ts">
import { ref } from 'vue'
import { MomarkEditor } from '@momark/editor'

const markdown = ref(post.markdown)   // 启动时用接口数据回填
const title = ref(post.title)

function save(payload: { markdown: string; htmlBody?: string }) {
  return fetch('/admin/api/posts/1', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  })
}
${'</' + 'script>'}

<template>
  <MomarkEditor
    v-model="markdown"
    :title="title"
    save-format="htmlBody"
    theme="auto"
    @save="save"
  />
</template>`
  },
  {
    id: 'element',
    tag: '脚本接入',
    title: 'Web Component',
    hint: 'PHP / Java 后台把 js、css 和 langs 目录一起部署，save-format 决定保存时回传哪种 HTML。',
    code: `<link rel="stylesheet" href="/momark/momark-editor.css">
<script type="module" src="/momark/momark-editor.js"><${'/'}script>

<momark-editor id="editor" theme="auto" save-format="htmlBody" style="height:680px"></momark-editor>

<script type="module">
const editor = document.getElementById('editor')
editor.setAttribute('title', post.title)
editor.setAttribute('value', post.markdown)

editor.uploadFile = async (file, kind) => {
  const form = new FormData()
  form.append('file', file)
  form.append('kind', kind)
  const res = await fetch('/api/upload', { method: 'POST', body: form })
  return (await res.json()).url
}

editor.addEventListener('momark:save', (event) => {
  // event.detail = { id, title, markdown, htmlBody }
  fetch('/api/posts/1', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(event.detail)
  })
})
${'</' + 'script>'}`
  },
  {
    id: 'ssr',
    tag: '前台渲染',
    title: '构建期 SSR',
    hint: '在 Node 侧产出 HTML，写进模板或静态文件，前台零 JS 也能读。',
    code: `import { render } from '@momark/core'

const { html, toc, meta, stats } = await render(markdown, {
  breaks: true
})

// 交给 Astro / EJS / ThinkPHP 模板
res.send(\`<article class="momark-prose">\${html}</article>\`)`
  },
  {
    id: 'sdk',
    tag: 'JS SDK',
    title: '一行脚本',
    hint: '任意页面引入 js、css 与 langs 目录，扫描 [data-momark] 自动渲染；语言按需加载。',
    code: `<link rel="stylesheet" href="/momark/momark.css">
<script type="module" src="/momark/momark.js"><${'/'}script>

<article data-momark>
# Hello Momark
正文……
</article>`
  },
  {
    id: 'iframe',
    tag: 'iframe 嵌入',
    title: '跨框架隔离',
    hint: '编辑器放在独立页面里，postMessage 双向同步；init 可指定 saveFormat，保存结果原样回传。',
    code: `<iframe src="/momark/embed.html"></iframe>

<script>
const frame = document.querySelector('iframe')

window.addEventListener('message', (event) => {
  if (event.source !== frame.contentWindow) return
  if (event.data.type === 'momark:ready') {
    frame.contentWindow.postMessage({
      type: 'momark:init',
      payload: { markdown, theme: 'light', saveFormat: 'htmlBody' }
    }, '*')
  }
  if (event.data.type === 'momark:save') {
    savePost(event.data.payload) // { markdown, htmlBody }
  }
})
${'</' + 'script>'}`
  }
]

function toggleTheme(): void {
  theme.value = theme.value === 'dark' ? 'light' : 'dark'
}

function applyTheme(): void {
  document.documentElement.dataset.theme = theme.value
}

/** 页面的滚动容器是 body（html 固定 overflow:hidden）；编辑器标签锁住页面滚动，其它标签放开 */
function syncPageScroll(value: TabId): void {
  const locked = value === 'editor'
  document.body.style.overflow = locked ? 'hidden' : 'auto'
  if (locked) document.body.scrollTop = 0
}

/** 渲染页目录跳转的滑动动画 */
function animatePageScroll(top: number): void {
  const body = document.body
  const max = Math.max(0, body.scrollHeight - body.clientHeight)
  const to = Math.min(max, Math.max(0, top))
  const from = body.scrollTop
  const distance = to - from
  if (Math.abs(distance) < 2) return
  const duration = Math.min(600, 200 + Math.abs(distance) * 0.12)
  const startAt = performance.now()
  const tick = (now: number): void => {
    const t = Math.min(1, (now - startAt) / duration)
    body.scrollTop = from + distance * (1 - Math.pow(1 - t, 3))
    if (t < 1) requestAnimationFrame(tick)
    else body.scrollTop = to
  }
  requestAnimationFrame(tick)
}

function jumpTo(id: string): boolean {
  // 编辑器里也有同名 id 的标题（且通常不可见），必须限定在渲染文章内查找
  const target = renderArticle.value?.querySelector<HTMLElement>(`#${CSS.escape(id)}`)
  if (!target) return false
  // 顶栏是 sticky 的，减去高度避免标题被遮住
  animatePageScroll(document.body.scrollTop + target.getBoundingClientRect().top - 72)
  history.replaceState(null, '', `#${id}`)
  return true
}

/** 文章内的锚点（内联目录、标题锚点、脚注等）也走滑动跳转 */
function onArticleClick(event: MouseEvent): void {
  const anchor = (event.target as Element | null)?.closest<HTMLAnchorElement>('a[href^="#"]')
  if (!anchor) return
  let id = anchor.hash.slice(1)
  try {
    id = decodeURIComponent(id)
  } catch {
    /* 编码异常按原文匹配 */
  }
  if (!id) return
  if (jumpTo(id)) event.preventDefault()
}

async function refreshRender(): Promise<void> {
  const momark = await getMomark()
  const codePreset =
    codeThemePresets.find((item) => item.id === codeThemeKey.value) ?? codeThemePresets[0]
  const mermaidPreset =
    mermaidThemePresets.find((item) => item.id === mermaidThemeKey.value) ?? mermaidThemePresets[0]
  result.value = await momark.render(markdown.value, {
    codeTheme: { light: codePreset.light, dark: codePreset.dark },
    mermaidTheme: { light: mermaidPreset.light, dark: mermaidPreset.dark }
  })
  await nextTick()
  if (renderArticle.value) enhance(renderArticle.value)
  stopReading?.()
  stopReading = null
  if (renderArticle.value) {
    stopReading = observeReading({
      article: renderArticle.value,
      toc: renderToc.value,
      progress: true
    })
  }
}

function postToIframe(type: string, payload?: unknown): void {
  iframeEl.value?.contentWindow?.postMessage({ type, payload }, '*')
}

function syncIframe(): void {
  if (!iframeReady) return
  postToIframe('momark:init', { markdown: markdown.value, theme: theme.value })
}

function pushDemoToIframe(): void {
  postToIframe('momark:setValue', { markdown: demoMarkdown })
  iframeState.value = '已推送示例内容到 iframe'
}

function pushThemeToIframe(): void {
  postToIframe('momark:setTheme', { theme: theme.value })
  iframeState.value = `已同步主题：${theme.value}`
}

function onIframeMessage(event: MessageEvent): void {
  if (!iframeEl.value || event.source !== iframeEl.value.contentWindow) return
  const data = event.data as { type?: string; payload?: any; requestId?: string }
  if (!data || typeof data.type !== 'string') return

  if (data.type === 'momark:ready') {
    iframeReady = true
    iframeState.value = 'iframe 已就绪，发送 init'
    postToIframe('momark:init', { markdown: markdown.value, theme: theme.value })
    return
  }
  if (data.type === 'momark:change') {
    iframeValue.value = String(data.payload?.markdown ?? '')
    iframeState.value = `内容已同步 · ${iframeValue.value.length} 字符`
    return
  }
  if (data.type === 'momark:save') {
    iframeState.value = `iframe 请求保存《${data.payload?.title ?? '未命名'}》`
    return
  }
  if (data.type === 'momark:upload-request') {
    const file = data.payload?.file as File | undefined
    if (!file || !data.requestId) return
    const reader = new FileReader()
    reader.onload = () => {
      iframeEl.value?.contentWindow?.postMessage(
        { type: 'momark:upload-result', requestId: data.requestId, payload: { url: reader.result } },
        '*'
      )
    }
    reader.readAsDataURL(file)
  }
}

function onSave(payload: { title: string }): void {
  toast.value = `已保存《${payload.title}》到本地演示`
  clearTimeout(toastTimer)
  toastTimer = setTimeout(() => {
    toast.value = ''
  }, 2200)
}

watch(theme, (value) => {
  applyTheme()
  postToIframe('momark:setTheme', { theme: value })
  if (tab.value === 'render') void refreshRender()
})
watch(tab, (value) => {
  syncPageScroll(value)
  if (value === 'render') void refreshRender()
})
watch([codeThemeKey, mermaidThemeKey], () => {
  if (tab.value === 'render') void refreshRender()
})
watch(markdown, () => {
  if (tab.value === 'render') void refreshRender()
})

onMounted(async () => {
  applyTheme()
  syncPageScroll(tab.value)
  window.addEventListener('message', onIframeMessage)
  await refreshRender()
})

onBeforeUnmount(() => {
  window.removeEventListener('message', onIframeMessage)
  stopReading?.()
  stopReading = null
  clearTimeout(toastTimer)
})
</script>

<style scoped>
.app {
  min-height: 100vh;
  background: var(--momark-bg);
  color: var(--momark-text);
  font-family: var(--momark-sans);
  transition: background-color .3s ease, color .3s ease;
}

.topbar {
  position: sticky;
  top: 0;
  z-index: 40;
  box-sizing: border-box;
  display: flex;
  align-items: center;
  gap: 20px;
  height: 56px;
  padding: 0 22px;
  border-bottom: 1px solid var(--momark-line);
  background: color-mix(in oklch, var(--momark-bg) 82%, transparent);
  backdrop-filter: blur(18px) saturate(160%);
  -webkit-backdrop-filter: blur(18px) saturate(160%);
}

.brand {
  display: flex;
  align-items: center;
  gap: 9px;
  font-weight: 650;
  letter-spacing: -.01em;
}

.brand__mark {
  display: grid;
  place-items: center;
  width: 26px;
  height: 26px;
  border-radius: 8px;
  overflow: hidden;
}

.brand__mark img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}

.brand__name { font-size: 15px; }

.brand__badge {
  padding: 1px 6px;
  border: 1px solid var(--momark-line);
  border-radius: 999px;
  color: var(--momark-text-soft);
  font-size: 10px;
  font-weight: 500;
}

.tabs {
  display: flex;
  gap: 2px;
  padding: 3px;
  border: 1px solid var(--momark-line);
  border-radius: 9px;
  background: color-mix(in oklch, var(--momark-text) 4%, transparent);
}

.tabs__item {
  padding: 5px 14px;
  border: 0;
  border-radius: 6px;
  background: transparent;
  color: var(--momark-text-soft);
  font: inherit;
  font-size: 12.5px;
  cursor: pointer;
  transition: background-color .16s ease, color .16s ease;
}

.tabs__item:hover { color: var(--momark-text); }

.tabs__item.is-active {
  background: var(--momark-card-solid);
  color: var(--momark-text);
  box-shadow: 0 1px 4px -2px rgba(0, 0, 0, .35);
}

.theme-toggle {
  margin-left: auto;
  padding: 6px 12px;
  border: 1px solid var(--momark-line);
  border-radius: 8px;
  background: transparent;
  color: var(--momark-text-soft);
  font: inherit;
  font-size: 12px;
  cursor: pointer;
}

.theme-toggle:hover { color: var(--momark-text); border-color: var(--momark-primary); }

.editor-stage {
  box-sizing: border-box;
  height: calc(100vh - 56px);
  min-height: 0;
  padding: 8px 10px 10px;
}
/* 编辑器随窗口高度自适应，撑破 shell 自带的 620px 下限，页面不出现滚动 */
.editor-stage :deep(.momark-editor-shell) {
  min-height: 0;
}

.render-stage {
  box-sizing: border-box;
  display: grid;
  grid-template-columns: minmax(0, 1fr) 236px;
  gap: 24px;
  align-items: start;
  width: 100%;
  max-width: 1180px;
  margin: 0 auto;
  padding: 34px 24px 220px;
}

.render-theme-bar {
  grid-column: 1 / -1;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px 20px;
  padding: 10px 16px;
  border: 1px solid var(--momark-card-border);
  border-radius: var(--momark-radius);
  background: var(--momark-card);
  backdrop-filter: blur(14px);
  -webkit-backdrop-filter: blur(14px);
}

.render-theme-bar__group {
  display: flex;
  align-items: center;
  gap: 8px;
}

.render-theme-bar__label {
  color: var(--momark-text-soft);
  font-size: 12px;
  letter-spacing: .04em;
}

.render-theme-bar__select {
  padding: 5px 9px;
  border: 1px solid var(--momark-line);
  border-radius: 7px;
  background: var(--momark-card-solid);
  color: var(--momark-text);
  font: inherit;
  font-size: 12px;
  cursor: pointer;
}

.render-theme-bar__select:hover { border-color: var(--momark-primary); }

.render-theme-bar__select:focus-visible {
  outline: 2px solid var(--momark-primary);
  outline-offset: 1px;
}

.render-theme-bar__hint {
  margin: 0 0 0 auto;
  color: var(--momark-text-soft);
  font-size: 11.5px;
}

.momark-toc__empty {
  margin: 0;
  color: var(--momark-text-soft);
  font-size: 12px;
}

.momark-toc__stats {
  display: flex;
  justify-content: space-between;
  margin-top: 16px;
  padding-top: 12px;
  border-top: 1px solid var(--momark-line);
  color: var(--momark-text-soft);
  font-size: 11.5px;
}

.integrate-stage {
  box-sizing: border-box;
  width: 100%;
  max-width: 980px;
  margin: 0 auto;
  padding: 34px 24px 90px;
}

.stage-intro {
  margin: 0 0 22px;
  color: var(--momark-text-soft);
  font-size: 14px;
  line-height: 1.8;
}

.snippet {
  margin-bottom: 20px;
  overflow: hidden;
  border: 1px solid var(--momark-card-border);
  border-radius: var(--momark-radius);
  background: var(--momark-card);
  backdrop-filter: blur(14px);
  -webkit-backdrop-filter: blur(14px);
}

.snippet__head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
  padding: 18px 20px 14px;
  border-bottom: 1px solid var(--momark-line);
}

.snippet__title {
  margin: 0 0 4px;
  font-size: 15px;
  font-weight: 650;
}

.snippet__hint {
  margin: 0;
  color: var(--momark-text-soft);
  font-size: 12.5px;
  line-height: 1.6;
}

.snippet__tag {
  flex: 0 0 auto;
  padding: 3px 9px;
  border: 1px solid var(--momark-line);
  border-radius: 999px;
  color: var(--momark-text-soft);
  font-size: 10.5px;
  letter-spacing: .06em;
}

.snippet__code {
  margin: 0;
  padding: 18px 20px;
  overflow-x: auto;
  background: var(--momark-code-bg);
  color: var(--momark-text);
  font-family: var(--momark-mono);
  font-size: 12.5px;
  line-height: 1.75;
  tab-size: 2;
}

.toast {
  position: fixed;
  right: 24px;
  bottom: 24px;
  z-index: 60;
  padding: 10px 16px;
  border: 1px solid var(--momark-card-border);
  border-radius: 10px;
  background: var(--momark-card-solid);
  color: var(--momark-text);
  font-size: 12.5px;
  box-shadow: var(--momark-shadow);
}

.iframe-stage {
  box-sizing: border-box;
  display: grid;
  grid-template-columns: minmax(0, 1fr) 280px;
  gap: 20px;
  align-items: start;
  width: 100%;
  max-width: 1180px;
  margin: 0 auto;
  padding: 22px 24px 80px;
}

.iframe-panel {
  overflow: hidden;
  border: 1px solid var(--momark-card-border);
  border-radius: var(--momark-radius);
  background: var(--momark-card);
  backdrop-filter: blur(14px);
  -webkit-backdrop-filter: blur(14px);
}

.iframe-panel__head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
  padding: 16px 20px 12px;
  border-bottom: 1px solid var(--momark-line);
}

.iframe-panel__title {
  margin: 0 0 4px;
  font-size: 15px;
  font-weight: 650;
}

.iframe-panel__hint {
  margin: 0;
  color: var(--momark-text-soft);
  font-size: 12.5px;
  line-height: 1.6;
}

.iframe-panel__hint code {
  padding: 1px 5px;
  border-radius: 4px;
  background: var(--momark-inline-code);
  font-family: var(--momark-mono);
  font-size: 11.5px;
}

.iframe-panel__frame {
  display: block;
  width: 100%;
  height: calc(100vh - 232px);
  min-height: 520px;
  border: 0;
  background: transparent;
}

.iframe-side {
  padding: 16px 18px;
  border: 1px solid var(--momark-card-border);
  border-radius: var(--momark-radius);
  background: var(--momark-card);
}

.iframe-side__status {
  margin: 0 0 12px;
  color: var(--momark-text);
  font-size: 12.5px;
  line-height: 1.6;
}

.iframe-side__action {
  display: block;
  width: 100%;
  margin-bottom: 8px;
  padding: 7px 12px;
  border: 1px solid var(--momark-line);
  border-radius: 8px;
  background: transparent;
  color: var(--momark-text-soft);
  font: inherit;
  font-size: 12.5px;
  cursor: pointer;
}

.iframe-side__action:hover {
  color: var(--momark-primary);
  border-color: var(--momark-primary);
}

.iframe-side__label {
  margin: 16px 0 8px;
  color: var(--momark-text-soft);
  font-size: 10.5px;
  letter-spacing: .14em;
  text-transform: uppercase;
}

.iframe-side__code {
  margin: 0;
  padding: 12px;
  overflow-x: auto;
  border-radius: 8px;
  background: var(--momark-code-bg);
  font-family: var(--momark-mono);
  font-size: 11px;
  line-height: 1.7;
}

@media (max-width: 900px) {
  .render-stage { grid-template-columns: minmax(0, 1fr); }
  .iframe-stage { grid-template-columns: minmax(0, 1fr); }
  .momark-toc { position: static; max-height: none; }
  .topbar { gap: 12px; padding: 0 14px; }
  .brand__badge { display: none; }
}

@media (max-width: 720px) {
  .topbar {
    height: 48px;
    gap: 8px;
    padding: 0 10px;
  }
  .brand__mark {
    width: 22px;
    height: 22px;
    border-radius: 6px;
  }
  .brand__name { font-size: 13px; }
  .tabs {
    flex: 1 1 auto;
    min-width: 0;
    overflow-x: auto;
    padding: 2px;
  }
  .tabs__item {
    flex: 0 0 auto;
    padding: 6px 9px;
    font-size: 11px;
    white-space: nowrap;
  }
  .theme-toggle {
    padding: 6px 9px;
    font-size: 11px;
  }
  .editor-stage {
    height: calc(100vh - 48px);
    height: calc(100dvh - 48px);
    min-height: 0;
    padding: 0;
  }
  .render-stage {
    padding: 12px 10px 200px;
    gap: 16px;
  }
  .render-theme-bar {
    gap: 8px 12px;
    padding: 8px 12px;
  }
  .render-theme-bar__hint { display: none; }
  .integrate-stage { padding: 12px 10px 60px; }
  .stage-intro { margin-bottom: 14px; font-size: 13px; }
  .snippet__head { flex-wrap: wrap; gap: 8px; padding: 14px 14px 10px; }
  .snippet__code { padding: 14px; font-size: 12px; }
  .momark-toc {
    padding: 16px;
    border-radius: 14px;
  }
}
</style>
