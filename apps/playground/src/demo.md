---
title: Momark 功能演示
---

# Momark 功能演示

[TOC]

---

## 基本语法

### 字体样式

**加粗** · *斜体* · ~~删除线~~ · ==高亮== · 上标 X^2^ · 下标 H~2~O · `行内代码`

带规格的高亮：=={bg:#fbbc04 fs:15 align:center}黄底居中的文字== · =={fs:20 fg:#8ab4f8}大号蓝字==

### 列表

1. 有序列表
2. 支持嵌套
   1. 子项一
   2. 子项二

- 无序列表
- [ ] 任务列表 · 未完成
- [x] 任务列表 · 已完成

### 引用与链接

> 这是一段引用，[外链](https://github.com)会自动加 `target="_blank"`。

---

## 提示块（GFM Alerts）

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

---

## 手风琴（折叠块）

+++ 点我展开 · 基本用法
`+++ 标题` 起头，`+++` 收尾，内部仍按 Markdown 解析：

- 支持列表
- 支持 **样式**
+++

+++ 点我展开 · 嵌套代码
```js
console.log('hello momark')
```
+++

---

## 时间线

::: timeline 项目进度
:: [done] 2026-11-01 立项
确定核心功能与架构。

:: [doing] 2026-11-20 编辑器打磨
主题系统、目录面板、代码高亮切换。

:: [todo] 2026-12-15 发布 npm
@momark/core · editor · sdk · theme 四包发布。

:: [milestone] 2027-01-01 v1.0
:::

---

## 代码高亮

```ts
interface User {
  name: string
  age?: number
}

export function greet(user: User): string {
  return `Hello, ${user.name}!`
}
```

行内公式 $E = mc^2$，块级公式：

$$
\int_{-\infty}^{\infty} e^{-x^2} \, dx = \sqrt{\pi}
$$

---

## 图表

### ECharts 折线图

```chart
{
  "xAxis": { "type": "category", "data": ["周一", "周二", "周三", "周四", "周五"] },
  "yAxis": { "type": "value" },
  "series": [
    { "type": "line", "data": [120, 200, 150, 80, 270], "smooth": true }
  ]
}
```

### ECharts 饼图

```chart
{
  "tooltip": { "trigger": "item" },
  "series": [
    {
      "type": "pie",
      "radius": ["40%", "65%"],
      "data": [
        { "value": 1048, "name": "搜索引擎" },
        { "value": 735, "name": "直接访问" },
        { "value": 580, "name": "邮件营销" }
      ]
    }
  ]
}
```

### Mermaid 流程图

```mermaid
flowchart LR
  A[编写 Markdown] --> B{需要图表?}
  B -->|是| C[插入代码块]
  B -->|否| D[纯文字排版]
  C --> E[实时预览]
  D --> E
```

---

## 表格

| 语法 | 支持情况 | 备注 |
|:-----|:--------:|-----:|
| GFM 表格 | ✅ | 支持对齐 |
| 表格内样式 | ✅ | ==红色==等 |
| 跨行合并 | ❌ | 暂不支持 |

---

## 定义列表

Momark
: 一套 Markdown 编辑与渲染套件

Momark Editor
: 窗口化书写体验的编辑器

---

## 脚注

这里有一个脚注[^1]，还有一个长脚注[^long]。

[^1]: 我是脚注内容。
[^long]: 这是一个长脚注，支持 **Markdown**。

---

## HTML 白名单

编辑器信任作者输入，`<style>`、`<iframe>` 与常规 HTML 均可直接书写：

<style>
.demo-red {
  color: #e53935 !important;
  font-weight: 600;
}
</style>

<p class="demo-red">✅ 这段文字的颜色来自上方注入的 <code>&lt;style&gt;</code>——注意 style 注入是全局生效的，写选择器时最好用专属类名，避免污染其他元素。</p>

<iframe src="about:blank" width="100%" height="60" style="border:3px dashed #4CAF50; border-radius:6px; background:#e8f5e9;"></iframe>

<div style="padding:10px; background:#e3f2fd; border-radius:6px; border:1px solid #90caf9;">
  ✅ <code>&lt;div&gt;</code> 带内联样式正常渲染。
</div>

---

## 媒体

<video src="" width="100%" controls></video>

<audio src="" controls></audio>
