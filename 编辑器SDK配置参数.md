# Momark 编辑器 SDK 配置参数

本文只讲「能配什么」，不涉及内部实现。按接入方式分成：Vue 组件、Web Component、iframe、前台渲染 SDK、CSS 变量。

---

## 1. 接入方式一览

| 接入方式 | 适用场景 | 对外入口 |
| --- | --- | --- |
| Vue 组件 | Vue 3 后台 | `<MomarkEditor>` 的 props / emits |
| Web Component | PHP / Java / 静态页 | `<momark-editor>` 的 attribute / property / 事件 |
| iframe | React、其他框架、完全隔离 | postMessage 协议 |
| 前台渲染 SDK | 博客前台只读展示 | `Momark.render()` / `autoRender()` |

---

## 2. Vue 组件参数（`<MomarkEditor>`）

### 2.1 props

| 参数 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `modelValue` | `string` | `''` | Markdown 原文，配合 `v-model` 双向绑定 |
| `theme` | `'light' \| 'dark' \| 'auto'` | `'auto'` | `auto` 跟随系统 `prefers-color-scheme` |
| `title` | `string` | `''` | 文稿标题；未传或为空时标题栏中间留空 |
| `placeholder` | `string` | `'从这里开始书写…'` | 编辑区为空时的占位文案 |
| `upload` | `(file: File, kind: MomarkUploadKind) => Promise<string> \| string` | `undefined` | 文件上传适配器，返回可写入 Markdown 的 URL |
| `saveFormat` | `'md' \| 'html' \| 'both'` | `'md'` | 点保存时回传的内容：仅 Markdown / 仅渲染后的 HTML / 两者都回传 |

`MomarkUploadKind` 取值：

| 值 | 对应插入菜单 | 插入结果 |
| --- | --- | --- |
| `image` | 图片 | `![alt](url)`（粘贴 / 拖拽也固定为 `image`） |
| `audio` | 音频 | `<audio controls src="url">` |
| `video` | 视频 | `<video controls src="url">` |
| `pdf` | pdf | `[文件名](url)`，预览侧渲染成文件卡片 |
| `word` | word | `[文件名](url)`，预览侧渲染成文件卡片 |
| `file` | 其他文件 | `[文件名](url)`，预览侧渲染成文件卡片 |

未注入 `upload` 时不会真的上传，只在光标处插入占位路径 `uploads/<URL 编码后的文件名>`。

### 2.2 emits

| 事件 | 参数 | 触发时机 |
| --- | --- | --- |
| `update:modelValue` | `(markdown: string)` | 内容变化，`v-model` 使用 |
| `change` | `(markdown: string)` | 内容变化，便于监听 |
| `save` | `{ id: string; title: string; markdown: string; html?: string }` | 点击保存；`saveFormat` 含 `html` 时附带 `html`。未传 `title` 时回落为 `Momark` |

`saveFormat` 取值：

| 值 | `save` 回调内容 | 说明 |
| --- | --- | --- |
| `md` | `markdown` | 默认，立即回调，不做额外渲染 |
| `html` | `markdown` + `html` | 先把正文渲染成完整 HTML 文档（图表已静态化），再回调 |
| `both` | `markdown` + `html` | 同上，Markdown 和 HTML 一起拿到 |

`html` 是带内联样式、可直接另存为 `.html` 打开的单文件文档；生成过程与「导出 HTML」一致，耗时取决于文档里图表数量，期间状态栏会显示「正在生成 HTML…」。

### 2.3 示例

```vue
<script setup lang="ts">
import { ref } from 'vue'
import { MomarkEditor } from '@momark/editor'

const markdown = ref('# 开始书写')

async function upload(file: File, kind: string) {
  if (kind === 'image' && file.size > 5 * 1024 * 1024) throw new Error('图片过大')
  const form = new FormData()
  form.append('file', file)
  form.append('kind', kind)
  const res = await fetch('/api/upload', { method: 'POST', body: form })
  return (await res.json()).url
}

function save(payload: { id: string; title: string; markdown: string; html?: string }) {
  return fetch(`/api/posts/${payload.id}/markdown`, {
    method: 'PUT',
    body: JSON.stringify(payload)
  })
}
</script>

<template>
  <MomarkEditor
    v-model="markdown"
    theme="auto"
    title="我的草稿"
    placeholder="写点什么…"
    save-format="both"
    :upload="upload"
    @save="save"
  />
</template>
```

---

## 3. Web Component 参数（`<momark-editor>`）

### 3.1 attributes

只监听这四个属性，改动后实时生效：

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `value` | `string` | `''` | Markdown 原文（等价的初始化方式） |
| `theme` | `'light' \| 'dark' \| 'auto'` | `'auto'` | 主题 |
| `title` | `string` | `''` | 标题栏文案 |
| `save-format` | `'md' \| 'html' \| 'both'` | `'md'` | 保存时回传的内容格式 |

`placeholder` 不能通过 attribute 设置，使用组件默认值。

### 3.2 property

| 属性 | 类型 | 说明 |
| --- | --- | --- |
| `uploadFile` | `(file: File, kind: MomarkUploadKind) => Promise<string> \| string` | 注入上传实现，同 Vue 的 `upload` |
| `saveFormat` | `'md' \| 'html' \| 'both'` | 保存格式，等价于 `save-format` attribute |

### 3.3 事件

| 事件 | `event.detail` |
| --- | --- |
| `momark:change` | `{ markdown: string }` |
| `momark:save` | `{ id: string; title: string; markdown: string; html?: string }` |

### 3.4 示例

```html
<link rel="stylesheet" href="/momark/momark-editor.css">
<script type="module" src="/momark/momark-editor.js"></script>

<momark-editor id="editor" theme="auto" title="文章编辑" style="height:680px"></momark-editor>

<script type="module">
  const editor = document.getElementById('editor')
  editor.setAttribute('value', markdown)

  editor.uploadFile = async (file, kind) => {
    const form = new FormData()
    form.append('file', file)
    form.append('kind', kind)
    const res = await fetch('/api/upload', { method: 'POST', body: form })
    return (await res.json()).url
  }

  editor.addEventListener('momark:save', (event) => {
    fetch(`/api/posts/${event.detail.id}/markdown`, {
      method: 'PUT',
      body: JSON.stringify(event.detail)
    })
  })
</script>
```

---

## 4. iframe 协议参数

编辑器跑在独立页面里，宿主与 iframe 通过 postMessage 通信。

### 4.1 宿主 → iframe

| 消息 | payload | 说明 |
| --- | --- | --- |
| `momark:init` | `{ markdown: string; theme: 'light' \| 'dark'; saveFormat?: 'md' \| 'html' \| 'both' }` | 初始化内容、主题与保存格式 |
| `momark:setValue` | `{ markdown: string }` | 外部改写内容 |
| `momark:setTheme` | `{ theme: 'light' \| 'dark' }` | 切换主题 |
| `momark:setSaveFormat` | `{ saveFormat: 'md' \| 'html' \| 'both' }` | 运行时切换保存格式 |
| `momark:upload-result` | `{ url: string }` 或 `{ error: string }` | 回传上传结果，`requestId` 必须与请求一致 |

### 4.2 iframe → 宿主

| 消息 | payload | 说明 |
| --- | --- | --- |
| `momark:ready` | 无 | 编辑器就绪 |
| `momark:change` | `{ markdown: string }` | 内容变化 |
| `momark:save` | `{ id: string; title: string; markdown: string; html?: string }` | 保存 |
| `momark:upload-request` | `{ file: File; kind: MomarkUploadKind; name: string; size: number; type: string }` | 请求宿主上传，宿主需用同一 `requestId` 回 `momark:upload-result` |

上传超时时间为 30 秒。

---

## 5. 编辑器内部固定项（无法通过参数修改）

以下配置写死在编辑器里，接入方只能通过换源或二次开发调整：

| 项目 | 固定值 |
| --- | --- |
| 预览渲染安全策略 | `allowHtml: true`，白名单 `['style', 'iframe']` |
| 首屏视图模式 | `split`（可在编辑 / 分屏 / 预览之间切换） |
| 代码主题 | 8 套预设（GitHub、GitHub Dimmed、One、Vitesse、Catppuccin、Material、Rosé Pine、Everforest），工具栏切换，写入 localStorage |
| 图表 / 文件预览资源 | abcjs、Graphviz、ECharts、JSZip、docx-preview、xlsx、pptx-preview 均使用包内固定地址 |
| draw.io 资源目录 | 构建期常量 `DRAWIO_BASE_URL` |

如果后台需要不同的安全策略或主题，建议不用现成编辑器，直接用下面的核心渲染能力自行组装。

---

## 6. 前台渲染 SDK（`@momark/sdk`）

引入后会自动扫描并渲染 `[data-momark]` 节点，同时暴露 `window.Momark`。

### 6.1 API

| API | 签名 | 说明 |
| --- | --- | --- |
| `Momark.render` | `(target: string \| Element, markdown: string, options?: MomarkOptions) => Promise<RenderResult>` | 渲染进容器，自动加 `momark-prose` 类 |
| `Momark.autoRender` | `(root?: ParentNode) => Promise<void>` | 扫描 `[data-momark]`，支持 `data-src` 拉取远端 md |
| `Momark.enhance` | `(root?: ParentNode) => void` | 补齐复制按钮、图片灯箱、脚注跳转等交互 |
| `Momark.applyTheme` | `(theme: 'light' \| 'dark' \| 'auto') => void` | 给 `documentElement` 写 `data-theme` |

`RenderResult` 字段：`html`、`toc`、`meta`、`frontmatter`、`stats`、`title`。

### 6.2 自动渲染的 data 属性

| 属性 | 说明 |
| --- | --- |
| `data-momark` | 标记该节点需要渲染 |
| `data-src` | 远端 Markdown 地址，指定后忽略节点内文本 |
| `data-markdown` | 直接内联 Markdown 原文 |
| `data-momark="done"` | 渲染完成后自动写入的标记，避免重复渲染 |

### 6.3 `MomarkOptions` 全量参数

| 参数 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `allowHtml` | `boolean` | `true` | 是否放行 Markdown 里的原始 HTML（最终仍受净化层约束） |
| `htmlWhiteList` | `string[]` | `[]` | 额外放行的标签，如 `['style', 'iframe']`；非空时自动开启 HTML 解析 |
| `breaks` | `boolean` | `true` | GFM 单换行转 `<br>` |
| `highlight` | `boolean` | `true` | Shiki 代码高亮 |
| `sanitize` | `boolean` | `true` | 输出净化 |
| `externalLinks` | `boolean` | `true` | 外链自动补 `target` / `rel` |
| `customRules` | `string` | `''` | 代码块之外的逐行替换，格式 `原文=>替换值`（每行一条） |
| `math` | `boolean` | `true` | KaTeX：`$行内$`、`$$块级$$` |
| `drawio` | `boolean` | `true` | 渲染 ` ```drawio ` 代码块 |
| `drawioEditable` | `boolean` | `false` | 是否显示 draw.io「编辑」按钮（仅后台用） |
| `drawioBaseUrl` | `string` | `'/drawio'` | 静态资源目录（viewer、styles、stencils） |
| `drawioEditorUrl` | `string` | `` `${drawioBaseUrl}/index.html` `` | draw.io 编辑器页面地址 |
| `abcjsUrl` | `string` | jsDelivr `abcjs@6` | 简谱渲染脚本 |
| `graphvizUrl` | `string` | jsDelivr `@viz-js/viz@3` | Graphviz WASM 模块 |
| `echartsUrl` | `string` | jsDelivr `echarts@5` | ` ```chart ` 图表脚本 |
| `jszipUrl` | `string` | jsDelivr `jszip@3.10.1` | docx-preview 依赖 |
| `docxPreviewUrl` | `string` | jsDelivr `docx-preview@0.3.2` | Word 文件卡片预览 |
| `xlsxUrl` | `string` | jsDelivr `xlsx@0.18.5` | Excel 文件卡片预览 |
| `pptxPreviewUrl` | `string` | jsDelivr `pptx-preview@1.0.7` | PPT 文件卡片预览 |
| `codeTheme` | `{ light: string; dark: string }` | `{ light: 'github-light', dark: 'github-dark' }` | Shiki 亮 / 暗主题名 |
| `mermaidTheme` | `{ light: string; dark: string }` | `{ light: 'default', dark: 'dark' }` | Mermaid 主题 |
| `extensions` | `MomarkExtensions` | 全部 `true` | 扩展语法开关，见下表 |

`extensions` 可单独关闭：

| 字段 | 控制语法 |
| --- | --- |
| `mark` | `==高亮==` |
| `sup` | `X^2^` 上标 |
| `sub` | `H~2~O` 下标 |
| `emoji` | `:smile:` |
| `footnote` | 脚注 |
| `taskLists` | 任务列表 |
| `attrs` | 属性块 `{...}` |
| `deflist` | 定义列表 |

### 6.4 示例

```ts
import { render } from '@momark/sdk'

await render('#article', '# 标题\n\n正文', {
  breaks: false,
  codeTheme: { light: 'one-light', dark: 'one-dark-pro' },
  extensions: { mark: false },
  drawioBaseUrl: '/static/drawio',
  highlight: false
})
```

### 6.5 核心包 `@momark/core`

| API | 签名 | 说明 |
| --- | --- | --- |
| `createMomark` | `(options?: MomarkOptions) => Promise<MomarkInstance>` | 创建独立实例 |
| `getMomark` | `(options?: MomarkOptions) => Promise<MomarkInstance>` | 单例，首次传入的 options 生效 |
| `render` | `(source: string, options?: MomarkOptions) => Promise<RenderResult>` | 纯渲染，不写 DOM |
| `enhance` | `(root?: ParentNode, options?: MomarkEnhanceOptions) => void` | 浏览器端交互增强 |
| `observeReading` | `(options: ReadingOptions) => () => void` | 目录高亮 + 阅读进度，返回清理函数 |
| `editDrawio` | `(options: DrawioEditOptions) => Promise<DrawioEditResult \| null>` | 打开 draw.io 编辑器，取消返回 `null` |

实例方法 `instance.render(source, override?)` 支持逐次覆盖 `MomarkOptions`（如每次渲染换 `codeTheme`）。

`MomarkEnhanceOptions`：`drawioEditable`、`drawioBaseUrl`、`abcjsUrl`、`graphvizUrl`、`echartsUrl`、`jszipUrl`、`docxPreviewUrl`、`xlsxUrl`、`pptxPreviewUrl`。

`ReadingOptions`：

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `article` | `Element` | 正文容器，必填 |
| `toc` | `Element \| null` | 目录容器，用于滚动高亮 |
| `progress` | `boolean` | 是否显示顶部阅读进度条 |

---

## 7. CSS 变量

主题全部走 CSS 变量，在任意祖先选择器覆盖即可。

### 7.1 前台阅读主题（`aemeath.css`）

| 变量 | 作用 |
| --- | --- |
| `--momark-hue` | 主色色相（OKLCH），默认 `210` |
| `--momark-primary` / `--momark-primary-soft` | 主色与浅主色 |
| `--momark-bg` | 页面背景 |
| `--momark-card` / `--momark-card-solid` / `--momark-card-border` | 卡片背景与描边 |
| `--momark-text` / `--momark-text-soft` | 正文与次要文字 |
| `--momark-line` | 分割线 |
| `--momark-code-bg` / `--momark-inline-code` | 代码块与行内代码背景 |
| `--momark-shadow` | 卡片阴影 |
| `--momark-radius` / `--momark-radius-sm` | 圆角 |
| `--momark-sans` / `--momark-serif` / `--momark-mono` | 字体栈 |

### 7.2 编辑器主题（`momark.css`）

| 变量 | 作用 |
| --- | --- |
| `--momark-wallpaper` | 桌面壁纸背景 |
| `--momark-wallpaper-brightness` / `--momark-wallpaper-blur` / `--momark-wallpaper-saturate` / `--momark-wallpaper-dim` | 壁纸滤镜 |
| `--momark-panel-solid` | 面板不透明底色 |
| `--momark-border` / `--momark-border-strong` | 描边 |
| `--momark-text` / `--momark-text-dim` / `--momark-text-faint` | 三级文字 |
| `--momark-accent` / `--momark-accent-soft` / `--momark-hover` | 强调色与悬停色 |
| `--momark-shadow` / `--momark-window-shadow` / `--momark-window-border` | 窗口阴影与描边 |
| `--momark-radius` / `--momark-blur` | 圆角与毛玻璃半径 |
| `--momark-sans` / `--momark-serif` / `--momark-mono` | 字体栈 |

亮 / 暗两套值分别定义在 `:root` 与 `[data-theme="dark"]` 下。

---

## 8. 本地持久化键

编辑器会把用户偏好写进 localStorage，清掉即可恢复默认：

| key | 内容 |
| --- | --- |
| `momark:layout` | 分屏比例 |
| `momark-editor-theme` | 编辑器界面主题 |
| `momark-code-theme` | 代码高亮主题 |
| `momark:toc-model` | 目录展开 / 收起 |
| `momark:recent-colors` | 最近使用的文字颜色 |

---

## 9. 快速选型建议

- 只要读写 Markdown、上传文件：用 Vue / Web Component，配 `upload` + `save` 足够。
- 需要完全隔离或非 JS 后台：走 iframe，宿主处理 `upload-request` 与 `save`。
- 只要前台展示：用 `@momark/sdk` 的 `render` 或 `[data-momark]` 自动渲染。
- 需要改安全策略、主题、资源 CDN：直接用 `@momark/core`，所有渲染参数都在 `MomarkOptions` 里。
