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

## Features

| Area | Capability |
| --- | --- |
| Syntax | GFM tables and task lists, footnotes, `==mark==`, `H~2~O`, `X^2^`, emoji, attribute blocks, definition lists, `> [!NOTE]` callouts, `::: code-group` tabs |
| Code highlighting | Shiki + Oniguruma, 300+ languages loaded on demand, light / dark themes, copy button and language label |
| Math and diagrams | KaTeX inline and block formulas, lazy-loaded Mermaid flowcharts and sequence diagrams, ECharts, Graphviz, abc notation |
| draw.io | Opens a localized draw.io editor from the toolbar and stores diagrams as PNG thumbnail + `data-xml` inside Markdown; click to edit again, legacy `drawio` code blocks still render |
| Reading enhancements | Image lightbox, footnote jump and back link, TOC highlighting, reading progress |
| Editor | Toolbar, outline sidebar, draggable three-column layout, synced split scrolling, paste / drag upload, edit / WYSIWYG / split / preview views (UI layout inspired by Sujian; WYSIWYG rhythm aligned with Vditor; float menu, theme menu, formula panel and TOC scroll-spy modeled on Cherry) |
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
| `npm run build:sdk` | Front-end SDK → `packages/sdk/dist` |
| `npm run build:editor` | Editor → `packages/editor/dist` |
| `npm run demo:ssr` | Build-time core + SSR example output |

## Repository Layout

```
packages/
  core/       Parsing core: markdown-it plugins, Shiki, KaTeX, Mermaid, DOMPurify
  theme/      aemeath.css (reading), momark.css (editor)
  editor/     Vue 3 editor and Web Component entry
  sdk/        Front-end SDK: scans and renders [data-momark]
apps/
  playground/ Demo site, iframe embed page and dev environment
build.ps1     One-shot build and GitHub Release packaging
```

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

> One rule: the editor only edits Markdown, so `markdown` must always be persisted; `html` / `htmlBody` are presentation outputs.

## Render Options

`createMomark(options)` sets instance defaults, while `render(source, override)` overrides them per call:

```ts
const momark = await getMomark({ breaks: true })
const { html, toc, stats } = await momark.render(markdown, {
  codeTheme: { light: 'catppuccin-latte', dark: 'catppuccin-mocha' },
  mermaidTheme: { light: 'forest', dark: 'dark' }
})
```

See the [full option table](./Momark-Deployment-and-Configuration.md#73-all-momarkoptions) for security policy, diagram assets, draw.io directory and syntax switches. Common code themes: `github-*`, `min-*`, `vitesse-*`, `one-*`, `nord`, `dracula`, `catppuccin-*`, `solarized-*`, `everforest-*`, `tokyo-night`, `snazzy-light`; unknown themes fall back to GitHub with a warning.

## Build and Release

On Windows, run:

```powershell
powershell -ExecutionPolicy Bypass -File .\build.ps1
```

The script builds playground / core / SDK / editor and produces a flat release directory:

```
release/
  momark-demo-v0.1.0.zip        Demo site (playground + shared assets + start script)
  momark-sdk-v0.1.0.zip         SDK renderer
  momark-editor-v0.1.0.zip      Admin editor
  momark-v0.1.0.zip             Everything merged (flat layout)
    index.html / embed.html / assets/   Demo site (relative paths, portable)
    momark.js / momark.css              SDK renderer
    momark-editor.js / .css             Admin editor (standalone, Vue bundled)
    index.js / index.css                Admin editor (npm build, Vue external)
    langs/                              Full renderer chunks (languages + themes); editor shares language chunks
    drawio/                             Shared
    start-demo.bat / serve.mjs          One-click local server + demo
  npm/
    momark-core-0.1.0.tgz        @momark/core
    momark-theme-0.1.0.tgz       @momark/theme
    momark-sdk-0.1.0.tgz         @momark/sdk
    momark-editor-0.1.0.tgz      @momark/editor
```

The zips can be attached to a GitHub Release; the four npm tarballs can be installed directly (`npm i ./release/npm/momark-editor-0.1.0.tgz`) or published in order: core → theme → sdk → editor. Options:

- `-SkipBuild`: repackage existing artifacts without building
- `-SkipInstall`: do not auto-install when `node_modules` is missing
- `-KeepStage`: keep the staging directory for debugging

## Deployment Notes

- The SDK and editor entries are **ESM**; load them with `<script type="module">`
- Deploy `langs/` alongside the main JS: the renderer loads language and Shiki theme chunks from it, while the editor shares the language chunks and keeps its theme chunks in `assets/`. A missing chunk falls back for that language or theme
- The editor bundles draw.io: keep `drawio/` next to `momark-editor.js`, or override with `options.drawioBaseUrl`
- The renderer needs a reachable drawio directory (default `/drawio`), otherwise diagrams degrade to source code
- Opening `index.html` via `file://` shows a blank page (ES Modules are blocked); use `start-demo.bat` or a local server

## Theming

Every color is a CSS variable; override it on any ancestor selector:

```css
:root {
  --momark-primary: oklch(0.62 0.14 280);
  --momark-radius: 20px;
}
```

## Acknowledgements

- Rendering style is inspired by [Aemeath](https://github.com/Jarvis0227/Aemeath). The admin editor, front end and SDK share the same parser and styles, so what you see while editing is what readers get.

## License & Commercial Licensing

This project is licensed under **[GNU AGPL-3.0](./LICENSE)** or any later version.

- Any individual or organization may **freely** use, study, modify, and redistribute the project, including for commercial purposes — provided the copyleft obligations of AGPL-3.0 are honored: modifications, derivative works, or network services built on this project must make the corresponding source available to users under AGPL-3.0.
- For **closed-source commercial use** (keeping derivative sources closed, embedding into proprietary products, SaaS deployment without fulfilling the open-source obligations, etc.), a **commercial license** from the author is required.
- Before external contributions are accepted, contributors must confirm the [CLA.md](./CLA.md) (bilingual), ensuring the project maintainer may dual-license contributed code (including closed-source commercial licensing).

For commercial licensing and other inquiries, contact: 2648181326@qq.com or xhxm2232@gmail.com

---

本项目采用 **GNU AGPL-3.0** 或更新版本许可。闭源商用需联系作者获取商业授权，贡献前请确认 [CLA.md](./CLA.md)。商业授权与其它许可问题请联系：2648181326@qq.com 或 xhxm2232@gmail.com
