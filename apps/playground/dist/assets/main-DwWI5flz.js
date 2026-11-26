import{a as le,c as G,h as ie,_ as K,d as de,w as C,o as me,b as ce,e as d,f as t,F as y,g as w,t as l,i as A,v as j,j as ue,u as pe,k as z,l as I,m as O,r as m,p as c,q as W,s as he,x as fe,n as ke,y as ve,z as ge,A as be}from"./MomarkEditor.vue_vue_type_script_setup_true_lang-DbwXhaLw.js";const _e="display:block;width:100%;height:100%;min-height:620px;";function ye(x="momark-editor"){if(typeof window>"u"||customElements.get(x))return;class S extends HTMLElement{constructor(){super(...arguments),this.app=null,this.state=le({value:"",theme:"auto",title:""})}static get observedAttributes(){return["value","theme","title"]}set uploadFile(s){this.state.upload=s}get uploadFile(){return this.state.upload}connectedCallback(){this.state.value=this.getAttribute("value")??"",this.state.theme=this.getAttribute("theme")||"auto",this.state.title=this.getAttribute("title")??"";const s=document.createElement("div");s.setAttribute("style",_e),this.appendChild(s);const r=this;this.app=G({render(){return ie(K,{modelValue:r.state.value,theme:r.state.theme,title:r.state.title,upload:r.state.upload,"onUpdate:modelValue":o=>{r.state.value=o,r.dispatchEvent(new CustomEvent("momark:change",{detail:{markdown:o},bubbles:!0,composed:!0}))},onSave:o=>{r.dispatchEvent(new CustomEvent("momark:save",{detail:o,bubbles:!0,composed:!0}))}})}}),this.app.mount(s)}attributeChangedCallback(s,r,o){s==="value"&&o!==null&&o!==this.state.value&&(this.state.value=o),s==="theme"&&(this.state.theme=o||"auto"),s==="title"&&(this.state.title=o??"")}disconnectedCallback(){this.app?.unmount(),this.app=null,this.innerHTML=""}}customElements.define(x,S)}const J=`---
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
`,we={class:"app"},Me={class:"topbar"},Te={class:"tabs","aria-label":"演示切换"},Ee=["onClick"],Ce={class:"editor-stage"},Ae={key:0,class:"render-stage"},xe={class:"render-theme-bar"},Se={class:"render-theme-bar__group"},$e=["value"],Pe={class:"render-theme-bar__group"},Ie=["value"],Ve=["innerHTML"],He={key:0},Le=["href","onClick"],qe={key:1,class:"momark-toc__empty"},Re={class:"momark-toc__stats"},Fe={class:"iframe-stage"},Ne={class:"iframe-panel"},Ue={class:"iframe-side"},De={class:"iframe-side__status"},Be={key:1,class:"integrate-stage"},je={class:"snippet__head"},ze={class:"snippet__title"},Oe={class:"snippet__hint"},We={class:"snippet__tag"},Je={class:"snippet__code"},Ge={key:0,class:"toast"},Ke=`// 宿主 → iframe
{ type: 'momark:init',     payload: { markdown, theme } }
{ type: 'momark:setValue', payload: { markdown } }
{ type: 'momark:setTheme', payload: { theme } }
{ type: 'momark:upload-result', requestId, payload: { url } }

// iframe → 宿主
{ type: 'momark:ready' }
{ type: 'momark:change', payload: { markdown } }
{ type: 'momark:save',   payload: { id, title, markdown } }
{ type: 'momark:upload-request', requestId, payload: { file } }`,Xe=de({__name:"App",setup(x){const S=[{id:"editor",label:"编辑器"},{id:"render",label:"前台渲染"},{id:"iframe",label:"iframe 接入"},{id:"integrate",label:"接入方式"}],k=[{id:"github",label:"GitHub",light:"github-light",dark:"github-dark"},{id:"min",label:"Min",light:"min-light",dark:"min-dark"},{id:"vitesse",label:"Vitesse",light:"vitesse-light",dark:"vitesse-dark"},{id:"one",label:"One",light:"one-light",dark:"one-dark-pro"},{id:"nord",label:"Nord",light:"nord",dark:"nord"},{id:"dracula",label:"Dracula",light:"dracula-soft",dark:"dracula"},{id:"catppuccin",label:"Catppuccin",light:"catppuccin-latte",dark:"catppuccin-mocha"},{id:"solarized",label:"Solarized",light:"solarized-light",dark:"solarized-dark"},{id:"everforest",label:"Everforest",light:"everforest-light",dark:"everforest-dark"},{id:"tokyo",label:"Tokyo Night",light:"snazzy-light",dark:"tokyo-night"}],s=[{id:"default",label:"默认",light:"default",dark:"dark"},{id:"forest",label:"森林",light:"forest",dark:"forest"},{id:"neutral",label:"中性",light:"neutral",dark:"neutral"},{id:"base",label:"基础",light:"base",dark:"base"},{id:"dark",label:"暗色",light:"neutral",dark:"dark"}],r=m("editor"),o=m("light"),M=m(k[0].id),T=m(s[0].id),u=m(J),p=m(null),E=m(""),h=m(null),V=m(null),v=m(null),f=m("等待 iframe 握手…"),H=m("");let $,g=null,L=!1;const X=[{id:"vue",tag:"后台编辑器",title:"Vue 3 组件",hint:"v-model 绑定 Markdown，保存事件交给你的后台接口。",code:`<script setup lang="ts">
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
<\/script>`}];function Y(){o.value=o.value==="dark"?"light":"dark"}function q(){document.documentElement.dataset.theme=o.value}function R(n){const e=n==="editor";document.body.style.overflow=e?"hidden":"auto",e&&(document.body.scrollTop=0)}function Q(n){const e=document.body,a=Math.max(0,e.scrollHeight-e.clientHeight),i=Math.min(a,Math.max(0,n)),U=e.scrollTop,P=i-U;if(Math.abs(P)<2)return;const oe=Math.min(600,200+Math.abs(P)*.12),re=performance.now(),D=se=>{const B=Math.min(1,(se-re)/oe);e.scrollTop=U+P*(1-Math.pow(1-B,3)),B<1?requestAnimationFrame(D):e.scrollTop=i};requestAnimationFrame(D)}function F(n){const e=h.value?.querySelector(`#${CSS.escape(n)}`);return e?(Q(document.body.scrollTop+e.getBoundingClientRect().top-72),history.replaceState(null,"",`#${n}`),!0):!1}function Z(n){const e=n.target?.closest('a[href^="#"]');if(!e)return;let a=e.hash.slice(1);try{a=decodeURIComponent(a)}catch{}a&&F(a)&&n.preventDefault()}async function b(){const n=await fe(),e=k.find(i=>i.id===M.value)??k[0],a=s.find(i=>i.id===T.value)??s[0];p.value=await n.render(u.value,{codeTheme:{light:e.light,dark:e.dark},mermaidTheme:{light:a.light,dark:a.dark}}),await ke(),h.value&&ve(h.value),g?.(),g=null,h.value&&(g=ge({article:h.value,toc:V.value}))}function _(n,e){v.value?.contentWindow?.postMessage({type:n,payload:e},"*")}function ee(){L&&_("momark:init",{markdown:u.value,theme:o.value})}function te(){_("momark:setValue",{markdown:J}),f.value="已推送示例内容到 iframe"}function ae(){_("momark:setTheme",{theme:o.value}),f.value=`已同步主题：${o.value}`}function N(n){if(!v.value||n.source!==v.value.contentWindow)return;const e=n.data;if(!(!e||typeof e.type!="string")){if(e.type==="momark:ready"){L=!0,f.value="iframe 已就绪，发送 init",_("momark:init",{markdown:u.value,theme:o.value});return}if(e.type==="momark:change"){H.value=String(e.payload?.markdown??""),f.value=`内容已同步 · ${H.value.length} 字符`;return}if(e.type==="momark:save"){f.value=`iframe 请求保存《${e.payload?.title??"未命名"}》`;return}if(e.type==="momark:upload-request"){const a=e.payload?.file;if(!a||!e.requestId)return;const i=new FileReader;i.onload=()=>{v.value?.contentWindow?.postMessage({type:"momark:upload-result",requestId:e.requestId,payload:{url:i.result}},"*")},i.readAsDataURL(a)}}}function ne(n){E.value=`已保存《${n.title}》到本地演示`,clearTimeout($),$=setTimeout(()=>{E.value=""},2200)}return C(o,n=>{q(),_("momark:setTheme",{theme:n}),r.value==="render"&&b()}),C(r,n=>{R(n),n==="render"&&b()}),C([M,T],()=>{r.value==="render"&&b()}),C(u,()=>{r.value==="render"&&b()}),me(async()=>{q(),R(r.value),window.addEventListener("message",N),await b()}),ce(()=>{window.removeEventListener("message",N),g?.(),g=null,clearTimeout($)}),(n,e)=>(c(),d("div",we,[t("header",Me,[e[3]||(e[3]=t("div",{class:"brand"},[t("span",{class:"brand__mark"},"Mo"),t("span",{class:"brand__name"},"Momark"),t("span",{class:"brand__badge"},"0.1")],-1)),t("nav",Te,[(c(),d(y,null,w(S,a=>t("button",{key:a.id,type:"button",class:W(["tabs__item",{"is-active":r.value===a.id}]),onClick:i=>r.value=a.id},l(a.label),11,Ee)),64))]),t("button",{type:"button",class:"theme-toggle",onClick:Y},l(o.value==="dark"?"浅色":"深色"),1)]),t("main",null,[A(t("section",Ce,[ue(pe(K),{modelValue:u.value,"onUpdate:modelValue":e[0]||(e[0]=a=>u.value=a),theme:o.value,onSave:ne},null,8,["modelValue","theme"])],512),[[j,r.value==="editor"]]),r.value==="render"?(c(),d("section",Ae,[t("div",xe,[t("div",Se,[e[4]||(e[4]=t("label",{class:"render-theme-bar__label",for:"momark-code-theme"},"代码配色",-1)),A(t("select",{id:"momark-code-theme","onUpdate:modelValue":e[1]||(e[1]=a=>M.value=a),class:"render-theme-bar__select"},[(c(),d(y,null,w(k,a=>t("option",{key:a.id,value:a.id},l(a.label),9,$e)),64))],512),[[z,M.value]])]),t("div",Pe,[e[5]||(e[5]=t("label",{class:"render-theme-bar__label",for:"momark-mermaid-theme"},"图表配色",-1)),A(t("select",{id:"momark-mermaid-theme","onUpdate:modelValue":e[2]||(e[2]=a=>T.value=a),class:"render-theme-bar__select"},[(c(),d(y,null,w(s,a=>t("option",{key:a.id,value:a.id},l(a.label),9,Ie)),64))],512),[[z,T.value]])]),e[6]||(e[6]=t("p",{class:"render-theme-bar__hint"},"页面亮暗用右上角切换，代码与图表主题随渲染选项实时生效。",-1))]),t("article",{ref_key:"renderArticle",ref:h,class:"momark-article",onClick:Z},[t("div",{class:"momark-prose",innerHTML:p.value?.html??""},null,8,Ve)],512),t("aside",{ref_key:"renderToc",ref:V,class:"momark-toc"},[e[7]||(e[7]=t("p",{class:"momark-toc__title"},"本文目录",-1)),p.value?.toc.length?(c(),d("ol",He,[(c(!0),d(y,null,w(p.value.toc,a=>(c(),d("li",{key:a.id,class:W(`lv-${a.level}`)},[t("a",{href:`#${a.id}`,onClick:he(i=>F(a.id),["prevent"])},l(a.text),9,Le)],2))),128))])):(c(),d("p",qe,"暂无标题")),t("div",Re,[t("span",null,l(p.value?.stats.chars??0)+" 字",1),t("span",null,l(p.value?.stats.minutes??1)+" 分钟",1)])],512)])):I("",!0),A(t("section",Fe,[t("div",Ne,[e[8]||(e[8]=t("header",{class:"iframe-panel__head"},[t("div",null,[t("h2",{class:"iframe-panel__title"},"iframe 嵌入演示"),t("p",{class:"iframe-panel__hint"},[O(" 这个编辑器运行在独立的 "),t("code",null,"embed.html"),O(" 里，通过 postMessage 与当前页面通信。 ")])]),t("span",{class:"snippet__tag"},"postMessage")],-1)),t("iframe",{ref_key:"iframeEl",ref:v,class:"iframe-panel__frame",src:"/embed.html",title:"Momark iframe 编辑器",onLoad:ee},null,544)]),t("aside",Ue,[t("p",De,l(f.value),1),t("button",{class:"iframe-side__action",type:"button",onClick:te}," 推送示例内容 "),t("button",{class:"iframe-side__action",type:"button",onClick:ae}," 同步当前主题 "),e[9]||(e[9]=t("p",{class:"iframe-side__label"},"协议",-1)),t("pre",{class:"iframe-side__code"},[t("code",null,l(Ke))])])],512),[[j,r.value==="iframe"]]),r.value==="integrate"?(c(),d("section",Be,[e[10]||(e[10]=t("p",{class:"stage-intro"}," 同一套内核，五种接入方式。下面几段代码都可以直接拷到你的博客项目里。 ",-1)),(c(),d(y,null,w(X,a=>t("article",{key:a.id,class:"snippet"},[t("header",je,[t("div",null,[t("h2",ze,l(a.title),1),t("p",Oe,l(a.hint),1)]),t("span",We,l(a.tag),1)]),t("pre",Je,[t("code",null,l(a.code),1)])])),64))])):I("",!0)]),E.value?(c(),d("div",Ge,l(E.value),1)):I("",!0)]))}}),Ye=be(Xe,[["__scopeId","data-v-c883ee44"]]);ye();G(Ye).mount("#app");
