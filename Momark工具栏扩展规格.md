# Momark 工具栏扩展规格

- 版本：1.0
- 日期：2026-12-10
- 适用包：`@momark/editor`
- 状态：已实现，验收用例 T01–T36 全部通过

## 1. 目的

允许接入方在 Momark 编辑器工具栏中增加自己的图标和按钮，同时保证：

- 视觉与内置按钮逐像素一致；
- 亮暗与全部主题自动适配；
- 编辑、所见、分屏、预览模式切换后按钮不丢失；
- 不破坏工具栏滚动、吸顶、下拉面板与无障碍行为。

外部接入方只声明数据，**不直接编写或插入 button DOM**，渲染由编辑器统一完成。

## 2. 分组与注入位置

工具栏按分组渲染，分组顺序固定：

```text
[pin] | [heading] | [inline] | [format] | [list] | [diagram] | [media] | [block] | [extra] | [export]
```

每个分组渲染为：

```html
<div class="momark-toolbar__group" data-momark-group="<组 id>">…</div>
```

固定组额外加 `momark-toolbar__group--pin`，扩展组额外加 `momark-toolbar__group--extra`，其余分隔线由相邻选择器自动生成。

### 2.1 内置分组

| 组 id | 内容 |
| --- | --- |
| `pin` | 大纲、撤销、重做（滚动吸顶） |
| `heading` | 标题级别 |
| `inline` | 加粗、斜体、删除线、文字颜色、插入 |
| `format` | 字号、对齐 |
| `list` | 无序、有序、任务、时间线、表格、提示块、手风琴 |
| `diagram` | 公式、图表、Mermaid、多列 |
| `media` | 插入文件、代码块、draw.io、表情 |
| `block` | 增加缩进、减少缩进 |
| `extra` | 外部工具默认落点 |
| `export` | 导出 |

内置组 id 由编辑器保留，外部不得复用。

### 2.2 默认落点

未指定位置的外部工具追加到 `extra` 组，即块工具组之后、导出组之前。导出按钮永远保持最后一个分组。

### 2.3 创建自定义分组

通过 `groups` 声明，分组作为整体插入，不拆分内置组：

```ts
const groups: MomarkToolbarGroup[] = [
  {
    id: 'acme',
    label: 'Acme 工具',
    after: 'media', // 放在「文件/代码」组之后
    tools: [
      { id: 'acme-publish', label: '发布到 Acme', icon: Upload },
      { id: 'acme-preview', label: 'Acme 预览', icon: Eye }
    ]
  }
]
```

规则：

1. `id` 必须匹配 `^[a-z][a-z0-9-]*$`，且不得与内置组 id、其他自定义组 id 重复。
2. `after` / `before` 只能设置一个，同时设置视为无效，整组忽略并输出开发警告。
3. `after` / `before` 接受**组 id 或工具 id**。传工具 id 时解析为该工具所在分组，分组整体落在该组之后（不会插进内置组内部）。
4. 未设置锚点的自定义组，默认排在 `extra` 之后、`export` 之前。
5. 多个自定义组锚点相同时，按 `groups` 数组顺序排列。
6. `tools` 为空的组不渲染；组内工具顺序严格按数组顺序，`tools[].after` 在自定义组内被忽略。
7. 自定义组同样输出 `data-momark-group`，便于宿主定位。

### 2.4 插入到指定按钮后面

单工具级定位使用 `tools[].after`，值为**工具 id**：

```ts
const tools: MomarkToolbarItem[] = [
  { id: 'acme-polish', label: 'AI 润色', icon: Sparkles, after: 'insert' }
]
```

效果：渲染在「插入」按钮紧后面，并归属 `inline` 组。

多个工具指向同一锚点，按 `tools` 数组顺序排在锚点之后，不覆盖、不倒序：

```ts
const tools: MomarkToolbarItem[] = [
  { id: 'acme-a', label: 'A', icon: Sparkles, after: 'insert' },
  { id: 'acme-b', label: 'B', icon: Eye, after: 'insert' },
  { id: 'acme-c', label: 'C', icon: Upload, after: 'acme-b' }
]

// 渲染顺序：插入, A, B, C
```

规则：

1. `after` 命中某工具时，插入到该工具紧后面，归属该工具所在分组。
2. 多个工具指向同一锚点时，按 `tools` 数组顺序依次排列，形成连续块。
3. `after` 可以指向内置工具，也可以指向当前配置中任意已声明且可见的工具，包括 `groups[].tools` 里的工具，支持链式锚定（上例 `C` 锚在 `B` 后）。
4. 同一锚点汇聚多个来源时，先排 `groups` 内工具（按 `groups` 数组与组内顺序），再排顶层 `tools`（按数组顺序）。
5. 前向引用（指向尚未声明或尚未注册的外部工具）或循环锚定视为无效，回落到 `extra` 组。
6. `after` 优先级高于默认落点；未设置或无法解析时回落到 `extra` 组。

### 2.5 位置解析优先级

按以下顺序解析，命中即停止：

1. `tools[].after` 能解析到可见工具 → 插到该工具之后（使用该工具所在分组）。
2. `groups[].after` / `before` 能解析到组或工具 → 自定义组落在对应位置。
3. 其余外部工具与自定义组 → `extra` 之后、`export` 之前。

### 2.6 禁止的位置

1. 禁止把工具或分组注入 `pin` 组内部。该组滚动吸顶，只保留大纲、撤销、重做。
2. 禁止 `after: 'export'` 或任何排在导出之后的位置。
3. 禁止在外部对 `.momark-toolbar__row` 执行 `appendChild`。工具栏在预览模式下由 `v-if` 整块销毁，手动插入的节点切回编辑模式后会丢失，且不参与溢出测量。
4. 非法锚点（指向 `pin` 组工具、导出组之后、未知 id）一律回落到默认位置，并在开发环境输出警告。

### 2.7 如何知道当前有哪些 ID

三个来源，任选其一：

**1. 直接读 DOM**

每个分组和按钮都带稳定属性，运行时可直接枚举：

```js
[...document.querySelectorAll('.momark-toolbar [data-momark-tool]')].map((el) => ({
  id: el.dataset.momarkTool,
  group: el.closest('[data-momark-group]')?.dataset.momarkGroup,
  label: el.getAttribute('aria-label')
}))
```

分组列表：

```js
[...document.querySelectorAll('.momark-toolbar [data-momark-group]')]
  .map((el) => el.dataset.momarkGroup)
```

**2. 使用包内导出的常量与类型**

```ts
import {
  MOMARK_TOOLBAR_TOOL_IDS,
  MOMARK_TOOLBAR_GROUP_IDS
} from '@momark/editor'

console.log(MOMARK_TOOLBAR_TOOL_IDS) // ['outline', 'undo', 'redo', 'heading', …]
console.log(MOMARK_TOOLBAR_GROUP_IDS) // ['pin', 'heading', 'inline', …]

type BuiltinToolId = (typeof MOMARK_TOOLBAR_TOOL_IDS)[number]
```

`after` 直接传这些常量即可获得类型提示，避免手写字符串拼错：

```ts
{ id: 'acme-polish', label: 'AI 润色', icon: Sparkles, after: 'insert' }
```

**3. 查本文档第 10 节**

内置工具 id 与所属分组见第 10 节。开发环境下传入未知锚点会输出警告，并在警告中附带当前合法 id 列表。

### 2.8 预览模式

1. `preview` 模式下工具栏整体不渲染（`v-if` 销毁），内置工具与外部工具均不可见、不可点击。
2. 外部工具的状态、位置与快捷键配置保留，切回编辑 / 所见 / 分屏后按原配置恢复。
3. 预览模式不派发工具栏事件；`addTool` / `removeTool` / `updateTool` 仍会修改注册表，返回编辑模式后生效。
4. 上下文写入方法在预览模式下返回 `false`，不写入内容、不自动切换模式，详见第 6.6 节。
5. 外部工具不应把“预览模式可用”作为前提设计交互。

## 3. DOM 渲染契约

### 3.1 动作按钮

由编辑器渲染，外部不可自行拼装：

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

选中态时追加 `is-active`。

### 3.2 下拉按钮

有子项的工具为下拉按钮，在图标后追加 caret：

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

caret 翻转由现有样式负责，外部不要自己写 transform：

```css
.momark-tool.is-open .momark-tool__caret { transform: rotate(180deg); }
```

### 3.3 状态类

| 类名 / 属性 | 含义 | 视觉与行为 |
| --- | --- | --- |
| `is-active` | 工具处于激活状态 | 边框、背景、文字使用 accent 色；同步 `aria-pressed="true"` |
| `is-open` | 下拉已展开 | 同 `is-active`，caret 旋转 180 度；同步 `aria-expanded="true"` |
| `is-loading` | 异步执行中 | 图标替换为 16px 旋转加载图标，保留按钮宽度，`aria-busy="true"`，重复点击无效 |
| `is-disabled` + `disabled` | 工具不可用 | 降低透明度、`cursor: not-allowed`、禁用 hover 高亮、不响应点击与快捷键 |
| `momark-tool--danger` | 危险操作 | hover / active 使用危险色强调，其余与普通工具一致 |

状态视觉优先级：`disabled` > `loading` > `active` > 默认。

hover、focus-visible、尺寸、圆角、间距全部由 `.momark-tool` 承担，外部不允许覆盖。

### 3.4 无图标文本按钮

`icon` 省略时使用文本按钮，仍必须带 `.momark-tool`，额外追加 `.momark-tool--text`：

```html
<button class="momark-tool momark-tool--text" type="button" data-momark-tool="<id>" aria-label="<label>" data-tip="<tooltip ?? label>">
  <span class="momark-tool__label">发布</span>
</button>
```

样式约定：

1. 高度 30px，左右内边距 10px，字号 12.5px，行高 1。
2. `max-width: 120px`，`white-space: nowrap`，溢出显示省略号。
3. `aria-label` 必须为完整文案，截断只影响视觉，不影响读屏。
4. 文本不得包含快捷键，快捷键只出现在 `data-tip`。

## 4. ID 命名规范

| 对象 | 规则 | 示例 |
| --- | --- | --- |
| 编辑器根 | `momark-window` | — |
| 工具栏 | `momark-toolbar` | — |
| 分组 | `momark-toolbar__group` + `data-momark-group="<组 id>"`，固定组加 `--pin`，扩展组加 `--extra` | `data-momark-group="list"` |
| 内置工具按钮 | `data-momark-tool="<toolId>"` | `data-momark-tool="bold"` |
| 内置下拉面板 | `data-momark-panel="<dropdownId>"` | `data-momark-panel="heading"` |
| 外部工具按钮 | `data-momark-tool="<id>"` | `data-momark-tool="acme-publish"` |

约束：

1. 工具条目的 `id` 是整个编辑器的逻辑唯一键，必须匹配 `^[a-z][a-z0-9-]*$`，建议带宿主前缀，例如 `acme-publish`。
2. 编辑器不输出 HTML `id`，避免同页多实例产生重复 id。定位统一使用 `data-momark-tool` / `data-momark-group` / `data-momark-panel`。
3. 多实例必须在各自实例根内查询：

```js
const editor = document.querySelectorAll('.momark-window')[0]
editor.querySelector('[data-momark-tool="acme-publish"]')
```

4. 外部工具 id 不得与内置工具 id 重名。内置 id 清单见第 10 节。
5. `groups[].id` 使用同一正则，且不得与内置组 id 或其他自定义组 id 重名。组 id 与工具 id 分属两个命名空间，`after` 的解析范围不同，建议仍保持语义区分。

## 5. 图标规范

图标库统一使用 `lucide-vue-next`（当前依赖 `^1.0.0`），只允许以下三种形态。

### 5.1 线性图标（默认）

- 尺寸固定 `16 × 16`
- `stroke="currentColor"`
- `stroke-width="2"`
- `fill="none"`
- 圆角端点：`stroke-linecap="round"`、`stroke-linejoin="round"`
- 必须带 `aria-hidden="true"`

禁止：20/24px、`stroke-width` 1.5 或 2.5、彩色线性图标、emoji 作为图标。

### 5.2 下拉 caret

- 固定 `15 × 15`
- 必须使用 `class="momark-tool__caret"`
- 其余描边参数与线性图标一致
- 只在按钮有子项时出现，由编辑器追加

### 5.3 品牌图标

品牌色需要保留、无法跟随 `currentColor` 时使用：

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

约束：

- 展示尺寸固定 `16 × 16`，`viewBox` 保持原始比例，禁止拉伸变形
- 必须加 `momark-tool__brand`（`display: block`、3px 圆角）
- 允许自带 `fill`，除此之外不得写死界面颜色
- 参考实现：draw.io 按钮，见 `packages/editor/src/EditorWindow.vue` 中 `momark-tool__brand`

### 5.4 颜色

除品牌图标外，图标颜色一律用 `currentColor`；界面颜色一律使用主题变量，禁止写死十六进制或 rgba。

### 5.5 净化要求

`icon` 字符串与 `panelHtml` 可能来自服务端，必须视为不可信输入，进入 DOM 前统一净化，不提供关闭开关。

SVG 白名单：

- 标签：`svg`、`g`、`path`、`circle`、`rect`、`line`、`polyline`、`polygon`、`ellipse`、`defs`、`linearGradient`、`radialGradient`、`stop`、`clipPath`、`mask`、`title`
- 属性：`viewBox`、`width`、`height`、`fill`、`stroke`、`stroke-width`、`stroke-linecap`、`stroke-linejoin`、`fill-rule`、`clip-rule`、`d`、`cx`、`cy`、`r`、`rx`、`ry`、`x`、`y`、`x1`、`x2`、`y1`、`y2`、`points`、`transform`、`opacity`、`fill-opacity`、`stroke-opacity`、`stop-color`、`stop-opacity`、`offset`、`gradientUnits`、`class`、`aria-hidden`、`focusable`、`role`

HTML 白名单（`panelHtml`）：

- 标签：`div`、`span`、`p`、`label`、`button`、`input`、`select`、`option`、`textarea`、`ul`、`ol`、`li`、`svg` 及其白名单子标签
- 属性：`class`、`type`、`value`、`placeholder`、`disabled`、`checked`、`selected`、`for`、`aria-*`、`data-momark-action`、`data-momark-close`
- 内联 `style` 仅允许布局属性（`display`、`flex`、`gap`、`width`、`height`、`padding`、`margin`、`align-*`、`justify-*`、`grid-*`），禁止 `position`、`url()`、`expression`、`@import`

必须移除：

- `script`、`style`、`iframe`、`object`、`embed`、`link`、`meta`、`form`、`foreignObject`、`image`、`use`
- 所有 `on*` 事件属性
- `href` / `xlink:href` 中的外部地址与 `javascript:` 协议
- `srcdoc`、`srcset`、`formaction`

处理规则：

1. 默认使用 DOMPurify（SVG profile 与 HTML profile）净化后再挂载。
2. 单个非法节点被移除，其余内容保留；开发环境输出警告。
3. 净化失败时整段图标或面板降级为不渲染，不阻断工具栏。
4. 接入方不得依赖“受信任 HTML”绕过净化。
5. Vue 端传入的图标组件不经过字符串净化，由宿主保证组件本身安全；一旦序列化为字符串（JSON / attribute）则必须净化。
6. `dompurify` 为新增运行时依赖，必须写入 `packages/editor/package.json` 的 `dependencies`，并在发布说明中注明。

## 6. 接入 API

### 6.1 类型定义

```ts
import type { Component } from 'vue'
import type { MomarkOptions } from '@momark/core'
import type { MomarkSaveFormat, MomarkUploadHandler, MomarkViewMode } from './types'

export interface MomarkToolbarContext {
  /** 在当前光标处插入 Markdown 文本；返回是否写入成功 */
  insert(text: string): boolean
  /** 替换当前选区；无选区时等同插入；返回是否写入成功 */
  replaceSelection(text: string): boolean
  /** 读取当前选区；编辑器未挂载时返回 { from: 0, to: 0, text: '' } */
  getSelection(): { from: number; to: number; text: string }
  /** 读取当前全文 */
  getText(): string
  /** 聚焦编辑器并恢复其最后一次选区 */
  focus(): void
  /** 更新当前工具的运行时状态 */
  setState(state: Partial<MomarkToolbarItemState>): void
  /** 更新当前工具某个菜单项的运行时状态 */
  setItemState(itemId: string, state: Partial<MomarkToolbarItemState>): void
  /** 当前编辑器是否只读 */
  readonly: boolean
  /** 当前视图模式 */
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
  /** Vue 端传 lucide 组件；HTML / Web Component 端传完整 SVG 字符串 */
  icon?: Component | string
  active?: boolean
  disabled?: boolean
  visible?: boolean
  loading?: boolean
  shortcut?: string
  danger?: boolean
  /** 点击后是否关闭面板，默认 true */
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

  /** 以下状态均支持运行时响应式更新 */
  active?: boolean
  disabled?: boolean
  visible?: boolean
  loading?: boolean

  /** 悬浮提示，缺省取 label */
  tooltip?: string
  /** 快捷键，如 Mod+Shift+P */
  shortcut?: string
  /** 危险操作，使用危险色强调 */
  danger?: boolean

  /** 插到指定工具之后；可指向任意已声明且可见的工具。缺省追加到 extra 组 */
  after?: MomarkBuiltinToolId | string

  /** 面板形态，默认 menu；custom 需配合 panelComponent 或 panelHtml */
  panel?: 'menu' | 'grid' | 'custom'
  items?: MomarkToolbarMenuEntry[]
  /** Vue 自定义面板 */
  panelComponent?: Component
  /** Web Component 自定义面板，净化后渲染 */
  panelHtml?: string
  /** 面板项点击后是否关闭，默认 true；menu 项的 click 设置优先 */
  closeOnItemClick?: boolean

  /** 只读模式行为，默认 disable */
  readonlyBehavior?: 'disable' | 'hide' | 'always'

  /** 有 items 时渲染为下拉按钮，onClick 不再触发 */
  onClick?: (ctx: MomarkToolbarContext) => void | Promise<void>
}

export interface MomarkToolbarSeparator {
  type: 'separator'
  id?: string
  /** 顶层 tools 中必填；组内 tools 中被忽略 */
  after?: MomarkBuiltinToolId | string
}

export type MomarkToolbarEntry = MomarkToolbarItem | MomarkToolbarSeparator

export interface MomarkToolbarGroup {
  /** 分组 id，需匹配 ^[a-z][a-z0-9-]*$，且不与内置组 id 重名 */
  id: string
  /** 分组无障碍标签 */
  label?: string
  /** 放在指定分组或工具之后；与 before 互斥 */
  after?: MomarkBuiltinGroupId | MomarkBuiltinToolId | string
  /** 放在指定分组或工具之前；与 after 互斥 */
  before?: MomarkBuiltinGroupId | MomarkBuiltinToolId | string
  /** 组内工具，顺序按数组；这里的 after 字段被忽略 */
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

说明：

- `icon` 为字符串时必须是完整 `<svg>` 标签，按第 5.5 节净化后渲染，禁止绕过净化。
- `icon` 省略时按纯文本按钮渲染，文案取 `label`，样式见第 3.4 节。
- `aria-label` 固定取 `label`，不包含快捷键；`data-tip` 取 `tooltip ?? label`，有 `shortcut` 时按第 18.4 节追加。
- `tools[].after` 只认工具 id；`groups[].after` / `before` 同时接受组 id 与工具 id。
- 分组与位置规则见第 2 节，状态与事件规则见第 14、16 节，动态注册见第 15 节。

### 6.2 Vue 组件

```vue
<script setup lang="ts">
import { MomarkEditor } from '@momark/editor'
import { Sparkles, ScanSearch, Upload, Eye } from 'lucide-vue-next'

const tools = [
  {
    id: 'acme-polish',
    label: 'AI 润色',
    icon: Sparkles,
    after: 'insert', // 渲染在「插入」按钮紧后面
    onClick: (ctx) => ctx.insert('> 由 Acme 生成\n\n')
  },
  {
    id: 'acme-review',
    label: '审阅',
    icon: ScanSearch,
    items: [
      { id: 'acme-accept', label: '接受全部修改', icon: CheckCheck },
      { id: 'acme-reject', label: '拒绝全部修改', icon: X }
    ]
  }
]

const groups = [
  {
    id: 'acme',
    label: 'Acme 工具',
    after: 'media', // 整个分组放在「文件/代码」组之后
    tools: [
      { id: 'acme-publish', label: '发布到 Acme', icon: Upload },
      { id: 'acme-preview', label: 'Acme 预览', icon: Eye }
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
<!-- 函数模式：property 传入 onClick -->
<momark-editor id="editor" default-mode="split"></momark-editor>

<script type="module">
  const el = document.getElementById('editor')

  el.tools = [
    {
      id: 'acme-polish',
      label: 'AI 润色',
      after: 'insert',
      icon: '<svg …>…</svg>',
      onClick: () => publishPolishedText()
    }
  ]
</script>

<!-- JSON 模式：attribute 传入可序列化配置，点击走事件 -->
<momark-editor id="json-editor" default-mode="split"></momark-editor>

<script type="module">
  const jsonEl = document.getElementById('json-editor')

  jsonEl.setAttribute('tools', JSON.stringify([
    {
      id: 'acme-publish',
      label: '发布到 Acme',
      after: 'insert',
      icon: '<svg …>…</svg>'
    }
  ]))

  jsonEl.addEventListener('momark:tool', (event) => {
    if (event.detail.id === 'acme-publish') publish()
  })
</script>
```

事件协议：

| 事件（Web Component） | Vue emit | detail |
| --- | --- | --- |
| `momark:tool` | `tool` | `{ id: string }` |
| `momark:tool-item` | `tool-item` | `{ toolId: string; itemId: string }` |
| `momark:panel-action` | `panel-action` | `{ toolId: string; action: string; close: boolean }` |

触发规则：

1. 工具存在 `onClick` 时走函数模式，执行函数，不再派发事件。
2. 工具没有 `onClick`（JSON / attribute 场景）时走事件模式，点击派发 `momark:tool`。
3. 菜单项存在 `onClick` 时优先执行函数，否则派发 `momark:tool-item`。
4. `panelHtml` 内带 `data-momark-action="<action>"` 的元素被点击时派发 `momark:panel-action`；带 `data-momark-close` 时 `close` 为 true 并关闭面板。
5. 事件模式不自动进入 loading，也不派发 `momark:tool-error`。异步状态由宿主调用 `setToolState` / `setItemState` 控制，异常由宿主自行处理。
6. 函数模式严格遵循第 16 节。

JSON / attribute 解析规则：

1. `tools`、`groups` attribute 只接受合法 JSON 数组；解析失败时整条 attribute 忽略，保留上一次有效配置，并输出开发警告。
2. 单个 attribute 长度上限 64 KiB，超限直接忽略并警告，不做截断解析。
3. property 显式设置后优先于 attribute，attribute 仅在 property 为 `undefined` 时生效；property 再赋值为 `undefined` 后回落 attribute。attribute 变化视为全量替换。
4. 在自定义元素升级前设置的 property 需被回收并在挂载时应用；推荐在 `customElements.whenDefined` 之后设置。
5. 卸载再挂载后按当前 property / attribute 重新渲染，不依赖外部补 DOM。

事件模式需要写入内容时，使用第 6.7 节的元素级编辑方法，不要通过修改 `value` attribute 覆盖全文。

### 6.4 ID 常量导出

包入口必须导出只读常量与联合类型，供接入方在编译期和运行时枚举：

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

约束：

1. 常量与实际渲染的 `data-momark-tool` / `data-momark-group` 必须由同一份数据生成，禁止两处手写。
2. `MomarkToolbarItem.after` 类型为 `MomarkBuiltinToolId | string`，保留外部工具作为锚点的能力。
3. 新增内置工具时必须同步更新常量，否则视为规格违约。

### 6.5 响应式更新与实例 API

`tools` / `groups` 为深度响应式输入，任何字段变化都会触发工具栏重渲染：

```vue
<MomarkEditor ref="editorRef" v-model="markdown" :tools="tools" :groups="groups" />
```

```ts
const editorRef = ref<InstanceType<typeof MomarkEditor>>()
editorRef.value?.toolbar.setToolState('acme-polish', { loading: true })
editorRef.value?.toolbar.updateTool('acme-polish', { label: '重新润色' })
```

Web Component 直接把同名方法挂在元素上：

```js
el.addTool({ id: 'acme-polish', label: 'AI 润色', after: 'insert' })
el.setToolState('acme-polish', { disabled: true })
el.removeTool('acme-polish')
```

规则：

1. Vue 通过 `defineExpose` 暴露 `toolbar: MomarkToolbarApi`，同时透传同名方法，`editorRef.value.addTool(...)` 与 `editorRef.value.toolbar.addTool(...)` 等价；`<momark-editor>` 直接把方法挂在元素上。
2. 命令式方法只修改编辑器内部注册表，不回写宿主传入的 `tools` / `groups` 数组。
3. 混用 props 与命令式方法时，`tools` / `groups` 的引用变化视为全量替换，会覆盖此前的命令式增删。
4. `getTools()` 返回当前生效条目只读快照，可能包含 `type: 'separator'`；宿主遍历时按 `type` 过滤，`type === 'separator'` 的条目没有 `label` 与点击行为。
5. 所有方法返回 `boolean` 表示是否生效，失败只输出开发警告，不抛异常。

### 6.6 上下文行为语义

**写入类方法**

1. `insert` / `replaceSelection` 通过 CodeMirror `dispatch` 写入，因此会触发 `update:modelValue` 与 `change`，并进入可撤销历史，行为与用户输入一致。
2. 存在非空选区时，`insert` 与 `replaceSelection` 都替换整个选区；无选区时都在光标处插入。`replaceSelection` 与 `insert` 语义一致，只是命名更明确。
3. 只读模式下两个方法直接返回 `false`，不写入、不派发事件。
4. `preview` 模式下两个方法返回 `false`，编辑器不会自动切回编辑模式；需要宿主先切换模式再调用。
5. 编辑器未挂载时返回 `false`。
6. 写入成功后返回 `true`。

**读取与焦点**

1. `getSelection()` 读取编辑器当前 selection，`from` / `to` 是 Markdown 源码字符偏移，不是 DOM 偏移；失焦时仍返回最后一次选区；未挂载时返回 `{ from: 0, to: 0, text: '' }`。
2. `getText()` 返回当前全文，只读与预览模式下仍可用。
3. `focus()` 聚焦编辑区并恢复最后一次主选区；只读模式允许聚焦，预览模式为空操作。

**状态与模式**

1. `setState` 只作用于当前工具；`setItemState(itemId, state)` 只作用于当前工具的指定菜单项。
2. 异步菜单项执行期间，自动 loading 加在该菜单项上，父工具状态不变。
3. `mode` 实时反映当前视图模式；`readonly` 实时反映只读状态。
4. 工具被移除后，其上下文对象立即失效，后续调用一律返回 `false` / 空值，不抛异常。
5. `ctx` 在工具存在期间始终有效，包括 `await` 之后再次调用；工具被移除或编辑器卸载后，`await` 之后的调用返回 `false` / 空值，`setState` / `setItemState` 变为空操作。

### 6.7 元素级编辑方法

JSON / attribute 模式拿不到 `ctx`，`<momark-editor>` 必须直接暴露与 `ctx` 一一对应的方法：

| 元素方法 | 对应 ctx | 说明 |
| --- | --- | --- |
| `el.insertText(text)` | `ctx.insert` | 插入 / 替换选区，返回 boolean |
| `el.replaceSelection(text)` | `ctx.replaceSelection` | 语义同 `insertText`，返回 boolean |
| `el.getSelection()` | `ctx.getSelection` | 返回 `{ from, to, text }` |
| `el.getText()` | `ctx.getText` | 返回全文 |
| `el.focus()` | `ctx.focus` | 聚焦并恢复最后一次选区 |
| `el.setItemState(toolId, itemId, state)` | `ctx.setItemState` | 更新菜单项状态 |

语义完全复用第 6.6 节：只读、预览、未挂载时写入返回 `false`。

事件模式典型用法：

```js
jsonEl.addEventListener('momark:tool', (event) => {
  if (event.detail.id === 'acme-publish') {
    jsonEl.insertText('\n> 由 Acme 发布\n')
  }
})
```

Vue 实例同样暴露上述方法，可直接通过模板 ref 调用。

## 7. 下拉面板规范

外部下拉不得自建浮层，必须复用工具栏面板：

- 外层：`.momark-toolbar__panel`
- 形态：默认 `.momark-toolbar__panel--menu`；`panel: 'grid'` 对应 `--grid`；`panel: 'custom'` 对应 `--custom`
- 分隔线：`.momark-toolbar__panel__sep`
- 子项：普通 `<button type="button">`，图标 16px + 文案，行高 28px

面板的位置、层级、阴影、最大高度、横向纠偏由编辑器统一计算：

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

外部禁止设置 `position`、`top`、`left`、`z-index`、`box-shadow`、`background`。

子项结构：

```html
<button type="button">
  <svg width="16" height="16" … aria-hidden="true">…</svg>
  <span>菜单文案</span>
</button>
```

选中态使用 `is-active`。样式与行为参考现有「插入」「图表」「提示块」面板。

## 8. 主题变量

所有颜色必须来自以下变量，不允许写死：

| 变量 | 用途 |
| --- | --- |
| `--momark-panel-solid` | 面板、提示背景 |
| `--momark-panel-2` | 工具栏背景 |
| `--momark-border` | 常规描边、分隔 |
| `--momark-border-strong` | 强描边 |
| `--momark-hover` | hover 背景 |
| `--momark-text` | 主文字 |
| `--momark-text-dim` | 工具图标、菜单文字 |
| `--momark-text-faint` | 弱提示 |
| `--momark-accent` | 激活态文字/描边 |
| `--momark-accent-soft` | 激活态背景 |
| `--momark-danger` | 危险操作文字/描边 |
| `--momark-danger-soft` | 危险操作 hover / active 背景 |

`--momark-danger` 与 `--momark-danger-soft` 为新增变量，需在亮暗及全部主题中补齐；未定义时回退为 `oklch(0.58 0.19 25)` 与 `color-mix(in oklch, currentColor 14%, transparent)`。

亮暗模式及全部主题由 `.momark-window` 上的主题类自动切换，外部无需判断。

## 9. 无障碍与提示

1. `aria-label` 统一取纯动作名 `label`，不包含快捷键；内置按钮同步按此调整（如 `加粗`，而非 `加粗 (Ctrl+B)`）。
2. `data-tip` 取 `tooltip ?? label`，存在快捷键时按第 18.4 节追加，快捷键只出现在提示中。
3. 下拉面板按钮使用可见文案，不再单独加 tooltip。
4. 图标必须 `aria-hidden="true"`，避免读屏重复朗读。
5. 交互元素只允许 `<button type="button">`，禁止用 `div` 模拟按钮。

## 10. 内置工具 ID 清单

渲染时需补齐 `id` 与 `data-momark-tool`：

- 固定组：`outline`、`undo`、`redo`
- 标题：`heading`
- 行内：`bold`、`italic`、`strike`、`textcolor`、`insert`
- 字号/对齐：`fontsize`、`align`
- 列表/块：`ul`、`ol`、`task`、`timeline`、`table`、`callout`、`accordion`
- 公式/图表：`formula`、`chart`、`graph`、`layout`
- 文件/代码：`files`、`code`、`drawio`、`emoji`
- 块工具：`indent`、`outdent`，对应 `BLOCK_TOOLS`
- 导出：`export`

内置工具按钮最终 DOM 形如：

```html
<button class="momark-tool" data-momark-tool="bold" aria-label="加粗" data-tip="加粗 (Ctrl+B)">
```

## 11. 禁止事项

1. 禁止在外部 `appendChild`、`innerHTML` 写入工具栏。
2. 禁止注入 `--pin` 组或导出组之后。
3. 禁止自建下拉浮层、自定义面板阴影和定位。
4. 禁止覆盖 `.momark-tool` 的尺寸、颜色、圆角。
5. 禁止使用 emoji、彩色线性图标、16px 之外的非品牌图标。
6. 禁止省略 `aria-label` / `data-tip`。
7. 禁止在图标或按钮中写死主题无关的界面颜色。
8. 禁止覆盖内置快捷键，冲突时以内置为准。
9. 禁止在 `panelComponent` / `panelHtml` 中自建定位、层级和背景。
10. 禁止通过重复 id 覆盖已有工具，冲突一律按第 21 节降级处理。

## 12. 实现对照

以下 22 项原始差距已全部补齐，保留清单作为回归检查依据：

1. 内置按钮已补齐 `data-momark-tool`，内置分组已补齐 `data-momark-group`；内置 `aria-label` 已统一为纯动作名，快捷键只保留在 `data-tip` 中。
2. 已新增 `.momark-toolbar__group--extra` 分组。
3. `MomarkEditor` 已支持 `tools` / `groups` / `readonly` prop，`<momark-editor>` 已提供对应 property 与 attribute。
4. 已导出 `MomarkToolbarItem` / `MomarkToolbarMenuItem` / `MomarkToolbarGroup` / `MomarkToolbarContext` / `MomarkToolbarApi` / `MomarkEditorProps` 类型。
5. 已实现 `tools[].after` 与 `groups[].after` / `before` 的锚点解析。
6. 下拉面板已支持外部面板分支与定位逻辑。
7. 已导出 `MOMARK_TOOLBAR_TOOL_IDS` / `MOMARK_TOOLBAR_GROUP_IDS` / `MOMARK_BUILTIN_SHORTCUTS` 常量及联合类型。
8. 已实现开发环境校验与警告（附当前合法 id 列表），生产构建自动移除。
9. 已实现 `active` / `disabled` / `visible` / `loading` 运行时状态及对应样式。
10. 已实现异步点击、重复点击保护、`tool-error` 事件与异常处理。
11. 已实现动态注册 `addTool` / `removeTool` / `updateTool` / `setToolState` 及分组增删改。
12. 已实现 `readonly` 状态与 `readonlyBehavior` 只读行为。
13. 已实现快捷键注册、冲突检测与注销。
14. 已实现工具栏视觉分隔线与下拉菜单分隔线。
15. 已实现自定义面板（`panelComponent` / `panelHtml`）及 `data-momark-action` / `data-momark-close` 交互协议。
16. 已实现卸载清理（键盘监听、document 监听、定时器、未完成 Promise 结果丢弃）。
17. 已实现 JSON attribute 解析、长度限制与 `momark:tool` / `momark:tool-item` / `momark:panel-action` 事件通道。
18. 已实现 icon / panelHtml 的 DOMPurify 白名单净化。
19. 已实现上下文写入语义（preview / readonly / 未挂载时的 no-op 与返回值）及菜单项状态 `setItemState`。
20. 已实现纯文本按钮样式 `.momark-tool--text`。
21. 已实现元素级编辑方法 `insertText` / `replaceSelection` / `getSelection` / `getText` / `focus` / `setItemState`，JSON 模式可写入内容。
22. `dompurify` 已加入 `packages/editor/package.json` 依赖。

## 13. 验收标准

1. 外部按钮渲染后的 `class`、`data-momark-tool`、`aria-label`、`data-tip` 与内置按钮逐项一致。
2. 图标尺寸 16×16、`stroke-width=2`、颜色继承 `currentColor`；品牌图标 16×16 且带 `momark-tool__brand`。
3. 编辑、所见、分屏模式往返后外部按钮存在且样式不变；预览模式下无工具栏、外部工具不可用，切回后完整恢复。
4. 亮暗模式及全部主题下，按钮和面板颜色正确，无写死颜色。
5. 下拉展开时 caret 旋转 180 度，面板位置不超出工具栏，横向溢出时自动纠偏。
6. 同页两个编辑器实例时，用 `data-momark-tool` 在各自根内可唯一定位。
7. 工具栏横向滚动时，扩展组随内容滚动，`--pin` 组保持吸顶。
8. 自定义分组按 `after` / `before` 锚点落在正确位置；未设锚点时位于 `extra` 之后、`export` 之前；空分组不渲染。
9. 多个工具使用同一 `after` 锚点时，渲染顺序与 `tools` 数组一致，不出现倒序或丢失。
10. 链式锚定（`B after A`、`C after B`）解析正确，最终顺序与声明顺序一致。
11. 未知 id、前向引用、循环锚点回落到 `extra`，仅输出开发警告，不抛错、不阻断渲染。
12. 非法锚点（`pin` 组内、导出之后、未知 id）回落到默认位置，不导致工具栏渲染异常。
13. 包导出的 ID 常量与 DOM 实际渲染结果完全一致。
14. 状态、异步、动态注册、只读、快捷键、溢出、冲突等扩展能力按第 22 节逐项验收。

## 14. 工具状态管理规范

### 14.1 状态字段

| 字段 | 类型 | 默认 | 渲染结果 |
| --- | --- | --- | --- |
| `active` | boolean | false | 追加 `is-active`，同步 `aria-pressed` |
| `disabled` | boolean | false | 追加 `is-disabled` 与原生 `disabled`，拒绝点击与快捷键 |
| `visible` | boolean | true | false 时不渲染，不占位，注销快捷键，关闭所属面板 |
| `loading` | boolean | false | 追加 `is-loading`，图标替换为旋转加载图标，`aria-busy="true"` |

### 14.2 组合规则

1. 视觉与交互优先级：`disabled` > `loading` > `active` > 默认。
2. `disabled` 时整体降低透明度并禁用 hover、点击、快捷键。
3. `loading` 时不置灰，只显示加载图标并阻止重复触发。
4. `visible: false` 的工具不渲染、不参与锚点解析，但仍保留在注册表中，`getTools()` 仍可读到。
5. `danger` 与上述状态互斥无关，可与任意状态叠加，只影响颜色。

加载图标规格：

- 使用 lucide `LoaderCircle`，16×16，`stroke-width=2`
- 必须带 `momark-tool__spinner` 类，动画 `momark-spin 0.8s linear infinite`
- `prefers-reduced-motion: reduce` 时停止旋转，仅静态显示
- 加载前后按钮宽度不得变化，避免工具栏抖动

### 14.3 响应式更新

1. `tools` / `groups` 深度监听，任一状态字段变化立即重渲染对应按钮，不重建整条工具栏。
2. 支持 `updateTool`、`setToolState` 与 `ctx.setState` 三种运行时写入。
3. 同一字段多次写入以最后一次为准；Prop 引用整体替换时，以新 Prop 内容重置状态。
4. 状态变化不得导致编辑区失焦或选区丢失；按钮原地更新，不重建节点。
5. 切换 `visible` 不得改变相邻工具的排列顺序。

## 15. 动态工具注册与卸载

### 15.1 实例方法

| 方法 | 说明 | 返回值 |
| --- | --- | --- |
| `addTool(tool, after?)` | 新增工具；`after` 参数优先于 `tool.after` | 成功 true，失败 false |
| `removeTool(id)` | 移除工具并清理其全部副作用 | 成功 true，失败 false |
| `updateTool(id, patch)` | 浅合并更新，`id` 不可修改 | 成功 true，失败 false |
| `setToolState(id, state)` | 只更新 active / disabled / visible / loading | 成功 true，失败 false |
| `setItemState(toolId, itemId, state)` | 更新指定菜单项的状态 | 成功 true，失败 false |
| `getTools()` | 获取当前生效条目快照，可能包含 `type: 'separator'` | 只读数组 |
| `addGroup(group)` | 新增自定义分组 | 成功 true，失败 false |
| `removeGroup(id)` | 移除自定义分组及其工具 | 成功 true，失败 false |
| `updateGroup(id, patch)` | 更新分组 `label` / `after` / `before` | 成功 true，失败 false |

### 15.2 新增

1. `id` 必须合法且全局唯一，冲突处理见第 21 节。
2. 未指定 `after` 时按 `tool.after` 解析；两者都没有则进入 `extra` 组。
3. 新增后立即渲染并注册快捷键；返回 true 表示已生效。

### 15.3 移除

移除必须完成以下清理，缺一视为未卸载干净：

1. 删除按钮 DOM 与分组内的占位。
2. 若其面板正在展开，立即关闭。
3. 注销快捷键。
4. 丢弃尚未完成的异步结果，不再更新状态、不再触发错误事件。
5. 其他工具若以它为锚点，重新解析位置，无法解析时回落 `extra`。
6. `removeGroup` 同时移除组内全部工具，并执行同样的清理。

### 15.4 更新

1. `updateTool` 不可修改 `id`，传入的 `id` 字段被忽略并输出警告。
2. 修改 `label` / `icon` / `tooltip` / `shortcut` 立即生效；修改 `shortcut` 时先注销旧快捷键再注册新快捷键。
3. 修改 `after` 触发位置重算；修改 `items` 重建下拉内容并关闭当前面板。
4. 修改 `visible` / `disabled` / `loading` 等同 `setToolState`。

### 15.5 分隔线

工具栏级分隔线使用 `type: 'separator'`：

```html
<span class="momark-toolbar__sep" role="separator" aria-orientation="vertical"></span>
```

样式要求：宽 1px、高 16px、`background: var(--momark-border)`、左右外边距 4px。

规则：

1. 分隔线可出现在 `groups[].tools` 内，按数组顺序渲染。
2. 顶层 `tools` 也允许 `type: 'separator'`，但必须提供 `after`，解析到哪个工具就渲染在该工具所在分组内；未提供 `after` 时忽略并输出开发警告。
3. 分隔线不跨组：锚点解析后归属于目标工具所在分组，不会新建分组。
4. 位于组首、组尾，或与另一条分隔线相邻时不渲染。
5. `groups[].tools` 内的分隔线 `after` 字段被忽略，只按数组顺序。
6. 下拉菜单分隔线使用 `.momark-toolbar__panel__sep`。

### 15.6 卸载清理

编辑器卸载或实例销毁时必须：

1. 移除 document 级 `pointerdown`、`keydown`、`resize` 监听。
2. 停止溢出测量、滚动条拖拽与所有定时器 / `requestAnimationFrame`。
3. 清空工具注册表与快捷键映射。
4. 丢弃未完成 Promise 的结果，不再派发任何事件。
5. 不保留对已卸载 DOM 的引用。

## 16. 点击事件与异常处理

### 16.1 执行流程

动作按钮点击按以下顺序处理：

1. `disabled`、`loading`、只读且被禁用的工具直接忽略。
2. 若存在其他展开的面板，先关闭。
3. 同步执行 `onClick(ctx)`。
4. 返回 Promise 时自动进入运行时 `loading`，期间重复点击无效。
5. 成功或失败后自动结束运行时 `loading`。

### 16.2 异步与重复点击

1. `onClick` 允许返回 `Promise<void>`；返回值非 Promise 时按同步处理。
2. 同一工具在 Promise 未结束前只允许一次执行，后续点击直接丢弃，不排队。
3. 运行时 `loading` 与 Prop 的 `loading` 合并展示，任一为 true 即进入加载态。
4. 处理器内可通过 `ctx.setState({ loading: false })` 提前结束加载态；菜单项异步执行时使用 `ctx.setItemState(itemId, { loading })`，父工具状态不受影响。
5. 工具被移除或编辑器卸载后，Promise 结果直接丢弃。

### 16.3 异常反馈

1. Promise reject 或同步 throw 都视为执行失败。
2. 失败时结束加载态，派发错误事件，不产生未捕获的 Promise 异常。
3. Vue 触发 `tool-error` 事件，`<momark-editor>` 派发 `momark:tool-error` CustomEvent：

```ts
{ id: string; error: unknown }
```

4. 开发环境额外输出 `console.error`，生产环境仅派发事件。
5. 编辑器不内置重试、超时和确认弹窗，由宿主自行处理。

### 16.4 下拉项点击

1. `disabled` / `loading` 的菜单项不响应点击，面板保持展开。
2. 同步菜单项：默认先关闭面板，再执行处理器；`closeOnClick: false` 或工具级 `closeOnItemClick: false` 时保持展开。
3. 异步菜单项：面板保持展开，自动给该菜单项加运行时 loading，重复点击无效；成功后按 `closeOnClick` 决定是否关闭，失败时保持展开并派发错误事件。
4. 事件模式菜单项（无 `onClick`）：按 `closeOnClick` 关闭后派发 `momark:tool-item`，不自动 loading、不派发错误事件。
5. 分隔线不响应任何点击。

### 16.5 事件模式

1. 工具或菜单项没有 `onClick` 时进入事件模式，点击派发第 6.3 节定义的事件。
2. Web Component 事件均为 `bubbles: true`、`composed: true`；Vue 端通过 `emit` 派发同名事件。
3. 事件模式不读取返回值，编辑器无法感知异步进度，因此不自动设置 loading，也不派发 `tool-error`。
4. 宿主需要 loading 时自行调用 `setToolState` / `setItemState`；异常由宿主自行捕获。
5. 函数与事件不会同时触发：存在 `onClick` 时只执行函数。

## 17. 下拉菜单交互规范

### 17.1 打开与关闭

| 场景 | 行为 |
| --- | --- |
| 点击触发器 | 未展开则展开；已展开则关闭 |
| 点击其他触发器 | 关闭当前，打开新的 |
| 点击面板外 | 关闭 |
| 按 Escape | 关闭并把焦点还给触发器 |
| 点击菜单项 | 同步项按 `closeOnClick` 关闭；异步项执行期间保持展开，结束后按 `closeOnClick` 关闭 |
| 切换编辑模式 | 关闭 |
| 工具栏被销毁 | 关闭 |
| 工具被禁用、隐藏、移除 | 关闭 |
| 编辑器进入只读 | 关闭 |
| 按 Tab | 关闭并允许焦点正常移出 |

同一编辑器任意时刻只允许一个面板展开。

### 17.2 菜单项状态

1. `active` 项追加 `is-active`，同步 `aria-checked`（`role="menuitemcheckbox"`）或 `aria-current`。
2. `disabled` 项追加 `is-disabled`，不可点击，不关闭面板。
3. `loading` 项显示加载图标，不关闭面板，不可重复点击。
4. `danger` 项使用危险色文字。
5. `visible: false` 的项不渲染。

### 17.3 键盘

1. `ArrowDown` / `ArrowUp` 在可见项之间移动，跳过禁用项与分隔线。
2. `Home` / `End` 跳到首项 / 末项。
3. `Enter` / `Space` 触发当前项。
4. `Escape` 关闭面板。
5. 键盘移动时面板内滚动跟随，确保当前项可见。

### 17.4 ARIA

- 触发器：`aria-haspopup="menu"`、`aria-expanded`
- 面板：`role="menu"`、`aria-label` 取工具 `label`
- 菜单项：`role="menuitem"`
- 分隔线：`role="separator"`

### 17.5 自定义面板

1. `panel: 'custom'` 必须同时提供 `panelComponent`（Vue）或 `panelHtml`（Web Component）。
2. `items` 存在时优先渲染 `menu` / `grid` 面板，忽略 `panelHtml` / `panelComponent` 并输出开发警告；`custom` 仅在未设置 `items` 时生效。
3. 自定义内容仍渲染在 `.momark-toolbar__panel--custom` 外壳内，定位、层级、阴影、宽度限制由编辑器负责。
4. 内容区域使用 `.momark-toolbar__panel-body`，可自行设置内部布局，但禁止设置定位与背景。
5. `panelHtml` 按第 5.5 节净化后再挂载，净化失败时不渲染面板内容。
6. 带 `data-momark-action="<action>"` 的元素被点击时派发 `momark:panel-action`，detail 为 `{ toolId, action, close }`；`close` 取决于该元素是否同时带 `data-momark-close`。
7. Vue 的 `panelComponent` 以 props 接收 `{ toolId, ctx }`，内部直接调用 `ctx`，不经过事件协议。
8. 带 `data-momark-close` 的元素被点击时关闭面板；同时带 `data-momark-action` 时先派发事件，再关闭。
9. 自定义面板同样受第 17.1 节全部关闭规则约束。
10. 未提供内容时回退为普通动作按钮并输出开发警告。

### 17.6 版本边界

当前版本不支持嵌套子菜单、多级 flyout、拖拽排序。需要时走后续版本，不在本规格内扩展。

## 18. 快捷键扩展规范

### 18.1 格式

1. 使用 `+` 连接，例如 `Mod+Shift+P`。
2. 修饰键：`Mod`、`Ctrl`、`Alt`、`Shift`、`Meta`。`Mod` 在 Windows / Linux 映射 Ctrl，在 macOS 映射 Command。
3. 主键：`A-Z`、`0-9`、`F1-F12`、`Enter`、`Escape`、`Space`、`Tab`、`ArrowUp`、`ArrowDown`、`ArrowLeft`、`ArrowRight`。
4. 大小写不敏感，修饰键顺序不敏感，展示时统一规范化。

### 18.2 作用域与冲突

1. 内置快捷键来源为 CodeMirror keymap 与 `EditorWindow` 自身的 keydown 处理表，实现时统一收拢为 `MOMARK_BUILTIN_SHORTCUTS` 常量，与外部快捷键共用同一张冲突表。
2. 当前内置最小集合：`Mod+Z`、`Mod+Shift+Z`、`Mod+B`、`Mod+I`；新增内置快捷键必须同步更新常量。
3. 快捷键仅在焦点位于编辑器根内时生效，不做全局注册。
4. 与内置快捷键冲突时内置优先，外部快捷键被忽略并输出警告。
5. 外部工具之间冲突时先注册者优先，后注册者被忽略并输出警告。
6. 面板展开时只允许 `Escape`，其他快捷键不触发，避免误操作。
7. 命中快捷键时执行 `preventDefault` 与 `stopPropagation`，再执行处理器。
8. 事件模式下快捷键命中视为一次点击：派发 `momark:tool` 或 `momark:tool-item`；函数模式直接执行 `onClick`。

### 18.3 生命周期

1. 工具新增或 `shortcut` 变更时注册，移除或改为空时注销。
2. `visible: false`、`disabled: true`、只读禁用期间快捷键失效，但保留注册关系，恢复后自动生效。
3. 编辑器卸载时清空全部快捷键映射。

### 18.4 提示展示

1. `data-tip` 取 `tooltip ?? label`。
2. 存在 `shortcut` 且提示文本中尚未包含时，自动追加 `（规范化快捷键）`。
3. 下拉菜单项存在 `shortcut` 时，在右侧以弱化颜色展示。

## 19. 只读模式兼容规范

### 19.1 模型

1. `MomarkEditor` 新增 `readonly?: boolean` Prop；`<momark-editor>` 支持 `readonly` 属性与 property。
2. `readonly` 作为 HTML 布尔属性遵循原生语义：只要属性存在即为 `true`，`readonly="false"` 仍视为 `true`；需要关闭时移除属性或设置 property 为 `false`。
3. 只读只影响交互与工具可用性，不修改文档内容、不改变当前模式、不清空选区。

### 19.2 内置工具行为

| 工具 | 只读时 |
| --- | --- |
| 大纲 | 可用 |
| 导出 | 可用 |
| 撤销 / 重做 | 禁用 |
| 标题、行内格式、字号、对齐 | 禁用 |
| 列表、表格、提示块、时间线、手风琴 | 禁用 |
| 公式、图表、Mermaid、多列 | 禁用 |
| 文件、代码块、draw.io、表情 | 禁用 |
| 缩进 | 禁用 |

默认采用禁用而非隐藏，保持工具栏布局稳定。

### 19.3 外部工具行为

1. `readonlyBehavior` 默认 `disable`。
2. `hide`：只读时不渲染，不占位，快捷键注销。
3. `always`：只读时保持与正常模式完全一致。
4. 下拉项继承所属工具的只读行为，不支持逐项单独声明。
5. `readonlyBehavior: 'always'` 只影响工具是否隐藏或禁用，不绕过只读写入限制；此时 `insertText` / `replaceSelection` 仍返回 `false`，需要宿主自行处理写入授权。

### 19.4 切换只读

1. 切换瞬间关闭所有展开面板。
2. 按上表重新计算按钮状态，保留顺序与自定义分组。
3. 进行中的异步任务继续执行，但不接受新的点击。
4. 切回可编辑后，原状态与快捷键自动恢复。

## 20. 工具栏溢出与响应式规范

### 20.1 布局

1. 工具栏始终单行，`flex-wrap: nowrap`，禁止自动换行。
2. 内容超出时横向滚动，隐藏原生滚动条，使用现有悬浮滚动条。
3. `pin` 组保持 `position: sticky` 吸顶，始终可见并带渐隐提示。
4. `extra`、自定义分组与导出组随内容一起滚动。
5. 外部工具与内置工具使用完全相同的溢出规则，不单独处理。

### 20.2 溢出测量

1. 仅当 `scrollWidth > clientWidth` 时显示悬浮滚动条。
2. 滚动条滑块最小宽度 36px，可拖拽，拖拽时同步工具栏 `scrollLeft`。
3. 工具栏尺寸变化、工具增删、可见性变化后重新测量。
4. 测量与拖拽逻辑不得影响固定组吸顶。

### 20.3 窄屏

1. 保持横向滚动，不提供折叠菜单，不缩小图标尺寸。
2. 面板宽度上限为 `calc(100% - 12px)`，并自动做水平纠偏。
3. 触屏设备使用原生滑动，不显示 hover 提示。
4. 键盘用户可通过 Tab 聚焦按钮，焦点进入时自动滚动到可见区域。

### 20.4 版本边界

当前版本不提供“更多工具”折叠菜单、分组折叠、自动换行。外部工具数量过多时以横向滚动兜底，后续版本再评估折叠方案。

## 21. ID 冲突与异常配置处理

所有异常配置一律降级处理，不抛异常、不阻断工具栏渲染。

| 场景 | 处理 |
| --- | --- |
| 工具 id 格式非法 | 拒绝该工具，开发警告 |
| 工具 id 与内置 id 重名 | 拒绝该工具，开发警告 |
| 工具 id 与已有外部工具重名 | 先声明者保留，后者拒绝，开发警告 |
| 菜单项 id 在同一个菜单内重复 | 先声明者保留，后者不渲染，开发警告 |
| 分组 id 格式非法或与内置组重名 | 拒绝该分组，开发警告 |
| 分组 id 重复 | 先声明者保留，后者拒绝 |
| `updateTool` 试图修改 `id` | 忽略 `id` 字段，其余字段正常应用 |
| `after` 指向未知 id | 回落 `extra`，开发警告 |
| `after` 指向 `pin` 组工具或 `export` | 回落 `extra`，开发警告 |
| `after` 前向引用或循环锚定 | 回落 `extra`，开发警告 |
| 锚点工具被隐藏或移除 | 视为无效，回落 `extra` |
| 分组同时设置 `after` 与 `before` | 整组忽略，开发警告 |
| 工具同时设置 `items` 与 `onClick` | 忽略 `onClick`，开发警告 |
| `panel: 'custom'` 但未提供面板内容 | 回退为普通动作按钮，开发警告 |
| 同时提供 `items` 与 `panelHtml` / `panelComponent` | 优先 `items`，忽略自定义面板，开发警告 |
| 快捷键格式非法 | 不注册，开发警告 |
| 快捷键与内置或其他工具冲突 | 先注册者生效，后者忽略 |
| `tools` / `groups` attribute JSON 解析失败 | 整条忽略，保留上一次有效配置，开发警告 |
| attribute 超过 64 KiB | 忽略，开发警告 |
| `icon` / `panelHtml` 净化后为空 | 不渲染该图标或面板，开发警告 |
| JSON 模式工具或菜单项点击 | 派发对应事件，不执行函数 |
| property 与 attribute 同时存在 | property 优先，attribute 忽略 |

补充规则：

1. 开发环境判断统一使用 `import.meta.env.DEV`；构建产物中以 `process.env.NODE_ENV !== 'production'` 兜底，生产构建通过 tree-shaking 移除警告分支。
2. 警告统一走内部 `warn()`，生产环境为空实现，不输出控制台内容。
3. 警告不抛异常、不改变渲染结果。
4. 重复 id 不合并、不覆盖、不自动改名。
5. 所有降级结果必须可预测：同一份输入始终得到同一套渲染结果。

## 22. 扩展功能测试与验收

### 22.1 功能用例

| 编号 | 场景 | 操作 | 预期 |
| --- | --- | --- | --- |
| T01 | 默认注入 | 传入单个 `tools` | 按钮出现在 `extra` 组，样式与内置一致 |
| T02 | 按钮后插入 | `after: 'insert'` | 紧跟在「插入」按钮后，归属 `inline` 组 |
| T03 | 同锚点多工具 | 两个工具都 `after: 'insert'` | 按数组顺序连续排列 |
| T04 | 链式锚定 | C 锚在 B 后，B 锚在内置后 | 顺序稳定为 内置, B, C |
| T05 | 自定义分组 | `groups.after: 'media'` | 整组落在 `media` 组后，不拆分内置组 |
| T06 | 空分组 | 分组内工具全部隐藏 | 分组不渲染，无残留分隔线 |
| T07 | 状态响应式 | 运行时切换 active / disabled / visible / loading | 按钮原地更新，无抖动、无失焦 |
| T08 | 异步成功 | `onClick` 返回 Promise | 执行期间 loading，重复点击无效，成功后恢复 |
| T09 | 异步失败 | Promise reject | 恢复状态，派发 `tool-error` / `momark:tool-error`，无未捕获异常 |
| T10 | 动态注册 | addTool / updateTool / removeTool | 增删改即时生效，位置与快捷键同步更新 |
| T11 | 卸载清理 | 移除工具时面板展开 | 面板关闭，快捷键注销，pending 结果被丢弃 |
| T12 | 分隔线 | 两个工具间插入 separator | 渲染 1px 竖线，组首组尾不渲染 |
| T13 | 快捷键 | 注册 `Mod+Shift+P` | 编辑器聚焦时触发，失焦不触发，冲突时内置优先 |
| T14 | 下拉键盘 | Arrow / Home / End / Enter / Escape | 焦点移动正确，禁用项被跳过，Escape 归还焦点 |
| T15 | 下拉关闭 | 外点 / Escape / 切换模式 / 切换下拉 | 均关闭，且任意时刻只有一个面板 |
| T16 | 菜单项状态 | disabled / loading / active / danger | 视觉与交互符合第 17 节 |
| T17 | 只读模式 | readonly 切换 | 编辑类工具禁用，导出可用，外部按 `readonlyBehavior` 处理 |
| T18 | 溢出 | 工具多到超宽 | 单行横向滚动，`pin` 吸顶，悬浮滚动条可用 |
| T19 | ID 冲突 | 重复 id / 保留 id / 非法 id | 先声明者保留，其余拒绝并告警，不崩溃 |
| T20 | 主题适配 | 亮暗及全部主题切换 | 按钮、面板、危险色、加载态颜色正确 |
| T21 | 多实例 | 同页两个编辑器 | 无重复 id，`data-momark-tool` 在各自根内唯一定位，互不影响 |
| T22 | 自定义面板 | `panelComponent` / `panelHtml` | 外壳定位正确，`data-momark-close` 可关闭 |
| T23 | JSON attribute 注入 | 设置 `tools` attribute | 正常渲染，点击派发 `momark:tool` |
| T24 | attribute 解析失败 | 传入非法 JSON 或超长内容 | 忽略新值，保留旧配置，不崩溃、不部分应用 |
| T25 | 菜单事件模式 | JSON 菜单项点击 | 派发 `momark:tool-item`，`{ toolId, itemId }` 正确 |
| T26 | panelHtml 动作 | 点击 `data-momark-action` | 派发 `momark:panel-action`，`close` 取值正确 |
| T27 | 净化 | icon / panelHtml 含 script、on*、外部 href | 全部移除，脚本不执行，其余正常渲染 |
| T28 | 纯文本按钮 | 不传 `icon` | `.momark-tool--text` 样式正确，超长省略，读屏完整 |
| T29 | 预览模式 | 切到 preview 再切回 | 工具栏不可见，外部工具不可点击，配置与状态完整恢复 |
| T30 | 上下文语义 | preview / readonly / 失焦下调用 ctx | 写入返回 false，选区与聚焦行为符合第 6.6 节 |
| T31 | 菜单异步 loading | 异步菜单项执行 | 面板保持展开，项级 loading，结束按 `closeOnClick` 关闭 |
| T32 | 元素级写入 | JSON 模式下调用 `el.insertText` / `el.replaceSelection` | 有选区时替换选区，无选区时插入，触发 `change`，返回 true |
| T33 | 元素级状态 | `el.setItemState(toolId, itemId, { loading: true })` | 菜单项进入 loading，父工具不受影响 |
| T34 | readonly 布尔语义 | 设置 `readonly="false"` | 仍按只读处理；移除属性后恢复可编辑 |
| T35 | items 与自定义面板 | 同时设置 `items` 与 `panelHtml` | 渲染菜单面板，忽略自定义面板并告警 |
| T36 | 事件模式快捷键 | JSON 模式工具注册快捷键并按下 | 派发 `momark:tool`，不执行函数 |

### 22.2 回归要求

1. 上述全部用例通过后，才可视为扩展能力落地完成。
2. 每次新增内置工具时，同步执行 T19、T12、T13，确认 id、分隔线和快捷键无冲突。
3. 四种视图模式往返、亮暗切换、窗口缩放各执行一遍 T01 至 T36 的关键路径。
4. 自动化测试至少覆盖：状态字段响应式、锚点解析、冲突降级、异步异常、快捷键注册与注销、JSON 事件派发与元素级写入、净化与多实例定位。

### 22.3 验收结果

- 执行日期：2026-12-10
- 执行方式：在 playground 中以真实 `<momark-editor>` 实例运行自动化断言，覆盖 T01–T36
- 结果：36 项全部通过，0 失败
- 构建验证：`npm run build:editor` 通过

## 23. 变更记录

| 版本 | 日期 | 说明 |
| --- | --- | --- |
| 0.1 | 2026-12-09 | 草案，定义工具栏扩展的目标能力与验收用例 |
| 1.0 | 2026-12-10 | 全部能力落地，T01–T36 验收通过，新增英文版 |
