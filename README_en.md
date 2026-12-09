<p align="center">
  <img src="https://img.shields.io/badge/Momark-%E5%A2%A8%E5%88%BB-6b7cff?style=for-the-badge" alt="Momark 墨刻" />
</p>

<h1 align="center">Momark · 墨刻</h1>

<p align="center">
  <b>Markdown Editor &amp; Rendering Engine</b>
</p>

<p align="center">
  Editing and rendering, always in sync.
</p>

<p align="center">
  One core, three integration surfaces: a <b>blog admin editor</b>, <b>front-end article rendering</b>, and a <b>pure JS SDK</b>.
</p>

<p align="center">
  <img src="https://img.shields.io/badge/English%20README-8b949e?style=flat-square" alt="English README (current)" height="20" /> ·
  <a href="./README.md"><img src="https://img.shields.io/badge/%E4%B8%AD%E6%96%87%20README-6b7cff?style=flat-square" alt="中文 README" height="20" /></a> ·
  <a href="./Momark-Deployment-and-Configuration.md"><img src="https://img.shields.io/badge/Deployment%20%26%20Configuration-6b7cff?style=flat-square" alt="Deployment & Configuration" height="20" /></a> ·
  <a href="./Momark部署与配置.md"><img src="https://img.shields.io/badge/%E9%83%A8%E7%BD%B2%E4%B8%8E%E9%85%8D%E7%BD%AE-6b7cff?style=flat-square" alt="中文部署与配置" height="20" /></a>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/license-AGPL--3.0-blue.svg" alt="License" />
  <img src="https://img.shields.io/badge/node-%3E%3D20.19-brightgreen.svg" alt="Node" />
  <img src="https://img.shields.io/badge/Vue-3-42b883.svg" alt="Vue" />
  <img src="https://img.shields.io/badge/skins-6-8a2be2.svg" alt="Skins" />
  <img src="https://img.shields.io/badge/code%20themes-8-8a2be2.svg" alt="Code themes" />
</p>

---
## Introduction

**Momark · 墨刻** is a web-based Markdown editor and rendering engine: write Markdown on the left, see the result on the right, and the same content looks identical in a blog, a docs site or any front-end page.

The editor offers four views — **Edit / WYSIWYG / Split / Preview** — with a toolbar, outline sidebar, draggable three-column layout and synced split scrolling, plus paste / drag upload, 6 skins and 8 code color themes. The renderer ships GFM extensions, KaTeX, Mermaid, ECharts, Graphviz, abc notation, draw.io and file-card previews.

One core, three integration surfaces: **blog admin editor**, **front-end article rendering**, **pure JS SDK**. Use it as a Vue 3 component, Web Component, iframe or build-time SSR; `langs`, `drawio`, `abcjs` and other assets ship with the package, so it works fully offline.

---

## Background

When building my own blog system [RainyNext](https://github.com/sirvffg/RainyNest), I first tried Vditor and Tencent's Cherry Markdown, but neither felt right: Vditor's mobile experience was mediocre and its syntax support limited; Cherry had richer syntax but too few editing modes. So I built Momark — a web Markdown editor that closes both gaps: usable on mobile, broader syntax coverage, and four views (edit, WYSIWYG, split, preview).

I also hope it gives the Markdown editor ecosystem one more choice, and makes editing and presenting text a little smoother for you.

---
## Features

| Area | Capability |
| --- | --- |
| Syntax | GFM tables and task lists, footnotes, `==mark==`, `H~2~O`, `X^2^`, emoji, attribute blocks, definition lists, `> [!NOTE]` callouts, `::: code-group` tabs |
| Code highlighting | Shiki + Oniguruma, 300+ languages loaded on demand, light / dark themes, copy button and language label |
| Math and diagrams | KaTeX inline and block formulas, lazy-loaded Mermaid flowcharts and sequence diagrams, ECharts, Graphviz, abc notation |
| draw.io | Opens a localized draw.io editor from the toolbar and stores diagrams as PNG thumbnail + `data-xml` inside Markdown; click to edit again, legacy `drawio` code blocks still render |
| Reading enhancements | Image lightbox, footnote jump and back link, TOC highlighting, reading progress |
| Editor | Toolbar, outline sidebar, draggable three-column layout, synced split scrolling, paste / drag upload, edit / WYSIWYG / split / preview views, empty-line float menu, theme menu, formula panel, TOC scroll-spy (UI layout inspired by Sujian; WYSIWYG rhythm aligned with Vditor; float menu, theme menu, formula panel and TOC scroll-spy modeled on Cherry) |
| Theming | 6 built-in editor skins (Light, Dark, Mist, Sakura, Fresh, Eye-care; synced with `theme`) and 8 light/dark code theme pairs; `--momark-*` CSS variables for reading colors, radii and shadows |
| Integrations | Vue 3 component, Web Component, iframe, server-side rendering, script SDK |

## Screenshots

<p align="center">
  <img src="./assets/ScreenShot_computer_edit.png" width="49%" alt="Edit mode" />
  <img src="./assets/ScreenShot_computer_see.png" width="49%" alt="WYSIWYG mode" />
</p>
<p align="center">
  <img src="./assets/ScreenShot_computer_split-screen.png" width="49%" alt="Split mode" />
  <img src="./assets/ScreenShot_computer_Preview.png" width="49%" alt="Preview mode" />
</p>

<details>
<summary>Mobile screenshots</summary>

<p align="center">
  <img src="./assets/ScreenShot_phone_edit.png" width="24%" alt="Mobile edit mode" />
  <img src="./assets/ScreenShot_phone_see.png" width="24%" alt="Mobile WYSIWYG mode" />
  <img src="./assets/ScreenShot_phone_split-screen.png" width="24%" alt="Mobile split mode" />
  <img src="./assets/ScreenShot_phone_Preview.png" width="24%" alt="Mobile preview mode" />
</p>

</details>

## Stress Test

A **144,171-line** document still edits, scrolls and stays in sync in both the split and WYSIWYG views. This is close to the limit; results depend on CPU and browser performance and are for reference only.

<p align="center">
  <img src="./assets/test.png" width="49%" alt="Split view with a very long document" />
  <img src="./assets/test_see.png" width="49%" alt="WYSIWYG view with a very long document" />
</p>

## Quick Start

Requires Node.js 20.19+.

```bash
npm install
npm run dev
```

Open http://localhost:5173 and switch between the "Editor / Front-end render / iframe / Integration" tabs.

Build commands:

| Command | Output |
| --- | --- |
| `npm run build` | Demo site → `apps/playground/dist` |
| `npm run build:core` | Core → `packages/core/dist` |
| `npm run build:sdk` | Front-end SDK → `packages/sdk/dist` |
| `npm run build:editor` | Editor → `packages/editor/dist` |
| `npm run demo:ssr` | Build-time core + SSR example output |

Release packaging (Windows): `powershell -ExecutionPolicy Bypass -File .\build.ps1`. Outputs land in `release/`: four zips (demo / SDK / editor / complete) plus the npm tarballs under `release/npm/` — `momark-core-*.tgz`, `momark-theme-*.tgz`, `momark-sdk-*.tgz`, `momark-editor-*.tgz` — ready to install or publish in the order core → theme → sdk → editor.

## npm Packages

| Package | Version | Description |
| --- | --- | --- |
| [`@momark/core`](https://www.npmjs.com/package/@momark/core) | 0.1.1 | Rendering core (GFM extensions, KaTeX, Mermaid, ECharts, Graphviz, abc, draw.io) |
| [`@momark/theme`](https://www.npmjs.com/package/@momark/theme) | 0.1.1 | Theme styles (`--momark-*` CSS variables, code themes) |
| [`@momark/sdk`](https://www.npmjs.com/package/@momark/sdk) | 0.1.1 | Front-end rendering SDK (`render` / `[data-momark]`) |
| [`@momark/editor`](https://www.npmjs.com/package/@momark/editor) | 0.1.1 | Editor component (Vue 3 component + Web Component) |

```bash
npm i @momark/core @momark/theme @momark/sdk @momark/editor
```

For read-only front-end rendering, install `@momark/core` + `@momark/theme` + `@momark/sdk`; `@momark/editor` depends on the other three.

## Integrations

Pick an entry point by scenario; all parameters, startup loading and save configuration live in the docs:

| Scenario | Entry point | Best for |
| --- | --- | --- |
| Vue 3 admin | `<MomarkEditor>` component | Two-way `v-model` via props / emits |
| PHP / Java / static pages | `<momark-editor>` custom element | Attributes + properties + DOM events |
| React / other frameworks | iframe + postMessage | Full isolation, protocol-based communication |
| Read-only front end | `@momark/sdk` `render` / `[data-momark]` | Auto scanning, on-demand language loading |
| Build-time HTML | `@momark/core` `render` | Templates or static files, zero front-end JS |

- English docs: [Momark-Deployment-and-Configuration.md](./Momark-Deployment-and-Configuration.md)
- 中文文档: [Momark部署与配置.md](./Momark部署与配置.md)

The docs cover build artifacts and deployment requirements, props / attributes / postMessage, `saveFormat` (`md` / `html` / `htmlBody`), `upload` with six file kinds, loading Markdown at startup, `options` overrides, CSS variables and localStorage keys.

## Author

Xia Yu · [auxa.cn](https://auxa.cn)

## Acknowledgements

- Rendering style inspired by 朝朝听雨's [Aemeath](https://github.com/Jarvis0227/Aemeath), [blog](https://rainzt.cn/)
- UI polish by 小曦, [blog](https://xiaoxi.ac.cn/)
- Editor UI reference: [Sujian · Markdown editor](https://github.com/fishpond-studio/sujian)
- Some Markdown syntax reference: [Tencent Cherry Markdown](https://github.com/Tencent/cherry-markdown)
- WYSIWYG block rendering reference: [Vditor](https://github.com/Vanessa219/vditor)

## License & Commercial Licensing

This project is licensed under **[GNU AGPL-3.0](./LICENSE)** or any later version.

- Any individual or organization may **freely** use, study, modify, and redistribute the project, including for commercial purposes — provided the copyleft obligations of AGPL-3.0 are honored: modifications, derivative works, or network services built on this project must make the corresponding source available to users under AGPL-3.0.
- For **closed-source commercial use** (keeping derivative sources closed, embedding into proprietary products, SaaS deployment without fulfilling the open-source obligations, etc.), a **commercial license** from the author is required.
- Before external contributions are accepted, contributors must confirm the [CLA.md](./CLA.md) (bilingual), ensuring the project maintainer may dual-license contributed code (including closed-source commercial licensing).

For commercial licensing and other inquiries, contact: 2648181326@qq.com or xhxm2232@gmail.com

---

本项目采用 **GNU AGPL-3.0** 或更新版本许可。闭源商用需联系作者获取商业授权，贡献前请确认 [CLA.md](./CLA.md)。商业授权与其它许可问题请联系：2648181326@qq.com 或 xhxm2232@gmail.com
