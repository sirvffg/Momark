# Momark Deployment & Configuration

## Table of Contents

1. [Integration Methods Overview](#s1)
2. [Vue Component Parameters](#s2)
3. [Web Component Parameters](#s3)
4. [iframe Protocol](#s4)
5. [Importing Markdown at Startup](#s5)
6. [Render Option Overrides](#s6)
7. [Front-end Rendering SDK](#s7)
8. [CSS Variables](#s8)
9. [Local Storage Keys](#s9)
10. [Deployment](#s10)
11. [Choosing an Integration](#s11)

Related docs: [Momark Toolbar Extension Specification](./Momark-Toolbar-Extension-Specification.md) · [Momark 工具栏扩展规格](./Momark工具栏扩展规格.md)

---

## <a name="s1"></a>1. Integration Methods Overview

| Method | Use case | Entry point |
| --- | --- | --- |
| Vue component | Vue 3 admin panel | Props / emits of `<MomarkEditor>` |
| Web Component | PHP / Java / static pages | Attributes / properties / events of `<momark-editor>` |
| iframe | React, other frameworks, full isolation | postMessage protocol |
| Front-end rendering SDK | Read-only blog front end | `Momark.render()` / `autoRender()` |

---

## <a name="s2"></a>2. Vue Component Parameters (`<MomarkEditor>`)

### 2.1 Props

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `modelValue` | `string` | `''` | Markdown source, used with `v-model` |
| `theme` | `'light' \| 'dark' \| 'auto'` | `'auto'` | `auto` follows `prefers-color-scheme`; switching also syncs the editor skin |
| `title` | `string` | `''` | Document title; the title bar stays empty when omitted |
| `placeholder` | `string` | `'从这里开始书写…'` | Placeholder shown when the editor is empty |
| `upload` | `(file: File, kind: MomarkUploadKind) => Promise<string> \| string` | `undefined` | File upload adapter, returns a URL that can be written into Markdown |
| `saveFormat` | `'md' \| 'html' \| 'htmlBody'` | `'md'` | What the save event returns: Markdown only / single-file html / htmlBody for SDK enhancement |
| `options` | `Partial<MomarkOptions>` | `undefined` | Overrides for preview and export rendering: security policy, code theme, chart asset URLs, draw.io directory, etc. |
| `defaultMode` | `'edit' \| 'wysiwyg' \| 'split' \| 'preview'` | `'split'` | Initial view mode |

`theme` also drives the editor skin: switching to `dark` selects the "Dark" skin, switching back to light restores "Light". The sidebar theme menu always offers all six skins for manual selection.

`MomarkUploadKind` values:

| Value | Insert menu entry | Inserted result |
| --- | --- | --- |
| `image` | Image | `![alt](url)` (paste / drop also uses `image`) |
| `audio` | Audio | `<audio controls src="url">` |
| `video` | Video | `<video controls src="url">` |
| `pdf` | PDF | `[filename](url)`, rendered as a file card in preview |
| `word` | Word | `[filename](url)`, rendered as a file card in preview |
| `file` | Other files | `[filename](url)`, rendered as a file card in preview |

When no `upload` adapter is injected, nothing is uploaded; a placeholder path `uploads/<URL-encoded file name>` is inserted at the cursor.

### 2.2 Emits

| Event | Payload | When |
| --- | --- | --- |
| `update:modelValue` | `(markdown: string)` | Content changed, used by `v-model` |
| `change` | `(markdown: string)` | Content changed, for external listeners |
| `save` | `{ id: string; title: string; markdown: string; html?: string; htmlBody?: string }` | Save clicked; `html` is attached when `saveFormat` is `html`, `htmlBody` when it is `htmlBody`. Falls back to `Momark` when no `title` is provided |

`saveFormat` values:

| Value | `save` payload | Description |
| --- | --- | --- |
| `md` | `markdown` | Default; fires immediately without extra rendering |
| `html` | `markdown` + `html` | Standalone HTML with charts baked into images; can be saved and opened directly |
| `htmlBody` | `markdown` + `htmlBody` | Body fragment only; charts keep their placeholders and are enhanced later by the front-end SDK |

`html` vs `htmlBody`:

| Field | Content | Use case |
| --- | --- | --- |
| `html` | Complete document with inlined styles and charts rasterized as images | Save as `.html`, email, archive |
| `htmlBody` | Body fragment only (no `<html>`, no styles); charts keep placeholder markup | Store in the database, then mount charts with `enhance` from `@momark/sdk` |

Example: for database storage plus SDK rendering, use `save-format="htmlBody"` to receive `markdown` + `htmlBody` in one pass; for archive files use `save-format="html"` or the toolbar's "Export → HTML".

Storage recommendation: `markdown` must always be persisted (it is the only editable source and is used to restore the editor next time); `html` / `htmlBody` are presentation outputs, pick one, and missing values never block editing again.

### 2.3 Example

```vue
<script setup lang="ts">
import { ref } from 'vue'
import { MomarkEditor } from '@momark/editor'

const markdown = ref('# Start writing')

async function upload(file: File, kind: string) {
  if (kind === 'image' && file.size > 5 * 1024 * 1024) throw new Error('Image is too large')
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
    title="My draft"
    placeholder="Write something…"
    save-format="htmlBody"
    :upload="upload"
    @save="save"
  />
</template>
```

---

## <a name="s3"></a>3. Web Component Parameters (`<momark-editor>`)

### 3.1 Attributes

Only these five attributes are observed; changes take effect immediately:

| Attribute | Type | Default | Description |
| --- | --- | --- | --- |
| `value` | `string` | `''` | Markdown source |
| `theme` | `'light' \| 'dark' \| 'auto'` | `'auto'` | Theme; also syncs the editor skin |
| `title` | `string` | `''` | Title bar text |
| `save-format` | `'md' \| 'html' \| 'htmlBody'` | `'md'` | Content format returned on save |
| `default-mode` | `'edit' \| 'wysiwyg' \| 'split' \| 'preview'` | `'split'` | Initial view mode |

`placeholder` cannot be set via attribute; the component default is used.

### 3.2 Properties

| Property | Type | Description |
| --- | --- | --- |
| `uploadFile` | `(file: File, kind: MomarkUploadKind) => Promise<string> \| string` | Injects the upload implementation, same as Vue's `upload` |
| `saveFormat` | `'md' \| 'html' \| 'htmlBody'` | Save format, equivalent to the `save-format` attribute |
| `renderOptions` | `Partial<MomarkOptions>` | Render option overrides, equivalent to Vue's `options`; `default-mode` works the same way as an attribute |

### 3.3 Events

| Event | `event.detail` |
| --- | --- |
| `momark:change` | `{ markdown: string }` |
| `momark:save` | `{ id: string; title: string; markdown: string; html?: string; htmlBody?: string }` |

### 3.4 Example

```html
<link rel="stylesheet" href="/momark/momark-editor.css">
<script type="module" src="/momark/momark-editor.js"></script>

<momark-editor id="editor" theme="auto" title="Post editor" style="height:680px"></momark-editor>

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

## <a name="s4"></a>4. iframe Protocol

The editor runs on its own page; host and iframe communicate via postMessage.

### 4.1 Host → iframe

| Message | Payload | Description |
| --- | --- | --- |
| `momark:init` | `{ markdown: string; theme: 'light' \| 'dark'; saveFormat?: 'md' \| 'html' \| 'htmlBody'; defaultMode?: MomarkViewMode; options?: MomarkOptions }` | Initializes content, theme, save configuration and render options |
| `momark:setValue` | `{ markdown: string }` | Replaces content from the outside |
| `momark:setTheme` | `{ theme: 'light' \| 'dark' }` | Switches theme; `dark` also selects the "Dark" skin |
| `momark:setSaveFormat` | `{ saveFormat: 'md' \| 'html' \| 'htmlBody' }` | Switches save format at runtime |
| `momark:upload-result` | `{ url: string }` or `{ error: string }` | Returns the upload result; `requestId` must match the request |

### 4.2 iframe → Host

| Message | Payload | Description |
| --- | --- | --- |
| `momark:ready` | `{ version: string }` | Editor is ready |
| `momark:change` | `{ markdown: string }` | Content changed |
| `momark:save` | `{ id: string; title: string; markdown: string; html?: string; htmlBody?: string }` | Save requested |
| `momark:upload-request` | `{ file: File; kind: MomarkUploadKind; name: string; size: number; type: string }` | Asks the host to upload; reply with `momark:upload-result` using the same `requestId` |

Upload requests time out after 30 seconds.

---

## <a name="s5"></a>5. Importing Markdown at Startup

The editor edits Markdown only. `modelValue` / `value` is the source content, and there is no way to convert HTML back into Markdown. Always persist `markdown`; HTML is just a presentation output.

### 5.1 Loading Content per Integration Method

| Method | How to import |
| --- | --- |
| Vue | `v-model` / `:model-value`, assign after fetching |
| Web Component | `el.setAttribute('value', markdown)` |
| iframe | The `markdown` field of `momark:init`, or a later `momark:setValue` |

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

### 5.2 Notes

- `modelValue` is controlled: assigning after the article has loaded overwrites what is currently in the editor, so assign only once after the first load, never while the user is editing.
- The title is passed through `title`; when omitted the middle of the title bar stays empty.
- When persisting, `markdown` is required; `html` / `htmlBody` depend on `saveFormat` (see the save configuration above).

---

## <a name="s6"></a>6. Render Option Overrides (`options` / `defaultMode`)

Everything that used to be hardcoded can now be overridden. Fields of `options` match `MomarkOptions` exactly and are merged into every render for preview, WYSIWYG blocks, export and save.

| Item | How to configure | Default |
| --- | --- | --- |
| Preview security policy | `options.allowHtml` / `options.htmlWhiteList` | `true` / `['style', 'iframe']` (editor default; `@momark/core` and the SDK default to `[]`) |
| Initial view mode | `defaultMode` (a separate prop, not part of `options`) | `split` |
| Code theme | `options.codeTheme = { light, dark }` | Toolbar preference wins; `github` pair when never chosen |
| Chart / file preview assets | `options.abcjsUrl`, `graphvizUrl`, `echartsUrl`, `jszipUrl`, `docxPreviewUrl`, `xlsxUrl`, `pptxPreviewUrl` | Fixed URLs bundled with the package |
| draw.io asset directory | `options.drawioBaseUrl` (plus `drawioEditorUrl` for the editor page) | Build-time constant `DRAWIO_BASE_URL` |
| Syntax switches | `options.extensions`, `breaks`, `math`, `highlight`, `sanitize`, `customRules`, etc. | Same as the core package |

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

Two notes:

- The theme chosen in the toolbar has the highest priority (stored in localStorage); `options.codeTheme` only acts as the default before the user picks one.
- Relaxing the security policy still goes through the sanitizer; tags outside the allow list are filtered out.

For the Web Component pass an object through the property: `el.renderOptions = { allowHtml: false }`; `default-mode` is available as an attribute. For iframe, send `options` and `defaultMode` in the `momark:init` payload.

---

## <a name="s7"></a>7. Front-end Rendering SDK (`@momark/sdk`)

After loading, it scans and renders `[data-momark]` nodes automatically and exposes `window.Momark`.

### 7.1 API

| API | Signature | Description |
| --- | --- | --- |
| `Momark.render` | `(target: string \| Element, markdown: string, options?: MomarkOptions) => Promise<RenderResult>` | Renders into the container and adds the `momark-prose` class |
| `Momark.autoRender` | `(root?: ParentNode) => Promise<void>` | Scans `[data-momark]`, supports `data-src` for remote Markdown |
| `Momark.enhance` | `(root?: ParentNode) => void` | Adds copy buttons, image lightbox, footnote jumps and other interactions |
| `Momark.applyTheme` | `(theme: 'light' \| 'dark' \| 'auto') => void` | Writes `data-theme` on `documentElement` |

`RenderResult` fields: `html`, `toc`, `meta`, `frontmatter`, `stats`, `title`.

### 7.2 Auto-render Data Attributes

| Attribute | Description |
| --- | --- |
| `data-momark` | Marks the node for rendering |
| `data-src` | Remote Markdown URL; takes precedence over the node's text |
| `data-markdown` | Inline Markdown source |
| `data-momark="done"` | Written automatically after rendering to prevent duplicate work |

### 7.3 All `MomarkOptions`

| Option | Type | Default | Description |
| --- | --- | --- | --- |
| `allowHtml` | `boolean` | `true` | Allow raw HTML in Markdown (still constrained by the sanitizer) |
| `htmlWhiteList` | `string[]` | `[]` | Extra allowed tags, e.g. `['style', 'iframe']`; a non-empty list enables HTML parsing |
| `breaks` | `boolean` | `true` | Turn single newlines into `<br>` (GFM) |
| `highlight` | `boolean` | `true` | Shiki code highlighting |
| `sanitize` | `boolean` | `true` | Sanitize the output |
| `externalLinks` | `boolean` | `true` | Add `target` / `rel` to external links |
| `customRules` | `string` | `''` | Line-level replacements outside code blocks, format `source=>replacement` (one per line) |
| `math` | `boolean` | `true` | KaTeX: `$inline$`, `$$block$$` |
| `drawio` | `boolean` | `true` | Render ` ```drawio ` code blocks |
| `drawioEditable` | `boolean` | `false` | Show the draw.io "Edit" button (admin only) |
| `drawioBaseUrl` | `string` | `'/drawio'` | Static asset directory (viewer, styles, stencils) |
| `drawioEditorUrl` | `string` | `` `${drawioBaseUrl}/index.html` `` | draw.io editor page URL |
| `abcjsUrl` | `string` | jsDelivr `abcjs@6` | Numbered-notation rendering script |
| `graphvizUrl` | `string` | jsDelivr `@viz-js/viz@3` | Graphviz WASM module |
| `echartsUrl` | `string` | jsDelivr `echarts@5` | Script for ` ```chart ` blocks |
| `jszipUrl` | `string` | jsDelivr `jszip@3.10.1` | docx-preview dependency |
| `docxPreviewUrl` | `string` | jsDelivr `docx-preview@0.3.2` | Word file card preview |
| `xlsxUrl` | `string` | jsDelivr `xlsx@0.18.5` | Excel file card preview |
| `pptxPreviewUrl` | `string` | jsDelivr `pptx-preview@1.0.7` | PowerPoint file card preview |
| `codeTheme` | `{ light: string; dark: string }` | `{ light: 'github-light', dark: 'github-dark' }` | Shiki light / dark theme names |
| `mermaidTheme` | `{ light: string; dark: string }` | `{ light: 'default', dark: 'dark' }` | Mermaid theme |
| `extensions` | `MomarkExtensions` | All `true` | Extension syntax switches, see below |

The CDN URLs above are the fallback defaults of `@momark/core`. Editor and `@momark/sdk` builds automatically point to local directories (`abcjs/`, `graphviz/`, `echarts/`, `preview/` next to the main JS), so no manual configuration is needed; pass these options explicitly only when using core directly or switching to another source.

`extensions` can be disabled individually:

| Field | Syntax |
| --- | --- |
| `mark` | `==highlight==` |
| `sup` | `X^2^` superscript |
| `sub` | `H~2~O` subscript |
| `emoji` | `:smile:` |
| `footnote` | Footnotes |
| `taskLists` | Task lists |
| `attrs` | Attribute blocks `{...}` |
| `deflist` | Definition lists |

### 7.4 Example

```ts
import { render } from '@momark/sdk'

await render('#article', '# Title\n\nBody', {
  breaks: false,
  codeTheme: { light: 'one-light', dark: 'one-dark-pro' },
  extensions: { mark: false },
  drawioBaseUrl: '/static/drawio',
  highlight: false
})
```

### 7.5 Core Package `@momark/core`

| API | Signature | Description |
| --- | --- | --- |
| `createMomark` | `(options?: MomarkOptions) => Promise<MomarkInstance>` | Creates an independent instance |
| `getMomark` | `(options?: MomarkOptions) => Promise<MomarkInstance>` | Singleton; options from the first call win |
| `render` | `(source: string, options?: MomarkOptions) => Promise<RenderResult>` | Pure rendering, does not touch the DOM |
| `enhance` | `(root?: ParentNode, options?: MomarkEnhanceOptions) => void` | Browser-side interaction enhancement |
| `observeReading` | `(options: ReadingOptions) => () => void` | TOC highlighting + reading progress; returns a cleanup function |
| `editDrawio` | `(options: DrawioEditOptions) => Promise<DrawioEditResult \| null>` | Opens the draw.io editor; returns `null` when cancelled |

Instance method `instance.render(source, override?)` supports per-call `MomarkOptions` overrides (for example a different `codeTheme` per render).

`MomarkEnhanceOptions`: `drawioEditable`, `drawioBaseUrl`, `abcjsUrl`, `graphvizUrl`, `echartsUrl`, `jszipUrl`, `docxPreviewUrl`, `xlsxUrl`, `pptxPreviewUrl`.

`ReadingOptions`:

| Field | Type | Description |
| --- | --- | --- |
| `article` | `Element` | Article container, required |
| `toc` | `Element \| null` | TOC container used for scroll highlighting |
| `progress` | `boolean` | Whether to show the top reading progress bar |

---

## <a name="s8"></a>8. CSS Variables

All theming goes through CSS variables; override them on any ancestor selector.

### 8.1 Reading Theme (`aemeath.css`)

| Variable | Purpose |
| --- | --- |
| `--momark-hue` | Primary hue (OKLCH), default `210` |
| `--momark-primary` / `--momark-primary-soft` | Primary color and its soft variant |
| `--momark-bg` | Page background |
| `--momark-card` / `--momark-card-solid` / `--momark-card-border` | Card background and border |
| `--momark-text` / `--momark-text-soft` | Body text and secondary text |
| `--momark-line` | Divider |
| `--momark-code-bg` / `--momark-inline-code` | Code block and inline code background |
| `--momark-shadow` | Card shadow |
| `--momark-radius` / `--momark-radius-sm` | Corner radius |
| `--momark-sans` / `--momark-serif` / `--momark-mono` | Font stacks |

### 8.2 Editor Theme (`momark.css`)

| Variable | Purpose |
| --- | --- |
| `--momark-wallpaper` | Desktop wallpaper background |
| `--momark-wallpaper-brightness` / `--momark-wallpaper-blur` / `--momark-wallpaper-saturate` / `--momark-wallpaper-dim` | Wallpaper filters |
| `--momark-panel-solid` | Opaque panel background |
| `--momark-border` / `--momark-border-strong` | Borders |
| `--momark-text` / `--momark-text-dim` / `--momark-text-faint` | Three text levels |
| `--momark-accent` / `--momark-accent-soft` / `--momark-hover` | Accent and hover colors |
| `--momark-shadow` / `--momark-window-shadow` / `--momark-window-border` | Window shadow and border |
| `--momark-radius` / `--momark-blur` | Corner radius and frosted-glass blur |
| `--momark-sans` / `--momark-serif` / `--momark-mono` | Font stacks |

Light and dark values live under `:root` and `[data-theme="dark"]` respectively.

There are six editor skins — Light, Dark, Mist, Sakura, Fresh and Eye-care — switched from the sidebar theme menu. They follow `theme` automatically (dark → Dark, light → Light), and the preference is stored in localStorage `momark-editor-theme`.

---

## <a name="s9"></a>9. Local Storage Keys

The editor stores user preferences in localStorage; clear them to restore defaults:

| Key | Content |
| --- | --- |
| `momark:layout` | Split ratio |
| `momark-editor-theme` | Editor UI theme |
| `momark-code-theme` | Code highlight theme |
| `momark:toc-model` | TOC expanded / collapsed state |
| `momark:recent-colors` | Recently used text colors |

---

## <a name="s10"></a>10. Deployment

| File / directory | Purpose |
| --- | --- |
| `momark.js` / `momark.css` | Front-end rendering SDK |
| `momark-editor.js` / `momark-editor.css` | Admin editor (Web Component, Vue bundled) |
| `index.js` / `index.css` | Admin editor npm entry (Vue external, requires a bundler) |
| `langs/` | Language chunks; the SDK build also contains Shiki theme chunks |
| `assets/` | Editor dynamic chunks (including hashed Shiki theme chunks); must be deployed with the main JS |
| `drawio/`, `abcjs/`, `graphviz/`, `echarts/`, `preview/` | Editor-bundled assets; keep them next to `momark-editor.js` |

- SDK and editor entries are ESM; load them with `<script type="module">`
- Deploy `langs/` next to the main JS; missing chunks fall back for that language or theme
- draw.io rendering on the front end needs a reachable drawio directory (default `/drawio`, override with `options.drawioBaseUrl`)
- The bundled drawio is a trimmed build: rendering / editing, stencils, shapes, images and the Chinese/English language packs are kept; Java server files, the template gallery and other languages are not included
- Opening `index.html` via `file://` fails because ES Modules are blocked; use a local or hosted static server
- Building requires Node.js 20.19+; there is no Node dependency at runtime

### 10.1 GitHub deployment

**Option 1: download from Releases**

Download the matching zip from the GitHub Releases page and unzip it:

- `momark-demo-v*.zip` — demo site; double-click `start-demo.bat` (or run `node serve.mjs`)
- `momark-sdk-v*.zip` — renderer only
- `momark-editor-v*.zip` — admin editor only
- `momark-v*.zip` — complete package with everything in one flat directory (shared `drawio/`, `langs/`)

**Option 2: deploy to GitHub Pages**

1. Unzip `momark-demo-v*.zip` and commit the files (or push them to a `gh-pages` branch)
2. Add an empty `.nojekyll` file at the deploy root so Jekyll leaves the assets alone
3. Repository Settings → Pages, then pick the branch and folder
4. Open `https://<user>.github.io/<repo>/`

Notes:

- Serve over HTTP(S); opening via `file://` shows a blank page (ES Module restriction)
- Deploying under a sub-path works because the demo build uses relative URLs
- Pages limits each file to 100MB; the largest file in the current build is about 9MB
- On your own pages, keep `langs/`, `drawio/` and the other asset directories next to `momark.js`

### 10.2 Installing from npm

```bash
npm i @momark/editor   # admin editor (depends on @momark/core and @momark/theme, installed automatically)
npm i @momark/sdk      # front-end rendering (also installs @momark/core and @momark/theme)
npm i @momark/core     # build-time rendering to HTML
npm i @momark/theme    # theme styles only: aemeath.css (reading) and momark.css (editor)
```

Vue projects also need `vue@^3.5` (peer dependency):

```vue
<script setup>
import { MomarkEditor } from '@momark/editor'
import '@momark/editor/style.css'
</script>

<template>
  <MomarkEditor v-model="doc" />
</template>
```

Non-Vue backends can use the Web Component:

```js
import '@momark/editor/standalone'
import '@momark/editor/standalone.css'
```

Front-end rendering with the SDK:

```js
import { render } from '@momark/sdk'
import '@momark/sdk/momark.css'

await render('#app', markdown)
```

**Theme styles**: when installing `@momark/theme` on its own, import what you need:

```js
import '@momark/theme/aemeath.css' // reading styles
import '@momark/theme/momark.css'  // editor UI styles
```

With `@momark/editor` or `@momark/sdk`, both stylesheets are already included in `@momark/editor/style.css` and `@momark/sdk/momark.css`, so no extra import is needed.

**Static assets (important)**: `drawio/`, `abcjs/`, `graphviz/`, `echarts/` and `preview/` are loaded at runtime by URL, so a bundler will not copy them. The script build (deploying `dist/` as-is) needs no configuration. When importing the npm package through a bundler, copy those directories from `node_modules/@momark/editor/dist/` (or `node_modules/@momark/sdk/dist/` for the SDK) into your static directory and pass them via `options`:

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

You can also point these at a CDN instead of self-hosting (`@momark/core` already defaults to jsDelivr), but drawio needs a reachable directory you control. Syntax-highlighting language chunks follow dynamic `import`s and are split by your bundler automatically.

## <a name="s11"></a>11. Choosing an Integration

- Only need Markdown read/write and file upload: use the Vue component or Web Component with `upload` + `save`.
- Need full isolation or a non-JS backend: use iframe and handle `upload-request` and `save` on the host.
- Only need read-only rendering: use `@momark/sdk` with `render` or `[data-momark]` auto-render.
- Need to change the security policy, themes or CDN assets: use `@momark/core` directly; every render option lives in `MomarkOptions`.
