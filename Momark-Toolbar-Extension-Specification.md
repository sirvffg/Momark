# Momark Toolbar Extension Specification

- Version: 1.0
- Date: 2026-12-10
- Package: `@momark/editor`
- Status: Implemented; acceptance cases T01–T36 all pass.

## 1. Purpose

Allow integrators to add their own icons and buttons to the Momark editor toolbar while guaranteeing:

- Pixel-identical visuals with built-in buttons;
- Automatic adaptation to light/dark and all themes;
- Buttons are not lost after switching between edit, WYSIWYG, split, and preview modes;
- No breakage of toolbar scrolling, sticky positioning, dropdown panels, or accessibility behavior.

External integrators only declare data and **must not write or insert button DOM directly**; rendering is performed exclusively by the editor.

## 2. Groups and Injection Positions

The toolbar renders by group, with a fixed group order:

```text
[pin] | [heading] | [inline] | [format] | [list] | [diagram] | [media] | [block] | [extra] | [export]
```

Each group renders as:

```html
<div class="momark-toolbar__group" data-momark-group="<group id>">…</div>
```

The fixed group additionally gets `momark-toolbar__group--pin`, extension groups additionally get `momark-toolbar__group--extra`, and the remaining separators are generated automatically by adjacent sibling selectors.

### 2.1 Built-in Groups

| Group id | Contents |
| --- | --- |
| `pin` | Outline, undo, redo (scroll-sticky) |
| `heading` | Heading level |
| `inline` | Bold, italic, strikethrough, text color, insert |
| `format` | Font size, alignment |
| `list` | Unordered, ordered, task, timeline, table, callout, accordion |
| `diagram` | Formula, chart, Mermaid, multi-column |
| `media` | Insert file, code block, draw.io, emoji |
| `block` | Increase indent, decrease indent |
| `extra` | Default landing zone for external tools |
| `export` | Export |

Built-in group ids are reserved by the editor and must not be reused externally.

### 2.2 Default Landing Zone

External tools without a specified position are appended to the `extra` group, that is, after the block tool group and before the export group. The export button always remains in the last group.

### 2.3 Creating Custom Groups

Declared via `groups`; a group is inserted as a whole and never splits a built-in group:

```ts
const groups: MomarkToolbarGroup[] = [
  {
    id: 'acme',
    label: 'Acme Tools',
    after: 'media', // placed after the "file/code" group
    tools: [
      { id: 'acme-publish', label: 'Publish to Acme', icon: Upload },
      { id: 'acme-preview', label: 'Acme Preview', icon: Eye }
    ]
  }
]
```

Rules:

1. `id` must match `^[a-z][a-z0-9-]*$` and must not duplicate a built-in group id or another custom group id.
2. Only one of `after` / `before` may be set; setting both is invalid, the whole group is ignored, and a development warning is emitted.
3. `after` / `before` accept **group ids or tool ids**. When a tool id is passed, it resolves to the group containing that tool, and the group as a whole lands after that group (it will not be inserted inside a built-in group).
4. Custom groups without an anchor are placed after `extra` and before `export` by default.
5. When multiple custom groups share the same anchor, they are ordered by the order of the `groups` array.
6. Groups with empty `tools` are not rendered; tools within a group strictly follow the array order, and `tools[].after` is ignored inside custom groups.
7. Custom groups also emit `data-momark-group` so the host can locate them.

### 2.4 Inserting After a Specific Button

Single-tool positioning uses `tools[].after`, whose value is a **tool id**:

```ts
const tools: MomarkToolbarItem[] = [
  { id: 'acme-polish', label: 'AI Polish', icon: Sparkles, after: 'insert' }
]
```

Effect: rendered immediately after the "insert" button and belongs to the `inline` group.

When multiple tools target the same anchor, they are placed after the anchor in `tools` array order, without overwriting or reversing:

```ts
const tools: MomarkToolbarItem[] = [
  { id: 'acme-a', label: 'A', icon: Sparkles, after: 'insert' },
  { id: 'acme-b', label: 'B', icon: Eye, after: 'insert' },
  { id: 'acme-c', label: 'C', icon: Upload, after: 'acme-b' }
]

// Render order: insert, A, B, C
```

Rules:

1. When `after` matches a tool, insert immediately after that tool and join that tool's group.
2. When multiple tools target the same anchor, they are arranged in `tools` array order, forming a contiguous block.
3. `after` may target built-in tools or any declared and visible tool in the current configuration, including tools in `groups[].tools`; chained anchoring is supported (in the example above, `C` is anchored after `B`).
4. When multiple sources converge on the same anchor, tools in `groups` come first (by `groups` array and in-group order), followed by top-level `tools` (by array order).
5. Forward references (pointing to an external tool that is not yet declared or registered) or circular anchoring are considered invalid and fall back to the `extra` group.
6. `after` takes precedence over the default landing zone; when unset or unresolvable, fall back to the `extra` group.

### 2.5 Position Resolution Priority

Resolved in the following order, stopping at the first match:

1. `tools[].after` resolves to a visible tool → insert after that tool (using that tool's group).
2. `groups[].after` / `before` resolves to a group or tool → the custom group lands at the corresponding position.
3. All remaining external tools and custom groups → after `extra` and before `export`.

### 2.6 Forbidden Positions

1. Never inject tools or groups into the `pin` group. That group is scroll-sticky and only keeps outline, undo, and redo.
2. Never use `after: 'export'` or any position after export.
3. Never run `appendChild` on `.momark-toolbar__row` externally. In preview mode the toolbar is destroyed as a whole by `v-if`; manually inserted nodes are lost when switching back to edit mode, and they do not participate in overflow measurement.
4. Invalid anchors (pointing to `pin` group tools, after the export group, or unknown ids) always fall back to the default position and emit a warning in the development environment.

### 2.7 How to Know the Available IDs

Three sources, any one of them:

**1. Read the DOM directly**

Every group and button carries stable attributes that can be enumerated at runtime:

```js
[...document.querySelectorAll('.momark-toolbar [data-momark-tool]')].map((el) => ({
  id: el.dataset.momarkTool,
  group: el.closest('[data-momark-group]')?.dataset.momarkGroup,
  label: el.getAttribute('aria-label')
}))
```

Group list:

```js
[...document.querySelectorAll('.momark-toolbar [data-momark-group]')]
  .map((el) => el.dataset.momarkGroup)
```

**2. Use the constants and types exported by the package**

```ts
import {
  MOMARK_TOOLBAR_TOOL_IDS,
  MOMARK_TOOLBAR_GROUP_IDS
} from '@momark/editor'

console.log(MOMARK_TOOLBAR_TOOL_IDS) // ['outline', 'undo', 'redo', 'heading', …]
console.log(MOMARK_TOOLBAR_GROUP_IDS) // ['pin', 'heading', 'inline', …]

type BuiltinToolId = (typeof MOMARK_TOOLBAR_TOOL_IDS)[number]
```

`after` accepts these constants directly for type hints, avoiding typos in hand-written strings:

```ts
{ id: 'acme-polish', label: 'AI Polish', icon: Sparkles, after: 'insert' }
```

**3. See Section 10 of this document**

Built-in tool ids and their groups are listed in Section 10. In the development environment, passing an unknown anchor emits a warning, and the warning includes the current list of valid ids.

### 2.8 Preview Mode

1. In `preview` mode the toolbar is not rendered at all (destroyed by `v-if`); neither built-in nor external tools are visible or clickable.
2. External tools' state, position, and shortcut configuration are retained and restored per the original configuration after switching back to edit / WYSIWYG / split.
3. Preview mode does not dispatch toolbar events; `addTool` / `removeTool` / `updateTool` still modify the registry and take effect after returning to edit mode.
4. Context write methods return `false` in preview mode, do not write content, and do not switch modes automatically; see Section 6.6.
5. External tools must not design interactions on the premise of "available in preview mode".

## 3. DOM Rendering Contract

### 3.1 Action Button

Rendered by the editor; external code must not assemble it:

```html
<button
  class="momark-tool"
  type="button"
  data-momark-tool="<id>"
  aria-label="<label>"
  data-tip="<tooltip ?? label>"
>
  <svg
    width="16"
    height="16"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    stroke-width="2"
    stroke-linecap="round"
    stroke-linejoin="round"
    aria-hidden="true"
  >
    <path d="…" />
  </svg>
</button>
```

When selected, `is-active` is appended.

### 3.2 Dropdown Button

A tool with sub-items is a dropdown button; a caret is appended after the icon:

```html
<button
  class="momark-tool is-open"
  type="button"
  data-momark-tool="<id>"
  aria-label="<label>"
  data-tip="<tooltip ?? label>"
>
  <svg class="…" width="16" height="16" …>…</svg>
  <svg
    class="momark-tool__caret"
    width="15"
    height="15"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    stroke-width="2"
    stroke-linecap="round"
    stroke-linejoin="round"
    aria-hidden="true"
  >
    <path d="m6 9 6 6 6-6" />
  </svg>
</button>
```

The caret flip is handled by existing styles; external code must not write its own transform:

```css
.momark-tool.is-open .momark-tool__caret { transform: rotate(180deg); }
```

### 3.3 State Classes

| Class / attribute | Meaning | Visual and behavior |
| --- | --- | --- |
| `is-active` | The tool is active | Border, background, and text use the accent color; `aria-pressed="true"` is synchronized |
| `is-open` | The dropdown is expanded | Same as `is-active`; caret rotated 180 degrees; `aria-expanded="true"` is synchronized |
| `is-loading` | Async execution in progress | Icon replaced with a 16px spinning loading icon; button width preserved; `aria-busy="true"`; repeated clicks have no effect |
| `is-disabled` + `disabled` | The tool is unavailable | Reduced opacity, `cursor: not-allowed`, hover highlight disabled, does not respond to clicks or shortcuts |
| `momark-tool--danger` | Destructive action | Hover / active emphasize with the danger color; otherwise identical to normal tools |

State visual priority: `disabled` > `loading` > `active` > default.

hover, focus-visible, size, border radius, and spacing are all handled by `.momark-tool`; external overrides are not allowed.

### 3.4 Text Button Without Icon

When `icon` is omitted, a text button is used; it must still carry `.momark-tool` and additionally gets `.momark-tool--text`:

```html
<button class="momark-tool momark-tool--text" type="button" data-momark-tool="<id>" aria-label="<label>" data-tip="<tooltip ?? label>">
  <span class="momark-tool__label">Publish</span>
</button>
```

Style conventions:

1. Height 30px, horizontal padding 10px, font size 12.5px, line height 1.
2. `max-width: 120px`, `white-space: nowrap`; overflow shows an ellipsis.
3. `aria-label` must be the full text; truncation only affects visuals, not screen readers.
4. Text must not include shortcuts; shortcuts only appear in `data-tip`.

## 4. ID Naming Conventions

| Object | Rule | Example |
| --- | --- | --- |
| Editor root | `momark-window` | — |
| Toolbar | `momark-toolbar` | — |
| Group | `momark-toolbar__group` + `data-momark-group="<group id>"`; fixed groups add `--pin`, extension groups add `--extra` | `data-momark-group="list"` |
| Built-in tool button | `data-momark-tool="<toolId>"` | `data-momark-tool="bold"` |
| Built-in dropdown panel | `data-momark-panel="<dropdownId>"` | `data-momark-panel="heading"` |
| External tool button | `data-momark-tool="<id>"` | `data-momark-tool="acme-publish"` |

Constraints:

1. A tool entry's `id` is the logical unique key for the whole editor; it must match `^[a-z][a-z0-9-]*$`, and a host prefix is recommended, e.g. `acme-publish`.
2. The editor does not emit HTML `id`, to avoid duplicate ids when multiple instances exist on the same page. Location always uses `data-momark-tool` / `data-momark-group` / `data-momark-panel`.
3. Multiple instances must query within their own instance root:

```js
const editor = document.querySelectorAll('.momark-window')[0]
editor.querySelector('[data-momark-tool="acme-publish"]')
```

4. External tool ids must not collide with built-in tool ids. The built-in id list is in Section 10.
5. `groups[].id` uses the same regex and must not collide with built-in group ids or other custom group ids. Group ids and tool ids belong to two namespaces and `after` resolves within different scopes, but keeping the semantics distinct is still recommended.

## 5. Icon Specification

The icon library is uniformly `lucide-vue-next` (current dependency `^1.0.0`); only the following three forms are allowed.

### 5.1 Line Icons (Default)

- Fixed size `16 × 16`
- `stroke="currentColor"`
- `stroke-width="2"`
- `fill="none"`
- Rounded caps: `stroke-linecap="round"`, `stroke-linejoin="round"`
- Must have `aria-hidden="true"`

Forbidden: 20/24px, `stroke-width` of 1.5 or 2.5, colored line icons, emoji as icons.

### 5.2 Dropdown Caret

- Fixed `15 × 15`
- Must use `class="momark-tool__caret"`
- Other stroke parameters match line icons
- Only appears when the button has sub-items; appended by the editor

### 5.3 Brand Icons

Used when brand colors must be preserved and cannot follow `currentColor`:

```html
<svg
  class="momark-tool__brand"
  viewBox="0 0 225 225"
  width="16"
  height="16"
  aria-hidden="true"
>
  <path fill="#F08705" d="…" />
  <path fill="#DF6C0C" d="…" />
  <path fill="#FFFFFF" d="…" />
</svg>
```

Constraints:

- Display size fixed at `16 × 16`; `viewBox` keeps the original ratio; stretching or deformation is forbidden
- Must add `momark-tool__brand` (`display: block`, 3px border radius)
- May carry its own `fill`; besides that, interface colors must not be hard-coded
- Reference implementation: the draw.io button, see `momark-tool__brand` in `packages/editor/src/EditorWindow.vue`

### 5.4 Color

Except for brand icons, icon colors always use `currentColor`; interface colors always use theme variables; hard-coded hex or rgba is forbidden.

### 5.5 Sanitization Requirements

`icon` strings and `panelHtml` may come from a server and must be treated as untrusted input. They are sanitized uniformly before entering the DOM; no opt-out switch is provided.

SVG allowlist:

- Tags: `svg`, `g`, `path`, `circle`, `rect`, `line`, `polyline`, `polygon`, `ellipse`, `defs`, `linearGradient`, `radialGradient`, `stop`, `clipPath`, `mask`, `title`
- Attributes: `viewBox`, `width`, `height`, `fill`, `stroke`, `stroke-width`, `stroke-linecap`, `stroke-linejoin`, `fill-rule`, `clip-rule`, `d`, `cx`, `cy`, `r`, `rx`, `ry`, `x`, `y`, `x1`, `x2`, `y1`, `y2`, `points`, `transform`, `opacity`, `fill-opacity`, `stroke-opacity`, `stop-color`, `stop-opacity`, `offset`, `gradientUnits`, `class`, `aria-hidden`, `focusable`, `role`

HTML allowlist (`panelHtml`):

- Tags: `div`, `span`, `p`, `label`, `button`, `input`, `select`, `option`, `textarea`, `ul`, `ol`, `li`, `svg` and its allowlisted child tags
- Attributes: `class`, `type`, `value`, `placeholder`, `disabled`, `checked`, `selected`, `for`, `aria-*`, `data-momark-action`, `data-momark-close`
- Inline `style` only allows layout properties (`display`, `flex`, `gap`, `width`, `height`, `padding`, `margin`, `align-*`, `justify-*`, `grid-*`); `position`, `url()`, `expression`, `@import` are forbidden

Must be removed:

- `script`, `style`, `iframe`, `object`, `embed`, `link`, `meta`, `form`, `foreignObject`, `image`, `use`
- All `on*` event attributes
- External URLs and the `javascript:` protocol in `href` / `xlink:href`
- `srcdoc`, `srcset`, `formaction`

Processing rules:

1. Sanitize with DOMPurify (SVG profile and HTML profile) by default before mounting.
2. A single invalid node is removed and the rest is preserved; a development warning is emitted.
3. If sanitization fails, the entire icon or panel degrades to not rendering and does not block the toolbar.
4. Integrators must not rely on "trusted HTML" to bypass sanitization.
5. Icon components passed on the Vue side are not string-sanitized; the host guarantees the component itself is safe. Once serialized to a string (JSON / attribute), sanitization is mandatory.
6. `dompurify` is a new runtime dependency and must be added to `dependencies` in `packages/editor/package.json` and noted in the release notes.

## 6. Integration API

### 6.1 Type Definitions

```ts
import type { Component } from 'vue'
import type { MomarkOptions } from '@momark/core'
import type { MomarkSaveFormat, MomarkUploadHandler, MomarkViewMode } from './types'

export interface MomarkToolbarContext {
  /** Insert Markdown text at the current cursor; returns whether the write succeeded */
  insert(text: string): boolean
  /** Replace the current selection; equivalent to insert when there is no selection; returns whether the write succeeded */
  replaceSelection(text: string): boolean
  /** Read the current selection; returns { from: 0, to: 0, text: '' } when the editor is not mounted */
  getSelection(): { from: number; to: number; text: string }
  /** Read the current full text */
  getText(): string
  /** Focus the editor and restore its last selection */
  focus(): void
  /** Update the runtime state of the current tool */
  setState(state: Partial<MomarkToolbarItemState>): void
  /** Update the runtime state of a menu item of the current tool */
  setItemState(itemId: string, state: Partial<MomarkToolbarItemState>): void
  /** Whether the current editor is readonly */
  readonly: boolean
  /** Current view mode */
  mode: 'edit' | 'wysiwyg' | 'split' | 'preview'
}

export interface MomarkToolbarItemState {
  active: boolean
  disabled: boolean
  visible: boolean
  loading: boolean
}

export interface MomarkToolbarMenuItem {
  type?: 'item'
  id: string
  label: string
  /** Vue side passes a lucide component; HTML / Web Component side passes a full SVG string */
  icon?: Component | string
  active?: boolean
  disabled?: boolean
  visible?: boolean
  loading?: boolean
  shortcut?: string
  danger?: boolean
  /** Whether to close the panel after click; default true */
  closeOnClick?: boolean
  onClick?: (ctx: MomarkToolbarContext) => void | Promise<void>
}

export interface MomarkToolbarMenuSeparator {
  type: 'separator'
  id?: string
}

export type MomarkToolbarMenuEntry = MomarkToolbarMenuItem | MomarkToolbarMenuSeparator

export interface MomarkToolbarItem {
  type?: 'tool'
  id: string
  label: string
  icon?: Component | string

  /** All states below support runtime reactive updates */
  active?: boolean
  disabled?: boolean
  visible?: boolean
  loading?: boolean

  /** Tooltip; defaults to label */
  tooltip?: string
  /** Shortcut, e.g. Mod+Shift+P */
  shortcut?: string
  /** Destructive action, emphasized with the danger color */
  danger?: boolean

  /** Insert after the specified tool; may target any declared and visible tool. Defaults to appending to the extra group */
  after?: MomarkBuiltinToolId | string

  /** Panel form, default menu; custom requires panelComponent or panelHtml */
  panel?: 'menu' | 'grid' | 'custom'
  items?: MomarkToolbarMenuEntry[]
  /** Vue custom panel */
  panelComponent?: Component
  /** Web Component custom panel, rendered after sanitization */
  panelHtml?: string
  /** Whether to close the panel after a panel item is clicked; default true; a menu item's click setting takes precedence */
  closeOnItemClick?: boolean

  /** Behavior in readonly mode, default disable */
  readonlyBehavior?: 'disable' | 'hide' | 'always'

  /** Renders as a dropdown button when items exist; onClick no longer fires */
  onClick?: (ctx: MomarkToolbarContext) => void | Promise<void>
}

export interface MomarkToolbarSeparator {
  type: 'separator'
  id?: string
  /** Required in top-level tools; ignored inside groups */
  after?: MomarkBuiltinToolId | string
}

export type MomarkToolbarEntry = MomarkToolbarItem | MomarkToolbarSeparator

export interface MomarkToolbarGroup {
  /** Group id, must match ^[a-z][a-z0-9-]*$, and must not duplicate built-in group ids */
  id: string
  /** Group accessibility label */
  label?: string
  /** Place after the specified group or tool; mutually exclusive with before */
  after?: MomarkBuiltinGroupId | MomarkBuiltinToolId | string
  /** Place before the specified group or tool; mutually exclusive with after */
  before?: MomarkBuiltinGroupId | MomarkBuiltinToolId | string
  /** Tools in the group, ordered by the array; the after field here is ignored */
  tools: MomarkToolbarEntry[]
}

export interface MomarkToolbarApi {
  addTool(tool: MomarkToolbarItem, after?: string): boolean
  removeTool(id: string): boolean
  updateTool(id: string, patch: Partial<Omit<MomarkToolbarItem, 'id'>>): boolean
  setToolState(id: string, state: Partial<MomarkToolbarItemState>): boolean
  setItemState(toolId: string, itemId: string, state: Partial<MomarkToolbarItemState>): boolean
  getTools(): readonly MomarkToolbarEntry[]
  addGroup(group: MomarkToolbarGroup): boolean
  removeGroup(id: string): boolean
  updateGroup(id: string, patch: Partial<Omit<MomarkToolbarGroup, 'id' | 'tools'>>): boolean
}

export interface MomarkToolEventDetail {
  id: string
}

export interface MomarkToolItemEventDetail {
  toolId: string
  itemId: string
}

export interface MomarkPanelActionEventDetail {
  toolId: string
  action: string
  close: boolean
}

export interface MomarkEditorProps {
  modelValue?: string
  theme?: 'light' | 'dark' | 'auto'
  title?: string
  placeholder?: string
  upload?: MomarkUploadHandler
  saveFormat?: MomarkSaveFormat
  options?: Partial<MomarkOptions>
  defaultMode?: MomarkViewMode
  readonly?: boolean
  tools?: MomarkToolbarEntry[]
  groups?: MomarkToolbarGroup[]
}
```

Notes:

- When `icon` is a string it must be a complete `<svg>` tag, rendered after sanitization per Section 5.5; bypassing sanitization is forbidden.
- When `icon` is omitted, render as a plain text button with the text taken from `label`; see Section 3.4 for styling.
- `aria-label` always takes `label` and does not include the shortcut; `data-tip` takes `tooltip ?? label`, with the shortcut appended per Section 18.4 when present.
- `tools[].after` only recognizes tool ids; `groups[].after` / `before` accept both group ids and tool ids.
- For group and position rules see Section 2; for state and event rules see Sections 14 and 16; for dynamic registration see Section 15.

### 6.2 Vue Component

```vue
<script setup lang="ts">
import { MomarkEditor } from '@momark/editor'
import { Sparkles, ScanSearch, Upload, Eye } from 'lucide-vue-next'

const tools = [
  {
    id: 'acme-polish',
    label: 'AI Polish',
    icon: Sparkles,
    after: 'insert', // rendered immediately after the "insert" button
    onClick: (ctx) => ctx.insert('> Generated by Acme\n\n')
  },
  {
    id: 'acme-review',
    label: 'Review',
    icon: ScanSearch,
    items: [
      { id: 'acme-accept', label: 'Accept all changes', icon: CheckCheck },
      { id: 'acme-reject', label: 'Reject all changes', icon: X }
    ]
  }
]

const groups = [
  {
    id: 'acme',
    label: 'Acme Tools',
    after: 'media', // the whole group is placed after the "file/code" group
    tools: [
      { id: 'acme-publish', label: 'Publish to Acme', icon: Upload },
      { id: 'acme-preview', label: 'Acme Preview', icon: Eye }
    ]
  }
]
</script>

<template>
  <MomarkEditor v-model="markdown" :tools="tools" :groups="groups" />
</template>
```

### 6.3 Web Component

```html
<!-- Function mode: pass onClick via property -->
<momark-editor id="editor" default-mode="split"></momark-editor>

<script type="module">
  const el = document.getElementById('editor')

  el.tools = [
    {
      id: 'acme-polish',
      label: 'AI Polish',
      after: 'insert',
      icon: '<svg …>…</svg>',
      onClick: () => publishPolishedText()
    }
  ]
</script>

<!-- JSON mode: pass serializable configuration via attribute; clicks go through events -->
<momark-editor id="json-editor" default-mode="split"></momark-editor>

<script type="module">
  const jsonEl = document.getElementById('json-editor')

  jsonEl.setAttribute('tools', JSON.stringify([
    {
      id: 'acme-publish',
      label: 'Publish to Acme',
      after: 'insert',
      icon: '<svg …>…</svg>'
    }
  ]))

  jsonEl.addEventListener('momark:tool', (event) => {
    if (event.detail.id === 'acme-publish') publish()
  })
</script>
```

Event protocol:

| Event (Web Component) | Vue emit | detail |
| --- | --- | --- |
| `momark:tool` | `tool` | `{ id: string }` |
| `momark:tool-item` | `tool-item` | `{ toolId: string; itemId: string }` |
| `momark:panel-action` | `panel-action` | `{ toolId: string; action: string; close: boolean }` |

Trigger rules:

1. When a tool has `onClick`, function mode is used: execute the function and dispatch no event.
2. When a tool has no `onClick` (JSON / attribute scenario), event mode is used: a click dispatches `momark:tool`.
3. When a menu item has `onClick`, the function is executed first; otherwise `momark:tool-item` is dispatched.
4. Clicking an element inside `panelHtml` carrying `data-momark-action="<action>"` dispatches `momark:panel-action`; when it also carries `data-momark-close`, `close` is true and the panel closes.
5. Event mode does not enter loading automatically and does not dispatch `momark:tool-error`. Async state is controlled by the host via `setToolState` / `setItemState`, and errors are handled by the host itself.
6. Function mode strictly follows Section 16.

JSON / attribute parsing rules:

1. The `tools` and `groups` attributes only accept valid JSON arrays; on parse failure the whole attribute is ignored, the last valid configuration is kept, and a development warning is emitted.
2. A single attribute is limited to 64 KiB; over-limit is ignored directly with a warning, with no truncated parsing.
3. An explicitly set property takes precedence over the attribute; the attribute only takes effect when the property is `undefined`; assigning `undefined` to the property again falls back to the attribute. Attribute changes are treated as a full replacement.
4. Properties set before the custom element is upgraded must be captured and applied on mount; setting them after `customElements.whenDefined` is recommended.
5. After unmounting and remounting, re-render per the current property / attribute; do not rely on external DOM patching.

When event mode needs to write content, use the element-level editing methods in Section 6.7; do not overwrite the whole text by modifying the `value` attribute.

### 6.4 ID Constant Exports

The package entry must export readonly constants and union types so integrators can enumerate them at compile time and runtime:

```ts
export const MOMARK_TOOLBAR_TOOL_IDS = [
  'outline', 'undo', 'redo',
  'heading',
  'bold', 'italic', 'strike', 'textcolor', 'insert',
  'fontsize', 'align',
  'ul', 'ol', 'task', 'timeline', 'table', 'callout', 'accordion',
  'formula', 'chart', 'graph', 'layout',
  'files', 'code', 'drawio', 'emoji',
  'indent', 'outdent',
  'export'
] as const

export const MOMARK_TOOLBAR_GROUP_IDS = [
  'pin', 'heading', 'inline', 'format', 'list', 'diagram', 'media', 'block', 'extra', 'export'
] as const

export const MOMARK_BUILTIN_SHORTCUTS = [
  'Mod+Z', 'Mod+Shift+Z', 'Mod+B', 'Mod+I'
] as const

export type MomarkBuiltinToolId = (typeof MOMARK_TOOLBAR_TOOL_IDS)[number]
export type MomarkBuiltinGroupId = (typeof MOMARK_TOOLBAR_GROUP_IDS)[number]
```

Constraints:

1. The constants and the actually rendered `data-momark-tool` / `data-momark-group` must be generated from the same data source; hand-writing them in two places is forbidden.
2. `MomarkToolbarItem.after` is typed as `MomarkBuiltinToolId | string`, preserving the ability to use external tools as anchors.
3. When a built-in tool is added, the constants must be updated accordingly; otherwise it is a specification violation.

### 6.5 Reactive Updates and Instance API

`tools` / `groups` are deeply reactive inputs; any field change triggers a toolbar re-render:

```vue
<MomarkEditor ref="editorRef" v-model="markdown" :tools="tools" :groups="groups" />
```

```ts
const editorRef = ref<InstanceType<typeof MomarkEditor>>()
editorRef.value?.toolbar.setToolState('acme-polish', { loading: true })
editorRef.value?.toolbar.updateTool('acme-polish', { label: 'Polish again' })
```

The Web Component exposes the same-named methods directly on the element:

```js
el.addTool({ id: 'acme-polish', label: 'AI Polish', after: 'insert' })
el.setToolState('acme-polish', { disabled: true })
el.removeTool('acme-polish')
```

Rules:

1. Vue exposes `toolbar: MomarkToolbarApi` via `defineExpose` and also forwards the same-named methods, so `editorRef.value.addTool(...)` is equivalent to `editorRef.value.toolbar.addTool(...)`; `<momark-editor>` exposes the methods directly on the element.
2. Imperative methods only modify the editor's internal registry and do not write back to the `tools` / `groups` arrays passed by the host.
3. When props and imperative methods are mixed, a reference change of `tools` / `groups` is treated as a full replacement and overwrites previous imperative additions and removals.
4. `getTools()` returns a readonly snapshot of the currently effective entries and may include `type: 'separator'`; the host should filter by `type` when iterating, and entries with `type === 'separator'` have no `label` and no click behavior.
5. All methods return `boolean` indicating whether they took effect; failures only emit a development warning and never throw.

### 6.6 Context Behavior Semantics

**Write methods**

1. `insert` / `replaceSelection` write via the CodeMirror `dispatch`, so they trigger `update:modelValue` and `change` and enter the undoable history, behaving like user input.
2. When a non-empty selection exists, both `insert` and `replaceSelection` replace the entire selection; without a selection, both insert at the cursor. `replaceSelection` has the same semantics as `insert`, only with a more explicit name.
3. In readonly mode both methods return `false` directly: no write, no event dispatched.
4. In `preview` mode both methods return `false`, and the editor does not switch back to edit mode automatically; the host must switch modes first and then call them.
5. When the editor is not mounted, they return `false`.
6. After a successful write, they return `true`.

**Reading and focus**

1. `getSelection()` reads the editor's current selection; `from` / `to` are Markdown source character offsets, not DOM offsets; it still returns the last selection after blur; when not mounted it returns `{ from: 0, to: 0, text: '' }`.
2. `getText()` returns the current full text and is still available in readonly and preview modes.
3. `focus()` focuses the editing area and restores the last primary selection; focusing is allowed in readonly mode and is a no-op in preview mode.

**State and mode**

1. `setState` only affects the current tool; `setItemState(itemId, state)` only affects the specified menu item of the current tool.
2. While an async menu item is executing, automatic loading is applied to that menu item, and the parent tool's state is unchanged.
3. `mode` reflects the current view mode in real time; `readonly` reflects the readonly state in real time.
4. After a tool is removed, its context object becomes invalid immediately, and all subsequent calls return `false` / empty values without throwing.
5. `ctx` remains valid for the lifetime of the tool, including calls made after `await`; after the tool is removed or the editor unmounts, calls after `await` return `false` / empty values, and `setState` / `setItemState` become no-ops.

### 6.7 Element-Level Editing Methods

JSON / attribute mode has no access to `ctx`, so `<momark-editor>` must expose methods that correspond one-to-one with `ctx`:

| Element method | Corresponding ctx | Description |
| --- | --- | --- |
| `el.insertText(text)` | `ctx.insert` | Insert / replace selection, returns boolean |
| `el.replaceSelection(text)` | `ctx.replaceSelection` | Same semantics as `insertText`, returns boolean |
| `el.getSelection()` | `ctx.getSelection` | Returns `{ from, to, text }` |
| `el.getText()` | `ctx.getText` | Returns the full text |
| `el.focus()` | `ctx.focus` | Focus and restore the last selection |
| `el.setItemState(toolId, itemId, state)` | `ctx.setItemState` | Update menu item state |

Semantics fully reuse Section 6.6: writes return `false` in readonly, preview, or unmounted states.

Typical event-mode usage:

```js
jsonEl.addEventListener('momark:tool', (event) => {
  if (event.detail.id === 'acme-publish') {
    jsonEl.insertText('\n> Published by Acme\n')
  }
})
```

Vue instances also expose the above methods and can call them directly through a template ref.

## 7. Dropdown Panel Specification

External dropdowns must not build their own popovers; they must reuse the toolbar panel:

- Outer: `.momark-toolbar__panel`
- Form: default `.momark-toolbar__panel--menu`; `panel: 'grid'` maps to `--grid`; `panel: 'custom'` maps to `--custom`
- Separator: `.momark-toolbar__panel__sep`
- Sub-items: plain `<button type="button">`, 16px icon + text, line height 28px

Panel position, stacking, shadow, max height, and horizontal correction are computed uniformly by the editor:

```css
.momark-toolbar__panel {
  position: absolute;
  top: calc(100% - 2px);
  z-index: 40;
  min-width: 132px;
  max-width: calc(100% - 12px);
  padding: 5px;
  border: 1px solid var(--momark-border);
  border-radius: 10px;
  background: var(--momark-panel-solid);
}
```

External code must not set `position`, `top`, `left`, `z-index`, `box-shadow`, `background`.

Sub-item structure:

```html
<button type="button">
  <svg width="16" height="16" … aria-hidden="true">…</svg>
  <span>Menu label</span>
</button>
```

Selected state uses `is-active`. For styling and behavior refer to the existing "insert", "chart", and "callout" panels.

## 8. Theme Variables

All colors must come from the following variables; hard-coding is not allowed:

| Variable | Usage |
| --- | --- |
| `--momark-panel-solid` | Panel and tooltip background |
| `--momark-panel-2` | Toolbar background |
| `--momark-border` | Regular strokes, separators |
| `--momark-border-strong` | Strong strokes |
| `--momark-hover` | hover background |
| `--momark-text` | Primary text |
| `--momark-text-dim` | Tool icons, menu text |
| `--momark-text-faint` | Faint hints |
| `--momark-accent` | Active state text/stroke |
| `--momark-accent-soft` | Active state background |
| `--momark-danger` | Destructive action text/stroke |
| `--momark-danger-soft` | Destructive action hover / active background |

`--momark-danger` and `--momark-danger-soft` are new variables and must be added across light/dark and all themes; when undefined, fall back to `oklch(0.58 0.19 25)` and `color-mix(in oklch, currentColor 14%, transparent)`.

Light/dark mode and all themes switch automatically via the theme classes on `.momark-window`; external code does not need to detect them.

## 9. Accessibility and Tooltips

1. `aria-label` uniformly takes the pure action name `label` and does not include shortcuts; built-in buttons are adjusted accordingly (e.g. `Bold`, not `Bold (Ctrl+B)`).
2. `data-tip` takes `tooltip ?? label`; when a shortcut exists, append it per Section 18.4; shortcuts only appear in the tooltip.
3. Dropdown panel buttons use visible text and do not get a separate tooltip.
4. Icons must have `aria-hidden="true"` to avoid duplicate screen reader announcements.
5. Interactive elements may only be `<button type="button">`; simulating buttons with `div` is forbidden.

## 10. Built-in Tool ID List

Rendering must supply `id` and `data-momark-tool`:

- Fixed group: `outline`, `undo`, `redo`
- Heading: `heading`
- Inline: `bold`, `italic`, `strike`, `textcolor`, `insert`
- Font size / alignment: `fontsize`, `align`
- List / block: `ul`, `ol`, `task`, `timeline`, `table`, `callout`, `accordion`
- Formula / chart: `formula`, `chart`, `graph`, `layout`
- File / code: `files`, `code`, `drawio`, `emoji`
- Block tools: `indent`, `outdent`, corresponding to `BLOCK_TOOLS`
- Export: `export`

The final DOM of a built-in tool button looks like:

```html
<button class="momark-tool" data-momark-tool="bold" aria-label="Bold" data-tip="Bold (Ctrl+B)">
```

## 11. Prohibitions

1. Never write to the toolbar externally via `appendChild` or `innerHTML`.
2. Never inject into the `--pin` group or after the export group.
3. Never build custom dropdown popovers, custom panel shadows, or custom positioning.
4. Never override the size, color, or border radius of `.momark-tool`.
5. Never use emoji, colored line icons, or non-brand icons at sizes other than 16px.
6. Never omit `aria-label` / `data-tip`.
7. Never hard-code theme-independent interface colors in icons or buttons.
8. Never override built-in shortcuts; built-in takes precedence on conflict.
9. Never build custom positioning, stacking, or backgrounds inside `panelComponent` / `panelHtml`.
10. Never override existing tools via duplicate ids; conflicts are always degraded per Section 21.

## 12. Implementation Mapping

The following 22 original gaps have all been closed; the list is retained as a regression checklist:

1. Built-in buttons now include `data-momark-tool`, and built-in groups now include `data-momark-group`; built-in `aria-label`s have been unified to pure action names, with shortcuts kept only in `data-tip`.
2. The `.momark-toolbar__group--extra` group has been added.
3. `MomarkEditor` now supports the `tools` / `groups` / `readonly` props, and `<momark-editor>` provides the corresponding properties and attributes.
4. The types `MomarkToolbarItem` / `MomarkToolbarMenuItem` / `MomarkToolbarGroup` / `MomarkToolbarContext` / `MomarkToolbarApi` / `MomarkEditorProps` are now exported.
5. Anchor resolution for `tools[].after` and `groups[].after` / `before` has been implemented.
6. Dropdown panels now support external panel branches and positioning logic.
7. The constants `MOMARK_TOOLBAR_TOOL_IDS` / `MOMARK_TOOLBAR_GROUP_IDS` / `MOMARK_BUILTIN_SHORTCUTS` and their union types are now exported.
8. Development-environment validation and warnings (including the current valid id list) have been implemented, automatically removed in production builds.
9. The runtime states `active` / `disabled` / `visible` / `loading` and their corresponding styles have been implemented.
10. Async clicks, repeated-click protection, the `tool-error` event, and error handling have been implemented.
11. Dynamic registration `addTool` / `removeTool` / `updateTool` / `setToolState` and group add/remove/update have been implemented.
12. The `readonly` state and `readonlyBehavior` readonly behavior have been implemented.
13. Shortcut registration, conflict detection, and unregistration have been implemented.
14. Toolbar visual separators and dropdown menu separators have been implemented.
15. Custom panels (`panelComponent` / `panelHtml`) and the `data-momark-action` / `data-momark-close` interaction protocol have been implemented.
16. Unmount cleanup has been implemented (keyboard listeners, document listeners, timers, and discarding unfinished Promise results).
17. JSON attribute parsing, length limits, and the `momark:tool` / `momark:tool-item` / `momark:panel-action` event channels have been implemented.
18. DOMPurify allowlist sanitization for icon / panelHtml has been implemented.
19. Context write semantics (no-op and return values in preview / readonly / unmounted states) and menu item state `setItemState` have been implemented.
20. The plain text button style `.momark-tool--text` has been implemented.
21. Element-level editing methods `insertText` / `replaceSelection` / `getSelection` / `getText` / `focus` / `setItemState` have been implemented, so JSON mode can write content.
22. `dompurify` has been added to the dependencies of `packages/editor/package.json`.

## 13. Acceptance Criteria

1. After rendering, external buttons' `class`, `data-momark-tool`, `aria-label`, and `data-tip` match built-in buttons item by item.
2. Icon size 16×16, `stroke-width=2`, color inherits `currentColor`; brand icons are 16×16 and carry `momark-tool__brand`.
3. After round-trips between edit, WYSIWYG, and split modes, external buttons exist with unchanged styles; in preview mode there is no toolbar and external tools are unavailable, and everything is fully restored after switching back.
4. In light/dark mode and all themes, button and panel colors are correct, with no hard-coded colors.
5. When the dropdown is expanded, the caret rotates 180 degrees, the panel does not exceed the toolbar, and horizontal overflow is automatically corrected.
6. With two editor instances on the same page, `data-momark-tool` uniquely locates each within its own root.
7. When the toolbar scrolls horizontally, extension groups scroll with the content, and the `--pin` group remains sticky.
8. Custom groups land at the correct position per the `after` / `before` anchor; without an anchor they are after `extra` and before `export`; empty groups are not rendered.
9. When multiple tools use the same `after` anchor, the render order matches the `tools` array, with no reversal or loss.
10. Chained anchoring (`B after A`, `C after B`) resolves correctly, and the final order matches the declaration order.
11. Unknown ids, forward references, and circular anchors fall back to `extra` with only a development warning, no error thrown, and no blocking of rendering.
12. Invalid anchors (inside the `pin` group, after export, unknown ids) fall back to the default position and do not cause toolbar rendering anomalies.
13. The ID constants exported by the package exactly match the actual DOM render result.
14. Extension capabilities such as state, async, dynamic registration, readonly, shortcuts, overflow, and conflicts are accepted item by item per Section 22.

## 14. Tool State Management Specification

### 14.1 State Fields

| Field | Type | Default | Render result |
| --- | --- | --- | --- |
| `active` | boolean | false | Adds `is-active`, syncs `aria-pressed` |
| `disabled` | boolean | false | Adds `is-disabled` and native `disabled`; rejects clicks and shortcuts |
| `visible` | boolean | true | Not rendered when false, takes no space, unregisters the shortcut, closes its panel |
| `loading` | boolean | false | Adds `is-loading`, replaces the icon with a spinning loading icon, `aria-busy="true"` |

### 14.2 Combination Rules

1. Visual and interaction priority: `disabled` > `loading` > `active` > default.
2. When `disabled`, overall opacity is reduced, and hover, clicks, and shortcuts are disabled.
3. When `loading`, the button is not grayed out; only the loading icon is shown and repeated triggering is prevented.
4. Tools with `visible: false` are not rendered and do not participate in anchor resolution, but remain in the registry and are still readable via `getTools()`.
5. `danger` is independent of the above states; it can stack with any state and only affects color.

Loading icon specification:

- Uses lucide `LoaderCircle`, 16×16, `stroke-width=2`
- Must carry the `momark-tool__spinner` class, animation `momark-spin 0.8s linear infinite`
- Stops spinning under `prefers-reduced-motion: reduce` and is shown statically only
- Button width must not change before and after loading, to avoid toolbar jitter

### 14.3 Reactive Updates

1. `tools` / `groups` are deeply watched; any state field change immediately re-renders the corresponding button without rebuilding the whole toolbar.
2. Three runtime write paths are supported: `updateTool`, `setToolState`, and `ctx.setState`.
3. Multiple writes to the same field use the last one; when the Prop reference is replaced as a whole, state is reset to the new Prop content.
4. State changes must not cause the editing area to lose focus or the selection to be lost; buttons update in place without rebuilding nodes.
5. Toggling `visible` must not change the arrangement order of adjacent tools.

## 15. Dynamic Tool Registration and Unregistration

### 15.1 Instance Methods

| Method | Description | Return value |
| --- | --- | --- |
| `addTool(tool, after?)` | Add a tool; the `after` parameter takes precedence over `tool.after` | true on success, false on failure |
| `removeTool(id)` | Remove a tool and clean up all its side effects | true on success, false on failure |
| `updateTool(id, patch)` | Shallow-merge update; `id` cannot be changed | true on success, false on failure |
| `setToolState(id, state)` | Only updates active / disabled / visible / loading | true on success, false on failure |
| `setItemState(toolId, itemId, state)` | Updates the state of the specified menu item | true on success, false on failure |
| `getTools()` | Gets a snapshot of currently effective entries, may include `type: 'separator'` | readonly array |
| `addGroup(group)` | Adds a custom group | true on success, false on failure |
| `removeGroup(id)` | Removes a custom group and its tools | true on success, false on failure |
| `updateGroup(id, patch)` | Updates the group `label` / `after` / `before` | true on success, false on failure |

### 15.2 Adding

1. `id` must be valid and globally unique; conflict handling is described in Section 21.
2. When `after` is not specified, resolve per `tool.after`; if neither exists, enter the `extra` group.
3. After adding, render immediately and register the shortcut; returning true means it has taken effect.

### 15.3 Removing

Removal must complete the following cleanup; missing any one means it was not unregistered cleanly:

1. Delete the button DOM and the placeholder within the group.
2. If its panel is currently expanded, close it immediately.
3. Unregister the shortcut.
4. Discard unfinished async results; no further state updates and no error events.
5. If other tools use it as an anchor, re-resolve their positions, falling back to `extra` when unresolvable.
6. `removeGroup` removes all tools in the group at the same time and performs the same cleanup.

### 15.4 Updating

1. `updateTool` cannot change `id`; a passed `id` field is ignored with a warning.
2. Changes to `label` / `icon` / `tooltip` / `shortcut` take effect immediately; when `shortcut` changes, the old shortcut is unregistered first, then the new one is registered.
3. Changing `after` triggers position recalculation; changing `items` rebuilds the dropdown content and closes the current panel.
4. Changing `visible` / `disabled` / `loading` is equivalent to `setToolState`.

### 15.5 Separators

Toolbar-level separators use `type: 'separator'`:

```html
<span class="momark-toolbar__sep" role="separator" aria-orientation="vertical"></span>
```

Style requirements: 1px wide, 16px high, `background: var(--momark-border)`, 4px left and right margins.

Rules:

1. Separators may appear inside `groups[].tools` and are rendered in array order.
2. Top-level `tools` also allow `type: 'separator'`, but must provide `after`; it is rendered in the group containing the resolved tool; when `after` is not provided, it is ignored with a development warning.
3. Separators do not cross groups: after anchor resolution they belong to the target tool's group and do not create a new group.
4. They are not rendered at the start or end of a group, or when adjacent to another separator.
5. The `after` field of separators inside `groups[].tools` is ignored; only array order applies.
6. Dropdown menu separators use `.momark-toolbar__panel__sep`.

### 15.6 Unmount Cleanup

When the editor unmounts or the instance is destroyed, it must:

1. Remove document-level `pointerdown`, `keydown`, and `resize` listeners.
2. Stop overflow measurement, scrollbar dragging, and all timers / `requestAnimationFrame`.
3. Clear the tool registry and shortcut map.
4. Discard the results of unfinished Promises and dispatch no further events.
5. Retain no references to unmounted DOM.

## 16. Click Events and Error Handling

### 16.1 Execution Flow

Action button clicks are processed in the following order:

1. Tools that are `disabled`, `loading`, or readonly-and-disabled are ignored directly.
2. If another expanded panel exists, close it first.
3. Execute `onClick(ctx)` synchronously.
4. When a Promise is returned, automatically enter runtime `loading`; repeated clicks are ineffective during this period.
5. Automatically end runtime `loading` after success or failure.

### 16.2 Async and Repeated Clicks

1. `onClick` may return `Promise<void>`; a non-Promise return value is treated as synchronous.
2. The same tool may execute only once before its Promise settles; subsequent clicks are discarded directly and are not queued.
3. Runtime `loading` and the Prop `loading` are merged for display; entering the loading state when either is true.
4. Inside a handler, `ctx.setState({ loading: false })` can end the loading state early; during async menu item execution use `ctx.setItemState(itemId, { loading })`, and the parent tool's state is unaffected.
5. After the tool is removed or the editor unmounts, Promise results are discarded directly.

### 16.3 Error Feedback

1. Both Promise rejection and synchronous throw are treated as execution failures.
2. On failure, end the loading state and dispatch an error event, without producing an uncaught Promise exception.
3. Vue emits the `tool-error` event; `<momark-editor>` dispatches the `momark:tool-error` CustomEvent:

```ts
{ id: string; error: unknown }
```

4. The development environment additionally outputs `console.error`; production only dispatches the event.
5. The editor does not provide built-in retries, timeouts, or confirmation dialogs; the host handles them itself.

### 16.4 Dropdown Item Clicks

1. `disabled` / `loading` menu items do not respond to clicks, and the panel stays expanded.
2. Synchronous menu items: the panel is closed first by default, then the handler executes; when `closeOnClick: false` or the tool-level `closeOnItemClick: false` is set, it stays expanded.
3. Async menu items: the panel stays expanded, runtime loading is automatically added to that menu item, and repeated clicks are ineffective; after success, `closeOnClick` decides whether to close, and on failure the panel stays expanded and an error event is dispatched.
4. Event-mode menu items (no `onClick`): close per `closeOnClick`, then dispatch `momark:tool-item`; no automatic loading and no error event.
5. Separators do not respond to any clicks.

### 16.5 Event Mode

1. When a tool or menu item has no `onClick`, event mode is used, and clicks dispatch the events defined in Section 6.3.
2. Web Component events are all `bubbles: true`, `composed: true`; the Vue side emits same-named events via `emit`.
3. Event mode does not read return values, and the editor cannot perceive async progress, so it does not set loading automatically or dispatch `tool-error`.
4. When the host needs loading, it calls `setToolState` / `setItemState` itself; errors are caught by the host.
5. Functions and events never fire at the same time: when `onClick` exists, only the function is executed.

## 17. Dropdown Menu Interaction Specification

### 17.1 Opening and Closing

| Scenario | Behavior |
| --- | --- |
| Click the trigger | Expand if collapsed; close if expanded |
| Click another trigger | Close the current one, open the new one |
| Click outside the panel | Close |
| Press Escape | Close and return focus to the trigger |
| Click a menu item | Synchronous item closes per `closeOnClick`; async item stays expanded during execution and closes per `closeOnClick` afterwards |
| Switch edit mode | Close |
| Toolbar destroyed | Close |
| Tool disabled, hidden, or removed | Close |
| Editor enters readonly | Close |
| Press Tab | Close and allow focus to move out normally |

Only one panel may be expanded at any time in the same editor.

### 17.2 Menu Item States

1. An `active` item adds `is-active` and syncs `aria-checked` (`role="menuitemcheckbox"`) or `aria-current`.
2. A `disabled` item adds `is-disabled`, cannot be clicked, and does not close the panel.
3. A `loading` item shows a loading icon, does not close the panel, and cannot be clicked repeatedly.
4. A `danger` item uses danger-colored text.
5. Items with `visible: false` are not rendered.

### 17.3 Keyboard

1. `ArrowDown` / `ArrowUp` move between visible items, skipping disabled items and separators.
2. `Home` / `End` jump to the first / last item.
3. `Enter` / `Space` activate the current item.
4. `Escape` closes the panel.
5. When moving with the keyboard, scrolling inside the panel follows to keep the current item visible.

### 17.4 ARIA

- Trigger: `aria-haspopup="menu"`, `aria-expanded`
- Panel: `role="menu"`, `aria-label` takes the tool `label`
- Menu item: `role="menuitem"`
- Separator: `role="separator"`

### 17.5 Custom Panels

1. `panel: 'custom'` must also provide `panelComponent` (Vue) or `panelHtml` (Web Component).
2. When `items` exists, `menu` / `grid` panels are rendered with priority, `panelHtml` / `panelComponent` are ignored with a development warning; `custom` only takes effect when `items` is not set.
3. Custom content is still rendered inside the `.momark-toolbar__panel--custom` shell; positioning, stacking, shadow, and width limits are handled by the editor.
4. The content area uses `.momark-toolbar__panel-body`; internal layout may be set freely, but positioning and background must not be set.
5. `panelHtml` is sanitized per Section 5.5 before mounting; if sanitization fails, the panel content is not rendered.
6. Clicking an element with `data-momark-action="<action>"` dispatches `momark:panel-action` with detail `{ toolId, action, close }`; `close` depends on whether the element also carries `data-momark-close`.
7. Vue's `panelComponent` receives `{ toolId, ctx }` as props and calls `ctx` directly inside, bypassing the event protocol.
8. Clicking an element with `data-momark-close` closes the panel; when it also carries `data-momark-action`, the event is dispatched first, then the panel closes.
9. Custom panels are also subject to all closing rules in Section 17.1.
10. When no content is provided, fall back to a normal action button with a development warning.

### 17.6 Version Boundary

The current version does not support nested submenus, multi-level flyouts, or drag-and-drop reordering. These belong to future versions and are not extended in this specification.

## 18. Shortcut Extension Specification

### 18.1 Format

1. Join with `+`, e.g. `Mod+Shift+P`.
2. Modifier keys: `Mod`, `Ctrl`, `Alt`, `Shift`, `Meta`. `Mod` maps to Ctrl on Windows / Linux and to Command on macOS.
3. Main keys: `A-Z`, `0-9`, `F1-F12`, `Enter`, `Escape`, `Space`, `Tab`, `ArrowUp`, `ArrowDown`, `ArrowLeft`, `ArrowRight`.
4. Case-insensitive, modifier-order-insensitive, normalized uniformly for display.

### 18.2 Scope and Conflicts

1. Built-in shortcuts come from the CodeMirror keymap and `EditorWindow`'s own keydown handler table; in implementation they are consolidated into the `MOMARK_BUILTIN_SHORTCUTS` constant and share the same conflict table with external shortcuts.
2. Current minimal built-in set: `Mod+Z`, `Mod+Shift+Z`, `Mod+B`, `Mod+I`; new built-in shortcuts must update the constant accordingly.
3. Shortcuts only take effect when focus is inside the editor root; no global registration.
4. On conflict with built-in shortcuts, built-in wins; the external shortcut is ignored with a warning.
5. On conflict among external tools, the first registered wins; later ones are ignored with a warning.
6. When a panel is expanded, only `Escape` is allowed; other shortcuts do not fire, to avoid accidental operations.
7. When a shortcut matches, execute `preventDefault` and `stopPropagation` first, then run the handler.
8. In event mode a shortcut hit counts as a click: dispatch `momark:tool` or `momark:tool-item`; function mode executes `onClick` directly.

### 18.3 Lifecycle

1. Register when a tool is added or its `shortcut` changes; unregister when removed or changed to empty.
2. During `visible: false`, `disabled: true`, or readonly-disabled periods, shortcuts are inactive but the registration relationship is retained, and they take effect automatically after restoration.
3. Clear the entire shortcut map when the editor unmounts.

### 18.4 Tooltip Display

1. `data-tip` takes `tooltip ?? label`.
2. When `shortcut` exists and the tooltip text does not already contain it, automatically append ` (normalized shortcut)`.
3. When a dropdown menu item has a `shortcut`, display it on the right in a dimmed color.

## 19. Readonly Mode Compatibility Specification

### 19.1 Model

1. `MomarkEditor` adds a `readonly?: boolean` Prop; `<momark-editor>` supports the `readonly` attribute and property.
2. As an HTML boolean attribute, `readonly` follows native semantics: it is `true` whenever the attribute is present, and `readonly="false"` is still `true`; to disable it, remove the attribute or set the property to `false`.
3. Readonly only affects interaction and tool availability; it does not modify document content, change the current mode, or clear the selection.

### 19.2 Built-in Tool Behavior

| Tool | In readonly |
| --- | --- |
| Outline | Available |
| Export | Available |
| Undo / Redo | Disabled |
| Heading, inline format, font size, alignment | Disabled |
| List, table, callout, timeline, accordion | Disabled |
| Formula, chart, Mermaid, multi-column | Disabled |
| File, code block, draw.io, emoji | Disabled |
| Indent | Disabled |

The default is to disable rather than hide, keeping the toolbar layout stable.

### 19.3 External Tool Behavior

1. `readonlyBehavior` defaults to `disable`.
2. `hide`: not rendered in readonly, takes no space, shortcut unregistered.
3. `always`: remains exactly the same as in normal mode during readonly.
4. Dropdown items inherit the readonly behavior of their tool; per-item declarations are not supported.
5. `readonlyBehavior: 'always'` only affects whether the tool is hidden or disabled; it does not bypass readonly write restrictions. In this case `insertText` / `replaceSelection` still return `false`, and the host must handle write authorization itself.

### 19.4 Toggling Readonly

1. Close all expanded panels immediately on toggle.
2. Recalculate button states per the table above, preserving order and custom groups.
3. In-progress async tasks continue executing but do not accept new clicks.
4. After switching back to editable, the original state and shortcuts are restored automatically.

## 20. Toolbar Overflow and Responsive Specification

### 20.1 Layout

1. The toolbar is always a single row, `flex-wrap: nowrap`; automatic wrapping is forbidden.
2. When content overflows, scroll horizontally, hide the native scrollbar, and use the existing floating scrollbar.
3. The `pin` group keeps `position: sticky` and stays sticky, always visible with a fade hint.
4. `extra`, custom groups, and the export group scroll together with the content.
5. External tools and built-in tools follow exactly the same overflow rules, with no separate handling.

### 20.2 Overflow Measurement

1. Show the floating scrollbar only when `scrollWidth > clientWidth`.
2. The scrollbar thumb has a minimum width of 36px, is draggable, and dragging syncs the toolbar's `scrollLeft`.
3. Re-measure after toolbar size changes, tool additions/removals, and visibility changes.
4. Measurement and dragging logic must not affect the sticky behavior of the fixed group.

### 20.3 Narrow Screens

1. Keep horizontal scrolling; do not provide a collapsed menu and do not shrink icon sizes.
2. The panel width limit is `calc(100% - 12px)`, with automatic horizontal correction.
3. Touch devices use native swiping and do not show hover tooltips.
4. Keyboard users can focus buttons via Tab; when focus enters, automatically scroll to the visible area.

### 20.4 Version Boundary

The current version does not provide a "more tools" collapsed menu, group collapsing, or automatic wrapping. When there are too many external tools, horizontal scrolling is the fallback; collapsing schemes will be evaluated in future versions.

## 21. ID Conflicts and Invalid Configuration Handling

All invalid configurations are degraded uniformly: never throw, never block toolbar rendering.

| Scenario | Handling |
| --- | --- |
| Invalid tool id format | Reject the tool, development warning |
| Tool id collides with a built-in id | Reject the tool, development warning |
| Tool id collides with an existing external tool | First declared is kept, later one rejected, development warning |
| Menu item id duplicated within the same menu | First declared is kept, later one not rendered, development warning |
| Group id invalid format or collides with a built-in group | Reject the group, development warning |
| Duplicate group id | First declared is kept, later one rejected |
| `updateTool` attempts to change `id` | Ignore the `id` field, apply other fields normally |
| `after` points to an unknown id | Fall back to `extra`, development warning |
| `after` points to a `pin` group tool or `export` | Fall back to `extra`, development warning |
| `after` forward reference or circular anchor | Fall back to `extra`, development warning |
| Anchor tool hidden or removed | Treated as invalid, fall back to `extra` |
| Group sets both `after` and `before` | Whole group ignored, development warning |
| Tool sets both `items` and `onClick` | Ignore `onClick`, development warning |
| `panel: 'custom'` without panel content | Fall back to a normal action button, development warning |
| Both `items` and `panelHtml` / `panelComponent` provided | `items` takes precedence, custom panel ignored, development warning |
| Invalid shortcut format | Not registered, development warning |
| Shortcut conflicts with built-in or another tool | First registered takes effect, later one ignored |
| `tools` / `groups` attribute JSON parse failure | Whole attribute ignored, last valid configuration kept, development warning |
| Attribute exceeds 64 KiB | Ignored, development warning |
| `icon` / `panelHtml` empty after sanitization | Do not render that icon or panel, development warning |
| Clicking a tool or menu item in JSON mode | Dispatch the corresponding event, do not execute a function |
| Property and attribute both present | Property takes precedence, attribute ignored |

Supplementary rules:

1. Development detection uniformly uses `import.meta.env.DEV`; in build artifacts fall back to `process.env.NODE_ENV !== 'production'`; production builds remove the warning branches via tree-shaking.
2. Warnings all go through the internal `warn()`, which is a no-op in production and outputs nothing to the console.
3. Warnings do not throw and do not change the render result.
4. Duplicate ids are not merged, overwritten, or automatically renamed.
5. All degraded results must be predictable: the same input always yields the same render result.

## 22. Extension Feature Testing and Acceptance

### 22.1 Functional Cases

| No. | Scenario | Operation | Expected |
| --- | --- | --- | --- |
| T01 | Default injection | Pass a single `tools` entry | Button appears in the `extra` group with styling identical to built-in |
| T02 | Insert after button | `after: 'insert'` | Immediately after the "insert" button, belongs to the `inline` group |
| T03 | Multiple tools with the same anchor | Two tools both `after: 'insert'` | Arranged contiguously in array order |
| T04 | Chained anchoring | C anchored after B, B anchored after a built-in | Order stays stable as built-in, B, C |
| T05 | Custom group | `groups.after: 'media'` | Whole group lands after the `media` group, does not split built-in groups |
| T06 | Empty group | All tools in the group hidden | Group not rendered, no stray separators |
| T07 | State reactivity | Toggle active / disabled / visible / loading at runtime | Buttons update in place, no jitter, no focus loss |
| T08 | Async success | `onClick` returns a Promise | loading during execution, repeated clicks ineffective, restored after success |
| T09 | Async failure | Promise reject | State restored, `tool-error` / `momark:tool-error` dispatched, no uncaught exception |
| T10 | Dynamic registration | addTool / updateTool / removeTool | Add/remove/update take effect immediately, positions and shortcuts updated |
| T11 | Unmount cleanup | Panel expanded when the tool is removed | Panel closes, shortcut unregistered, pending results discarded |
| T12 | Separator | Separator inserted between two tools | Renders a 1px vertical line; not rendered at group start/end |
| T13 | Shortcut | Register `Mod+Shift+P` | Fires when the editor is focused, not when unfocused, built-in wins on conflict |
| T14 | Dropdown keyboard | Arrow / Home / End / Enter / Escape | Focus moves correctly, disabled items skipped, Escape returns focus |
| T15 | Dropdown close | Outside click / Escape / mode switch / switch dropdown | All close, and only one panel exists at any time |
| T16 | Menu item state | disabled / loading / active / danger | Visuals and interaction conform to Section 17 |
| T17 | Readonly mode | readonly toggle | Editing tools disabled, export available, external handled per `readonlyBehavior` |
| T18 | Overflow | Too many tools to fit | Single-row horizontal scroll, `pin` sticky, floating scrollbar usable |
| T19 | ID conflict | Duplicate id / reserved id / invalid id | First declared kept, others rejected with warning, no crash |
| T20 | Theme adaptation | Light/dark and all theme switches | Button, panel, danger color, and loading state colors correct |
| T21 | Multiple instances | Two editors on the same page | No duplicate ids, `data-momark-tool` uniquely locates within each root, no interference |
| T22 | Custom panel | `panelComponent` / `panelHtml` | Shell positioned correctly, `data-momark-close` closes it |
| T23 | JSON attribute injection | Set the `tools` attribute | Renders normally, click dispatches `momark:tool` |
| T24 | Attribute parse failure | Invalid JSON or over-long content | Ignore the new value, keep the old configuration, no crash, no partial application |
| T25 | Menu event mode | Click a JSON menu item | Dispatch `momark:tool-item` with correct `{ toolId, itemId }` |
| T26 | panelHtml action | Click `data-momark-action` | Dispatch `momark:panel-action`, `close` value correct |
| T27 | Sanitization | icon / panelHtml containing script, on*, external href | All removed, scripts not executed, the rest renders normally |
| T28 | Plain text button | No `icon` passed | `.momark-tool--text` styling correct, long text truncated, screen reader gets the full text |
| T29 | Preview mode | Switch to preview then back | Toolbar invisible, external tools unclickable, configuration and state fully restored |
| T30 | Context semantics | Call ctx under preview / readonly / unfocused | Writes return false, selection and focus behavior conform to Section 6.6 |
| T31 | Menu async loading | Async menu item executes | Panel stays expanded, item-level loading, closes per `closeOnClick` when finished |
| T32 | Element-level write | Call `el.insertText` / `el.replaceSelection` in JSON mode | Replaces the selection when present, inserts otherwise, triggers `change`, returns true |
| T33 | Element-level state | `el.setItemState(toolId, itemId, { loading: true })` | Menu item enters loading, parent tool unaffected |
| T34 | readonly boolean semantics | Set `readonly="false"` | Still treated as readonly; becomes editable after removing the attribute |
| T35 | items and custom panel | Set both `items` and `panelHtml` | Renders the menu panel, ignores the custom panel with a warning |
| T36 | Event mode shortcut | JSON mode tool registers a shortcut and presses it | Dispatch `momark:tool`, do not execute a function |

### 22.2 Regression Requirements

1. Only after all the above cases pass can the extension capability be considered delivered.
2. Whenever a built-in tool is added, run T19, T12, and T13 in sync to confirm there are no conflicts in ids, separators, and shortcuts.
3. Run the key paths of T01 through T36 once each for round-trips across the four view modes, light/dark switching, and window resizing.
4. Automated tests must cover at least: state field reactivity, anchor resolution, conflict degradation, async exceptions, shortcut registration and unregistration, JSON event dispatch and element-level writes, sanitization, and multi-instance location.

### 22.3 Acceptance Result

- Execution date: 2026-12-10
- Execution method: automated assertions run against a real `<momark-editor>` instance in the playground, covering T01–T36
- Result: all 36 passed, 0 failed
- Build verification: `npm run build:editor` passed

## 23. Change Log

| Version | Date | Description |
| --- | --- | --- |
| 0.1 | 2026-12-09 | Draft; defines the target capabilities and acceptance cases for toolbar extension |
| 1.0 | 2026-12-10 | All capabilities delivered, T01–T36 acceptance passed, English version added |
