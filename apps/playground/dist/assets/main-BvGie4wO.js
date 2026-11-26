import{a as se,c as J,h as le,_ as G,d as ie,w as C,o as de,b as me,e as d,f as e,F as y,g as w,t as l,i as A,v as B,j as ce,u as ue,k as j,l as V,m as z,r as m,p as c,q as O,s as pe,x as he,n as fe,y as ke,z as ve,A as ge}from"./MomarkEditor.vue_vue_type_script_setup_true_lang-Dvt4mUHy.js";const be="display:block;width:100%;height:100%;min-height:620px;";function _e(x="momark-editor"){if(typeof window>"u"||customElements.get(x))return;class S extends HTMLElement{constructor(){super(...arguments),this.app=null,this.state=se({value:"",theme:"auto",title:""})}static get observedAttributes(){return["value","theme","title"]}set uploadFile(s){this.state.upload=s}get uploadFile(){return this.state.upload}connectedCallback(){this.state.value=this.getAttribute("value")??"",this.state.theme=this.getAttribute("theme")||"auto",this.state.title=this.getAttribute("title")??"";const s=document.createElement("div");s.setAttribute("style",be),this.appendChild(s);const r=this;this.app=J({render(){return le(G,{modelValue:r.state.value,theme:r.state.theme,title:r.state.title,upload:r.state.upload,"onUpdate:modelValue":n=>{r.state.value=n,r.dispatchEvent(new CustomEvent("momark:change",{detail:{markdown:n},bubbles:!0,composed:!0}))},onSave:n=>{r.dispatchEvent(new CustomEvent("momark:save",{detail:n,bubbles:!0,composed:!0}))}})}}),this.app.mount(s)}attributeChangedCallback(s,r,n){s==="value"&&n!==null&&n!==this.state.value&&(this.state.value=n),s==="theme"&&(this.state.theme=n||"auto"),s==="title"&&(this.state.title=n??"")}disconnectedCallback(){this.app?.unmount(),this.app=null,this.innerHTML=""}}customElements.define(x,S)}const W=`---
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
`,ye={class:"app"},we={class:"topbar"},Me={class:"tabs","aria-label":"演示切换"},Te=["onClick"],Ee={class:"editor-stage"},Ce={key:0,class:"render-stage"},Ae={class:"render-theme-bar"},xe={class:"render-theme-bar__group"},Se=["value"],$e={class:"render-theme-bar__group"},Pe=["value"],Ve=["innerHTML"],He={key:0},Ie=["href","onClick"],Le={key:1,class:"momark-toc__empty"},qe={class:"momark-toc__stats"},Fe={class:"iframe-stage"},Ne={class:"iframe-panel"},Re={class:"iframe-side"},Ue={class:"iframe-side__status"},De={key:1,class:"integrate-stage"},Be={class:"snippet__head"},je={class:"snippet__title"},ze={class:"snippet__hint"},Oe={class:"snippet__tag"},We={class:"snippet__code"},Je={key:0,class:"toast"},Ge=`// 宿主 → iframe
{ type: 'momark:init',     payload: { markdown, theme } }
{ type: 'momark:setValue', payload: { markdown } }
{ type: 'momark:setTheme', payload: { theme } }
{ type: 'momark:upload-result', requestId, payload: { url } }

// iframe → 宿主
{ type: 'momark:ready' }
{ type: 'momark:change', payload: { markdown } }
{ type: 'momark:save',   payload: { id, title, markdown } }
{ type: 'momark:upload-request', requestId, payload: { file } }`,Ke=ie({__name:"App",setup(x){const S=[{id:"editor",label:"编辑器"},{id:"render",label:"前台渲染"},{id:"iframe",label:"iframe 接入"},{id:"integrate",label:"接入方式"}],k=[{id:"github",label:"GitHub",light:"github-light",dark:"github-dark"},{id:"min",label:"Min",light:"min-light",dark:"min-dark"},{id:"vitesse",label:"Vitesse",light:"vitesse-light",dark:"vitesse-dark"},{id:"one",label:"One",light:"one-light",dark:"one-dark-pro"},{id:"nord",label:"Nord",light:"nord",dark:"nord"},{id:"dracula",label:"Dracula",light:"dracula-soft",dark:"dracula"},{id:"catppuccin",label:"Catppuccin",light:"catppuccin-latte",dark:"catppuccin-mocha"},{id:"solarized",label:"Solarized",light:"solarized-light",dark:"solarized-dark"},{id:"everforest",label:"Everforest",light:"everforest-light",dark:"everforest-dark"},{id:"tokyo",label:"Tokyo Night",light:"snazzy-light",dark:"tokyo-night"}],s=[{id:"default",label:"默认",light:"default",dark:"dark"},{id:"forest",label:"森林",light:"forest",dark:"forest"},{id:"neutral",label:"中性",light:"neutral",dark:"neutral"},{id:"base",label:"基础",light:"base",dark:"base"},{id:"dark",label:"暗色",light:"neutral",dark:"dark"}],r=m("editor"),n=m("light"),M=m(k[0].id),T=m(s[0].id),u=m(W),p=m(null),E=m(""),h=m(null),H=m(null),v=m(null),f=m("等待 iframe 握手…"),I=m("");let $,g=null,L=!1;const K=[{id:"vue",tag:"后台编辑器",title:"Vue 3 组件",hint:"v-model 绑定 Markdown，保存事件交给你的后台接口。",code:`<script setup lang="ts">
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
<\/script>`}];function X(){n.value=n.value==="dark"?"light":"dark"}function q(){document.documentElement.dataset.theme=n.value}function F(o){const t=o==="editor";document.body.style.overflow=t?"hidden":"auto",t&&(document.body.scrollTop=0)}function Y(o){const t=document.body,a=Math.max(0,t.scrollHeight-t.clientHeight),i=Math.min(a,Math.max(0,o)),R=t.scrollTop,P=i-R;if(Math.abs(P)<2)return;const ne=Math.min(600,200+Math.abs(P)*.12),oe=performance.now(),U=re=>{const D=Math.min(1,(re-oe)/ne);t.scrollTop=R+P*(1-Math.pow(1-D,3)),D<1?requestAnimationFrame(U):t.scrollTop=i};requestAnimationFrame(U)}function Q(o){const t=h.value?.querySelector(`#${CSS.escape(o)}`);t&&(Y(document.body.scrollTop+t.getBoundingClientRect().top-72),history.replaceState(null,"",`#${o}`))}async function b(){const o=await he(),t=k.find(i=>i.id===M.value)??k[0],a=s.find(i=>i.id===T.value)??s[0];p.value=await o.render(u.value,{codeTheme:{light:t.light,dark:t.dark},mermaidTheme:{light:a.light,dark:a.dark}}),await fe(),h.value&&ke(h.value),g?.(),g=null,h.value&&(g=ve({article:h.value,toc:H.value}))}function _(o,t){v.value?.contentWindow?.postMessage({type:o,payload:t},"*")}function Z(){L&&_("momark:init",{markdown:u.value,theme:n.value})}function ee(){_("momark:setValue",{markdown:W}),f.value="已推送示例内容到 iframe"}function te(){_("momark:setTheme",{theme:n.value}),f.value=`已同步主题：${n.value}`}function N(o){if(!v.value||o.source!==v.value.contentWindow)return;const t=o.data;if(!(!t||typeof t.type!="string")){if(t.type==="momark:ready"){L=!0,f.value="iframe 已就绪，发送 init",_("momark:init",{markdown:u.value,theme:n.value});return}if(t.type==="momark:change"){I.value=String(t.payload?.markdown??""),f.value=`内容已同步 · ${I.value.length} 字符`;return}if(t.type==="momark:save"){f.value=`iframe 请求保存《${t.payload?.title??"未命名"}》`;return}if(t.type==="momark:upload-request"){const a=t.payload?.file;if(!a||!t.requestId)return;const i=new FileReader;i.onload=()=>{v.value?.contentWindow?.postMessage({type:"momark:upload-result",requestId:t.requestId,payload:{url:i.result}},"*")},i.readAsDataURL(a)}}}function ae(o){E.value=`已保存《${o.title}》到本地演示`,clearTimeout($),$=setTimeout(()=>{E.value=""},2200)}return C(n,o=>{q(),_("momark:setTheme",{theme:o}),r.value==="render"&&b()}),C(r,o=>{F(o),o==="render"&&b()}),C([M,T],()=>{r.value==="render"&&b()}),C(u,()=>{r.value==="render"&&b()}),de(async()=>{q(),F(r.value),window.addEventListener("message",N),await b()}),me(()=>{window.removeEventListener("message",N),g?.(),g=null,clearTimeout($)}),(o,t)=>(c(),d("div",ye,[e("header",we,[t[3]||(t[3]=e("div",{class:"brand"},[e("span",{class:"brand__mark"},"Mo"),e("span",{class:"brand__name"},"Momark"),e("span",{class:"brand__badge"},"0.1")],-1)),e("nav",Me,[(c(),d(y,null,w(S,a=>e("button",{key:a.id,type:"button",class:O(["tabs__item",{"is-active":r.value===a.id}]),onClick:i=>r.value=a.id},l(a.label),11,Te)),64))]),e("button",{type:"button",class:"theme-toggle",onClick:X},l(n.value==="dark"?"浅色":"深色"),1)]),e("main",null,[A(e("section",Ee,[ce(ue(G),{modelValue:u.value,"onUpdate:modelValue":t[0]||(t[0]=a=>u.value=a),theme:n.value,onSave:ae},null,8,["modelValue","theme"])],512),[[B,r.value==="editor"]]),r.value==="render"?(c(),d("section",Ce,[e("div",Ae,[e("div",xe,[t[4]||(t[4]=e("label",{class:"render-theme-bar__label",for:"momark-code-theme"},"代码配色",-1)),A(e("select",{id:"momark-code-theme","onUpdate:modelValue":t[1]||(t[1]=a=>M.value=a),class:"render-theme-bar__select"},[(c(),d(y,null,w(k,a=>e("option",{key:a.id,value:a.id},l(a.label),9,Se)),64))],512),[[j,M.value]])]),e("div",$e,[t[5]||(t[5]=e("label",{class:"render-theme-bar__label",for:"momark-mermaid-theme"},"图表配色",-1)),A(e("select",{id:"momark-mermaid-theme","onUpdate:modelValue":t[2]||(t[2]=a=>T.value=a),class:"render-theme-bar__select"},[(c(),d(y,null,w(s,a=>e("option",{key:a.id,value:a.id},l(a.label),9,Pe)),64))],512),[[j,T.value]])]),t[6]||(t[6]=e("p",{class:"render-theme-bar__hint"},"页面亮暗用右上角切换，代码与图表主题随渲染选项实时生效。",-1))]),e("article",{ref_key:"renderArticle",ref:h,class:"momark-article"},[e("div",{class:"momark-prose",innerHTML:p.value?.html??""},null,8,Ve)],512),e("aside",{ref_key:"renderToc",ref:H,class:"momark-toc"},[t[7]||(t[7]=e("p",{class:"momark-toc__title"},"本文目录",-1)),p.value?.toc.length?(c(),d("ol",He,[(c(!0),d(y,null,w(p.value.toc,a=>(c(),d("li",{key:a.id,class:O(`lv-${a.level}`)},[e("a",{href:`#${a.id}`,onClick:pe(i=>Q(a.id),["prevent"])},l(a.text),9,Ie)],2))),128))])):(c(),d("p",Le,"暂无标题")),e("div",qe,[e("span",null,l(p.value?.stats.chars??0)+" 字",1),e("span",null,l(p.value?.stats.minutes??1)+" 分钟",1)])],512)])):V("",!0),A(e("section",Fe,[e("div",Ne,[t[8]||(t[8]=e("header",{class:"iframe-panel__head"},[e("div",null,[e("h2",{class:"iframe-panel__title"},"iframe 嵌入演示"),e("p",{class:"iframe-panel__hint"},[z(" 这个编辑器运行在独立的 "),e("code",null,"embed.html"),z(" 里，通过 postMessage 与当前页面通信。 ")])]),e("span",{class:"snippet__tag"},"postMessage")],-1)),e("iframe",{ref_key:"iframeEl",ref:v,class:"iframe-panel__frame",src:"/embed.html",title:"Momark iframe 编辑器",onLoad:Z},null,544)]),e("aside",Re,[e("p",Ue,l(f.value),1),e("button",{class:"iframe-side__action",type:"button",onClick:ee}," 推送示例内容 "),e("button",{class:"iframe-side__action",type:"button",onClick:te}," 同步当前主题 "),t[9]||(t[9]=e("p",{class:"iframe-side__label"},"协议",-1)),e("pre",{class:"iframe-side__code"},[e("code",null,l(Ge))])])],512),[[B,r.value==="iframe"]]),r.value==="integrate"?(c(),d("section",De,[t[10]||(t[10]=e("p",{class:"stage-intro"}," 同一套内核，五种接入方式。下面几段代码都可以直接拷到你的博客项目里。 ",-1)),(c(),d(y,null,w(K,a=>e("article",{key:a.id,class:"snippet"},[e("header",Be,[e("div",null,[e("h2",je,l(a.title),1),e("p",ze,l(a.hint),1)]),e("span",Oe,l(a.tag),1)]),e("pre",We,[e("code",null,l(a.code),1)])])),64))])):V("",!0)]),E.value?(c(),d("div",Je,l(E.value),1)):V("",!0)]))}}),Xe=ge(Ke,[["__scopeId","data-v-b6f71abf"]]);_e();J(Xe).mount("#app");
