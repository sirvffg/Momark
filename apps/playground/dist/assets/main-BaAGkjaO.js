import{a as le,c as W,h as ie,_ as Y,d as de,w as T,o as me,b as ce,e as d,f as n,F as _,g as w,t as l,i as S,v as V,j as ue,u as pe,k as z,l as F,m as q,r as m,p as c,q as U,s as he,x as fe,n as ge,y as ke,z as ve,A as be}from"./MomarkEditor.vue_vue_type_script_setup_true_lang-C-HAZHKs.js";const ye="display:block;width:100%;height:100%;min-height:620px;";function _e($="momark-editor"){if(typeof window>"u"||customElements.get($))return;class A extends HTMLElement{constructor(){super(...arguments),this.app=null,this.state=le({value:"",theme:"auto",title:"",saveFormat:"md",defaultMode:"split"})}static get observedAttributes(){return["value","theme","title","save-format","default-mode"]}set renderOptions(s){this.state.options=s}get renderOptions(){return this.state.options}set saveFormat(s){this.state.saveFormat=s}get saveFormat(){return this.state.saveFormat}set uploadFile(s){this.state.upload=s}get uploadFile(){return this.state.upload}connectedCallback(){this.state.value=this.getAttribute("value")??"",this.state.theme=this.getAttribute("theme")||"auto",this.state.title=this.getAttribute("title")??"",this.state.saveFormat=this.getAttribute("save-format")||"md",this.state.defaultMode=this.getAttribute("default-mode")||"split";const s=document.createElement("div");s.setAttribute("style",ye),this.appendChild(s);const o=this;this.app=W({render(){return ie(Y,{modelValue:o.state.value,theme:o.state.theme,title:o.state.title,saveFormat:o.state.saveFormat,defaultMode:o.state.defaultMode,options:o.state.options,upload:o.state.upload,"onUpdate:modelValue":r=>{o.state.value=r,o.dispatchEvent(new CustomEvent("momark:change",{detail:{markdown:r},bubbles:!0,composed:!0}))},onSave:r=>{o.dispatchEvent(new CustomEvent("momark:save",{detail:r,bubbles:!0,composed:!0}))}})}}),this.app.mount(s)}attributeChangedCallback(s,o,r){s==="value"&&r!==null&&r!==this.state.value&&(this.state.value=r),s==="theme"&&(this.state.theme=r||"auto"),s==="title"&&(this.state.title=r??""),s==="save-format"&&(this.state.saveFormat=r||"md"),s==="default-mode"&&(this.state.defaultMode=r||"split")}disconnectedCallback(){this.app?.unmount(),this.app=null,this.innerHTML=""}}customElements.define($,A)}const J=`---
title: Momark 功能演示
author: Momark
tags: [demo, markdown, editor]
features:
  - 工具栏全功能
  - Markdown 全语法
---

# Momark 功能演示

> 本文档既是演示稿，也是语法手册：工具栏的每个按钮，以及 Momark 支持的每种 Markdown 语法，都在下面给出可渲染的示例和对应源码。

[TOC]

---

## 一、工具栏功能

以下按工具栏从左到右的顺序，逐个说明每个按钮的作用、生成的源码与渲染效果。

### 1. 文档大纲 / 撤销 / 重做

**文档大纲**：点击左侧固定的大纲按钮，展开或收起文档大纲面板；面板按标题层级列出全文，点击可跳转，滚动时自动高亮当前章节。

**撤销（Ctrl+Z）**：回退上一步编辑。比如删掉一段文字后按 Ctrl+Z，内容会恢复。

**重做（Ctrl+Shift+Z）**：恢复刚被撤销的编辑。

### 2. 标题级别（H1–H6）

**用法**：光标放在段落内（或选中多行），点击标题按钮选择 H1–H6；对同一级别再点一次即可取消标题。源码就是行首的 \`# \` 到 \`###### \`。

#### 四级标题 H4

##### 五级标题 H5

###### 六级标题 H6

### 3. 加粗 / 斜体 / 删除线

**加粗**：源码 \`**加粗文字**\` → **加粗文字**

*斜体*：源码 \`*斜体文字*\` → *斜体文字*

~~删除线~~：源码 \`~~删除文字~~\` → ~~删除文字~~

***粗斜体***：源码 \`***粗斜体***\` → ***粗斜体***

### 4. 文字颜色 / 字号 / 对齐

**文字颜色**：调色板分「文字 / 背景」两个页签，内置 40 个系统预设色并记住最近使用；选中文字后点色块，会新增或合并 \`fg:\` / \`bg:\` 规格。

- 文字颜色：=={fg:#d93025}红色文字==（源码 \`=={fg:#d93025}红色文字==\`）
- 背景颜色：=={bg:#fbbc04}黄色背景==（源码 \`=={bg:#fbbc04}黄色背景==\`）
- 组合规格：=={bg:#e6f4ea fg:#137333}绿底绿字==
- 裸色值：=={#d2e3fc}不带前缀的十六进制按背景色处理==

**字号**：菜单提供 12–100px 共 19 档，应用后写入 \`=={fs:…}==\`。

=={fs:20}20px 字号== · =={fs:32}32px 字号== · =={fs:48}48px 字号==

**对齐**：左对齐（默认）、居中、右对齐。对段落使用时在末尾追加 \`{align:…}\`；若光标在高亮规格内则合并为 \`=={… align:center}==\`；再点同一种对齐可取消。

普通段落默认左对齐。

这一段使用工具栏「居中」，源码末尾会多出一个 \`{align:center}\` 规格。 {align:center}

这一段使用工具栏「右对齐」。 {align:right}

### 5. 插入菜单（10 项）

**超链接**：源码 \`[链接文字](https://example.com)\` → [Momark 示例链接](https://example.com)，外链自动补 \`target="_blank"\`。

**引用**：源码 \`> 一行引用\`，对选中行再点一次可取消。

> 这是一段引用，内部支持 **行内样式** 与 [链接](https://example.com)。

**分隔线**：源码为独占一行的 \`---\`。

---

**换行**：源码 \`<br>\`，用于段内强制换行，不会产生新段落。

上一行<br>下一行（中间就是 \`<br>\`）

**上标**：源码 \`X^2^\` → X^2^；**下标**：源码 \`H~2~O\` → H~2~O。

**目录**：源码 \`[TOC]\`，插入位置会渲染为全文目录；本页开头的目录就是它的效果。

**五线谱（abc）**：插入 \`abc\` 代码块，用 abcjs 渲染。

\`\`\`abc
X:1
T:小星星
M:4/4
L:1/4
K:C
C D E F | G G A A | G4 | F F E E | D4 |
\`\`\`

**Graphviz 图**：插入 \`dot\` 代码块，用 Graphviz 渲染。

\`\`\`dot
digraph G {
  rankdir=LR;
  A [label="开始"];
  B [label="处理"];
  C [label="结束"];
  A -> B -> C;
}
\`\`\`

**脚注**：源码 \`正文[^note]\` 加一行 \`[^note]: 说明\`。示例——工具栏「插入 → 脚注」会生成这样一条引用[^toolbar-note]。

[^toolbar-note]: 脚注支持 **Markdown** 语法，定义可以写在文档任意位置，渲染时统一收拢到文末。

### 6. 列表 / 时间线

**无序列表**：源码 \`- \` 开头。

- 第一项
- 第二项
  - 嵌套项（行首两个空格）
  - 另一个嵌套项
- 第三项

**有序列表**：源码 \`1. \` 开头，工具栏会按选中行重新编号。

1. 第一步
2. 第二步
   1. 子步骤一
   2. 子步骤二
3. 第三步

**任务列表**：源码 \`- [ ] \` 或 \`- [x] \`，预览中可直接勾选。

- [ ] 未完成任务
- [x] 已完成任务

**时间线**：按钮菜单提供 done / doing / todo / milestone / error 五种状态；先插入 \`:::timeline 标题\` 块，再插入 \`:: [状态] 日期 标题\` 节点，节点下方缩进写描述。

:::timeline 项目进度
:: [done] 2026-11-01 立项
确定核心功能与架构。

:: [doing] 2026-11-20 编辑器打磨
主题系统、目录面板、代码高亮切换。

:: [todo] 2026-12-15 发布 npm
@momark/core · editor · sdk · theme 四包发布。

:: [milestone] 2027-01-01 v1.0

:: [error] 2027-02-01 兼容性回归
发现并修复旧版浏览器的样式问题。
:::

### 7. 表格 / 提示块 / 手风琴

**表格**：按钮打开行列选择网格，支持 1×1 到 8×8；插入后可在源码里继续调整列数与对齐方式。

| 对齐写法 | 效果 | 适用场景 |
|:---------|:----:|---------:|
| \`:---\` | 左对齐 | 文本列 |
| \`:---:\` | 居中 | 状态、开关 |
| \`---:\` | 右对齐 | 数字、金额 |

表格单元格内可以混排行内样式：

| 样式 | 示例 |
|:-----|:-----|
| 高亮 | =={fg:#d93025}红色文字== |
| 加粗 | **加粗** |
| 行内代码 | \`const a = 1\` |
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

**手风琴**：\`+++ 标题\` 起头、\`+++\` 收尾，内部仍按 Markdown 解析。

+++ 点我展开 · 基本用法
\`+++ 标题\` 起头，\`+++\` 收尾，内部支持列表与样式：

- 支持列表
- 支持 **加粗**
+++

+++ 点我展开 · 嵌套代码
\`\`\`js
console.log('hello momark')
\`\`\`
+++

### 8. 多列排版 / 选项卡（布局菜单）

工具栏「多列」按钮沿用 Cherry 的语法与渲染方式，提供四项：

- **两端对齐**：\`::: justify\` … \`:::\`，每行尽量铺满整行宽度。
- **两列排版**：\`::: cols\` … \`::\` … \`:::\`，用独占一行的 \`::\` 分隔两列。
- **多列排版**：同样是 \`::: cols\`，有几个 \`::\` 就分成几列。
- **选项卡**：\`::: tabs\` … \`:: 标题\` … \`:::\`，每个面板以行首 \`:: 标题\` 起头。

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
| 一个 \`::\` | 两列 |
| 两个 \`::\` | 三列 |
:::

多列排版（三列，列数由 \`::\` 的数量自动推断）：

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
\`::: tabs\` 起头，每个面板以行首 \`:: 标题\` 开始，最后用单独的 \`:::\` 收尾。

- 标签标题与面板内容都按 Markdown 解析
- 第一个面板默认展开
:: 嵌套代码
\`\`\`js
console.log('hello momark')
\`\`\`
:::

多列与选项卡都可以追加对齐关键字，例如 \`::: cols center\`、\`::: tabs right\`；旧别名 \`::: 2cols\` / \`::: 3cols\` 会固定列数。

### 9. 公式 / 图表 / Mermaid

**公式**：面板分「快捷工具（常用符号、根式角标、极限对数、三角函数）」「公式模板（代数、矩阵、几何、三角）」「文本样式（颜色、字号）」三类，光标不在公式内时点击会自动包一层行内公式。

- 行内公式：$E = mc^2$
- 根式与分式：$\\sqrt[3]{x}$、$\\frac{a}{b}$、上下标 $x_{n}^{2}$
- 极限：$\\lim_{x \\to 0}$
- 三角恒等式：$\\sin(\\alpha+\\beta)=\\sin\\alpha\\cos\\beta+\\cos\\alpha\\sin\\beta$
- 文本样式：\${\\color{Red}红色公式}$、\${\\colorbox{Yellow}{黄底公式}}$、\${\\Huge 超大公式}$

块级公式：

$$
\\int_{-\\infty}^{\\infty} e^{-x^2} \\, dx = \\sqrt{\\pi}
$$

矩阵：

$$
\\begin{pmatrix} a & b \\\\ c & d \\end{pmatrix}
$$

**图表**：按钮菜单提供 8 种 ECharts 模板，插入的是可直接修改的 \`chart\` 代码块。

| 模板 | 关键配置 | 模板 | 关键配置 |
|:-----|:---------|:-----|:---------|
| 折线图 | \`line\` + \`smooth\` / \`areaStyle\` | 柱状图 | \`bar\` + \`barWidth\` |
| 雷达图 | \`radar.indicator\` + \`radar\` 系列 | 地图 | \`map: "china"\` + \`visualMap\` |
| 热力图 | \`calendar\` + \`heatmap\` | 散点图 | \`scatter\` + 坐标轴 |
| 饼图 | \`pie\` + \`radius\` | 桑基图 | \`sankey\` + \`links\` |

折线图示例：

\`\`\`chart
{
  "tooltip": { "trigger": "axis" },
  "xAxis": { "type": "category", "data": ["周一", "周二", "周三", "周四", "周五"] },
  "yAxis": { "type": "value" },
  "series": [
    { "type": "line", "smooth": true, "areaStyle": {}, "data": [120, 200, 150, 80, 270] }
  ]
}
\`\`\`

柱状图示例：

\`\`\`chart
{
  "tooltip": { "trigger": "axis" },
  "xAxis": { "type": "category", "data": ["一季度", "二季度", "三季度", "四季度"] },
  "yAxis": { "type": "value" },
  "series": [
    { "type": "bar", "barWidth": "45%", "data": [320, 480, 390, 560] }
  ]
}
\`\`\`

饼图示例：

\`\`\`chart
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
\`\`\`

**图（Mermaid）**：菜单提供流程图、时序图、状态图、类图、饼图、甘特图 6 种模板，插入 \`mermaid\` 代码块。

流程图：

\`\`\`mermaid
flowchart LR
  A[编写 Markdown] --> B{需要图表?}
  B -->|是| C[插入代码块]
  B -->|否| D[纯文字排版]
  C --> E[实时预览]
  D --> E
\`\`\`

甘特图：

\`\`\`mermaid
gantt
  title 项目排期
  dateFormat YYYY-MM-DD
  section 设计
  需求梳理 :a1, 2026-01-05, 5d
  原型设计 :a2, after a1, 4d
  section 开发
  前端开发 :b1, after a2, 8d
  后端开发 :b2, after a2, 10d
\`\`\`

### 10. 文件 / 代码块 / draw.io / 表情 / 缩进

**插入文件**：菜单提供 7 种类型，插入内容如下。

| 类型 | 插入的 Markdown / HTML |
|:-----|:-----------------------|
| 图片 | \`![文件名](url)\` |
| 音频 | \`<audio controls src="url"></audio>\` |
| 视频 | \`<video controls src="url"></video>\` |
| iframe | \`<iframe src="…" width="100%" height="360" style="border:0;" loading="lazy" allowfullscreen></iframe>\` |
| pdf | \`[文件名.pdf](url)\`，独立成段时渲染为文件卡片 |
| word | \`[文件名.docx](url)\`，docx 卡片支持在线预览 |
| 文件 | \`[文件名.ext](url)\`，卡片可下载 |

图片示例：

![Momark 文档配图](https://www.bing.com/th?id=OHR.SunsetPoint_ZH-CN5737034685_1920x1080.jpg&rf=LaDigue_1920x1080.jpg&pid=hp)

音视频与 iframe 的源码形式：

\`\`\`html
<audio controls src="uploads/demo.mp3"></audio>

<video controls src="uploads/demo.mp4"></video>

<iframe src="https://example.com" width="100%" height="360" style="border:0;" loading="lazy" allowfullscreen></iframe>
\`\`\`

**插入代码块**：菜单可预置 16 种语言：纯文本、JavaScript、TypeScript、HTML、CSS、Vue、JSON、Bash、Python、Java、Go、Rust、SQL、PHP、YAML、Markdown；也可以手写其他语言标识，由 Shiki 按需加载。

\`\`\`ts
interface User {
  name: string
  age?: number
}

export function greet(user: User): string {
  return \`Hello, \${user.name}!\`
}
\`\`\`

**draw.io 图表**：点击按钮打开本地 draw.io，保存后优先插入「缩略图 + XML」，预览区可点击图片重新编辑；图片导出失败时回退成 \`drawio\` 代码块。

### 临时测试 drawio

\`\`\`drawio
<mxfile><diagram name="Page-1" id="wys-test"><mxGraphModel dx="642" dy="380" grid="1" gridSize="10" guides="1" tooltips="1" connect="1" arrows="1" fold="1" page="1" pageScale="1" pageWidth="827" pageHeight="1169" math="0" shadow="0"><root><mxCell id="0"/><mxCell id="1" parent="0"/><mxCell id="2" value="所见" style="rounded=1;whiteSpace=wrap;html=1;fillColor=#dae8fc;strokeColor=#6c8ebf;" vertex="1" parent="1"><mxGeometry x="120" y="80" width="120" height="50" as="geometry"/></mxCell><mxCell id="3" value="预览" style="rounded=1;whiteSpace=wrap;html=1;fillColor=#d5e8d4;strokeColor=#82b366;" vertex="1" parent="1"><mxGeometry x="360" y="80" width="120" height="50" as="geometry"/></mxCell><mxCell id="4" style="edgeStyle=orthogonalEdgeStyle;rounded=0;html=1;" edge="1" parent="1" source="2" target="3"><mxGeometry relative="1" as="geometry"/></mxCell></root></mxGraphModel></diagram></mxfile>
\`\`\`

**插入表情**：面板内置 30 个常用表情，点击即把字符插入光标处。

😀 😄 😁 😂 🤣 😊 😍 😎 🤔 😅 😭 😴 👍 👏 🙏 💪 🎉 🔥 ✨ 💡 ✅ ❌ ⭐ 🚀 ❤️ 📌 📝 📚 ☕ 🌈

**增加缩进 / 减少缩进**：以 2 个空格为一档调整选中行，用于列表嵌套或缩进代码。

- 一级列表
  - 二级列表（增加缩进一次）
    - 三级列表（再增加缩进一次）

---

## 二、Markdown 语法

### 1. 前言数据（Frontmatter）

文档开头的 \`---\` 区块是 frontmatter，会被剥离不参与渲染，用于标题、标签等元数据。支持标量、行内数组和 \`- \` 列表：

\`\`\`yaml
---
title: Momark 功能演示
author: Momark
tags: [demo, markdown]
draft: false
features:
  - 工具栏全功能
  - Markdown 全语法
---
\`\`\`

### 2. 标题、段落与换行

- 标题：\`#\` 到 \`######\`，共六级
- 段落：空行分隔
- 换行：单个换行即渲染为 \`<br>\`（\`breaks: true\`），也可以用 \`<br>\` 显式换行
- 分隔线：独占一行的 \`---\`、\`***\` 或 \`___\`
- 锚点：H1–H4 自动生成 \`id\`，并附带可点击的 \`#\` 锚点链接，目录与大纲依赖它跳转

第一行（源码里与下一行只隔一个换行）
第二行

上面两行在源码中只隔一个换行，渲染时仍然换行；下面另起一段。

### 3. 行内样式总表

| 语法 | 效果 |
|:-----|:-----|
| \`**文字**\` | **文字** |
| \`*文字*\` | *文字* |
| \`***文字***\` | ***文字*** |
| \`~~文字~~\` | ~~文字~~ |
| \`==文字==\` | ==文字== |
| \`\` \`文字\` \`\` | \`文字\` |
| \`^文字^\` | ^文字^ |
| \`~文字~\` | ~文字~ |
| \`[文字](https://example.com)\` | [文字](https://example.com) |
| \`![替代文字](url)\` | 图片 |
| \`&copy;\` | &copy; |

组合使用：**加粗里有 *斜体*、\`代码\` 与 ==高亮==**，还可以带脚注[^inline-note]。

[^inline-note]: 行内样式可以自由嵌套。

### 4. 高亮与规格

高亮支持调色板名与自定义规格，规格用空格或逗号分隔，可以组合：

| 规格 | 说明 |
|:-----|:-----|
| \`=={yellow}文字==\` | 调色板：yellow / green / blue / pink / purple / orange / gray |
| \`=={#fbbc04}文字==\` | 不带前缀的十六进制 = 背景色 |
| \`=={fg:#d93025}文字==\` | 文字颜色 |
| \`=={bg:#e6f4ea}文字==\` | 背景颜色 |
| \`=={fs:24}文字==\` | 字号（px） |
| \`=={align:center}文字==\` | 整个段落对齐 |
| \`=={bg:#fbbc04 fs:15 fg:#202124 align:center}文字==\` | 组合规格 |

示例：=={green}绿色高亮== · =={pink}粉色高亮== · =={fs:24 fg:#1a73e8}大号蓝字== · =={bg:#fce8e6 fg:#c5221f}红底红字==。

### 5. 代码

行内代码用反引号包住：\`const answer = 42\`。

围栏代码块用三个反引号起止，并在开头写语言标识以获得高亮：

\`\`\`python
def fib(n: int) -> int:
    a, b = 0, 1
    for _ in range(n):
        a, b = b, a + b
    return a
\`\`\`

### 6. 列表与定义列表

嵌套列表通过行首缩进（2 个空格）实现；有序列表可以从任意数字开始：

3. 从三开始编号
4. 第四项

定义列表（deflist）写法是「术语一行，定义以 \`: \` 开头」：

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

分隔线三种写法等价：\`---\`、\`***\`、\`___\`。

***

### 8. 链接与图片

- 行内链接：\`[文字](https://example.com)\`
- 带标题：\`[文字](https://example.com "鼠标悬停提示")\` → [示例](https://example.com "鼠标悬停提示")
- 自动链接：\`https://github.com\` → https://github.com
- 尖括号链接：\`<https://github.com>\` → <https://github.com>
- 图片：\`![替代文字](图片地址)\`

![Momark 示意图](https://www.bing.com/th?id=OHR.SchwarzwaldAutumn_ZH-CN6323627599_1920x1080.jpg&rf=LaDigue_1920x1080.jpg&pid=hp)

外链会自动添加 \`target="_blank"\` 与安全属性；以文件扩展名结尾的独立链接会被渲染成文件卡片，其中 pdf、docx、xlsx、pptx 支持在线预览，其余格式提供下载。

### 9. 脚注与目录

脚注引用写 \`[^label]\`，定义写 \`[^label]: 内容\`；定义可以包含多行，续行缩进即可。示例[^multi]与示例[^second]。

[^multi]: 这是一个多行脚注。
    第二行需要缩进，渲染后会合并到同一个脚注里。
[^second]: 第二个脚注，按引用顺序编号。

目录：在任意位置写 \`[TOC]\` 会渲染成全文目录；左侧工具栏的「文档大纲」则是独立的面板。

### 10. 扩展块速查

| 扩展 | 写法 |
|:-----|:-----|
| 提示块 | \`> [!NOTE]\` / \`[!TIP]\` / \`[!IMPORTANT]\` / \`[!WARNING]\` / \`[!CAUTION]\` |
| 手风琴 | \`+++ 标题\` … \`+++\` |
| 时间线 | \`:::timeline 标题\` … \`::: \`，节点 \`:: [done] 日期 标题\` |
| 行内公式 | \`$E=mc^2$\` |
| 块级公式 | \`$$\` 独占两行包裹 |
| 图表 | \`chart\` 代码块，内容是 ECharts option JSON |
| Mermaid | \`mermaid\` 代码块（flowchart / sequenceDiagram / stateDiagram / classDiagram / pie / gantt） |
| Graphviz | \`dot\` 或 \`graphviz\` 代码块 |
| 五线谱 | \`abc\` 代码块 |
| \`draw.io\` | \`drawio\` 代码块，或「图片 + data-type=drawio data-xml」 |
| 容器提示块 | \`::: note\` / \`::: tip\` / \`::: warning\` / \`::: danger\` … \`:::\` |
| 对齐容器 | \`::: left\` / \`::: center\` / \`::: right\` / \`::: justify\` … \`:::\` |
| 多列排版 | \`::: cols\` … 独占一行的 \`::\` 分列 … \`:::\`（旧别名 \`2cols\` / \`3cols\`） |
| 选项卡 | \`::: tabs\` … \`:: 标题\` … \`:::\` |
| 代码组 | \`::: code-group\` 包裹多个代码块，语言后写 \`[页签名称]\` |

除 GFM 提示块外，还支持容器写法的提示块，标题由容器自动生成：

::: note
这是 \`::: note\` 容器提示块。
:::

对齐容器可以把一整块内容（含列表、表格、代码）整体对齐：

::: center
这一段被 \`::: center\` 容器居中。
:::

代码组会把多个代码块渲染成可切换的标签页：

::: code-group
\`\`\`js [JavaScript]
console.log('hello js')
\`\`\`
\`\`\`ts [TypeScript]
const answer: number = 42
\`\`\`
:::

### 11. HTML 白名单与媒体

编辑器信任作者输入：\`<style>\`、\`<iframe>\` 与常规 HTML 都可直接书写，其余危险标签由净化层拦截。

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

媒体标签单独成段时会渲染成播放器，并支持 \`align="left|center|right"\` 控制对齐；音频会被增强成自定义迷你播放器：

<video src="" width="100%" controls></video>

<audio src="" controls></audio>

[测试.docx](/@fs/测试.docx)

[测试.pdf](/@fs/测试.pdf)

[测试.xlsx](/@fs/测试.xlsx)

[测试.pptx](/@fs/测试.pptx)

[测试.exe](/@fs/测试.exe)

### 12. 表情、转义与属性

**表情**：支持 emoji 短代码 \`:smile:\` → :smile:、\`:rocket:\` → :rocket:、\`:tada:\` → :tada:，也可以直接粘贴字符。

**转义**：反斜杠可以让标记字符原样显示，源码 \`\\*星号不是斜体\\*\` 渲染为 \\*星号不是斜体\\*。

**属性（attrs）**：块级元素末尾可以用 \`{...}\` 追加 \`id\`、\`class\` 和自定义属性，源码 \`段落 {.demo-attr data-role="note"}\` 会把属性写进渲染结果。

这一段通过 markdown-it-attrs 写入了自定义 class 与属性。 {.demo-attr data-role="note"}

### 13. 段落对齐与缩进

- 段落对齐：在段落末尾写 \`{align:left}\`、\`{align:center}\`、\`{align:right}\`
- 区块对齐：整块内容可用容器写法 \`::: justify\` / \`::: center\` … \`:::\`（见「一、8 多列排版 / 选项卡」）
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
`,we={class:"app"},xe={class:"topbar"},Me={class:"tabs","aria-label":"演示切换"},Ce=["onClick"],Te={class:"editor-stage"},Se={key:0,class:"render-stage"},$e={class:"render-theme-bar"},Ae={class:"render-theme-bar__group"},Ee=["value"],He={class:"render-theme-bar__group"},Fe=["value"],Ne=["innerHTML"],Pe={key:0},Ie=["href","onClick"],Le={key:1,class:"momark-toc__empty"},Oe={class:"momark-toc__stats"},je={class:"iframe-stage"},Re={class:"iframe-panel"},Be={class:"iframe-side"},De={class:"iframe-side__status"},Ge={key:1,class:"integrate-stage"},Ve={class:"snippet__head"},ze={class:"snippet__title"},qe={class:"snippet__hint"},Ue={class:"snippet__tag"},Je={class:"snippet__code"},We={key:0,class:"toast"},Ye=`// 宿主 → iframe
{ type: 'momark:init',     payload: { markdown, theme } }
{ type: 'momark:setValue', payload: { markdown } }
{ type: 'momark:setTheme', payload: { theme } }
{ type: 'momark:upload-result', requestId, payload: { url } }

// iframe → 宿主
{ type: 'momark:ready' }
{ type: 'momark:change', payload: { markdown } }
{ type: 'momark:save',   payload: { id, title, markdown } }
{ type: 'momark:upload-request', requestId, payload: { file, kind } }`,Ze=de({__name:"App",setup($){const A=[{id:"editor",label:"编辑器"},{id:"render",label:"前台渲染"},{id:"iframe",label:"iframe 接入"},{id:"integrate",label:"接入方式"}],g=[{id:"github",label:"GitHub",light:"github-light",dark:"github-dark"},{id:"min",label:"Min",light:"min-light",dark:"min-dark"},{id:"vitesse",label:"Vitesse",light:"vitesse-light",dark:"vitesse-dark"},{id:"one",label:"One",light:"one-light",dark:"one-dark-pro"},{id:"nord",label:"Nord",light:"nord",dark:"nord"},{id:"dracula",label:"Dracula",light:"dracula-soft",dark:"dracula"},{id:"catppuccin",label:"Catppuccin",light:"catppuccin-latte",dark:"catppuccin-mocha"},{id:"solarized",label:"Solarized",light:"solarized-light",dark:"solarized-dark"},{id:"everforest",label:"Everforest",light:"everforest-light",dark:"everforest-dark"},{id:"tokyo",label:"Tokyo Night",light:"snazzy-light",dark:"tokyo-night"}],s=[{id:"default",label:"默认",light:"default",dark:"dark"},{id:"forest",label:"森林",light:"forest",dark:"forest"},{id:"neutral",label:"中性",light:"neutral",dark:"neutral"},{id:"base",label:"基础",light:"base",dark:"base"},{id:"dark",label:"暗色",light:"neutral",dark:"dark"}],o=m("editor"),r=m("light"),x=m(g[0].id),M=m(s[0].id),u=m(J),p=m(null),C=m(""),h=m(null),N=m(null),k=m(null),f=m("等待 iframe 握手…"),P=m("");let E,v=null,I=!1;const Z=[{id:"vue",tag:"后台编辑器",title:"Vue 3 组件",hint:"v-model 回填 Markdown；save 事件同时拿到 htmlBody，存库后前台交给 SDK 渲染。",code:`<script setup lang="ts">
import { ref } from 'vue'
import { MomarkEditor } from '@momark/editor'

const markdown = ref(post.markdown)   // 启动时用接口数据回填
const title = ref(post.title)

function save(payload: { markdown: string; htmlBody?: string }) {
  return fetch('/admin/api/posts/1', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  })
}
<\/script>

<template>
  <MomarkEditor
    v-model="markdown"
    :title="title"
    save-format="htmlBody"
    theme="auto"
    @save="save"
  />
</template>`},{id:"element",tag:"脚本接入",title:"Web Component",hint:"PHP / Java 后台把 js、css 和 langs 目录一起部署，save-format 决定保存时回传哪种 HTML。",code:`<link rel="stylesheet" href="/momark/momark-editor.css">
<script type="module" src="/momark/momark-editor.js"><\/script>

<momark-editor id="editor" theme="auto" save-format="htmlBody" style="height:680px"></momark-editor>

<script type="module">
const editor = document.getElementById('editor')
editor.setAttribute('title', post.title)
editor.setAttribute('value', post.markdown)

editor.uploadFile = async (file, kind) => {
  const form = new FormData()
  form.append('file', file)
  form.append('kind', kind)
  const res = await fetch('/api/upload', { method: 'POST', body: form })
  return (await res.json()).url
}

editor.addEventListener('momark:save', (event) => {
  // event.detail = { id, title, markdown, htmlBody }
  fetch('/api/posts/1', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(event.detail)
  })
})
<\/script>`},{id:"ssr",tag:"前台渲染",title:"构建期 SSR",hint:"在 Node 侧产出 HTML，写进模板或静态文件，前台零 JS 也能读。",code:`import { render } from '@momark/core'

const { html, toc, meta, stats } = await render(markdown, {
  breaks: true
})

// 交给 Astro / EJS / ThinkPHP 模板
res.send(\`<article class="momark-prose">\${html}</article>\`)`},{id:"sdk",tag:"JS SDK",title:"一行脚本",hint:"任意页面引入 js、css 与 langs 目录，扫描 [data-momark] 自动渲染；语言按需加载。",code:`<link rel="stylesheet" href="/momark/momark.css">
<script type="module" src="/momark/momark.js"><\/script>

<article data-momark>
# Hello Momark
正文……
</article>`},{id:"iframe",tag:"iframe 嵌入",title:"跨框架隔离",hint:"编辑器放在独立页面里，postMessage 双向同步；init 可指定 saveFormat，保存结果原样回传。",code:`<iframe src="/momark/embed.html"></iframe>

<script>
const frame = document.querySelector('iframe')

window.addEventListener('message', (event) => {
  if (event.source !== frame.contentWindow) return
  if (event.data.type === 'momark:ready') {
    frame.contentWindow.postMessage({
      type: 'momark:init',
      payload: { markdown, theme: 'light', saveFormat: 'htmlBody' }
    }, '*')
  }
  if (event.data.type === 'momark:save') {
    savePost(event.data.payload) // { markdown, htmlBody }
  }
})
<\/script>`}];function K(){r.value=r.value==="dark"?"light":"dark"}function L(){document.documentElement.dataset.theme=r.value}function O(a){const e=a==="editor";document.body.style.overflow=e?"hidden":"auto",e&&(document.body.scrollTop=0)}function X(a){const e=document.body,t=Math.max(0,e.scrollHeight-e.clientHeight),i=Math.min(t,Math.max(0,a)),B=e.scrollTop,H=i-B;if(Math.abs(H)<2)return;const oe=Math.min(600,200+Math.abs(H)*.12),re=performance.now(),D=se=>{const G=Math.min(1,(se-re)/oe);e.scrollTop=B+H*(1-Math.pow(1-G,3)),G<1?requestAnimationFrame(D):e.scrollTop=i};requestAnimationFrame(D)}function j(a){const e=h.value?.querySelector(`#${CSS.escape(a)}`);return e?(X(document.body.scrollTop+e.getBoundingClientRect().top-72),history.replaceState(null,"",`#${a}`),!0):!1}function Q(a){const e=a.target?.closest('a[href^="#"]');if(!e)return;let t=e.hash.slice(1);try{t=decodeURIComponent(t)}catch{}t&&j(t)&&a.preventDefault()}async function b(){const a=await fe(),e=g.find(i=>i.id===x.value)??g[0],t=s.find(i=>i.id===M.value)??s[0];p.value=await a.render(u.value,{codeTheme:{light:e.light,dark:e.dark},mermaidTheme:{light:t.light,dark:t.dark}}),await ge(),h.value&&ke(h.value),v?.(),v=null,h.value&&(v=ve({article:h.value,toc:N.value}))}function y(a,e){k.value?.contentWindow?.postMessage({type:a,payload:e},"*")}function ee(){I&&y("momark:init",{markdown:u.value,theme:r.value})}function ne(){y("momark:setValue",{markdown:J}),f.value="已推送示例内容到 iframe"}function te(){y("momark:setTheme",{theme:r.value}),f.value=`已同步主题：${r.value}`}function R(a){if(!k.value||a.source!==k.value.contentWindow)return;const e=a.data;if(!(!e||typeof e.type!="string")){if(e.type==="momark:ready"){I=!0,f.value="iframe 已就绪，发送 init",y("momark:init",{markdown:u.value,theme:r.value});return}if(e.type==="momark:change"){P.value=String(e.payload?.markdown??""),f.value=`内容已同步 · ${P.value.length} 字符`;return}if(e.type==="momark:save"){f.value=`iframe 请求保存《${e.payload?.title??"未命名"}》`;return}if(e.type==="momark:upload-request"){const t=e.payload?.file;if(!t||!e.requestId)return;const i=new FileReader;i.onload=()=>{k.value?.contentWindow?.postMessage({type:"momark:upload-result",requestId:e.requestId,payload:{url:i.result}},"*")},i.readAsDataURL(t)}}}function ae(a){C.value=`已保存《${a.title}》到本地演示`,clearTimeout(E),E=setTimeout(()=>{C.value=""},2200)}return T(r,a=>{L(),y("momark:setTheme",{theme:a}),o.value==="render"&&b()}),T(o,a=>{O(a),a==="render"&&b()}),T([x,M],()=>{o.value==="render"&&b()}),T(u,()=>{o.value==="render"&&b()}),me(async()=>{L(),O(o.value),window.addEventListener("message",R),await b()}),ce(()=>{window.removeEventListener("message",R),v?.(),v=null,clearTimeout(E)}),(a,e)=>(c(),d("div",we,[n("header",xe,[e[3]||(e[3]=n("div",{class:"brand"},[n("span",{class:"brand__mark"},"Mo"),n("span",{class:"brand__name"},"Momark"),n("span",{class:"brand__badge"},"0.1")],-1)),n("nav",Me,[(c(),d(_,null,w(A,t=>n("button",{key:t.id,type:"button",class:U(["tabs__item",{"is-active":o.value===t.id}]),onClick:i=>o.value=t.id},l(t.label),11,Ce)),64))]),n("button",{type:"button",class:"theme-toggle",onClick:K},l(r.value==="dark"?"浅色":"深色"),1)]),n("main",null,[S(n("section",Te,[ue(pe(Y),{modelValue:u.value,"onUpdate:modelValue":e[0]||(e[0]=t=>u.value=t),theme:r.value,onSave:ae},null,8,["modelValue","theme"])],512),[[V,o.value==="editor"]]),o.value==="render"?(c(),d("section",Se,[n("div",$e,[n("div",Ae,[e[4]||(e[4]=n("label",{class:"render-theme-bar__label",for:"momark-code-theme"},"代码配色",-1)),S(n("select",{id:"momark-code-theme","onUpdate:modelValue":e[1]||(e[1]=t=>x.value=t),class:"render-theme-bar__select"},[(c(),d(_,null,w(g,t=>n("option",{key:t.id,value:t.id},l(t.label),9,Ee)),64))],512),[[z,x.value]])]),n("div",He,[e[5]||(e[5]=n("label",{class:"render-theme-bar__label",for:"momark-mermaid-theme"},"图表配色",-1)),S(n("select",{id:"momark-mermaid-theme","onUpdate:modelValue":e[2]||(e[2]=t=>M.value=t),class:"render-theme-bar__select"},[(c(),d(_,null,w(s,t=>n("option",{key:t.id,value:t.id},l(t.label),9,Fe)),64))],512),[[z,M.value]])]),e[6]||(e[6]=n("p",{class:"render-theme-bar__hint"},"页面亮暗用右上角切换，代码与图表主题随渲染选项实时生效。",-1))]),n("article",{ref_key:"renderArticle",ref:h,class:"momark-article",onClick:Q},[n("div",{class:"momark-prose",innerHTML:p.value?.html??""},null,8,Ne)],512),n("aside",{ref_key:"renderToc",ref:N,class:"momark-toc"},[e[7]||(e[7]=n("p",{class:"momark-toc__title"},"本文目录",-1)),p.value?.toc.length?(c(),d("ol",Pe,[(c(!0),d(_,null,w(p.value.toc,t=>(c(),d("li",{key:t.id,class:U(`lv-${t.level}`)},[n("a",{href:`#${t.id}`,onClick:he(i=>j(t.id),["prevent"])},l(t.text),9,Ie)],2))),128))])):(c(),d("p",Le,"暂无标题")),n("div",Oe,[n("span",null,l(p.value?.stats.chars??0)+" 字",1),n("span",null,l(p.value?.stats.minutes??1)+" 分钟",1)])],512)])):F("",!0),S(n("section",je,[n("div",Re,[e[8]||(e[8]=n("header",{class:"iframe-panel__head"},[n("div",null,[n("h2",{class:"iframe-panel__title"},"iframe 嵌入演示"),n("p",{class:"iframe-panel__hint"},[q(" 这个编辑器运行在独立的 "),n("code",null,"embed.html"),q(" 里，通过 postMessage 与当前页面通信。 ")])]),n("span",{class:"snippet__tag"},"postMessage")],-1)),n("iframe",{ref_key:"iframeEl",ref:k,class:"iframe-panel__frame",src:"/embed.html",title:"Momark iframe 编辑器",onLoad:ee},null,544)]),n("aside",Be,[n("p",De,l(f.value),1),n("button",{class:"iframe-side__action",type:"button",onClick:ne}," 推送示例内容 "),n("button",{class:"iframe-side__action",type:"button",onClick:te}," 同步当前主题 "),e[9]||(e[9]=n("p",{class:"iframe-side__label"},"协议",-1)),n("pre",{class:"iframe-side__code"},[n("code",null,l(Ye))])])],512),[[V,o.value==="iframe"]]),o.value==="integrate"?(c(),d("section",Ge,[e[10]||(e[10]=n("p",{class:"stage-intro"}," 同一套内核，五种接入方式。下面几段代码都可以直接拷到你的博客项目里。 ",-1)),(c(),d(_,null,w(Z,t=>n("article",{key:t.id,class:"snippet"},[n("header",Ve,[n("div",null,[n("h2",ze,l(t.title),1),n("p",qe,l(t.hint),1)]),n("span",Ue,l(t.tag),1)]),n("pre",Je,[n("code",null,l(t.code),1)])])),64))])):F("",!0)]),C.value?(c(),d("div",We,l(C.value),1)):F("",!0)]))}}),Ke=be(Ze,[["__scopeId","data-v-88b29b2c"]]);_e();W(Ke).mount("#app");
