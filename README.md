# Momark

一套内核，三种接入面的 Markdown 引擎：**博客后台编辑器、前台文章渲染、纯 JS SDK**。

渲染效果参考 [Aemeath](https://github.com/Jarvis0227/Aemeath)。后台、前台、脚本共用同一套解析与样式，不再出现「编辑器里好看、发出去变形」的问题。

## 特性

- **Markdown 扩展**：GFM 表格 / 任务列表、脚注、`==mark==`、`H~2~O`、`X^2^`、emoji、属性块、定义列表、`> [!NOTE]` 告示块、`::: code-group` 多标签代码组
- **代码高亮**：Shiki + Oniguruma，300+ 语言按需分块加载，亮/暗双主题，支持复制按钮与语言标签
- **数学与图表**：KaTeX 行内/块级公式，Mermaid 流程图/时序图懒加载，支持主题切换
- **draw.io 图表**：后台编辑器工具栏点 draw.io 直接打开本地中文版编辑器，保存后以「PNG 缩略图 + data-xml」图片形式写入 Markdown，点图片可再次编辑；缩略图自动限制在 960px / 约 40KB 以内；前台只渲染展示，旧的 `drawio` 代码块也仍然支持
- **阅读增强**：图片灯箱、脚注居中跳转与返回、目录高亮、阅读进度
- **三种接入**：Vue 组件、Web Component、iframe，另附 SSR 与服务端渲染能力
- **编辑器体验**：仿 Vditor / Cherry 的工具栏、大纲侧栏、三栏可拖拽调宽、分屏滚动同步、图片粘贴/拖拽上传、单文稿模式（编辑 / 分屏 / 预览）
- **主题可定制**：前台主题用 `--momark-*` CSS 变量，用户可覆盖颜色、圆角、阴影

## 仓库结构

```
packages/
  core/       解析内核：markdown-it 插件、Shiki、KaTeX、Mermaid、DOMPurify
  theme/      aemeath.css（前台阅读）、momark.css（编辑器）
  editor/     Vue 3 编辑器与 Web Component 入口
  sdk/        前台渲染 SDK：自动扫描 [data-momark] 并渲染
apps/
  playground/ 演示站、iframe 嵌入页与开发环境
build.ps1     一键构建并打包 GitHub Release 附件
```

## 快速开始

需要 Node.js 20.19+。

```bash
npm install
npm run drawio:fetch   # 下载 draw.io 静态资源到 vendor/drawio（约 50 MB）
npm run dev
```

打开 http://localhost:5173 ，可切换「编辑器 / 前台渲染 / iframe 接入 / 接入方式」四个标签。前台渲染页顶部可以直接切换代码配色与 Mermaid 配色。

构建命令：

```bash
npm run build        # 演示站 → apps/playground/dist
npm run build:sdk    # SDK    → packages/sdk/dist
npm run build:editor # 编辑器 → packages/editor/dist
npm run demo:ssr     # 构建期内核 + SSR 示例输出
```

## 接入方式

### 1. Vue 3 后台

```vue
<script setup lang="ts">
import { ref } from 'vue'
import { MomarkEditor } from '@momark/editor'

const markdown = ref('# 开始书写')

function save(payload: { markdown: string }) {
  return fetch('/admin/api/posts', {
    method: 'PUT',
    body: JSON.stringify(payload)
  })
}
</script>

<template>
  <MomarkEditor v-model="markdown" theme="auto" @save="save" />
</template>
```

`upload` 属性可注入文件上传实现：`(file: File, kind: MomarkUploadKind) => Promise<string>`。`kind` 是用户在插入菜单里选择的文件类型，取值 `image` / `audio` / `video` / `pdf` / `word` / `file`。

### 2. Web Component（PHP / Java / 静态页）

把 `dist` 里的 `momark-editor.js`、`momark-editor.css` 和 `langs/` 一起部署，然后：

```html
<link rel="stylesheet" href="/momark/momark-editor.css">
<script type="module" src="/momark/momark-editor.js"></script>

<momark-editor id="editor" theme="auto" style="height:680px"></momark-editor>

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
    fetch('/api/posts/1/markdown', {
      method: 'PUT',
      body: event.detail.markdown
    })
  })
</script>
```

### 3. iframe 隔离

编辑器运行在独立页面里，通过 postMessage 与宿主通信，适合 React / PHP 等后台：

```html
<iframe src="/momark/embed.html"></iframe>

<script>
  const frame = document.querySelector('iframe')

  window.addEventListener('message', (event) => {
    if (event.source !== frame.contentWindow) return
    if (event.data.type === 'momark:ready') {
      frame.contentWindow.postMessage({
        type: 'momark:init',
        payload: { markdown, theme: 'light' }
      }, '*')
    }
    if (event.data.type === 'momark:change') {
      saveDraft(event.data.payload.markdown)
    }
  })
</script>
```

协议：

| 方向 | 消息 |
| --- | --- |
| 宿主 → iframe | `momark:init`、`momark:setValue`、`momark:setTheme`、`momark:upload-result` |
| iframe → 宿主 | `momark:ready`、`momark:change`、`momark:save`、`momark:upload-request` |

### 4. 服务端渲染（构建期）

```ts
import { render } from '@momark/core'

const { html, toc, meta, stats } = await render(markdown, { breaks: true })

res.send(`<article class="momark-prose">${html}</article>`)
```

前台仍需引入 `aemeath.css`；需要 Mermaid 交互时再调用 `enhance(el)`。

### 5. 脚本 SDK

```html
<link rel="stylesheet" href="/momark/momark.css">
<script type="module" src="/momark/momark.js"></script>

<article data-momark data-src="/posts/hello.md"></article>
```

引入后自动扫描 `[data-momark]`：有 `data-src` 时拉取远端 Markdown，否则读 `data-markdown` 或节点文本。

也可以手动调用：

```ts
Momark.render('#article', markdown, { codeTheme: { light: 'min-light', dark: 'min-dark' } })
Momark.applyTheme('auto')
```

## 渲染选项

`createMomark(options)` 设置实例默认值，`render(source, override)` 可单次覆盖。

| 选项 | 默认值 | 说明 |
| --- | --- | --- |
| `allowHtml` | `false` | 是否允许 Markdown 中的原始 HTML |
| `breaks` | `true` | GFM 单换行 |
| `highlight` | `true` | Shiki 代码高亮 |
| `sanitize` | `true` | DOMPurify 净化输出 |
| `externalLinks` | `true` | 外链自动加 `target` / `rel` |
| `math` | `true` | KaTeX 数学公式 |
| `drawio` | `true` | 渲染 drawio 代码块 |
| `drawioEditable` | `false` | 是否显示「编辑」按钮，仅后台编辑器开启 |
| `drawioBaseUrl` | `'/drawio'` | drawio 静态资源目录（viewer、styles、stencils、编辑器） |
| `drawioEditorUrl` | `${drawioBaseUrl}/index.html` | 点击编辑时加载的 draw.io 编辑器 |
| `customRules` | `''` | 代码块外逐行替换，格式 `原文=>替换值` |
| `codeTheme` | `{ light: 'github-light', dark: 'github-dark' }` | Shiki 亮/暗主题名 |
| `mermaidTheme` | `{ light: 'default', dark: 'dark' }` | Mermaid 主题 |

```ts
const momark = await getMomark()
const result = await momark.render(markdown, {
  codeTheme: { light: 'catppuccin-latte', dark: 'catppuccin-mocha' },
  mermaidTheme: { light: 'forest', dark: 'dark' }
})
```

常用代码主题：`github-*`、`min-*`、`vitesse-*`、`one-*`、`nord`、`dracula`、`catppuccin-*`、`solarized-*`、`everforest-*`、`tokyo-night`、`snazzy-light` 等。未收录的主题会回退到 GitHub 并输出警告。

## 构建与发布

在 Windows 上直接运行：

```powershell
powershell -ExecutionPolicy Bypass -File .\build.ps1
```

脚本会依次构建 playground / SDK / 编辑器，再打包成扁平的发布目录：

```
release/
  momark-v0.1.0.zip
    momark-v0.1.0/
      index.html / embed.html / assets/   演示站（相对路径，放任意目录都能用）
      momark.js / momark.css            SDK 渲染器
      momark-editor.js / .css            后台编辑器
      langs/                              编辑器与渲染器共用（两份内容完全一致）
      drawio/                             共用
      start-demo.bat / serve.mjs          一键启动本地服务器并打开演示站
```

zip 可直接作为 GitHub Release 附件上传。参数：

- `-SkipBuild`：跳过构建，只用现有产物重新打包
- `-SkipInstall`：缺少 `node_modules` 时不自动安装
- `-KeepStage`：保留解压前的临时目录，便于排查

## 部署注意

- SDK 与编辑器入口是 **ESM**，必须用 `<script type="module">` 引入
- `langs/` 目录必须与主 js 一起部署。它同时包含语言分块和 Shiki 主题分块，缺一个就会导致对应语言或配色回退
- 编辑器自带 draw.io：`drawio/` 与 `momark-editor.js` 同级，编辑器会自动按自身地址加载，无需再单独准备 `/drawio`（也可用 `drawioBaseUrl` 覆盖）
- 渲染器渲染 drawio 需要站点可访问的 drawio 目录（默认 `/drawio`，或 `drawioBaseUrl` 指定）；没有时退化为源码展示，可复用同目录的 `drawio/`
- 直接双击 `index.html` 会空白（浏览器禁止 `file://` 加载 ES Module）。解压后双击 `start-demo.bat` 即可（自动选择 node / python / PowerShell 起本地服务）；也可手动 `node serve.mjs`、`python -m http.server 4173` 或 `powershell -File serve.ps1`
- 主题颜色可覆盖 `--momark-*` 变量，例如：

```css
:root {
  --momark-primary: oklch(0.62 0.14 280);
  --momark-radius: 20px;
}
```

## 开源协议与商业授权 / License & Commercial Licensing

本项目采用 **[GNU AGPL-3.0](./LICENSE)** 或更新版本许可。

- 任何个人或组织均可**免费**使用、学习、修改和分发，包括商业用途——前提是遵守 AGPL-3.0 的开源义务：修改、衍生作品或基于本项目提供的网络服务，须按 AGPL-3.0 向用户开放相应源码。
- 如需**闭源商用**（不公开衍生源码、嵌入专有产品、SaaS 部署但不愿履行开源义务等），必须联系作者获取**商业授权**。
- 接受外部贡献前，贡献者须确认 [CLA.md](./CLA.md)（中英双语），以保证项目方有权对贡献代码进行双许可（含闭源商业许可）。

商业授权与其它许可问题请联系：2648181326@qq.com 或 xhxm2232@gmail.com

---

This project is licensed under **[GNU AGPL-3.0](./LICENSE)** or any later version.

- Any individual or organization may **freely** use, study, modify, and redistribute the project, including for commercial purposes — provided the copyleft obligations of AGPL-3.0 are honored: modifications, derivative works, or network services built on this project must make the corresponding source available to users under AGPL-3.0.
- For **closed-source commercial use** (keeping derivative sources closed, embedding into proprietary products, SaaS deployment without fulfilling the open-source obligations, etc.), a **commercial license** from the author is required.
- Before external contributions are accepted, contributors must confirm the [CLA.md](./CLA.md) (bilingual), ensuring the project maintainer may dual-license contributed code (including closed-source commercial licensing).

For commercial licensing and other inquiries, contact: 2648181326@qq.com or xhxm2232@gmail.com
