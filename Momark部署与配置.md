# Momark 部署与配置

## 目录

1. [接入方式一览](#s1)
2. [Vue 组件参数](#s2)
3. [Web Component 参数](#s3)
4. [iframe 协议参数](#s4)
5. [启动时导入 Markdown](#s5)
6. [渲染参数覆盖](#s6)
7. [前台渲染 SDK](#s7)
8. [CSS 变量](#s8)
9. [本地持久化键](#s9)
10. [部署要求](#s10)
11. [快速选型建议](#s11)

相关文档：[Momark 工具栏扩展规格](./Momark工具栏扩展规格.md) · [Momark Toolbar Extension Specification](./Momark-Toolbar-Extension-Specification.md)

---

## <a name="s1"></a>1. 接入方式一览

| 接入方式 | 适用场景 | 对外入口 |
| --- | --- | --- |
| Vue 组件 | Vue 3 后台 | `<MomarkEditor>` 的 props / emits |
| Web Component | PHP / Java / 静态页 | `<momark-editor>` 的 attribute / property / 事件 |
| iframe | React、其他框架、完全隔离 | postMessage 协议 |
| 前台渲染 SDK | 博客前台只读展示 | `Momark.render()` / `autoRender()` |

---

## <a name="s2"></a>2. Vue 组件参数（`<MomarkEditor>`）

### 2.1 props

| 参数 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `modelValue` | `string` | `''` | Markdown 原文，配合 `v-model` 双向绑定 |
| `theme` | `'light' \| 'dark' \| 'auto'` | `'auto'` | `auto` 跟随系统 `prefers-color-scheme`；切换时联动编辑器皮肤 |
| `title` | `string` | `''` | 文稿标题；未传或为空时标题栏中间留空 |
| `placeholder` | `string` | `'从这里开始书写…'` | 编辑区为空时的占位文案 |
| `upload` | `(file: File, kind: MomarkUploadKind) => Promise<string> \| string` | `undefined` | 文件上传适配器，返回可写入 Markdown 的 URL |
| `saveFormat` | `'md' \| 'html' \| 'htmlBody'` | `'md'` | 点保存时回传的内容：仅 markdown / 附带单文件 html / 附带待增强 htmlBody |
| `options` | `Partial<MomarkOptions>` | `undefined` | 覆盖预览与导出的渲染参数：安全策略、代码主题、图表资源地址、drawio 目录等 |
| `defaultMode` | `'edit' \| 'wysiwyg' \| 'split' \| 'preview'` | `'split'` | 首屏视图模式 |

`theme` 同时驱动编辑器皮肤：切到 `dark` 会自动选中「暗黑」皮肤，回到浅色会自动回到「亮色」。侧栏「主题」菜单始终提供全部 6 套皮肤，可随时手动改选。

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
| `save` | `{ id: string; title: string; markdown: string; html?: string; htmlBody?: string }` | 点击保存；`saveFormat` 为 `html` 时附带 `html`，为 `htmlBody` 时附带 `htmlBody`。未传 `title` 时回落为 `Momark` |

`saveFormat` 取值：

| 值 | `save` 回调内容 | 说明 |
| --- | --- | --- |
| `md` | `markdown` | 默认，立即回调，不做额外渲染 |
| `html` | `markdown` + `html` | 单文件 HTML，图表已烘焙成图片，可直接另存打开 |
| `htmlBody` | `markdown` + `htmlBody` | 仅正文片段，图表保留占位，跳过烘焙，存库后由前台 SDK 渲染 |

`html` 与 `htmlBody` 的区别：

| 字段 | 内容 | 适用场景 |
| --- | --- | --- |
| `html` | 带内联样式、图表已静态化为图片的完整文档 | 直接另存为 `.html`、邮件 / 归档 |
| `htmlBody` | 仅正文片段（不含 `<html>`、样式），图表保留占位结构 | 存库后前台用 `@momark/sdk` 的 `enhance` 挂载图表 |

示例：存库走 SDK 渲染时配 `save-format="htmlBody"`，一次拿到 `markdown` + `htmlBody`；需要归档文件时用 `save-format="html"` 或直接点工具栏的「导出 → HTML」。

落库建议：`markdown` 必须保存（它是编辑器的唯一可编辑源，下次启动靠它回填）；`html` / `htmlBody` 属于展示产物，二选一即可，缺失不影响再次编辑。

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

function save(payload: { id: string; title: string; markdown: string; htmlBody?: string }) {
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
    save-format="htmlBody"
    :upload="upload"
    @save="save"
  />
</template>
```

---

## <a name="s3"></a>3. Web Component 参数（`<momark-editor>`）

### 3.1 attributes

只监听这五个属性，改动后实时生效：

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `value` | `string` | `''` | Markdown 原文（等价的初始化方式） |
| `theme` | `'light' \| 'dark' \| 'auto'` | `'auto'` | 主题，同时联动编辑器皮肤 |
| `title` | `string` | `''` | 标题栏文案 |
| `save-format` | `'md' \| 'html' \| 'htmlBody'` | `'md'` | 保存时回传的内容格式 |
| `default-mode` | `'edit' \| 'wysiwyg' \| 'split' \| 'preview'` | `'split'` | 首屏视图模式 |

`placeholder` 不能通过 attribute 设置，使用组件默认值。

### 3.2 property

| 属性 | 类型 | 说明 |
| --- | --- | --- |
| `uploadFile` | `(file: File, kind: MomarkUploadKind) => Promise<string> \| string` | 注入上传实现，同 Vue 的 `upload` |
| `saveFormat` | `'md' \| 'html' \| 'htmlBody'` | 保存格式，等价于 `save-format` attribute |
| `renderOptions` | `Partial<MomarkOptions>` | 渲染参数覆盖，等价于 Vue 的 `options`；`default-mode` 同理可由 attribute 设置 |

### 3.3 事件

| 事件 | `event.detail` |
| --- | --- |
| `momark:change` | `{ markdown: string }` |
| `momark:save` | `{ id: string; title: string; markdown: string; html?: string; htmlBody?: string }` |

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

## <a name="s4"></a>4. iframe 协议参数

编辑器跑在独立页面里，宿主与 iframe 通过 postMessage 通信。

### 4.1 宿主 → iframe

| 消息 | payload | 说明 |
| --- | --- | --- |
| `momark:init` | `{ markdown: string; theme: 'light' \| 'dark'; saveFormat?: 'md' \| 'html' \| 'htmlBody'; defaultMode?: MomarkViewMode; options?: MomarkOptions }` | 初始化内容、主题、保存配置与渲染参数 |
| `momark:setValue` | `{ markdown: string }` | 外部改写内容 |
| `momark:setTheme` | `{ theme: 'light' \| 'dark' }` | 切换主题 |
| `momark:setSaveFormat` | `{ saveFormat: 'md' \| 'html' \| 'htmlBody' }` | 运行时切换保存格式 |
| `momark:upload-result` | `{ url: string }` 或 `{ error: string }` | 回传上传结果，`requestId` 必须与请求一致 |

### 4.2 iframe → 宿主

| 消息 | payload | 说明 |
| --- | --- | --- |
| `momark:ready` | `{ version: string }` | 编辑器就绪 |
| `momark:change` | `{ markdown: string }` | 内容变化 |
| `momark:save` | `{ id: string; title: string; markdown: string; html?: string; htmlBody?: string }` | 保存 |
| `momark:upload-request` | `{ file: File; kind: MomarkUploadKind; name: string; size: number; type: string }` | 请求宿主上传，宿主需用同一 `requestId` 回 `momark:upload-result` |

上传超时时间为 30 秒。

---

## <a name="s5"></a>5. 启动时导入 Markdown

编辑器只编辑 Markdown，`modelValue` / `value` 就是文稿源内容，没有「从 HTML 还原成 Markdown」的入口。因此持久化时必须同时保存 `markdown`，HTML 只是展示产物。

### 5.1 三种接入方式的导入写法

| 接入方式 | 导入方式 |
| --- | --- |
| Vue | `v-model` / `:model-value`，异步拉取后赋值 |
| Web Component | `el.setAttribute('value', markdown)` |
| iframe | `momark:init` 的 `markdown` 字段，或后续 `momark:setValue` |

```vue
<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { MomarkEditor } from '@momark/editor'

const markdown = ref('')
const title = ref('')
const loaded = ref(false)

onMounted(async () => {
  const post = await fetch('/api/posts/1').then((r) => r.json())
  title.value = post.title
  markdown.value = post.markdown
  loaded.value = true
})
</script>

<template>
  <MomarkEditor v-if="loaded" v-model="markdown" :title="title" save-format="htmlBody" />
</template>
```

```html
<!-- Web Component -->
<momark-editor id="editor" save-format="htmlBody"></momark-editor>
<script type="module">
  const post = await fetch('/api/posts/1').then((r) => r.json())
  const editor = document.getElementById('editor')
  editor.setAttribute('title', post.title)
  editor.setAttribute('value', post.markdown)
</script>
```

```js
// iframe
iframe.contentWindow.postMessage({
  type: 'momark:init',
  payload: {
    markdown: post.markdown,
    theme: 'light',
    saveFormat: 'htmlBody'
  }
}, '*')
```

### 5.2 注意事项

- `modelValue` 是受控属性：文章加载完成后再赋值会覆盖编辑器里当前内容，所以只在首次加载完成后赋值，别在用户编辑期间回写。
- 标题通过 `title` 传入；不传时标题栏中间留空。
- 保存落库时 `markdown` 必存，`html` / `htmlBody` 按 `saveFormat` 决定，详见上一节的保存配置。

---

## <a name="s6"></a>6. 渲染参数覆盖（`options` / `defaultMode`）

原先写死的配置现在都能由接入方覆盖。`options` 的字段与 `MomarkOptions` 完全一致，会合并进预览、所见模式、导出和保存的每一次渲染。

| 项目 | 配置方式 | 默认值 |
| --- | --- | --- |
| 预览渲染安全策略 | `options.allowHtml` / `options.htmlWhiteList` | `true` / `['style', 'iframe']`（编辑器内默认；`@momark/core` 与 SDK 默认 `[]`） |
| 首屏视图模式 | `defaultMode`（独立 prop，不在 `options` 里） | `split` |
| 代码主题 | `options.codeTheme = { light, dark }` | 工具栏本地偏好优先；从未选过时用 `github` 对 |
| 图表 / 文件预览资源 | `options.abcjsUrl`、`graphvizUrl`、`echartsUrl`、`jszipUrl`、`docxPreviewUrl`、`xlsxUrl`、`pptxPreviewUrl` | 包内固定地址 |
| draw.io 资源目录 | `options.drawioBaseUrl`（如需换编辑器页再加 `drawioEditorUrl`） | 构建期常量 `DRAWIO_BASE_URL` |
| 语法开关 | `options.extensions`、`breaks`、`math`、`highlight`、`sanitize`、`customRules` 等 | 与核心包一致 |

```vue
<MomarkEditor
  v-model="markdown"
  default-mode="preview"
  :options="{
    allowHtml: false,
    codeTheme: { light: 'one-light', dark: 'one-dark-pro' },
    drawioBaseUrl: '/static/drawio',
    echartsUrl: '/static/echarts.min.js'
  }"
/>
```

注意两点：

- 代码主题以用户在工具栏里的选择为最高优先级（写入 localStorage）；`options.codeTheme` 只作为「用户没选过」时的默认值。
- 安全策略放宽后仍会经过净化层，白名单之外的标签照样会被过滤。

Web Component 用 property 传对象：`el.renderOptions = { allowHtml: false }`，另有 `default-mode` attribute；iframe 在 `momark:init` 的 payload 里传 `options` 与 `defaultMode`。

---

## <a name="s7"></a>7. 前台渲染 SDK（`@momark/sdk`）

引入后会自动扫描并渲染 `[data-momark]` 节点，同时暴露 `window.Momark`。

### 7.1 API

| API | 签名 | 说明 |
| --- | --- | --- |
| `Momark.render` | `(target: string \| Element, markdown: string, options?: MomarkOptions) => Promise<RenderResult>` | 渲染进容器，自动加 `momark-prose` 类 |
| `Momark.autoRender` | `(root?: ParentNode) => Promise<void>` | 扫描 `[data-momark]`，支持 `data-src` 拉取远端 md |
| `Momark.enhance` | `(root?: ParentNode) => void` | 补齐复制按钮、图片灯箱、脚注跳转等交互 |
| `Momark.applyTheme` | `(theme: 'light' \| 'dark' \| 'auto') => void` | 给 `documentElement` 写 `data-theme` |

`RenderResult` 字段：`html`、`toc`、`meta`、`frontmatter`、`stats`、`title`。

### 7.2 自动渲染的 data 属性

| 属性 | 说明 |
| --- | --- |
| `data-momark` | 标记该节点需要渲染 |
| `data-src` | 远端 Markdown 地址，指定后忽略节点内文本 |
| `data-markdown` | 直接内联 Markdown 原文 |
| `data-momark="done"` | 渲染完成后自动写入的标记，避免重复渲染 |

### 7.3 `MomarkOptions` 全量参数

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

表里的 CDN 地址是 `@momark/core` 的兜底默认值。编辑器与 `@momark/sdk` 的发布产物会自动改为本地目录（与主 js 同级的 `abcjs/`、`graphviz/`、`echarts/`、`preview/`），无需手动配置；只有直接使用 core 或需要换源时才要显式传这些参数。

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

### 7.4 示例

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

### 7.5 核心包 `@momark/core`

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

## <a name="s8"></a>8. CSS 变量

主题全部走 CSS 变量，在任意祖先选择器覆盖即可。

### 8.1 前台阅读主题（`aemeath.css`）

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

### 8.2 编辑器主题（`momark.css`）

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

编辑器皮肤共 6 套：亮色、暗黑、晨雾、樱云、清新、护眼，由侧栏「主题」菜单切换，并随 `theme` 明暗自动联动（暗色 → 暗黑，浅色 → 亮色），切换偏好写入 localStorage `momark-editor-theme`。

---

## <a name="s9"></a>9. 本地持久化键

编辑器会把用户偏好写进 localStorage，清掉即可恢复默认：

| key | 内容 |
| --- | --- |
| `momark:layout` | 分屏比例 |
| `momark-editor-theme` | 编辑器界面主题 |
| `momark-code-theme` | 代码高亮主题 |
| `momark:toc-model` | 目录展开 / 收起 |
| `momark:recent-colors` | 最近使用的文字颜色 |

---

## <a name="s10"></a>10. 部署要求

| 文件 / 目录 | 说明 |
| --- | --- |
| `momark.js` / `momark.css` | 前台渲染 SDK |
| `momark-editor.js` / `momark-editor.css` | 后台编辑器（Web Component，Vue 内置） |
| `index.js` / `index.css` | 后台编辑器的 npm 版入口（Vue 外部化，需打包器使用） |
| `langs/` | 语言分块；SDK 包内同时包含 Shiki 主题分块 |
| `assets/` | 编辑器动态分块（含 Shiki 主题，文件名带 hash），必须与主 js 一起部署 |
| `drawio/`、`abcjs/`、`graphviz/`、`echarts/`、`preview/` | 编辑器自带资源，与 `momark-editor.js` 同级即可自动加载 |

- SDK 与编辑器入口都是 ESM，必须用 `<script type="module">` 引入
- `langs/` 必须与主 js 同级部署，缺失会导致对应语言或配色回退
- 前台渲染 drawio 需要站点可访问的 drawio 目录，默认 `/drawio`，可用 `options.drawioBaseUrl` 覆盖
- 发布包里的 drawio 是精简版：保留渲染 / 编辑、stencils、shapes、图片与中英文语言包，不包含 Java 服务端文件、模板图库和其他语言
- 不能直接双击 `index.html`（浏览器禁止 `file://` 加载 ES Module），需要本地或线上静态服务器
- 构建需要 Node.js 20.19+，运行时没有 Node 依赖

### 10.1 GitHub 部署

**方式一：从 Release 下载使用**

在 GitHub Release 页面下载对应的 zip，解压即可：

- `momark-demo-v*.zip`：演示站，双击 `start-demo.bat`（或 `node serve.mjs`）打开
- `momark-sdk-v*.zip`：只要前台渲染
- `momark-editor-v*.zip`：只要后台编辑器
- `momark-v*.zip`：完整包，各部分平铺在同一目录（共用一份 `drawio/`、`langs/`）

**方式二：部署到 GitHub Pages**

1. 解压 `momark-demo-v*.zip`，把里面的文件提交到仓库（或 `gh-pages` 分支）
2. 在部署根目录放一个空的 `.nojekyll` 文件，避免 Jekyll 改写静态资源
3. 仓库 Settings → Pages，Source 选择对应分支和目录
4. 访问 `https://<用户名>.github.io/<仓库名>/`

注意：

- 必须通过 HTTP(S) 访问，`file://` 打开会白屏（ES Module 限制）
- 站点放在子路径下也能正常工作，演示站构建使用相对路径
- Pages 有单文件 100MB 限制，当前产物最大的文件约 9MB，不会触发
- 自己的页面引用 SDK/编辑器时，静态资源同样要保持 `momark.js` 与 `langs/`、`drawio/` 等目录同级

### 10.2 npm 安装与接入

```bash
npm i @momark/editor   # 后台编辑器（依赖 @momark/core、@momark/theme，会自动安装）
npm i @momark/sdk      # 前台只读渲染（同样会自动安装 @momark/core、@momark/theme）
npm i @momark/core     # 构建期渲染，把 Markdown 直接产出 HTML
npm i @momark/theme    # 只要主题样式：aemeath.css（阅读）与 momark.css（编辑器）
```

Vue 项目还需要 `vue@^3.5`（peer 依赖）：

```vue
<script setup>
import { MomarkEditor } from '@momark/editor'
import '@momark/editor/style.css'
</script>

<template>
  <MomarkEditor v-model="doc" />
</template>
```

非 Vue 后台用 Web Component：

```js
import '@momark/editor/standalone'
import '@momark/editor/standalone.css'
```

前台渲染用 SDK：

```js
import { render } from '@momark/sdk'
import '@momark/sdk/momark.css'

await render('#app', markdown)
```

**主题样式**：单独安装 `@momark/theme` 时按场景引入：

```js
import '@momark/theme/aemeath.css' // 前台阅读样式
import '@momark/theme/momark.css'  // 编辑器界面样式
```

用 `@momark/editor` 或 `@momark/sdk` 时，这两份样式已经包含在 `@momark/editor/style.css`、`@momark/sdk/momark.css` 中，不需要重复引入。

**静态资源（重要）**：`drawio/`、`abcjs/`、`graphviz/`、`echarts/`、`preview/` 是运行时按 URL 加载的脚本，打包器不会自动复制。直接整体部署 `dist/` 的脚本版可以免配置；用打包器引入 npm 包时，请把 `node_modules/@momark/editor/dist/`（SDK 为 `node_modules/@momark/sdk/dist/`）里的这几个目录拷到站点静态目录，再通过 `options` 指定：

```js
const options = {
  drawioBaseUrl: '/momark/drawio',
  abcjsUrl: '/momark/abcjs/abcjs-basic-min.js',
  graphvizUrl: '/momark/graphviz/viz-standalone.mjs',
  echartsUrl: '/momark/echarts/echarts.min.js',
  jszipUrl: '/momark/preview/jszip.min.js',
  docxPreviewUrl: '/momark/preview/docx-preview.min.js',
  xlsxUrl: '/momark/preview/xlsx.full.min.js',
  pptxPreviewUrl: '/momark/preview/pptx-preview.min.js'
}
```

不想自己托管时，也可以把这些地址换成 CDN（`@momark/core` 的默认值就是 jsDelivr），但 drawio 需要自备可访问的目录。代码高亮的语言分块会跟随动态 `import` 由打包器自动拆分，不需要手动处理。

## <a name="s11"></a>11. 快速选型建议

- 只要读写 Markdown、上传文件：用 Vue / Web Component，配 `upload` + `save` 足够。
- 需要完全隔离或非 JS 后台：走 iframe，宿主处理 `upload-request` 与 `save`。
- 只要前台展示：用 `@momark/sdk` 的 `render` 或 `[data-momark]` 自动渲染。
- 需要改安全策略、主题、资源 CDN：直接用 `@momark/core`，所有渲染参数都在 `MomarkOptions` 里。
