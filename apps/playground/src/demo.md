---
title: Momark 功能演示
author: Momark
tags: [demo, markdown, editor]
features:
  - 工具栏全功能
  - 工具栏扩展接入
  - Markdown 全语法
---

# Momark 功能演示

> 本文档既是演示稿，也是语法手册：工具栏的每个按钮，以及 Momark 支持的每种 Markdown 语法，都在下面给出可渲染的示例和对应源码。

[TOC]

---

## 一、工具栏功能

以下按工具栏从左到右的顺序，逐个说明每个按钮的作用、生成的源码与渲染效果；最后一节说明如何把自有工具接入工具栏。

### 1. 文档大纲 / 撤销 / 重做

**文档大纲**：点击左侧固定的大纲按钮，展开或收起文档大纲面板；面板按标题层级列出全文，点击可跳转，滚动时自动高亮当前章节。

**撤销（Ctrl+Z）**：回退上一步编辑。比如删掉一段文字后按 Ctrl+Z，内容会恢复。

**重做（Ctrl+Shift+Z）**：恢复刚被撤销的编辑。

### 2. 标题级别（H1–H6）

**用法**：光标放在段落内（或选中多行），点击标题按钮选择 H1–H6；对同一级别再点一次即可取消标题。源码就是行首的 `# ` 到 `###### `。

#### 四级标题 H4

##### 五级标题 H5

###### 六级标题 H6

### 3. 加粗 / 斜体 / 删除线

**加粗**：源码 `**加粗文字**` → **加粗文字**

*斜体*：源码 `*斜体文字*` → *斜体文字*

~~删除线~~：源码 `~~删除文字~~` → ~~删除文字~~

***粗斜体***：源码 `***粗斜体***` → ***粗斜体***

### 4. 文字颜色 / 字号 / 对齐

**文字颜色**：调色板分「文字 / 背景」两个页签，内置 40 个系统预设色并记住最近使用；选中文字后点色块，会新增或合并 `fg:` / `bg:` 规格。

- 文字颜色：=={fg:#d93025}红色文字==（源码 `=={fg:#d93025}红色文字==`）
- 背景颜色：=={bg:#fbbc04}黄色背景==（源码 `=={bg:#fbbc04}黄色背景==`）
- 组合规格：=={bg:#e6f4ea fg:#137333}绿底绿字==
- 裸色值：=={#d2e3fc}不带前缀的十六进制按背景色处理==

**字号**：菜单提供 12–100px 共 19 档，应用后写入 `=={fs:…}==`。

=={fs:20}20px 字号== · =={fs:32}32px 字号== · =={fs:48}48px 字号==

**对齐**：左对齐（默认）、居中、右对齐。对段落使用时在末尾追加 `{align:…}`；若光标在高亮规格内则合并为 `=={… align:center}==`；再点同一种对齐可取消。

普通段落默认左对齐。

这一段使用工具栏「居中」，源码末尾会多出一个 `{align:center}` 规格。 {align:center}

这一段使用工具栏「右对齐」。 {align:right}

### 5. 插入菜单（10 项）

**超链接**：源码 `[链接文字](https://example.com)` → [Momark 示例链接](https://example.com)，外链自动补 `target="_blank"`。

**引用**：源码 `> 一行引用`，对选中行再点一次可取消。

> 这是一段引用，内部支持 **行内样式** 与 [链接](https://example.com)。

**分隔线**：源码为独占一行的 `---`。

---

**换行**：源码 `<br>`，用于段内强制换行，不会产生新段落。

上一行<br>下一行（中间就是 `<br>`）

**上标**：源码 `X^2^` → X^2^；**下标**：源码 `H~2~O` → H~2~O。

**目录**：源码 `[TOC]`，插入位置会渲染为全文目录；本页开头的目录就是它的效果。

**五线谱（abc）**：插入 `abc` 代码块，用 abcjs 渲染。

```abc
X:1
T:小星星
M:4/4
L:1/4
K:C
C D E F | G G A A | G4 | F F E E | D4 |
```

**Graphviz 图**：插入 `dot` 代码块，用 Graphviz 渲染。

```dot
digraph G {
  rankdir=LR;
  A [label="开始"];
  B [label="处理"];
  C [label="结束"];
  A -> B -> C;
}
```

**脚注**：源码 `正文[^note]` 加一行 `[^note]: 说明`。示例——工具栏「插入 → 脚注」会生成这样一条引用[^toolbar-note]。

[^toolbar-note]: 脚注支持 **Markdown** 语法，定义可以写在文档任意位置，渲染时统一收拢到文末。

### 6. 列表 / 时间线

**无序列表**：源码 `- ` 开头。

- 第一项
- 第二项
  - 嵌套项（行首两个空格）
  - 另一个嵌套项
- 第三项

**有序列表**：源码 `1. ` 开头，工具栏会按选中行重新编号。

1. 第一步
2. 第二步
   1. 子步骤一
   2. 子步骤二
3. 第三步

**任务列表**：源码 `- [ ] ` 或 `- [x] `，预览中可直接勾选。

- [ ] 未完成任务
- [x] 已完成任务

**时间线**：按钮菜单提供 done / doing / todo / milestone / error 五种状态；先插入 `:::timeline 标题` 块，再插入 `:: [状态] 日期 标题` 节点，节点下方缩进写描述。

:::timeline 项目进度
:: [done] 2026-11-26 项目启动
完成仓库初始化、编辑器骨架与 playground 基础配置。

:: [done] 2026-11-27 所见即所得
补齐提示块、时间线、公式交互、多列排版与选项卡。

:: [error] 2026-11-27 分屏同步错位
修复滚动同步问题，并优化图表与公式布局。

:: [done] 2026-11-28 导出与保存
支持 Markdown / HTML / PDF 导出与保存格式配置。

:: [milestone] 2026-11-29 v0.1.1
所有包版本升级至 0.1.1，补齐中英文文档与部署说明。

:: [done] 2026-12-09 工具栏扩展
支持外部工具注入、自定义分组、只读模式、快捷键与运行时 API。

:: [todo] 2026-12-10 工具栏扩展示例接入
在 playground 中接入真实外部工具按钮，联调事件与元素级写入。
:::

### 7. 表格 / 提示块 / 手风琴

**表格**：按钮打开行列选择网格，支持 1×1 到 8×8；插入后可在源码里继续调整列数与对齐方式。

| 对齐写法 | 效果 | 适用场景 |
|:---------|:----:|---------:|
| `:---` | 左对齐 | 文本列 |
| `:---:` | 居中 | 状态、开关 |
| `---:` | 右对齐 | 数字、金额 |

表格单元格内可以混排行内样式：

| 样式 | 示例 |
|:-----|:-----|
| 高亮 | =={fg:#d93025}红色文字== |
| 加粗 | **加粗** |
| 行内代码 | `const a = 1` |
| 换行 | 单元格内<br>强制换行 |

**提示块**：按钮菜单提供 NOTE / TIP / IMPORTANT / WARNING / CAUTION 五种类型。

> [!NOTE]
> 强调用户在浏览中需要注意的信息。

> [!TIP]
> 帮助用户更快完成任务的建议。

> [!IMPORTANT]
> 用户成功所必需的关键信息。

> [!WARNING]
> 可能导致出错的风险提示。

> [!CAUTION]
> 警告负面后果。

**手风琴**：`+++ 标题` 起头、`+++` 收尾，内部仍按 Markdown 解析。

+++ 点我展开 · 基本用法
`+++ 标题` 起头，`+++` 收尾，内部支持列表与样式：

- 支持列表
- 支持 **加粗**
+++

+++ 点我展开 · 嵌套代码
```js
console.log('hello momark')
```
+++

### 8. 多列排版 / 选项卡（布局菜单）

工具栏「多列」按钮沿用 Cherry 的语法与渲染方式，提供四项：

- **两端对齐**：`::: justify` … `:::`，每行尽量铺满整行宽度。
- **两列排版**：`::: cols` … `::` … `:::`，用独占一行的 `::` 分隔两列。
- **多列排版**：同样是 `::: cols`，有几个 `::` 就分成几列。
- **选项卡**：`::: tabs` … `:: 标题` … `:::`，每个面板以行首 `:: 标题` 起头。

两端对齐：

::: justify
多列排版适合并排展示对比信息；选项卡适合把同一主题的不同写法收在一起，正文仍然保持简洁。两端对齐会让每一行尽量铺满整行宽度，右侧边缘更加整齐。
:::

两列排版（列宽自动均分，中间一条细分隔线）：

::: cols
**左列标题**
左列可以放列表、表格、代码等任意内容。

- 并排对比
- 自动均分宽度
::
**右列标题**
右列同样按 Markdown 解析。

| 写法 | 列数 |
|:-----|:----:|
| 一个 `::` | 两列 |
| 两个 `::` | 三列 |
:::

多列排版（三列，列数由 `::` 的数量自动推断）：

::: cols
**第一列**
- 需求
- 方案
::
**第二列**
- 开发
- 联调
::
**第三列**
- 测试
- 上线
:::

选项卡（点击标签切换，纯 CSS 实现，无需 JS）：

::: tabs
:: 基本用法
`::: tabs` 起头，每个面板以行首 `:: 标题` 开始，最后用单独的 `:::` 收尾。

- 标签标题与面板内容都按 Markdown 解析
- 第一个面板默认展开
:: 嵌套代码
```js
console.log('hello momark')
```
:::

多列与选项卡都可以追加对齐关键字，例如 `::: cols center`、`::: tabs right`；旧别名 `::: 2cols` / `::: 3cols` 会固定列数。

### 9. 公式 / 图表 / Mermaid

**公式**：面板分「快捷工具（常用符号、根式角标、极限对数、三角函数）」「公式模板（代数、矩阵、几何、三角）」「文本样式（颜色、字号）」三类，光标不在公式内时点击会自动包一层行内公式。

- 行内公式：$E = mc^2$
- 根式与分式：$\sqrt[3]{x}$、$\frac{a}{b}$、上下标 $x_{n}^{2}$
- 极限：$\lim_{x \to 0}$
- 三角恒等式：$\sin(\alpha+\beta)=\sin\alpha\cos\beta+\cos\alpha\sin\beta$
- 文本样式：${\color{Red}红色公式}$、${\colorbox{Yellow}{黄底公式}}$、${\Huge 超大公式}$

块级公式：

$$
\int_{-\infty}^{\infty} e^{-x^2} \, dx = \sqrt{\pi}
$$

矩阵：

$$
\begin{pmatrix} a & b \\ c & d \end{pmatrix}
$$

**图表**：按钮菜单提供 8 种 ECharts 模板，插入的是可直接修改的 `chart` 代码块。

| 模板 | 关键配置 | 模板 | 关键配置 |
|:-----|:---------|:-----|:---------|
| 折线图 | `line` + `smooth` / `areaStyle` | 柱状图 | `bar` + `barWidth` |
| 雷达图 | `radar.indicator` + `radar` 系列 | 地图 | `map: "china"` + `visualMap` |
| 热力图 | `calendar` + `heatmap` | 散点图 | `scatter` + 坐标轴 |
| 饼图 | `pie` + `radius` | 桑基图 | `sankey` + `links` |

折线图示例：

```chart
{
  "tooltip": { "trigger": "axis" },
  "xAxis": { "type": "category", "data": ["周一", "周二", "周三", "周四", "周五"] },
  "yAxis": { "type": "value" },
  "series": [
    { "type": "line", "smooth": true, "areaStyle": {}, "data": [120, 200, 150, 80, 270] }
  ]
}
```

柱状图示例：

```chart
{
  "tooltip": { "trigger": "axis" },
  "xAxis": { "type": "category", "data": ["一季度", "二季度", "三季度", "四季度"] },
  "yAxis": { "type": "value" },
  "series": [
    { "type": "bar", "barWidth": "45%", "data": [320, 480, 390, 560] }
  ]
}
```

饼图示例：

```chart
{
  "tooltip": { "trigger": "item" },
  "legend": { "bottom": 0 },
  "series": [
    {
      "type": "pie",
      "radius": ["35%", "65%"],
      "data": [
        { "name": "文档", "value": 42 },
        { "name": "图表", "value": 25 },
        { "name": "公式", "value": 18 },
        { "name": "其他", "value": 15 }
      ]
    }
  ]
}
```

**图（Mermaid）**：菜单提供流程图、时序图、状态图、类图、饼图、甘特图 6 种模板，插入 `mermaid` 代码块。

流程图：

```mermaid
flowchart LR
  A[编写 Markdown] --> B{需要图表?}
  B -->|是| C[插入代码块]
  B -->|否| D[纯文字排版]
  C --> E[实时预览]
  D --> E
```

甘特图：

```mermaid
gantt
  title 项目排期
  dateFormat YYYY-MM-DD
  section 设计
  需求梳理 :a1, 2026-01-05, 5d
  原型设计 :a2, after a1, 4d
  section 开发
  前端开发 :b1, after a2, 8d
  后端开发 :b2, after a2, 10d
```

### 10. 文件 / 代码块 / draw.io / 表情 / 缩进

**插入文件**：菜单提供 7 种类型，插入内容如下。

| 类型 | 插入的 Markdown / HTML |
|:-----|:-----------------------|
| 图片 | `![文件名](url)` |
| 音频 | `<audio controls src="url"></audio>` |
| 视频 | `<video controls src="url"></video>` |
| iframe | `<iframe src="…" width="100%" height="360" style="border:0;" loading="lazy" allowfullscreen></iframe>` |
| pdf | `[文件名.pdf](url)`，独立成段时渲染为文件卡片 |
| word | `[文件名.docx](url)`，docx 卡片支持在线预览 |
| 文件 | `[文件名.ext](url)`，卡片可下载 |

图片示例：

![Momark 文档配图](https://www.bing.com/th?id=OHR.SunsetPoint_ZH-CN5737034685_1920x1080.jpg&rf=LaDigue_1920x1080.jpg&pid=hp)

音视频与 iframe 的源码形式：

```html
<audio controls src="uploads/demo.mp3"></audio>

<video controls src="uploads/demo.mp4"></video>

<iframe src="https://example.com" width="100%" height="360" style="border:0;" loading="lazy" allowfullscreen></iframe>
```

**插入代码块**：菜单可预置 16 种语言：纯文本、JavaScript、TypeScript、HTML、CSS、Vue、JSON、Bash、Python、Java、Go、Rust、SQL、PHP、YAML、Markdown；也可以手写其他语言标识，由 Shiki 按需加载。

```ts
interface User {
  name: string
  age?: number
}

export function greet(user: User): string {
  return `Hello, ${user.name}!`
}
```

**draw.io 图表**：点击按钮打开本地 draw.io，保存后优先插入「缩略图 + XML」，预览区可点击图片重新编辑；图片导出失败时回退成 `drawio` 代码块。

### 临时测试 drawio

```drawio
<mxfile><diagram name="Page-1" id="wys-test"><mxGraphModel dx="642" dy="380" grid="1" gridSize="10" guides="1" tooltips="1" connect="1" arrows="1" fold="1" page="1" pageScale="1" pageWidth="827" pageHeight="1169" math="0" shadow="0"><root><mxCell id="0"/><mxCell id="1" parent="0"/><mxCell id="2" value="所见" style="rounded=1;whiteSpace=wrap;html=1;fillColor=#dae8fc;strokeColor=#6c8ebf;" vertex="1" parent="1"><mxGeometry x="120" y="80" width="120" height="50" as="geometry"/></mxCell><mxCell id="3" value="预览" style="rounded=1;whiteSpace=wrap;html=1;fillColor=#d5e8d4;strokeColor=#82b366;" vertex="1" parent="1"><mxGeometry x="360" y="80" width="120" height="50" as="geometry"/></mxCell><mxCell id="4" style="edgeStyle=orthogonalEdgeStyle;rounded=0;html=1;" edge="1" parent="1" source="2" target="3"><mxGeometry relative="1" as="geometry"/></mxCell></root></mxGraphModel></diagram></mxfile>
```

**插入表情**：面板内置 30 个常用表情，点击即把字符插入光标处。

😀 😄 😁 😂 🤣 😊 😍 😎 🤔 😅 😭 😴 👍 👏 🙏 💪 🎉 🔥 ✨ 💡 ✅ ❌ ⭐ 🚀 ❤️ 📌 📝 📚 ☕ 🌈

**增加缩进 / 减少缩进**：以 2 个空格为一档调整选中行，用于列表嵌套或缩进代码。

- 一级列表
  - 二级列表（增加缩进一次）
    - 三级列表（再增加缩进一次）

### 11. 工具栏扩展（接入自有工具）

工具栏支持在不修改编辑器源码的前提下注入外部按钮与分组。外部只声明数据，渲染、主题、溢出与无障碍由编辑器统一负责。

**声明工具与分组**（Vue 组件）：

```vue
<MomarkEditor
  :tools="[
    { id: 'acme-polish', label: 'AI 润色', after: 'insert', shortcut: 'Mod+Shift+P' }
  ]"
  :groups="[
    {
      id: 'acme',
      label: 'Acme 工具',
      after: 'media',
      tools: [
        { id: 'acme-publish', label: '发布到 Acme' },
        { id: 'acme-preview', label: 'Acme 预览' }
      ]
    }
  ]"
/>
```

位置规则：

- 未设置 `after` 时进入 `extra` 组（块工具之后、导出之前）。
- `after` 填内置工具 id 时，按钮紧跟该工具并归属其所在分组；多个工具锚定同一位置时按数组顺序排列。
- `groups[].after` / `before` 让整个自定义分组落在指定分组或工具的前后。
- 支持链式锚定；未知 id、前向引用与循环锚点会回落到 `extra`，不会阻断渲染。

**状态与异步**：`active`、`disabled`、`visible`、`loading` 均为响应式。`onClick` 返回 Promise 时自动进入 loading、阻止重复点击，失败时派发 `tool-error`，不会产生未捕获异常。

**JSON / attribute 模式**：服务端只能传 JSON，无法携带函数。此时通过事件接收点击，再用元素方法把内容写回编辑器：

```js
const el = document.querySelector('momark-editor')

el.tools = [
  { id: 'acme-publish', label: '发布到 Acme', after: 'insert' }
]

el.addEventListener('momark:tool', (event) => {
  if (event.detail.id === 'acme-publish') {
    el.insertText('\n> 由 Acme 发布\n')
  }
})
```

事件通道：

| 事件 | detail | 触发时机 |
|:-----|:-------|:---------|
| `momark:tool` | `{ id }` | 点击没有 `onClick` 的工具 |
| `momark:tool-item` | `{ toolId, itemId }` | 点击没有 `onClick` 的菜单项 |
| `momark:panel-action` | `{ toolId, action, close }` | 点击自定义面板里的 `data-momark-action` |
| `momark:tool-error` | `{ id, error }` | 函数模式执行失败 |

对应元素方法：`insertText`、`replaceSelection`、`getSelection`、`getText`、`focus`、`setItemState`。它们与函数模式的 `ctx` 语义一致：只读、预览或未挂载时写入返回 `false`。

**只读模式**：`readonly` 同时支持 attribute 与 property，遵循原生布尔属性语义（存在即只读，`readonly="false"` 仍按只读处理）。外部工具用 `readonlyBehavior` 选择 `disable`（默认）、`hide` 或 `always`；`always` 只影响按钮可用性，不会绕过只读写入限制。

**运行时 API**：`addTool`、`removeTool`、`updateTool`、`setToolState`、`setItemState`、`getTools` 以及分组的增删改，Vue 实例与 `<momark-editor>` 同名暴露，可直接在控制台或业务代码里动态调整。

**图标与安全**：Vue 端传 lucide 组件即可；JSON 模式的 SVG 字符串与 `panelHtml` 视为不可信输入，会先经 DOMPurify 白名单净化再挂载。

---

## 二、Markdown 语法

### 1. 前言数据（Frontmatter）

文档开头的 `---` 区块是 frontmatter，会被剥离不参与渲染，用于标题、标签等元数据。支持标量、行内数组和 `- ` 列表：

```yaml
---
title: Momark 功能演示
author: Momark
tags: [demo, markdown]
draft: false
features:
  - 工具栏全功能
  - Markdown 全语法
---
```

### 2. 标题、段落与换行

- 标题：`#` 到 `######`，共六级
- 段落：空行分隔
- 换行：单个换行即渲染为 `<br>`（`breaks: true`），也可以用 `<br>` 显式换行
- 分隔线：独占一行的 `---`、`***` 或 `___`
- 锚点：H1–H4 自动生成 `id`，并附带可点击的 `#` 锚点链接，目录与大纲依赖它跳转

第一行（源码里与下一行只隔一个换行）
第二行

上面两行在源码中只隔一个换行，渲染时仍然换行；下面另起一段。

### 3. 行内样式总表

| 语法 | 效果 |
|:-----|:-----|
| `**文字**` | **文字** |
| `*文字*` | *文字* |
| `***文字***` | ***文字*** |
| `~~文字~~` | ~~文字~~ |
| `==文字==` | ==文字== |
| `` `文字` `` | `文字` |
| `^文字^` | ^文字^ |
| `~文字~` | ~文字~ |
| `[文字](https://example.com)` | [文字](https://example.com) |
| `![替代文字](url)` | 图片 |
| `&copy;` | &copy; |

组合使用：**加粗里有 *斜体*、`代码` 与 ==高亮==**，还可以带脚注[^inline-note]。

[^inline-note]: 行内样式可以自由嵌套。

### 4. 高亮与规格

高亮支持调色板名与自定义规格，规格用空格或逗号分隔，可以组合：

| 规格 | 说明 |
|:-----|:-----|
| `=={yellow}文字==` | 调色板：yellow / green / blue / pink / purple / orange / gray |
| `=={#fbbc04}文字==` | 不带前缀的十六进制 = 背景色 |
| `=={fg:#d93025}文字==` | 文字颜色 |
| `=={bg:#e6f4ea}文字==` | 背景颜色 |
| `=={fs:24}文字==` | 字号（px） |
| `=={align:center}文字==` | 整个段落对齐 |
| `=={bg:#fbbc04 fs:15 fg:#202124 align:center}文字==` | 组合规格 |

示例：=={green}绿色高亮== · =={pink}粉色高亮== · =={fs:24 fg:#1a73e8}大号蓝字== · =={bg:#fce8e6 fg:#c5221f}红底红字==。

### 5. 代码

行内代码用反引号包住：`const answer = 42`。

围栏代码块用三个反引号起止，并在开头写语言标识以获得高亮：

```python
def fib(n: int) -> int:
    a, b = 0, 1
    for _ in range(n):
        a, b = b, a + b
    return a
```

### 6. 列表与定义列表

嵌套列表通过行首缩进（2 个空格）实现；有序列表可以从任意数字开始：

3. 从三开始编号
4. 第四项

定义列表（deflist）写法是「术语一行，定义以 `: ` 开头」：

Momark
: 基于 markdown-it 的 Markdown 渲染与编辑套件。
: 支持所见即所得编辑与四种视图模式。

Markdown
: 轻量级标记语言。

### 7. 引用与分隔线

引用可以嵌套，内部继续按 Markdown 解析：

> 第一层引用
>
> > 第二层引用
> >
> > - 支持列表
> > - 支持 **加粗**
>
> 回到第一层

分隔线三种写法等价：`---`、`***`、`___`。

***

### 8. 链接与图片

- 行内链接：`[文字](https://example.com)`
- 带标题：`[文字](https://example.com "鼠标悬停提示")` → [示例](https://example.com "鼠标悬停提示")
- 自动链接：`https://github.com` → https://github.com
- 尖括号链接：`<https://github.com>` → <https://github.com>
- 图片：`![替代文字](图片地址)`

![Momark 示意图](https://www.bing.com/th?id=OHR.SchwarzwaldAutumn_ZH-CN6323627599_1920x1080.jpg&rf=LaDigue_1920x1080.jpg&pid=hp)

外链会自动添加 `target="_blank"` 与安全属性；以文件扩展名结尾的独立链接会被渲染成文件卡片，其中 pdf、docx、xlsx、pptx 支持在线预览，其余格式提供下载。

### 9. 脚注与目录

脚注引用写 `[^label]`，定义写 `[^label]: 内容`；定义可以包含多行，续行缩进即可。示例[^multi]与示例[^second]。

[^multi]: 这是一个多行脚注。
    第二行需要缩进，渲染后会合并到同一个脚注里。
[^second]: 第二个脚注，按引用顺序编号。

目录：在任意位置写 `[TOC]` 会渲染成全文目录；左侧工具栏的「文档大纲」则是独立的面板。

### 10. 扩展块速查

| 扩展 | 写法 |
|:-----|:-----|
| 提示块 | `> [!NOTE]` / `[!TIP]` / `[!IMPORTANT]` / `[!WARNING]` / `[!CAUTION]` |
| 手风琴 | `+++ 标题` … `+++` |
| 时间线 | `:::timeline 标题` … `::: `，节点 `:: [done] 日期 标题` |
| 行内公式 | `$E=mc^2$` |
| 块级公式 | `$$` 独占两行包裹 |
| 图表 | `chart` 代码块，内容是 ECharts option JSON |
| Mermaid | `mermaid` 代码块（flowchart / sequenceDiagram / stateDiagram / classDiagram / pie / gantt） |
| Graphviz | `dot` 或 `graphviz` 代码块 |
| 五线谱 | `abc` 代码块 |
| `draw.io` | `drawio` 代码块，或「图片 + data-type=drawio data-xml」 |
| 容器提示块 | `::: note` / `::: tip` / `::: warning` / `::: danger` … `:::` |
| 对齐容器 | `::: left` / `::: center` / `::: right` / `::: justify` … `:::` |
| 多列排版 | `::: cols` … 独占一行的 `::` 分列 … `:::`（旧别名 `2cols` / `3cols`） |
| 选项卡 | `::: tabs` … `:: 标题` … `:::` |
| 代码组 | `::: code-group` 包裹多个代码块，语言后写 `[页签名称]` |

除 GFM 提示块外，还支持容器写法的提示块，标题由容器自动生成：

::: note
这是 `::: note` 容器提示块。
:::

对齐容器可以把一整块内容（含列表、表格、代码）整体对齐：

::: center
这一段被 `::: center` 容器居中。
:::

代码组会把多个代码块渲染成可切换的标签页：

::: code-group
```js [JavaScript]
console.log('hello js')
```
```ts [TypeScript]
const answer: number = 42
```
:::

### 11. HTML 白名单与媒体

编辑器信任作者输入：`<style>`、`<iframe>` 与常规 HTML 都可直接书写，其余危险标签由净化层拦截。

<style>
.demo-red {
  color: #e53935 !important;
  font-weight: 600;
}
</style>

<p class="demo-red">✅ 这段文字的颜色来自上方注入的 <code>&lt;style&gt;</code>，说明 style 是全局生效的，选择器建议使用专属类名。</p>

<iframe src="about:blank" width="100%" height="60" style="border:3px dashed #4CAF50; border-radius:6px; background:#e8f5e9;"></iframe>

<div style="padding:10px; background:#e3f2fd; border-radius:6px; border:1px solid #90caf9;">
  ✅ <code>&lt;div&gt;</code> 带内联样式可以正常渲染。
</div>

媒体标签单独成段时会渲染成播放器，并支持 `align="left|center|right"` 控制对齐；音频会被增强成自定义迷你播放器：

<video src="" width="100%" controls></video>

<audio src="" controls></audio>

[测试.docx](/@fs/测试.docx)

[测试.pdf](/@fs/测试.pdf)

[测试.xlsx](/@fs/测试.xlsx)

[测试.pptx](/@fs/测试.pptx)

[测试.exe](/@fs/测试.exe)

### 12. 表情、转义与属性

**表情**：支持 emoji 短代码 `:smile:` → :smile:、`:rocket:` → :rocket:、`:tada:` → :tada:，也可以直接粘贴字符。

**转义**：反斜杠可以让标记字符原样显示，源码 `\*星号不是斜体\*` 渲染为 \*星号不是斜体\*。

**属性（attrs）**：块级元素末尾可以用 `{...}` 追加 `id`、`class` 和自定义属性，源码 `段落 {.demo-attr data-role="note"}` 会把属性写进渲染结果。

这一段通过 markdown-it-attrs 写入了自定义 class 与属性。 {.demo-attr data-role="note"}

### 13. 段落对齐与缩进

- 段落对齐：在段落末尾写 `{align:left}`、`{align:center}`、`{align:right}`
- 区块对齐：整块内容可用容器写法 `::: justify` / `::: center` … `:::`（见「一、8 多列排版 / 选项卡」）
- 多行对齐：选中多行后再点侧工具栏的对齐按钮，会给整个连续段落追加规格
- 缩进：列表与代码通过行首空格缩进，工具栏以 2 个空格为一档调整

这一段居中显示。 {align:center}

---

## 三、快捷键

| 操作 | 快捷键 |
|:-----|:-------|
| 加粗 | Ctrl+B |
| 斜体 | Ctrl+I |
| 超链接 | Ctrl+K |
| 删除线 | Ctrl+Shift+X |
| 撤销 | Ctrl+Z |
| 重做 | Ctrl+Shift+Z |
| 保存 | Ctrl+S |
