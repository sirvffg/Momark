import{a as Y,c as B,h as Q,_ as j,d as Z,w as C,o as ee,b as te,e as i,f as e,F as y,g as w,t as l,i as A,v as R,j as ae,u as ne,k as U,l as S,m as q,r as d,p as m,q as D,s as re,x as se,n as oe,y as le,z as ie,A as de}from"./MomarkEditor.vue_vue_type_script_setup_true_lang-BGaKCqcv.js";const me="display:block;width:100%;height:100%;min-height:620px;";function ue($="momark-editor"){if(typeof window>"u"||customElements.get($))return;class x extends HTMLElement{constructor(){super(...arguments),this.app=null,this.state=Y({value:"",theme:"auto",title:""})}static get observedAttributes(){return["value","theme","title"]}set uploadFile(o){this.state.upload=o}get uploadFile(){return this.state.upload}connectedCallback(){this.state.value=this.getAttribute("value")??"",this.state.theme=this.getAttribute("theme")||"auto",this.state.title=this.getAttribute("title")??"";const o=document.createElement("div");o.setAttribute("style",me),this.appendChild(o);const r=this;this.app=B({render(){return Q(j,{modelValue:r.state.value,theme:r.state.theme,title:r.state.title,upload:r.state.upload,"onUpdate:modelValue":n=>{r.state.value=n,r.dispatchEvent(new CustomEvent("momark:change",{detail:{markdown:n},bubbles:!0,composed:!0}))},onSave:n=>{r.dispatchEvent(new CustomEvent("momark:save",{detail:n,bubbles:!0,composed:!0}))}})}}),this.app.mount(o)}attributeChangedCallback(o,r,n){o==="value"&&n!==null&&n!==this.state.value&&(this.state.value=n),o==="theme"&&(this.state.theme=n||"auto"),o==="title"&&(this.state.title=n??"")}disconnectedCallback(){this.app?.unmount(),this.app=null,this.innerHTML=""}}customElements.define($,x)}const F=`---
title: Momark 功能演示
---

# Momark 功能演示

[TOC]

---

## 基本语法

### 字体样式

**加粗** · *斜体* · ~~删除线~~ · ==高亮== · 上标 X^2^ · 下标 H~2~O · \`行内代码\`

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

> 这是一段引用，[外链](https://github.com)会自动加 \`target="_blank"\`。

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
\`+++ 标题\` 起头，\`+++\` 收尾，内部仍按 Markdown 解析：

- 支持列表
- 支持 **样式**
+++

+++ 点我展开 · 嵌套代码
\`\`\`js
console.log('hello momark')
\`\`\`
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

\`\`\`ts
interface User {
  name: string
  age?: number
}

export function greet(user: User): string {
  return \`Hello, \${user.name}!\`
}
\`\`\`

行内公式 $E = mc^2$，块级公式：

$$
\\int_{-\\infty}^{\\infty} e^{-x^2} \\, dx = \\sqrt{\\pi}
$$

---

## 图表

### ECharts 折线图

\`\`\`chart
{
  "xAxis": { "type": "category", "data": ["周一", "周二", "周三", "周四", "周五"] },
  "yAxis": { "type": "value" },
  "series": [
    { "type": "line", "data": [120, 200, 150, 80, 270], "smooth": true }
  ]
}
\`\`\`

### ECharts 饼图

\`\`\`chart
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
\`\`\`

### Mermaid 流程图

\`\`\`mermaid
flowchart LR
  A[编写 Markdown] --> B{需要图表?}
  B -->|是| C[插入代码块]
  B -->|否| D[纯文字排版]
  C --> E[实时预览]
  D --> E
\`\`\`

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

编辑器信任作者输入，\`<style>\`、\`<iframe>\` 与常规 HTML 均可直接书写：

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
`,ce={class:"app"},pe={class:"topbar"},he={class:"tabs","aria-label":"演示切换"},ke=["onClick"],fe={class:"editor-stage"},ve={key:0,class:"render-stage"},ge={class:"render-theme-bar"},_e={class:"render-theme-bar__group"},be=["value"],ye={class:"render-theme-bar__group"},we=["value"],Te=["innerHTML"],Me={key:0},Ee=["href","onClick"],Ce={key:1,class:"momark-toc__empty"},Ae={class:"momark-toc__stats"},$e={class:"iframe-stage"},xe={class:"iframe-panel"},Ie={class:"iframe-side"},Se={class:"iframe-side__status"},Ve={key:1,class:"integrate-stage"},Pe={class:"snippet__head"},Le={class:"snippet__title"},He={class:"snippet__hint"},Ne={class:"snippet__tag"},Re={class:"snippet__code"},Ue={key:0,class:"toast"},qe=`// 宿主 → iframe
{ type: 'momark:init',     payload: { markdown, theme } }
{ type: 'momark:setValue', payload: { markdown } }
{ type: 'momark:setTheme', payload: { theme } }
{ type: 'momark:upload-result', requestId, payload: { url } }

// iframe → 宿主
{ type: 'momark:ready' }
{ type: 'momark:change', payload: { markdown } }
{ type: 'momark:save',   payload: { id, title, markdown } }
{ type: 'momark:upload-request', requestId, payload: { file } }`,De=Z({__name:"App",setup($){const x=[{id:"editor",label:"编辑器"},{id:"render",label:"前台渲染"},{id:"iframe",label:"iframe 接入"},{id:"integrate",label:"接入方式"}],k=[{id:"github",label:"GitHub",light:"github-light",dark:"github-dark"},{id:"min",label:"Min",light:"min-light",dark:"min-dark"},{id:"vitesse",label:"Vitesse",light:"vitesse-light",dark:"vitesse-dark"},{id:"one",label:"One",light:"one-light",dark:"one-dark-pro"},{id:"nord",label:"Nord",light:"nord",dark:"nord"},{id:"dracula",label:"Dracula",light:"dracula-soft",dark:"dracula"},{id:"catppuccin",label:"Catppuccin",light:"catppuccin-latte",dark:"catppuccin-mocha"},{id:"solarized",label:"Solarized",light:"solarized-light",dark:"solarized-dark"},{id:"everforest",label:"Everforest",light:"everforest-light",dark:"everforest-dark"},{id:"tokyo",label:"Tokyo Night",light:"snazzy-light",dark:"tokyo-night"}],o=[{id:"default",label:"默认",light:"default",dark:"dark"},{id:"forest",label:"森林",light:"forest",dark:"forest"},{id:"neutral",label:"中性",light:"neutral",dark:"neutral"},{id:"base",label:"基础",light:"base",dark:"base"},{id:"dark",label:"暗色",light:"neutral",dark:"dark"}],r=d("editor"),n=d("light"),T=d(k[0].id),M=d(o[0].id),c=d(F),p=d(null),E=d(""),f=d(null),V=d(null),v=d(null),h=d("等待 iframe 握手…"),P=d("");let I,g=null,L=!1;const z=[{id:"vue",tag:"后台编辑器",title:"Vue 3 组件",hint:"v-model 绑定 Markdown，保存事件交给你的后台接口。",code:`<script setup lang="ts">
import { ref } from 'vue'
import { MomarkEditor } from '@momark/editor'

const markdown = ref('# 开始书写')

function save(payload: { markdown: string }) {
  return fetch('/admin/api/posts', {
    method: 'PUT',
    body: JSON.stringify(payload)
  })
}
<\/script>

<template>
  <MomarkEditor v-model="markdown" theme="auto" @save="save" />
</template>`},{id:"element",tag:"脚本接入",title:"Web Component",hint:"PHP / Java 后台把 js、css 和 langs 目录一起部署，用 <momark-editor> 挂载。",code:`<link rel="stylesheet" href="/momark/momark-editor.css">
<script type="module" src="/momark/momark-editor.js"><\/script>

<momark-editor id="editor" theme="auto" style="height:680px"></momark-editor>

<script type="module">
const editor = document.getElementById('editor')
editor.setAttribute('value', markdown)

editor.uploadFile = async (file) => {
  const form = new FormData()
  form.append('file', file)
  const res = await fetch('/api/upload', { method: 'POST', body: form })
  return (await res.json()).url
}

editor.addEventListener('momark:save', (event) => {
  fetch('/api/posts/1/markdown', {
    method: 'PUT',
    body: event.detail.markdown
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
</article>`},{id:"iframe",tag:"iframe 嵌入",title:"跨框架隔离",hint:"编辑器放在独立页面里，postMessage 双向同步，适合 React / PHP 等后台。",code:`<iframe src="/momark/embed.html"></iframe>

<script>
const frame = document.querySelector('iframe')

window.addEventListener('message', (event) => {
  if (event.source !== frame.contentWindow) return
  if (event.data.type === 'momark:ready') {
    frame.contentWindow.postMessage({
      type: 'momark:init',
      payload: { markdown, theme: 'light' }
    }, '*')
  }
  if (event.data.type === 'momark:change') {
    saveDraft(event.data.payload.markdown)
  }
})
<\/script>`}];function O(){n.value=n.value==="dark"?"light":"dark"}function H(){document.documentElement.dataset.theme=n.value}function W(s){document.getElementById(s)?.scrollIntoView({behavior:"smooth",block:"start"})}async function _(){const s=await se(),t=k.find(u=>u.id===T.value)??k[0],a=o.find(u=>u.id===M.value)??o[0];p.value=await s.render(c.value,{codeTheme:{light:t.light,dark:t.dark},mermaidTheme:{light:a.light,dark:a.dark}}),await oe(),f.value&&le(f.value),g?.(),g=null,f.value&&(g=ie({article:f.value,toc:V.value}))}function b(s,t){v.value?.contentWindow?.postMessage({type:s,payload:t},"*")}function J(){L&&b("momark:init",{markdown:c.value,theme:n.value})}function G(){b("momark:setValue",{markdown:F}),h.value="已推送示例内容到 iframe"}function K(){b("momark:setTheme",{theme:n.value}),h.value=`已同步主题：${n.value}`}function N(s){if(!v.value||s.source!==v.value.contentWindow)return;const t=s.data;if(!(!t||typeof t.type!="string")){if(t.type==="momark:ready"){L=!0,h.value="iframe 已就绪，发送 init",b("momark:init",{markdown:c.value,theme:n.value});return}if(t.type==="momark:change"){P.value=String(t.payload?.markdown??""),h.value=`内容已同步 · ${P.value.length} 字符`;return}if(t.type==="momark:save"){h.value=`iframe 请求保存《${t.payload?.title??"未命名"}》`;return}if(t.type==="momark:upload-request"){const a=t.payload?.file;if(!a||!t.requestId)return;const u=new FileReader;u.onload=()=>{v.value?.contentWindow?.postMessage({type:"momark:upload-result",requestId:t.requestId,payload:{url:u.result}},"*")},u.readAsDataURL(a)}}}function X(s){E.value=`已保存《${s.title}》到本地演示`,clearTimeout(I),I=setTimeout(()=>{E.value=""},2200)}return C(n,s=>{H(),b("momark:setTheme",{theme:s}),r.value==="render"&&_()}),C(r,s=>{s==="render"&&_()}),C([T,M],()=>{r.value==="render"&&_()}),C(c,()=>{r.value==="render"&&_()}),ee(async()=>{H(),window.addEventListener("message",N),await _()}),te(()=>{window.removeEventListener("message",N),g?.(),g=null,clearTimeout(I)}),(s,t)=>(m(),i("div",ce,[e("header",pe,[t[3]||(t[3]=e("div",{class:"brand"},[e("span",{class:"brand__mark"},"Mo"),e("span",{class:"brand__name"},"Momark"),e("span",{class:"brand__badge"},"0.1")],-1)),e("nav",he,[(m(),i(y,null,w(x,a=>e("button",{key:a.id,type:"button",class:D(["tabs__item",{"is-active":r.value===a.id}]),onClick:u=>r.value=a.id},l(a.label),11,ke)),64))]),e("button",{type:"button",class:"theme-toggle",onClick:O},l(n.value==="dark"?"浅色":"深色"),1)]),e("main",null,[A(e("section",fe,[ae(ne(j),{modelValue:c.value,"onUpdate:modelValue":t[0]||(t[0]=a=>c.value=a),theme:n.value,onSave:X},null,8,["modelValue","theme"])],512),[[R,r.value==="editor"]]),r.value==="render"?(m(),i("section",ve,[e("div",ge,[e("div",_e,[t[4]||(t[4]=e("label",{class:"render-theme-bar__label",for:"momark-code-theme"},"代码配色",-1)),A(e("select",{id:"momark-code-theme","onUpdate:modelValue":t[1]||(t[1]=a=>T.value=a),class:"render-theme-bar__select"},[(m(),i(y,null,w(k,a=>e("option",{key:a.id,value:a.id},l(a.label),9,be)),64))],512),[[U,T.value]])]),e("div",ye,[t[5]||(t[5]=e("label",{class:"render-theme-bar__label",for:"momark-mermaid-theme"},"图表配色",-1)),A(e("select",{id:"momark-mermaid-theme","onUpdate:modelValue":t[2]||(t[2]=a=>M.value=a),class:"render-theme-bar__select"},[(m(),i(y,null,w(o,a=>e("option",{key:a.id,value:a.id},l(a.label),9,we)),64))],512),[[U,M.value]])]),t[6]||(t[6]=e("p",{class:"render-theme-bar__hint"},"页面亮暗用右上角切换，代码与图表主题随渲染选项实时生效。",-1))]),e("article",{ref_key:"renderArticle",ref:f,class:"momark-article"},[e("div",{class:"momark-prose",innerHTML:p.value?.html??""},null,8,Te)],512),e("aside",{ref_key:"renderToc",ref:V,class:"momark-toc"},[t[7]||(t[7]=e("p",{class:"momark-toc__title"},"本文目录",-1)),p.value?.toc.length?(m(),i("ol",Me,[(m(!0),i(y,null,w(p.value.toc,a=>(m(),i("li",{key:a.id,class:D(`lv-${a.level}`)},[e("a",{href:`#${a.id}`,onClick:re(u=>W(a.id),["prevent"])},l(a.text),9,Ee)],2))),128))])):(m(),i("p",Ce,"暂无标题")),e("div",Ae,[e("span",null,l(p.value?.stats.chars??0)+" 字",1),e("span",null,l(p.value?.stats.minutes??1)+" 分钟",1)])],512)])):S("",!0),A(e("section",$e,[e("div",xe,[t[8]||(t[8]=e("header",{class:"iframe-panel__head"},[e("div",null,[e("h2",{class:"iframe-panel__title"},"iframe 嵌入演示"),e("p",{class:"iframe-panel__hint"},[q(" 这个编辑器运行在独立的 "),e("code",null,"embed.html"),q(" 里，通过 postMessage 与当前页面通信。 ")])]),e("span",{class:"snippet__tag"},"postMessage")],-1)),e("iframe",{ref_key:"iframeEl",ref:v,class:"iframe-panel__frame",src:"/embed.html",title:"Momark iframe 编辑器",onLoad:J},null,544)]),e("aside",Ie,[e("p",Se,l(h.value),1),e("button",{class:"iframe-side__action",type:"button",onClick:G}," 推送示例内容 "),e("button",{class:"iframe-side__action",type:"button",onClick:K}," 同步当前主题 "),t[9]||(t[9]=e("p",{class:"iframe-side__label"},"协议",-1)),e("pre",{class:"iframe-side__code"},[e("code",null,l(qe))])])],512),[[R,r.value==="iframe"]]),r.value==="integrate"?(m(),i("section",Ve,[t[10]||(t[10]=e("p",{class:"stage-intro"}," 同一套内核，五种接入方式。下面几段代码都可以直接拷到你的博客项目里。 ",-1)),(m(),i(y,null,w(z,a=>e("article",{key:a.id,class:"snippet"},[e("header",Pe,[e("div",null,[e("h2",Le,l(a.title),1),e("p",He,l(a.hint),1)]),e("span",Ne,l(a.tag),1)]),e("pre",Re,[e("code",null,l(a.code),1)])])),64))])):S("",!0)]),E.value?(m(),i("div",Ue,l(E.value),1)):S("",!0)]))}}),Fe=de(De,[["__scopeId","data-v-6ac86866"]]);ue();B(Fe).mount("#app");
