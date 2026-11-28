<p align="center">
  <img src="https://img.shields.io/badge/Momark-Markdown%20Engine-6b7cff?style=for-the-badge" alt="Momark" />
</p>

<h1 align="center">Momark</h1>

<p align="center">
  一套内核，三种接入面的 Markdown 引擎：<b>博客后台编辑器</b>、<b>前台文章渲染</b>、<b>纯 JS SDK</b>。
</p>

<p align="center">
  <a href="./编辑器SDK配置参数.md">中文文档</a> ·
  <a href="./Momark-Editor-SDK-Configuration.md">English Docs</a> ·
  <a href="./README_en.md">English README</a>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/license-AGPL--3.0-blue.svg" alt="License" />
  <img src="https://img.shields.io/badge/node-%3E%3D20.19-brightgreen.svg" alt="Node" />
  <img src="https://img.shields.io/badge/Vue-3-42b883.svg" alt="Vue" />
  <img src="https://img.shields.io/badge/%E7%9A%AE%E8%82%A4-6%20%E5%A5%97-8a2be2.svg" alt="Themes" />
  <img src="https://img.shields.io/badge/%E4%BB%A3%E7%A0%81%E9%85%8D%E8%89%B2-8%20%E5%A5%97-8a2be2.svg" alt="Code themes" />
</p>

渲染效果参考 [Aemeath](https://github.com/Jarvis0227/Aemeath)。后台、前台、脚本共用同一套解析与样式，不再出现「编辑器里好看、发出去变形」的问题。

---

## 特性

| 分类 | 能力 |
| --- | --- |
| 语法 | GFM 表格 / 任务列表、脚注、`==高亮==`、`H~2~O`、`X^2^`、emoji、属性块、定义列表、`> [!NOTE]` 告示块、`::: code-group` 代码组 |
| 代码高亮 | Shiki + Oniguruma，300+ 语言按需分块加载，亮 / 暗双主题，复制按钮与语言标签 |
| 数学与图表 | KaTeX 行内 / 块级公式，Mermaid 流程图与时序图懒加载，ECharts、Graphviz、abc 简谱 |
| draw.io | 工具栏直接打开本地中文版编辑器，保存为「PNG 缩略图 + data-xml」写入 Markdown，点图可再次编辑，前台兼容旧 `drawio` 代码块 |
| 阅读增强 | 图片灯箱、脚注跳转与返回、目录高亮、阅读进度 |
| 编辑器 | 仿 Vditor / Cherry 的工具栏、大纲侧栏、三栏拖拽、分屏同步滚动、粘贴 / 拖拽上传、编辑 / 分屏 / 预览三种视图 |
| 主题 | 编辑器内置 6 套皮肤（亮色 / 暗黑 / 晨雾 / 樱云 / 清新 / 护眼，随 `theme` 明暗自动联动）与 8 套代码配色（亮暗成对）；前台用 `--momark-*` CSS 变量覆盖颜色、圆角、阴影 |
| 接入 | Vue 3 组件、Web Component、iframe、服务端渲染、脚本 SDK |

## 快速开始

需要 Node.js 20.19+。

```bash
npm install
npm run dev
```

打开 http://localhost:5173 ，可在「编辑器 / 前台渲染 / iframe 接入 / 接入方式」四个标签间切换。

常用构建命令：

| 命令 | 产物 |
| --- | --- |
| `npm run build` | 演示站 → `apps/playground/dist` |
| `npm run build:sdk` | 前台 SDK → `packages/sdk/dist` |
| `npm run build:editor` | 编辑器 → `packages/editor/dist` |
| `npm run demo:ssr` | 构建期内核 + SSR 示例输出 |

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

## 接入方式

按场景选择入口，完整参数、启动导入与保存配置统一整理在配置文档里：

| 场景 | 入口 | 适合 |
| --- | --- | --- |
| Vue 3 后台 | `<MomarkEditor>` 组件 | props / emits 直接绑定 `v-model` |
| PHP / Java / 静态页 | `<momark-editor>` 自定义元素 | attribute + property + DOM 事件 |
| React / 其他框架 | iframe + postMessage | 完全隔离，协议通信 |
| 前台只读 | `@momark/sdk` 的 `render` / `[data-momark]` | 自动扫描、按需加载语言 |
| 构建期产出 HTML | `@momark/core` 的 `render` | 写进模板或静态文件，前台零 JS |

- 中文配置文档：[编辑器SDK配置参数.md](./编辑器SDK配置参数.md)
- English docs: [Momark-Editor-SDK-Configuration.md](./Momark-Editor-SDK-Configuration.md)

配置文档覆盖：props / attributes / postMessage 协议、`saveFormat`（`md` / `html` / `htmlBody`）、`upload` 与 6 种文件类型、启动导入 Markdown、`options` 渲染参数覆盖、CSS 变量、localStorage 键。

> 记住一条：编辑器只编辑 Markdown，`markdown` 必须落库；`html` / `htmlBody` 只是展示产物。

## 渲染选项

`createMomark(options)` 设置实例默认值，`render(source, override)` 可单次覆盖：

```ts
const momark = await getMomark({ breaks: true })
const { html, toc, stats } = await momark.render(markdown, {
  codeTheme: { light: 'catppuccin-latte', dark: 'catppuccin-mocha' },
  mermaidTheme: { light: 'forest', dark: 'dark' }
})
```

完整选项表（安全策略、图表资源、draw.io 目录、语法开关等）见 [配置文档](./编辑器SDK配置参数.md#73-momarkoptions-全量参数)。常用代码主题：`github-*`、`min-*`、`vitesse-*`、`one-*`、`nord`、`dracula`、`catppuccin-*`、`solarized-*`、`everforest-*`、`tokyo-night`、`snazzy-light` 等，未收录主题会回退到 GitHub 并输出警告。

## 构建与发布

Windows 上直接运行：

```powershell
powershell -ExecutionPolicy Bypass -File .\build.ps1
```

脚本依次构建 playground / SDK / 编辑器，再打包成扁平发布目录：

```
release/
  momark-v0.1.0.zip
    momark-v0.1.0/
      index.html / embed.html / assets/   演示站（相对路径，放任意目录都能用）
      momark.js / momark.css              SDK 渲染器
      momark-editor.js / .css             后台编辑器
      langs/                              编辑器与渲染器共用（两份内容完全一致）
      drawio/                             共用
      start-demo.bat / serve.mjs          一键启动本地服务器并打开演示站
```

zip 可直接作为 GitHub Release 附件上传。参数：

- `-SkipBuild`：跳过构建，只用现有产物重新打包
- `-SkipInstall`：缺少 `node_modules` 时不自动安装
- `-KeepStage`：保留解压前的临时目录，便于排查

## 部署注意

- SDK 与编辑器入口都是 **ESM**，必须用 `<script type="module">` 引入
- `langs/` 必须与主 js 一起部署，它同时包含语言分块和 Shiki 主题分块，缺一个就会导致对应语言或配色回退
- 编辑器自带 draw.io：把 `drawio/` 放在 `momark-editor.js` 同级即可自动加载，也可用 `options.drawioBaseUrl` 覆盖
- 渲染器渲染 drawio 需要站点可访问的 drawio 目录（默认 `/drawio`），没有时退化为源码展示
- 直接双击 `index.html` 会空白（浏览器禁止 `file://` 加载 ES Module），解压后双击 `start-demo.bat` 即可

## 主题定制

所有颜色都走 CSS 变量，在任意祖先选择器覆盖：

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
