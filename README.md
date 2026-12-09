<p align="center">
  <img src="https://img.shields.io/badge/Momark-%E5%A2%A8%E5%88%BB-6b7cff?style=for-the-badge" alt="Momark 墨刻" />
</p>

<h1 align="center">Momark · 墨刻</h1>

<p align="center">
  <b>Markdown Editor &amp; Rendering Engine</b>
</p>

<p align="center">
  让文字的编辑与呈现，始终保持一致。
</p>

<p align="center">
  一套内核，三种接入面：<b>博客后台编辑器</b>、<b>前台文章渲染</b>、<b>纯 JS SDK</b>。
</p>

<p align="center">
  <img src="https://img.shields.io/badge/%E4%B8%AD%E6%96%87%20README-8b949e?style=flat-square" alt="中文 README（当前）" height="20" /> ·
  <a href="./README_en.md"><img src="https://img.shields.io/badge/English%20README-6b7cff?style=flat-square" alt="English README" height="20" /></a> ·
  <a href="./Momark部署与配置.md"><img src="https://img.shields.io/badge/%E9%83%A8%E7%BD%B2%E4%B8%8E%E9%85%8D%E7%BD%AE-6b7cff?style=flat-square" alt="中文部署与配置" height="20" /></a> ·
  <a href="./Momark-Deployment-and-Configuration.md"><img src="https://img.shields.io/badge/Deployment%20%26%20Configuration-6b7cff?style=flat-square" alt="Deployment & Configuration" height="20" /></a>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/license-AGPL--3.0-blue.svg" alt="License" />
  <img src="https://img.shields.io/badge/node-%3E%3D20.19-brightgreen.svg" alt="Node" />
  <img src="https://img.shields.io/badge/Vue-3-42b883.svg" alt="Vue" />
  <img src="https://img.shields.io/badge/%E7%9A%AE%E8%82%A4-6%20%E5%A5%97-8a2be2.svg" alt="Themes" />
  <img src="https://img.shields.io/badge/%E4%BB%A3%E7%A0%81%E9%85%8D%E8%89%B2-8%20%E5%A5%97-8a2be2.svg" alt="Code themes" />
</p>

---
## 简介
**Momark · 墨刻** 是一款“网页版”Markdown 编辑器与渲染引擎：左边写 Markdown，右边所见即所得，同一份内容在博客、文档站或任何前端页面里都能得到一致的呈现。

编辑器提供 **编辑 / 所见即所得 / 分屏 / 预览** 四种视图，带工具栏、大纲侧栏、三栏拖拽与分屏同步滚动，支持粘贴 / 拖拽上传、6 套皮肤与 8 套代码配色；渲染端内置 GFM 扩展、KaTeX、Mermaid、ECharts、Graphviz、abc 简谱、draw.io 与文件卡片预览。

一套内核，三种接入面：**博客后台编辑器**、**前台文章渲染**、**纯 JS SDK**。Vue 3 组件、Web Component、iframe、构建期 SSR 均可直接接入，`langs`、`drawio`、`abcjs` 等资源随包附带，支持内网离线部署。

---

## 背景

做自己的博客系统 [RainyNext](https://github.com/sirvffg/RainyNest) 时，我先试了 Vditor 和腾讯的 Cherry Markdown，但两款都不太顺手：Vditor 在移动端的体验一般，语法支持也偏少；Cherry 语法更丰富，可编辑模式又太少。于是就有了 Momark 墨刻——一款补齐这两个短板的网页版 Markdown 编辑器：移动端可用、语法覆盖更全，同时提供编辑、所见即所得、分屏、预览四种视图。

也希望它能给 Markdown 编辑器生态多提供一种选择，让你在编辑与呈现文字时更顺手一点。

---
## 特性

| 分类 | 能力 |
| --- | --- |
| 语法 | GFM 表格 / 任务列表、脚注、`==高亮==`、`H~2~O`、`X^2^`、emoji、属性块、定义列表、`> [!NOTE]` 告示块、`::: code-group` 代码组 |
| 代码高亮 | Shiki + Oniguruma，300+ 语言按需分块加载，亮 / 暗双主题，复制按钮与语言标签 |
| 数学与图表 | KaTeX 行内 / 块级公式，Mermaid 流程图与时序图懒加载，ECharts、Graphviz、abc 简谱 |
| draw.io | 工具栏直接打开本地中文版编辑器，保存为「PNG 缩略图 + data-xml」写入 Markdown，点图可再次编辑，前台兼容旧 `drawio` 代码块 |
| 阅读增强 | 图片灯箱、脚注跳转与返回、目录高亮、阅读进度 |
| 编辑器 | 工具栏、大纲侧栏、三栏拖拽、分屏同步滚动、粘贴 / 拖拽上传、编辑 / 所见即所得 / 分屏 / 预览四种视图 / 空行悬浮条、主题菜单、公式面板、目录跟随 |
| 主题 | 编辑器内置 6 套皮肤（亮色 / 暗黑 / 晨雾 / 樱云 / 清新 / 护眼，随 `theme` 明暗自动联动）与 8 套代码配色（亮暗成对）；前台用 `--momark-*` CSS 变量覆盖颜色、圆角、阴影 |
| 接入 | Vue 3 组件、Web Component、iframe、服务端渲染、脚本 SDK |

## 界面预览

<p align="center">
  <img src="./assets/ScreenShot_computer_edit.png" width="49%" alt="编辑模式" />
  <img src="./assets/ScreenShot_computer_see.png" width="49%" alt="所见即所得" />
</p>
<p align="center">
  <img src="./assets/ScreenShot_computer_split-screen.png" width="49%" alt="分屏模式" />
  <img src="./assets/ScreenShot_computer_Preview.png" width="49%" alt="预览模式" />
</p>

<details>
<summary>移动端截图</summary>

<p align="center">
  <img src="./assets/ScreenShot_phone_edit.png" width="24%" alt="移动端编辑" />
  <img src="./assets/ScreenShot_phone_see.png" width="24%" alt="移动端所见即所得" />
  <img src="./assets/ScreenShot_phone_split-screen.png" width="24%" alt="移动端分屏" />
  <img src="./assets/ScreenShot_phone_Preview.png" width="24%" alt="移动端预览" />
</p>

</details>

## 极限测试

打开一篇 **144171 行** 的长文档，分屏与所见即所得视图仍能正常编辑、滚动与同步，已接近编辑极限；受电脑性能与浏览器限制，测试结果仅供参考。

<p align="center">
  <img src="./assets/test.png" width="49%" alt="长文档分屏视图" />
  <img src="./assets/test_see.png" width="49%" alt="长文档所见即所得视图" />
</p>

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
| `npm run build:core` | 内核 → `packages/core/dist` |
| `npm run build:sdk` | 前台 SDK → `packages/sdk/dist` |
| `npm run build:editor` | 编辑器 → `packages/editor/dist` |
| `npm run demo:ssr` | 构建期内核 + SSR 示例输出 |

发布打包（Windows）：`powershell -ExecutionPolicy Bypass -File .\build.ps1`。产物在 `release/`：demo / SDK / 编辑器 / 完整包四个 zip，以及 `release/npm/` 下的 `momark-core-*.tgz`、`momark-theme-*.tgz`、`momark-sdk-*.tgz`、`momark-editor-*.tgz`，可直接安装或按 core → theme → sdk → editor 顺序发布。

## npm 包

| 包名 | 版本 | 说明 |
| --- | --- | --- |
| [`@momark/core`](https://www.npmjs.com/package/@momark/core) | 0.1.1 | 渲染内核（GFM 扩展、KaTeX、Mermaid、ECharts、Graphviz、abc、draw.io） |
| [`@momark/theme`](https://www.npmjs.com/package/@momark/theme) | 0.1.1 | 主题样式（`--momark-*` CSS 变量、代码配色） |
| [`@momark/sdk`](https://www.npmjs.com/package/@momark/sdk) | 0.1.1 | 前台渲染 SDK（`render` / `[data-momark]`） |
| [`@momark/editor`](https://www.npmjs.com/package/@momark/editor) | 0.1.1 | 编辑器组件（Vue 3 组件 + Web Component） |

```bash
npm i @momark/core @momark/theme @momark/sdk @momark/editor
```

只做前台渲染时安装 `@momark/core` + `@momark/theme` + `@momark/sdk` 即可；`@momark/editor` 依赖前三个包。

## 接入方式

按场景选择入口，完整参数、启动导入与保存配置统一整理在配置文档里：

| 场景 | 入口 | 适合 |
| --- | --- | --- |
| Vue 3 后台 | `<MomarkEditor>` 组件 | props / emits 直接绑定 `v-model` |
| PHP / Java / 静态页 | `<momark-editor>` 自定义元素 | attribute + property + DOM 事件 |
| React / 其他框架 | iframe + postMessage | 完全隔离，协议通信 |
| 前台只读 | `@momark/sdk` 的 `render` / `[data-momark]` | 自动扫描、按需加载语言 |
| 构建期产出 HTML | `@momark/core` 的 `render` | 写进模板或静态文件，前台零 JS |

- 中文部署与配置：[Momark部署与配置.md](./Momark部署与配置.md)
- English docs: [Momark-Deployment-and-Configuration.md](./Momark-Deployment-and-Configuration.md)

部署与配置文档覆盖：构建产物与部署要求、props / attributes / postMessage 协议、`saveFormat`（`md` / `html` / `htmlBody`）、`upload` 与 6 种文件类型、启动导入 Markdown、`options` 渲染参数覆盖、CSS 变量、localStorage 键。

## 作者

夏雨 · [auxa.cn](https://auxa.cn)

## 鸣谢

- 渲染风格参考-朝朝听雨 [Aemeath](https://github.com/Jarvis0227/Aemeath)，[博客](https://rainzt.cn/)
- 项目界面优化-小曦 [博客](https://xiaoxi.ac.cn/)
- 编辑器界面参考 [素笺 · Markdown编辑器](https://github.com/fishpond-studio/sujian)
- 部分markdown语法参考 [腾讯 ·Cherry-markdown](https://github.com/Tencent/cherry-markdown)
- 所见即所得块级渲染参考 [Vitdor markown](https://github.com/Vanessa219/vditor)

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
