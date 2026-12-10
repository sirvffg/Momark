<template>
  <section
    class="momark-window"
    :data-editor-theme="editorTheme === 'default' ? undefined : editorTheme"
    :class="[
      `mode-${state.mode}`,
      {
        'is-active': active,
        'is-minimized': state.minimized,
        'is-maximized': state.maximized,
        'has-linebar': lineBar !== null
      }
    ]"
    :style="frameStyle"
    ref="windowEl"
    @pointerdown="emit('focus')"
    @paste.capture="onPaste"
    @dragover.prevent
    @drop.prevent="onDrop"
  >
    <Teleport to="body">
      <Transition name="momark-flytip">
        <div
          v-if="flyTip"
          class="momark-flytip"
          :class="`momark-flytip--${flyTip.placement}`"
          :style="{ top: `${flyTip.top}px`, left: `${flyTip.left}px` }"
        >
          {{ flyTip.text }}
        </div>
      </Transition>
    </Teleport>

    <!-- 参考 Cherry 的 FloatMenu：挂在 .cm-scroller 里，随内容滚动，"长"在空行内 -->
    <Teleport v-if="scrollHost" :to="scrollHost">
      <Transition name="momark-linebar">
        <div
          v-if="lineBar"
          ref="lineBarEl"
          class="momark-linebar"
          :style="{
            top: `${lineBar.top}px`,
            left: `${lineBar.left}px`,
            height: `${lineBar.height}px`
          }"
          role="toolbar"
          aria-label="空行快捷格式"
          @mousedown.prevent
        >
          <button
            v-for="level in lineBarHeadings"
            :key="level"
            class="momark-linebar__btn momark-linebar__btn--heading"
            type="button"
            :aria-label="`H${level} 标题`"
            :data-tip="`H${level} 标题`"
            :title="`H${level} 标题`"
            @click="formatEmptyLine(`h${level}`)"
          >H{{ level }}</button>
          <span
            v-if="lineBarMenu.length > 0"
            class="momark-linebar__divider"
            aria-hidden="true"
          ></span>
          <button
            v-for="item in lineBarMenu"
            :key="item.id"
            class="momark-linebar__btn"
            type="button"
            :aria-label="item.label"
            :data-tip="item.label"
            :title="item.label"
            @click="formatEmptyLine(item.id)"
          >
            <component :is="item.icon" :size="14" :stroke-width="2" />
          </button>
        </div>
      </Transition>
    </Teleport>

    <header class="momark-window__bar" @pointerdown="startDrag">
      <div class="momark-traffic">
        <button class="is-red" type="button" aria-label="关闭窗口" data-tip="关闭窗口" @click.stop="emit('close')"></button>
        <button
          class="is-yellow"
          type="button"
          :aria-label="state.minimized ? '恢复窗口' : '最小化'" :data-tip="state.minimized ? '恢复窗口' : '最小化'"
          @click.stop="emit('patch', { minimized: !state.minimized })"
        ></button>
        <button
          class="is-green"
          type="button"
          :aria-label="state.maximized ? '还原窗口' : '最大化'" :data-tip="state.maximized ? '还原窗口' : '最大化'"
          @click.stop="emit('patch', { maximized: !state.maximized })"
        ></button>
      </div>
      <span class="momark-window__brand">Momark</span>
      <div class="momark-window__title">{{ doc.title }}</div>
      <div class="momark-segmented">
        <button
          type="button"
          :class="{ 'is-active': state.mode === 'edit' }"
          @click.stop="emit('patch', { mode: 'edit' })"
        >
          编辑
        </button>
        <button
          type="button"
          :class="{ 'is-active': state.mode === 'split' }"
          @click.stop="emit('patch', { mode: 'split' })"
        >
          分屏
        </button>
        <button
          type="button"
          :class="{ 'is-active': state.mode === 'wysiwyg' }"
          @click.stop="emit('patch', { mode: 'wysiwyg' })"
        >
          所见
        </button>
        <button
          type="button"
          :class="{ 'is-active': state.mode === 'preview' }"
          @click.stop="emit('patch', { mode: 'preview' })"
        >
          预览
        </button>
      </div>
      <button
        class="momark-window__detach"
        type="button"
        :class="{ 'is-active': state.detachedPreview }"
        aria-label="分离预览窗口" data-tip="分离预览窗口"
        @click.stop="emit('patch', { detachedPreview: !state.detachedPreview })"
      >
        ⧉
      </button>
    </header>

    <div
      v-if="state.mode !== 'preview'"
      ref="toolbarEl"
      class="momark-toolbar"
      :class="{ 'is-scrolled': toolbarScrolled }"
      @mousedown.prevent
    >
      <div ref="toolbarRowEl" class="momark-toolbar__row" @scroll="onToolbarScroll">
        <ToolbarExternalGroup
          v-for="group in toolbarLayout.before.pin"
          :key="group.id"
          :group="group"
          v-bind="externalProps"
        />
        <div class="momark-toolbar__group momark-toolbar__group--pin" data-momark-group="pin">
          <button
            class="momark-tool momark-tool--outline"
            :class="{ 'is-active': outlineOpen }"
            type="button"
            data-momark-tool="outline"
            aria-label="文档大纲" data-tip="文档大纲"
            @click="toggleOutline"
          >
            <ListTree :size="16" :stroke-width="2" />
          </button>
          <button class="momark-tool" :class="{ 'is-disabled': props.readonly }" type="button" data-momark-tool="undo" aria-label="撤销" data-tip="撤销 (Ctrl+Z)" :disabled="props.readonly" @click="runHistory('undo')">
            <Undo2 :size="16" :stroke-width="2" />
          </button>
          <button class="momark-tool" :class="{ 'is-disabled': props.readonly }" type="button" data-momark-tool="redo" aria-label="重做" data-tip="重做 (Ctrl+Shift+Z)" :disabled="props.readonly" @click="runHistory('redo')">
            <Redo2 :size="16" :stroke-width="2" />
          </button>
        </div>
        <ToolbarExternalGroup
          v-for="group in toolbarLayout.after.pin"
          :key="group.id"
          :group="group"
          v-bind="externalProps"
        />

        <ToolbarExternalGroup
          v-for="group in toolbarLayout.before.heading"
          :key="group.id"
          :group="group"
          v-bind="externalProps"
        />
        <div class="momark-toolbar__group" data-momark-group="heading">
          <button
            class="momark-tool"
            :class="{
              'is-active': dropdown === 'heading' || headingLevel > 0,
              'is-open': dropdown === 'heading',
              'is-disabled': props.readonly
            }"
            type="button"
            data-momark-tool="heading"
            aria-label="标题级别" data-tip="标题级别"
            :disabled="props.readonly"
            @click="toggleDropdown('heading', $event)"
          >
            <Heading :size="16" :stroke-width="2" />
            <ChevronDown class="momark-tool__caret" :size="15" />
          </button>
          <ToolbarExternalBlock
            v-if="toolbarLayout.afterTool.heading?.length"
            v-bind="externalProps"
            :entries="toolbarLayout.afterTool.heading"
          />
        </div>
        <ToolbarExternalGroup
          v-for="group in toolbarLayout.after.heading"
          :key="group.id"
          :group="group"
          v-bind="externalProps"
        />

        <ToolbarExternalGroup
          v-for="group in toolbarLayout.before.inline"
          :key="group.id"
          :group="group"
          v-bind="externalProps"
        />
        <div class="momark-toolbar__group" data-momark-group="inline">
          <template v-for="tool in INLINE_TOOLS" :key="tool.id">
            <button
              class="momark-tool"
              :class="[`momark-tool--${tool.id}`, { 'is-active': toolActive(tool.id), 'is-disabled': props.readonly }]"
              type="button"
              :data-momark-tool="tool.id"
              :aria-label="tool.label" :data-tip="tool.title"
              :disabled="props.readonly"
              @click="applyTool(tool.id)"
            >
              <component :is="tool.icon" :size="16" :stroke-width="2" />
            </button>
            <ToolbarExternalBlock
              v-if="toolbarLayout.afterTool[tool.id]?.length"
              v-bind="externalProps"
              :entries="toolbarLayout.afterTool[tool.id]"
            />
          </template>
          <button
            class="momark-tool momark-tool--textcolor"
            :class="{
              'is-active': dropdown === 'color' && colorTab === 'text',
              'is-open': dropdown === 'color',
              'is-disabled': props.readonly
            }"
            type="button"
            data-momark-tool="textcolor"
            aria-label="文字颜色" data-tip="文字颜色"
            :disabled="props.readonly"
            @click="openColorPicker('text', $event)"
          >
            <Baseline :size="16" :stroke-width="2" />
            <ChevronDown class="momark-tool__caret" :size="15" />
          </button>
          <ToolbarExternalBlock
            v-if="toolbarLayout.afterTool.textcolor?.length"
            v-bind="externalProps"
            :entries="toolbarLayout.afterTool.textcolor"
          />
          <button
            class="momark-tool"
            :class="{ 'is-active': dropdown === 'insert', 'is-open': dropdown === 'insert', 'is-disabled': props.readonly }"
            type="button"
            data-momark-tool="insert"
            aria-label="插入" data-tip="插入"
            :disabled="props.readonly"
            @click="toggleDropdown('insert', $event)"
          >
            <Plus :size="16" :stroke-width="2" />
            <ChevronDown class="momark-tool__caret" :size="15" />
          </button>
          <ToolbarExternalBlock
            v-if="toolbarLayout.afterTool.insert?.length"
            v-bind="externalProps"
            :entries="toolbarLayout.afterTool.insert"
          />
        </div>
        <ToolbarExternalGroup
          v-for="group in toolbarLayout.after.inline"
          :key="group.id"
          :group="group"
          v-bind="externalProps"
        />

        <ToolbarExternalGroup
          v-for="group in toolbarLayout.before.format"
          :key="group.id"
          :group="group"
          v-bind="externalProps"
        />
        <div class="momark-toolbar__group" data-momark-group="format">
          <button
            class="momark-tool"
            :class="{ 'is-active': dropdown === 'fontsize', 'is-open': dropdown === 'fontsize', 'is-disabled': props.readonly }"
            type="button"
            data-momark-tool="fontsize"
            aria-label="字号" data-tip="字号"
            :disabled="props.readonly"
            @click="toggleDropdown('fontsize', $event)"
          >
            <Type :size="16" :stroke-width="2" />
            <ChevronDown class="momark-tool__caret" :size="15" />
          </button>
          <ToolbarExternalBlock
            v-if="toolbarLayout.afterTool.fontsize?.length"
            v-bind="externalProps"
            :entries="toolbarLayout.afterTool.fontsize"
          />
          <button
            class="momark-tool"
            :class="{ 'is-active': dropdown === 'align', 'is-open': dropdown === 'align', 'is-disabled': props.readonly }"
            type="button"
            data-momark-tool="align"
            aria-label="对齐" data-tip="对齐"
            :disabled="props.readonly"
            @click="toggleDropdown('align', $event)"
          >
            <AlignCenter :size="16" :stroke-width="2" />
            <ChevronDown class="momark-tool__caret" :size="15" />
          </button>
          <ToolbarExternalBlock
            v-if="toolbarLayout.afterTool.align?.length"
            v-bind="externalProps"
            :entries="toolbarLayout.afterTool.align"
          />
        </div>
        <ToolbarExternalGroup
          v-for="group in toolbarLayout.after.format"
          :key="group.id"
          :group="group"
          v-bind="externalProps"
        />

        <ToolbarExternalGroup
          v-for="group in toolbarLayout.before.list"
          :key="group.id"
          :group="group"
          v-bind="externalProps"
        />
        <div class="momark-toolbar__group" data-momark-group="list">
          <button class="momark-tool" :class="{ 'is-disabled': props.readonly }" type="button" data-momark-tool="ul" aria-label="无序列表" data-tip="无序列表" :disabled="props.readonly" @click="runInsert('ul')">
            <List :size="16" :stroke-width="2" />
          </button>
          <ToolbarExternalBlock v-if="toolbarLayout.afterTool.ul?.length" v-bind="externalProps" :entries="toolbarLayout.afterTool.ul" />
          <button class="momark-tool" :class="{ 'is-disabled': props.readonly }" type="button" data-momark-tool="ol" aria-label="有序列表" data-tip="有序列表" :disabled="props.readonly" @click="runInsert('ol')">
            <ListOrdered :size="16" :stroke-width="2" />
          </button>
          <ToolbarExternalBlock v-if="toolbarLayout.afterTool.ol?.length" v-bind="externalProps" :entries="toolbarLayout.afterTool.ol" />
          <button class="momark-tool" :class="{ 'is-disabled': props.readonly }" type="button" data-momark-tool="task" aria-label="任务列表" data-tip="任务列表" :disabled="props.readonly" @click="runInsert('task')">
            <SquareCheckBig :size="16" :stroke-width="2" />
          </button>
          <ToolbarExternalBlock v-if="toolbarLayout.afterTool.task?.length" v-bind="externalProps" :entries="toolbarLayout.afterTool.task" />
          <button
            class="momark-tool"
            :class="{ 'is-active': dropdown === 'timeline', 'is-open': dropdown === 'timeline', 'is-disabled': props.readonly }"
            type="button"
            data-momark-tool="timeline"
            aria-label="时间线" data-tip="时间线"
            :disabled="props.readonly"
            @click="toggleDropdown('timeline', $event)"
          >
            <GitCommitVertical :size="16" :stroke-width="2" />
            <ChevronDown class="momark-tool__caret" :size="15" />
          </button>
          <ToolbarExternalBlock v-if="toolbarLayout.afterTool.timeline?.length" v-bind="externalProps" :entries="toolbarLayout.afterTool.timeline" />
          <button
            class="momark-tool"
            :class="{ 'is-active': dropdown === 'table', 'is-open': dropdown === 'table', 'is-disabled': props.readonly }"
            type="button"
            data-momark-tool="table"
            aria-label="表格" data-tip="表格"
            :disabled="props.readonly"
            @click="toggleDropdown('table', $event)"
          >
            <Table :size="16" :stroke-width="2" />
            <ChevronDown class="momark-tool__caret" :size="15" />
          </button>
          <ToolbarExternalBlock v-if="toolbarLayout.afterTool.table?.length" v-bind="externalProps" :entries="toolbarLayout.afterTool.table" />
          <button
            class="momark-tool"
            :class="{ 'is-active': dropdown === 'callout', 'is-open': dropdown === 'callout', 'is-disabled': props.readonly }"
            type="button"
            data-momark-tool="callout"
            aria-label="提示块" data-tip="提示块"
            :disabled="props.readonly"
            @click="toggleDropdown('callout', $event)"
          >
            <Info :size="16" :stroke-width="2" />
            <ChevronDown class="momark-tool__caret" :size="15" />
          </button>
          <ToolbarExternalBlock v-if="toolbarLayout.afterTool.callout?.length" v-bind="externalProps" :entries="toolbarLayout.afterTool.callout" />
          <button class="momark-tool" :class="{ 'is-disabled': props.readonly }" type="button" data-momark-tool="accordion" aria-label="手风琴" data-tip="手风琴" :disabled="props.readonly" @click="insertAccordion">
            <ListCollapse :size="16" :stroke-width="2" />
          </button>
          <ToolbarExternalBlock v-if="toolbarLayout.afterTool.accordion?.length" v-bind="externalProps" :entries="toolbarLayout.afterTool.accordion" />
        </div>
        <ToolbarExternalGroup
          v-for="group in toolbarLayout.after.list"
          :key="group.id"
          :group="group"
          v-bind="externalProps"
        />

        <ToolbarExternalGroup
          v-for="group in toolbarLayout.before.diagram"
          :key="group.id"
          :group="group"
          v-bind="externalProps"
        />
        <div class="momark-toolbar__group" data-momark-group="diagram">
          <button
            class="momark-tool"
            :class="{ 'is-active': dropdown === 'formula', 'is-open': dropdown === 'formula', 'is-disabled': props.readonly }"
            type="button"
            data-momark-tool="formula"
            aria-label="公式" data-tip="公式"
            :disabled="props.readonly"
            @click="toggleDropdown('formula', $event)"
          >
            <Sigma :size="16" :stroke-width="2" />
            <ChevronDown class="momark-tool__caret" :size="15" />
          </button>
          <ToolbarExternalBlock v-if="toolbarLayout.afterTool.formula?.length" v-bind="externalProps" :entries="toolbarLayout.afterTool.formula" />
          <button
            class="momark-tool"
            :class="{ 'is-active': dropdown === 'chart', 'is-open': dropdown === 'chart', 'is-disabled': props.readonly }"
            type="button"
            data-momark-tool="chart"
            aria-label="图表" data-tip="图表"
            :disabled="props.readonly"
            @click="toggleDropdown('chart', $event)"
          >
            <ChartColumn :size="16" :stroke-width="2" />
            <ChevronDown class="momark-tool__caret" :size="15" />
          </button>
          <ToolbarExternalBlock v-if="toolbarLayout.afterTool.chart?.length" v-bind="externalProps" :entries="toolbarLayout.afterTool.chart" />
          <button
            class="momark-tool"
            :class="{ 'is-active': dropdown === 'graph', 'is-open': dropdown === 'graph', 'is-disabled': props.readonly }"
            type="button"
            data-momark-tool="graph"
            aria-label="图（Mermaid）" data-tip="图（Mermaid）"
            :disabled="props.readonly"
            @click="toggleDropdown('graph', $event)"
          >
            <Network :size="16" :stroke-width="2" />
            <ChevronDown class="momark-tool__caret" :size="15" />
          </button>
          <ToolbarExternalBlock v-if="toolbarLayout.afterTool.graph?.length" v-bind="externalProps" :entries="toolbarLayout.afterTool.graph" />
          <button
            class="momark-tool"
            :class="{ 'is-active': dropdown === 'layout', 'is-open': dropdown === 'layout', 'is-disabled': props.readonly }"
            type="button"
            data-momark-tool="layout"
            aria-label="多列" data-tip="多列"
            :disabled="props.readonly"
            @click="toggleDropdown('layout', $event)"
          >
            <Columns3 :size="16" :stroke-width="2" />
            <ChevronDown class="momark-tool__caret" :size="15" />
          </button>
          <ToolbarExternalBlock v-if="toolbarLayout.afterTool.layout?.length" v-bind="externalProps" :entries="toolbarLayout.afterTool.layout" />
        </div>
        <ToolbarExternalGroup
          v-for="group in toolbarLayout.after.diagram"
          :key="group.id"
          :group="group"
          v-bind="externalProps"
        />

        <ToolbarExternalGroup
          v-for="group in toolbarLayout.before.media"
          :key="group.id"
          :group="group"
          v-bind="externalProps"
        />
        <div class="momark-toolbar__group" data-momark-group="media">
          <button
            class="momark-tool"
            :class="{ 'is-active': dropdown === 'files', 'is-open': dropdown === 'files', 'is-disabled': props.readonly }"
            type="button"
            data-momark-tool="files"
            aria-label="插入文件" data-tip="插入文件"
            :disabled="props.readonly"
            @click="toggleDropdown('files', $event)"
          >
            <Paperclip :size="16" :stroke-width="2" />
            <ChevronDown class="momark-tool__caret" :size="15" />
          </button>
          <ToolbarExternalBlock v-if="toolbarLayout.afterTool.files?.length" v-bind="externalProps" :entries="toolbarLayout.afterTool.files" />
          <button
            class="momark-tool"
            :class="{ 'is-active': dropdown === 'code', 'is-open': dropdown === 'code', 'is-disabled': props.readonly }"
            type="button"
            data-momark-tool="code"
            aria-label="插入代码块" data-tip="插入代码块"
            :disabled="props.readonly"
            @click="toggleDropdown('code', $event)"
          >
            <SquareCode :size="16" :stroke-width="2" />
            <ChevronDown class="momark-tool__caret" :size="15" />
          </button>
          <ToolbarExternalBlock v-if="toolbarLayout.afterTool.code?.length" v-bind="externalProps" :entries="toolbarLayout.afterTool.code" />
          <button class="momark-tool" :class="{ 'is-disabled': props.readonly }" type="button" data-momark-tool="drawio" aria-label="插入 draw.io 图表" data-tip="插入 draw.io 图表" :disabled="props.readonly" @click="insertDrawio">
            <svg class="momark-tool__brand" viewBox="0 0 225 225" width="16" height="16" aria-hidden="true">
              <path fill="#F08705" d="M225,215.4c0,5.3-4.3,9.6-9.5,9.6H9.6C4.3,225,0,220.7,0,215.5V9.6C0,4.3,4.3,0,9.5,0h205.9c5.3,0,9.6,4.3,9.6,9.5V215.4z" />
              <path fill="#DF6C0C" d="M225,215.4c0,5.3-4.3,9.6-9.5,9.6H77.1l-44.8-45.5L60.2,134l82.7-102.7l82.1,84.5V215.4z" />
              <path fill="#FFFFFF" d="M184.6,125.8h-23.7l-25-42.7c5.7-1.2,9.8-6.2,9.7-12V39c0-6.8-5.4-12.3-12.2-12.3h-0.1H91.6c-6.8,0-12.3,5.4-12.3,12.2V39v32.1c0,5.8,4,10.8,9.7,12l-25,42.7H40.4c-6.8,0-12.3,5.4-12.3,12.2v0.1v32.1c0,6.8,5.4,12.3,12.2,12.3h0.1h41.7c6.8,0,12.3-5.4,12.3-12.2v-0.1v-32.1c0-6.8-5.4-12.3-12.2-12.3h-0.1h-4l24.8-42.4h19.3l24.9,42.4H143c-6.8,0-12.3,5.4-12.3,12.2v0.1v32.1c0,6.8,5.4,12.3,12.2,12.3h0.1h41.7c6.8,0,12.3-5.4,12.3-12.2v-0.1v-32.1c0-6.8-5.4-12.3-12.2-12.3C184.7,125.8,184.7,125.8,184.6,125.8z" />
            </svg>
          </button>
          <ToolbarExternalBlock v-if="toolbarLayout.afterTool.drawio?.length" v-bind="externalProps" :entries="toolbarLayout.afterTool.drawio" />
          <button
            class="momark-tool"
            :class="{ 'is-active': dropdown === 'emoji', 'is-open': dropdown === 'emoji', 'is-disabled': props.readonly }"
            type="button"
            data-momark-tool="emoji"
            aria-label="插入表情" data-tip="插入表情"
            :disabled="props.readonly"
            @click="toggleDropdown('emoji', $event)"
          >
            <Smile :size="16" :stroke-width="2" />
            <ChevronDown class="momark-tool__caret" :size="15" />
          </button>
          <ToolbarExternalBlock v-if="toolbarLayout.afterTool.emoji?.length" v-bind="externalProps" :entries="toolbarLayout.afterTool.emoji" />
        </div>
        <ToolbarExternalGroup
          v-for="group in toolbarLayout.after.media"
          :key="group.id"
          :group="group"
          v-bind="externalProps"
        />

        <ToolbarExternalGroup
          v-for="group in toolbarLayout.before.block"
          :key="group.id"
          :group="group"
          v-bind="externalProps"
        />
        <div class="momark-toolbar__group" data-momark-group="block">
          <template v-for="tool in BLOCK_TOOLS" :key="tool.id">
            <button
              class="momark-tool"
              :class="{ 'is-active': toolActive(tool.id), 'is-disabled': props.readonly }"
              type="button"
              :data-momark-tool="tool.id"
              :aria-label="tool.label" :data-tip="tool.title"
              :disabled="props.readonly"
              @click="applyTool(tool.id)"
            >
              <component :is="tool.icon" :size="16" :stroke-width="2" />
            </button>
            <ToolbarExternalBlock
              v-if="toolbarLayout.afterTool[tool.id]?.length"
              v-bind="externalProps"
              :entries="toolbarLayout.afterTool[tool.id]"
            />
          </template>
        </div>
        <ToolbarExternalGroup
          v-for="group in toolbarLayout.after.block"
          :key="group.id"
          :group="group"
          v-bind="externalProps"
        />

        <ToolbarExternalGroup
          v-for="group in toolbarLayout.before.extra"
          :key="group.id"
          :group="group"
          v-bind="externalProps"
        />
        <div
          v-if="toolbarLayout.groupTail.extra?.length"
          class="momark-toolbar__group momark-toolbar__group--extra"
          data-momark-group="extra"
        >
          <ToolbarExternalBlock v-bind="externalProps" :entries="toolbarLayout.groupTail.extra" />
        </div>
        <ToolbarExternalGroup
          v-for="group in toolbarLayout.after.extra"
          :key="group.id"
          :group="group"
          v-bind="externalProps"
        />
        <ToolbarExternalGroup
          v-for="group in toolbarLayout.before.export"
          :key="group.id"
          :group="group"
          v-bind="externalProps"
        />

        <div class="momark-toolbar__group" data-momark-group="export">
          <button
            class="momark-tool"
            :class="{ 'is-active': dropdown === 'export', 'is-open': dropdown === 'export' }"
            type="button"
            data-momark-tool="export"
            aria-label="导出" data-tip="导出"
            @click="toggleDropdown('export', $event)"
          >
            <Download :size="16" :stroke-width="2" />
            <ChevronDown class="momark-tool__caret" :size="15" />
          </button>
          <ToolbarExternalBlock v-if="toolbarLayout.afterTool.export?.length" v-bind="externalProps" :entries="toolbarLayout.afterTool.export" />
        </div>
      </div>

      <!-- 悬浮滚动条：只覆盖可滚动区域（避开左侧固定组），不占布局高度 -->
      <div v-show="toolbarOverflow" class="momark-toolbar__scroll" :style="scrollTrackStyle">
        <div
          class="momark-toolbar__scroll-thumb"
          :style="scrollThumbStyle"
          @pointerdown.prevent="startThumbDrag"
        ></div>
      </div>

      <div
        v-if="dropdown"
        ref="panelEl"
        class="momark-toolbar__panel"
        :data-momark-panel="dropdown"
        :class="{
          'momark-toolbar__panel--plain': dropdown === 'color',
          'momark-toolbar__panel--grid': dropdown === 'emoji',
          'momark-toolbar__panel--menu':
            dropdown === 'insert' ||
            dropdown === 'files' ||
            dropdown === 'callout' ||
            dropdown === 'timeline' ||
            dropdown === 'chart' ||
            dropdown === 'graph' ||
            dropdown === 'layout' ||
            dropdown === 'fontsize' ||
            dropdown === 'align' ||
            dropdown === 'export',
          'momark-toolbar__panel--formula': dropdown === 'formula',
          // 字号 / 文件插入项较多，和代码语言一样限制高度滚动
          'momark-toolbar__panel--code':
            dropdown === 'code' || dropdown === 'fontsize' || dropdown === 'files'
        }"
        :style="{ left: `${panelLeft}px` }"
      >
        <template v-if="dropdown === 'heading'">
          <button
            type="button"
            :class="{ 'is-active': headingLevel === 0 }"
            @click="chooseHeading(0)"
          >
            正文
          </button>
          <button
            v-for="level in HEADING_LEVELS"
            :key="level"
            type="button"
            :class="{ 'is-active': headingLevel === level }"
            @click="chooseHeading(level)"
          >
            H{{ level }}
          </button>
        </template>

        <template v-else-if="dropdown === 'fontsize'">
          <button
            v-for="size in FONT_SIZES"
            :key="size"
            type="button"
            @click="applyFontSize(size)"
          >
            <span class="momark-fs-item" :style="{ fontSize: `${Math.min(size, 20)}px` }">字</span>
            <span>{{ size }} px</span>
          </button>
        </template>

        <template v-else-if="dropdown === 'align'">
          <button
            v-for="item in ALIGN_MENU"
            :key="item.id"
            type="button"
            @click="applyAlign(item.id)"
          >
            <component :is="item.icon" :size="16" :stroke-width="2" />
            <span>{{ item.label }}</span>
          </button>
        </template>

        <template v-else-if="dropdown === 'color'">
          <ColorPicker
            :initial-mode="colorTab"
            @pick="applyColor"
            @clear="clearColor"
          />
        </template>

        <template v-else-if="dropdown === 'insert'">
          <button
            v-for="item in INSERT_MENU"
            :key="item.id"
            type="button"
            @click="runInsert(item.id)"
          >
            <component :is="item.icon" :size="16" :stroke-width="2" />
            <span>{{ item.label }}</span>
          </button>
        </template>

        <template v-else-if="dropdown === 'files'">
          <button
            v-for="item in FILE_MENU"
            :key="item.id"
            type="button"
            @click="runInsert(item.id)"
          >
            <component :is="item.icon" :size="16" :stroke-width="2" />
            <span>{{ item.label }}</span>
          </button>
        </template>

        <template v-else-if="dropdown === 'export'">
          <button type="button" @click="exportMarkdown">
            <FileDown :size="16" :stroke-width="2" />
            <span>Markdown（.md）</span>
          </button>
          <button type="button" @click="exportHtml">
            <FileCode2 :size="16" :stroke-width="2" />
            <span>HTML（.html）</span>
          </button>
          <button type="button" @click="exportPdf">
            <Printer :size="16" :stroke-width="2" />
            <span>PDF（.pdf）</span>
          </button>
        </template>

        <template v-else-if="dropdown === 'formula'">
          <div class="momark-formula">
            <div class="momark-formula__nav">
              <button
                v-for="main in FORMULA_MAIN"
                :key="main.id"
                class="momark-formula__main"
                :class="{ 'is-active': formulaMain === main.id }"
                type="button"
                @click="selectFormulaMain(main.id)"
              >
                {{ main.label }}
              </button>
              <button class="momark-formula__more" type="button" @click="openLatexLive">
                查看更多 (LaTeXLive)
              </button>
            </div>
            <div class="momark-formula__body">
              <div class="momark-formula__tabs">
                <button
                  v-for="tab in currentFormulaTabs"
                  :key="tab.id"
                  class="momark-formula__tab"
                  :class="{ 'is-active': formulaTab === tab.id }"
                  type="button"
                  @click="formulaTab = tab.id"
                >
                  {{ tab.label }}
                </button>
              </div>
              <template v-if="activeFormulaTab && activeFormulaTab.id === 'insert'">
                <div class="momark-formula__items">
                  <button class="momark-formula__item" type="button" @click="runFormula('inline')">
                    行内公式
                  </button>
                  <button class="momark-formula__item" type="button" @click="runFormula('block')">
                    公式块
                  </button>
                </div>
              </template>
              <template v-else-if="activeFormulaTab">
                <div
                  v-for="group in activeFormulaTab.groups"
                  :key="group.title"
                  class="momark-formula__group"
                >
                  <div v-if="group.title" class="momark-formula__group-title">{{ group.title }}</div>
                  <div class="momark-formula__items">
                    <button
                      v-for="item in group.items"
                      :key="typeof item === 'string' ? item : item.tex"
                      class="momark-formula__item"
                      :class="{ 'momark-formula__item--chip': typeof item !== 'string' }"
                      :style="typeof item === 'string' ? undefined : itemStyle(item)"
                      type="button"
                      :aria-label="typeof item === 'string' ? item : item.tex" :data-tip="typeof item === 'string' ? item : item.tex"
                      @click="insertFormulaTex(typeof item === 'string' ? item : item.tex)"
                    >
                      <span
                        v-if="typeof item === 'string'"
                        v-html="renderFormula(item)"
                      ></span>
                      <span
                        v-else
                        class="momark-formula__chip-text"
                        :style="{
                          color: item.color,
                          fontSize: item.size ? `${item.size}px` : undefined
                        }"
                      >{{ item.label }}</span>
                    </button>
                  </div>
                </div>
              </template>
            </div>
          </div>
        </template>

        <template v-else-if="dropdown === 'chart'">
          <button
            v-for="item in CHART_MENU"
            :key="item.id"
            type="button"
            @click="insertChart(item.id)"
          >
            <component :is="item.icon" :size="16" :stroke-width="2" />
            <span>{{ item.label }}</span>
          </button>
        </template>

        <template v-else-if="dropdown === 'graph'">
          <button
            v-for="item in DIAGRAM_MENU"
            :key="item.id"
            type="button"
            @click="insertDiagram(item.id)"
          >
            <component :is="item.icon" :size="16" :stroke-width="2" />
            <span>{{ item.label }}</span>
          </button>
        </template>

        <template v-else-if="dropdown === 'layout'">
          <button
            v-for="item in LAYOUT_MENU"
            :key="item.id"
            type="button"
            @click="insertLayout(item.id)"
          >
            <component :is="item.icon" :size="16" :stroke-width="2" />
            <span>{{ item.label }}</span>
          </button>
        </template>

        <template v-else-if="dropdown === 'callout'">
          <button
            v-for="item in CALLOUT_TYPES"
            :key="item.type"
            type="button"
            @click="insertCallout(item.type)"
          >
            <component :is="item.icon" :size="16" :stroke-width="2" />
            <span>{{ item.label }}</span>
          </button>
        </template>

        <template v-else-if="dropdown === 'timeline'">
          <button type="button" @click="insertTimeline">
            <GitCommitVertical :size="16" :stroke-width="2" />
            <span>新建时间线</span>
          </button>
          <div class="momark-toolbar__panel__sep"></div>
          <button
            v-for="item in TIMELINE_MENU"
            :key="item.status"
            type="button"
            @click="insertTimelineNode(item.status)"
          >
            <component :is="item.icon" :size="16" :stroke-width="2" />
            <span>{{ item.label }}</span>
          </button>
        </template>

        <template v-else-if="dropdown === 'table'">
          <div class="momark-table-picker">
            <div class="momark-table-picker__caption">
              {{ tableHover.rows }} × {{ tableHover.cols }} 表格
            </div>
            <div class="momark-table-picker__grid">
              <button
                v-for="cell in TABLE_GRID"
                :key="`${cell.rows}-${cell.cols}`"
                class="momark-table-picker__cell"
                :class="{
                  'is-active': cell.rows <= tableHover.rows && cell.cols <= tableHover.cols
                }"
                type="button"
                :aria-label="`${cell.rows} × ${cell.cols}`" :data-tip="`${cell.rows} × ${cell.cols}`"
                @mouseenter="tableHover = cell"
                @click="insertTableFromPicker(cell.rows, cell.cols)"
              ></button>
            </div>
          </div>
        </template>

        <template v-else-if="dropdown === 'code'">
          <button type="button" @click="insertInlineCode">
            <Code :size="16" :stroke-width="2" />
            行内代码
          </button>
          <span class="momark-toolbar__panel__sep"></span>
          <button
            v-for="lang in CODE_LANGUAGES"
            :key="lang.id || 'plain'"
            type="button"
            @click="insertCodeBlock(lang.id)"
          >
            {{ lang.label }}
          </button>
        </template>

        <template v-else-if="dropdown === 'emoji'">
          <button
            v-for="emoji in EMOJIS"
            :key="emoji"
            class="momark-toolbar__emoji"
            type="button"
            @click="insertEmoji(emoji)"
          >
            {{ emoji }}
          </button>
        </template>
      </div>

      <input ref="fileInput" class="momark-tool__file" type="file" :accept="fileAccept" multiple @change="onFilePicked" />
    </div>

    <div ref="bodyEl" class="momark-window__body">
      <div class="momark-sidebar" :class="{ 'momark-sidebar--compact': state.mode === 'edit' || state.mode === 'wysiwyg' }">
        <div class="momark-sidebar__list">
          <button
            class="momark-sidebar__item"
            type="button"
            aria-label="复制内容" data-tip="复制内容"
            @click.stop="copyContent"
          >
            <Copy :size="14" :stroke-width="2" />
          </button>
          <button
            class="momark-sidebar__item"
            type="button"
            aria-label="回到顶部" data-tip="回到顶部"
            @click.stop="scrollToTop"
          >
            <ArrowUpToLine :size="14" :stroke-width="2" />
          </button>
          <div class="momark-sidebar__dropdown">
            <button
              class="momark-sidebar__item"
              :class="{ 'is-active': themeMenuOpen }"
              type="button"
              aria-label="主题" data-tip="主题"
              @click.stop="toggleThemeMenu"
            >
              <Palette :size="14" :stroke-width="2" />
            </button>
            <div v-show="themeMenuOpen" class="momark-sidebar__menu">
              <button
                v-for="t in EDITOR_THEMES"
                :key="t.id"
                class="momark-sidebar__menu-item"
                :class="{ 'is-selected': editorTheme === t.id }"
                type="button"
                @click.stop="pickTheme(t.id)"
              >
                {{ t.label }}
              </button>
            </div>
          </div>
          <div class="momark-sidebar__dropdown">
            <button
              class="momark-sidebar__item"
              :class="{ 'is-active': codeMenuOpen }"
              type="button"
              aria-label="代码高亮" data-tip="代码高亮"
              @click.stop="toggleCodeMenu"
            >
              <Code :size="14" :stroke-width="2" />
            </button>
            <div v-show="codeMenuOpen" class="momark-sidebar__menu">
              <button
                v-for="t in CODE_THEME_PAIRS"
                :key="t.id"
                class="momark-sidebar__menu-item"
                :class="{ 'is-selected': codeTheme === t.id }"
                type="button"
                @click.stop="pickCodeTheme(t.id)"
              >
                {{ t.label }}
              </button>
            </div>
          </div>
          <button
            class="momark-sidebar__item"
            type="button"
            aria-label="全屏" data-tip="全屏"
            @click.stop="toggleFullscreen"
          >
            <Maximize2 :size="14" :stroke-width="2" />
          </button>
          <button
            v-if="state.mode !== 'edit' && state.mode !== 'wysiwyg'"
            class="momark-sidebar__item momark-sidebar__item--mobile-preview"
            :class="{ 'is-active': mobilePreview }"
            type="button"
            aria-label="移动端预览" data-tip="移动端预览"
            @click.stop="mobilePreview = !mobilePreview"
          >
            <Smartphone :size="14" :stroke-width="2" />
          </button>
        </div>
        <Toc
          v-if="outlineOpen"
          :items="outline"
          :pure="tocPure"
          :active-line="currentTocLine"
          @select="jumpToHeading"
          @update:pure="setTocPure"
        />
      </div>
      <div ref="editorEl" class="momark-pane momark-pane--editor" :style="editorPaneStyle"></div>
      <div
        v-if="state.mode === 'split'"
        class="momark-split"
        aria-label="拖动调整编辑 / 预览宽度" data-tip="拖动调整编辑 / 预览宽度"
        @pointerdown.prevent.stop="startEditorResize"
      ></div>
      <div
        ref="previewPaneEl"
        class="momark-pane momark-pane--preview"
        :class="{ 'is-mobile-preview': mobilePreview && state.mode !== 'edit' }"
        :style="previewPaneStyle"
      >
        <div ref="previewEl" class="momark-prose"></div>
      </div>
    </div>

    <footer class="momark-statusbar">
      <span>{{ stats.chars }} 字</span>
      <span>{{ stats.minutes }} 分钟</span>
      <span class="momark-statusbar__hint">{{ statusText }}</span>
      <span class="momark-statusbar__spacer"></span>
      <span class="momark-statusbar__hint">⌘S 保存</span>
      <button class="momark-statusbar__save" type="button" @click="handleSave">保存</button>
    </footer>

    <div
      v-for="dir in HANDLES"
      :key="dir"
      class="momark-resize"
      :class="`momark-resize--${dir}`"
      @pointerdown.stop="startResize($event, dir)"
    ></div>
  </section>
</template>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch, type Component, type PropType } from 'vue'
import { Compartment, EditorState } from '@codemirror/state'
import { EditorView, keymap, placeholder as placeholderExtension } from '@codemirror/view'
import { redo, undo } from '@codemirror/commands'
import { basicSetup } from 'codemirror'
import { HighlightStyle, syntaxHighlighting } from '@codemirror/language'
import { markdown, markdownLanguage } from '@codemirror/lang-markdown'
import { tags } from '@lezer/highlight'
import katex from 'katex'
import {
  Undo2,
  Redo2,
  Heading,
  Bold,
  Italic,
  Strikethrough,
  Baseline,
  Code,
  Superscript,
  Subscript,
  TextQuote,
  Type,
  AlignLeft,
  AlignCenter,
  AlignRight,
  TextAlignJustify,
  Columns2,
  Columns3,
  PanelsTopLeft,
  List,
  ListOrdered,
  SquareCheckBig,
  ListIndentIncrease,
  ListIndentDecrease,
  Link,
  ImagePlus,
  Table,
  Info,
  ListCollapse,
  GitCommitVertical,
  CheckCircle2,
  CircleDot,
  Circle,
  Star,
  Music,
  Network,
  ChartColumn,
  ChartLine,
  Radar,
  Grid3x3,
  ChartScatter,
  ChartPie,
  Workflow,
  Map as MapIcon,
  GitFork,
  ArrowRightLeft,
  CircleDashed,
  Boxes,
  ChartGantt,
  Lightbulb,
  Sparkles,
  CircleAlert,
  OctagonAlert,
  SquareCode,
  Sigma,
  ExternalLink,
  Asterisk,
  Minus,
  Smile,
  ListTree,
  ChevronDown,
  Copy,
  ArrowUpToLine,
  Maximize2,
  Palette,
  Plus,
  AudioLines,
  Video,
  CornerDownLeft,
  TableOfContents,
  FileText,
  FileType,
  Paperclip,
  Smartphone,
  AppWindow,
  Download,
  FileDown,
  FileCode2,
  Printer
} from 'lucide-vue-next'
import { editDrawio, enhance, getMomark } from '@momark/core'
import type { MomarkEnhanceOptions, MomarkOptions, MomarkStats } from '@momark/core'
import { createDrawioImageMarkdown, replaceDrawioBlock, replaceDrawioImage } from './drawio'
import { DRAWIO_BASE_URL } from './drawio-assets'
import { ABCJS_URL } from './abcjs-asset'
import { GRAPHVIZ_URL } from './graphviz-asset'
import { ECHARTS_URL } from './echarts-asset'
import { JSZIP_URL, DOCX_PREVIEW_URL, XLSX_URL, PPTX_PREVIEW_URL } from './preview-assets'
import { collapseLongData } from './fold'
import { wysiwyg, accordionExt, setWysiwygRenderers, clearWysiwygRenderCache } from './wysiwyg'
import ColorPicker from './ColorPicker.vue'
import Toc from './Toc.vue'
import ToolbarExternalBlock from './ToolbarExternalBlock.vue'
import ToolbarExternalGroup from './ToolbarExternalGroup.vue'
import {
  collectShortcuts,
  isBuiltinGroupId,
  isBuiltinToolId,
  isSeparator,
  isValidId,
  resolveToolbarLayout,
  shortcutFromEvent,
  warn,
  type MomarkToolbarApi,
  type MomarkToolbarContext,
  type MomarkToolbarEntry,
  type MomarkToolbarGroup,
  type MomarkToolbarItem,
  type MomarkToolbarMenuItem,
  type MomarkToolbarItemState
} from './toolbar'
import type {
  MomarkDocument,
  MomarkSaveFormat,
  MomarkUploadHandler,
  MomarkUploadKind,
  MomarkViewMode,
  MomarkWindowGeometry,
  MomarkWindowState
} from './types'

const props = defineProps({
  doc: { type: Object as PropType<MomarkDocument>, required: true },
  state: { type: Object as PropType<MomarkWindowState>, required: true },
  active: { type: Boolean, default: false },
  placeholder: { type: String, default: '从这里开始书写…' },
  upload: { type: Function as PropType<MomarkUploadHandler>, default: undefined },
  saveFormat: { type: String as PropType<MomarkSaveFormat>, default: 'md' },
  options: { type: Object as PropType<Partial<MomarkOptions>>, default: undefined },
  /** 文档明暗，用于让编辑器皮肤与主题保持一致 */
  theme: { type: String as PropType<'light' | 'dark'>, default: 'light' },
  /** 外部工具栏条目 */
  tools: { type: Array as PropType<MomarkToolbarEntry[]>, default: () => [] },
  /** 外部自定义分组 */
  groups: { type: Array as PropType<MomarkToolbarGroup[]>, default: () => [] },
  /** 只读模式 */
  readonly: { type: Boolean, default: false }
})

const emit = defineEmits([
  'focus',
  'close',
  'save',
  'patch',
  'geometry',
  'update:content',
  'update:title',
  'preview',
  'tool',
  'tool-item',
  'panel-action',
  'tool-error'
])

const HANDLES = ['n', 's', 'e', 'w', 'ne', 'nw', 'se', 'sw'] as const
type Handle = (typeof HANDLES)[number]

type ToolId =
  | 'bold'
  | 'italic'
  | 'strike'
  | 'mark'
  | 'code'
  | 'sup'
  | 'sub'
  | 'quote'
  | 'ul'
  | 'ol'
  | 'task'
  | 'indent'
  | 'outdent'
  | 'footnote'

type DropdownId =
  | 'heading'
  | 'color'
  | 'insert'
  | 'files'
  | 'code'
  | 'emoji'
  | 'formula'
  | 'chart'
  | 'graph'
  | 'layout'
  | 'callout'
  | 'timeline'
  | 'table'
  | 'fontsize'
  | 'align'
  | 'export'

type InsertId =
  | 'image'
  | 'audio'
  | 'video'
  | 'link'
  | 'quote'
  | 'ul'
  | 'ol'
  | 'task'
  | 'hr'
  | 'br'
  | 'sup'
  | 'sub'
  | 'toc'
  | 'table'
  | 'abc'
  | 'dot'
  | 'iframe'
  | 'pdf'
  | 'word'
  | 'file'
  | 'footnote'

type FileKind = MomarkUploadKind

const FILE_ACCEPT: Record<FileKind, string> = {
  image: 'image/*',
  audio: 'audio/*',
  video: 'video/*',
  pdf: '.pdf,application/pdf',
  word: '.doc,.docx,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  file: ''
}

interface Tool {
  id: ToolId
  label: string
  title: string
  icon: Component
}

const HEADING_LEVELS = [1, 2, 3, 4, 5, 6]
const CODE_LANGUAGES = [
  { id: '', label: '纯文本' },
  { id: 'js', label: 'JavaScript' },
  { id: 'ts', label: 'TypeScript' },
  { id: 'html', label: 'HTML' },
  { id: 'css', label: 'CSS' },
  { id: 'vue', label: 'Vue' },
  { id: 'json', label: 'JSON' },
  { id: 'bash', label: 'Bash' },
  { id: 'python', label: 'Python' },
  { id: 'java', label: 'Java' },
  { id: 'go', label: 'Go' },
  { id: 'rust', label: 'Rust' },
  { id: 'sql', label: 'SQL' },
  { id: 'php', label: 'PHP' },
  { id: 'yaml', label: 'YAML' },
  { id: 'markdown', label: 'Markdown' }
]
const EMOJIS = [
  '😀', '😄', '😁', '😂', '🤣', '😊', '😍', '😎', '🤔', '😅', '😭', '😴',
  '👍', '👏', '🙏', '💪', '🎉', '🔥', '✨', '💡', '✅', '❌', '⭐', '🚀',
  '❤️', '📌', '📝', '📚', '☕', '🌈'
]
const INLINE_TOOLS: Tool[] = [
  { id: 'bold', label: '加粗', title: '加粗 (Ctrl+B)', icon: Bold },
  { id: 'italic', label: '斜体', title: '斜体 (Ctrl+I)', icon: Italic },
  { id: 'strike', label: '删除线', title: '删除线', icon: Strikethrough }
]
const FONT_SIZES = [12, 13, 14, 15, 16, 18, 20, 22, 24, 28, 32, 36, 40, 48, 56, 64, 72, 84, 100]
const ALIGN_MENU: Array<{ id: 'left' | 'center' | 'right'; label: string; icon: Component }> = [
  { id: 'left', label: '左对齐', icon: AlignLeft },
  { id: 'center', label: '居中', icon: AlignCenter },
  { id: 'right', label: '右对齐', icon: AlignRight }
]
const BLOCK_TOOLS: Tool[] = [
  { id: 'indent', label: '增加缩进', title: '增加缩进', icon: ListIndentIncrease },
  { id: 'outdent', label: '减少缩进', title: '减少缩进', icon: ListIndentDecrease }
]
const INSERT_MENU: Array<{ id: InsertId; label: string; icon: Component }> = [
  { id: 'link', label: '超链接', icon: Link },
  { id: 'quote', label: '引用', icon: TextQuote },
  { id: 'hr', label: '分隔线', icon: Minus },
  { id: 'br', label: '换行', icon: CornerDownLeft },
  { id: 'sup', label: '上标', icon: Superscript },
  { id: 'sub', label: '下标', icon: Subscript },
  { id: 'toc', label: '目录', icon: TableOfContents },
  { id: 'abc', label: '五线谱 abc', icon: Music },
  { id: 'dot', label: 'Graphviz 图', icon: Network },
  { id: 'footnote', label: '脚注', icon: Asterisk }
]
const CALLOUT_TYPES: Array<{ type: string; label: string; icon: Component }> = [
  { type: 'NOTE', label: '注意 Note', icon: Info },
  { type: 'TIP', label: '提示 Tip', icon: Lightbulb },
  { type: 'IMPORTANT', label: '重要 Important', icon: Sparkles },
  { type: 'WARNING', label: '警告 Warning', icon: CircleAlert },
  { type: 'CAUTION', label: '危险 Caution', icon: OctagonAlert }
]
const TABLE_GRID = Array.from({ length: 64 }, (_, index) => ({
  rows: Math.floor(index / 8) + 1,
  cols: (index % 8) + 1
}))
const tableHover = ref({ rows: 3, cols: 3 })

const TIMELINE_MENU: Array<{ status: string; label: string; icon: Component }> = [
  { status: 'done', label: '已完成 done', icon: CheckCircle2 },
  { status: 'doing', label: '进行中 doing', icon: CircleDot },
  { status: 'todo', label: '待办 todo', icon: Circle },
  { status: 'milestone', label: '里程碑 milestone', icon: Star },
  { status: 'error', label: '异常 error', icon: CircleAlert }
]
const FILE_MENU: Array<{ id: InsertId; label: string; icon: Component }> = [
  { id: 'image', label: '图片', icon: ImagePlus },
  { id: 'audio', label: '音频', icon: AudioLines },
  { id: 'video', label: '视频', icon: Video },
  { id: 'iframe', label: 'iframe', icon: AppWindow },
  { id: 'pdf', label: 'pdf', icon: FileText },
  { id: 'word', label: 'word', icon: FileType },
  { id: 'file', label: '文件', icon: Paperclip }
]

/** 图表模板：直接插入可改的 ECharts 配置（```chart 代码块） */
type ChartKind = 'line' | 'bar' | 'radar' | 'map' | 'heatmap' | 'scatter' | 'pie' | 'sankey'

const CHART_MENU: Array<{ id: ChartKind; label: string; icon: Component }> = [
  { id: 'line', label: '折线图', icon: ChartLine },
  { id: 'bar', label: '柱状图', icon: ChartColumn },
  { id: 'radar', label: '雷达图', icon: Radar },
  { id: 'map', label: '地图', icon: MapIcon },
  { id: 'heatmap', label: '热力图', icon: Grid3x3 },
  { id: 'scatter', label: '散点图', icon: ChartScatter },
  { id: 'pie', label: '饼图', icon: ChartPie },
  { id: 'sankey', label: '桑基图', icon: Workflow }
]

const CHART_SAMPLES: Record<ChartKind, string> = {
  line: `{
  "tooltip": { "trigger": "axis" },
  "xAxis": { "type": "category", "data": ["周一", "周二", "周三", "周四", "周五", "周六", "周日"] },
  "yAxis": { "type": "value" },
  "series": [
    { "type": "line", "smooth": true, "areaStyle": {}, "data": [120, 200, 150, 80, 70, 110, 130] }
  ]
}`,
  bar: `{
  "tooltip": { "trigger": "axis" },
  "xAxis": { "type": "category", "data": ["一季度", "二季度", "三季度", "四季度"] },
  "yAxis": { "type": "value" },
  "series": [
    { "type": "bar", "barWidth": "45%", "data": [320, 480, 390, 560] }
  ]
}`,
  radar: `{
  "tooltip": {},
  "radar": {
    "indicator": [
      { "name": "性能", "max": 100 },
      { "name": "易用", "max": 100 },
      { "name": "稳定", "max": 100 },
      { "name": "扩展", "max": 100 },
      { "name": "文档", "max": 100 }
    ]
  },
  "series": [
    { "type": "radar", "data": [{ "value": [85, 90, 78, 88, 72], "name": "当前版本" }] }
  ]
}`,
  map: `{
  "tooltip": { "trigger": "item", "formatter": "{b}: {c}" },
  "visualMap": { "min": 0, "max": 100, "left": 20, "bottom": 20, "text": ["高", "低"], "calculable": true },
  "series": [
    {
      "type": "map",
      "map": "china",
      "roam": true,
      "label": { "show": true, "fontSize": 10 },
      "data": [
        { "name": "北京", "value": 95 }, { "name": "天津", "value": 62 }, { "name": "上海", "value": 90 },
        { "name": "重庆", "value": 70 }, { "name": "河北", "value": 55 }, { "name": "河南", "value": 68 },
        { "name": "云南", "value": 40 }, { "name": "辽宁", "value": 52 }, { "name": "黑龙江", "value": 35 },
        { "name": "湖南", "value": 60 }, { "name": "安徽", "value": 58 }, { "name": "山东", "value": 76 },
        { "name": "新疆", "value": 28 }, { "name": "江苏", "value": 82 }, { "name": "浙江", "value": 85 },
        { "name": "江西", "value": 48 }, { "name": "湖北", "value": 66 }, { "name": "广西", "value": 42 },
        { "name": "甘肃", "value": 30 }, { "name": "山西", "value": 45 }, { "name": "内蒙古", "value": 32 },
        { "name": "陕西", "value": 50 }, { "name": "吉林", "value": 38 }, { "name": "福建", "value": 64 },
        { "name": "贵州", "value": 36 }, { "name": "广东", "value": 88 }, { "name": "青海", "value": 20 },
        { "name": "西藏", "value": 15 }, { "name": "四川", "value": 62 }, { "name": "宁夏", "value": 25 },
        { "name": "海南", "value": 33 }, { "name": "台湾", "value": 44 }, { "name": "香港", "value": 72 },
        { "name": "澳门", "value": 40 }
      ]
    }
  ]
}`,
  heatmap: `{
  "tooltip": { "position": "top" },
  "visualMap": { "min": 0, "max": 10, "calculable": true, "orient": "horizontal", "left": "center", "bottom": 0 },
  "calendar": { "range": "2026", "cellSize": ["auto", 14], "left": 40, "right": 20, "top": 40 },
  "series": [
    {
      "type": "heatmap",
      "coordinateSystem": "calendar",
      "data": [
        ["2026-01-05", 3], ["2026-01-18", 7], ["2026-02-09", 5], ["2026-03-14", 9],
        ["2026-04-02", 4], ["2026-05-21", 8], ["2026-06-11", 6], ["2026-07-07", 2],
        ["2026-08-19", 7], ["2026-09-09", 5], ["2026-10-15", 9], ["2026-11-03", 6],
        ["2026-12-24", 3]
      ]
    }
  ]
}`,
  scatter: `{
  "tooltip": { "trigger": "item" },
  "xAxis": { "type": "value", "name": "投入" },
  "yAxis": { "type": "value", "name": "产出" },
  "series": [
    { "type": "scatter", "symbolSize": 12, "data": [[10, 8], [18, 15], [25, 20], [35, 26], [48, 40], [60, 52], [72, 66]] }
  ]
}`,
  pie: `{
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
}`,
  sankey: `{
  "tooltip": { "trigger": "item" },
  "series": [
    {
      "type": "sankey",
      "data": [
        { "name": "访问" },
        { "name": "注册" },
        { "name": "下单" },
        { "name": "复购" },
        { "name": "流失" }
      ],
      "links": [
        { "source": "访问", "target": "注册", "value": 80 },
        { "source": "访问", "target": "流失", "value": 20 },
        { "source": "注册", "target": "下单", "value": 50 },
        { "source": "注册", "target": "流失", "value": 30 },
        { "source": "下单", "target": "复购", "value": 25 },
        { "source": "下单", "target": "流失", "value": 25 }
      ]
    }
  ]
}`
}

/** Mermaid 图模板：沿用 Cherry 的图菜单（流程图 / 时序图 / 状态图 / 类图 / 饼图 / 甘特图） */
type DiagramKind = 'flow' | 'sequence' | 'state' | 'class' | 'pie' | 'gantt'

const DIAGRAM_MENU: Array<{ id: DiagramKind; label: string; icon: Component }> = [
  { id: 'flow', label: '流程图', icon: GitFork },
  { id: 'sequence', label: '时序图', icon: ArrowRightLeft },
  { id: 'state', label: '状态图', icon: CircleDashed },
  { id: 'class', label: '类图', icon: Boxes },
  { id: 'pie', label: '饼图', icon: ChartPie },
  { id: 'gantt', label: '甘特图', icon: ChartGantt }
]

/** 布局菜单：沿用 Cherry 对齐下拉里的「两端对齐 / 两列排版 / 多列排版 / 选项卡」 */
type LayoutKind = 'justify' | '2cols' | 'cols' | 'tabs'

const LAYOUT_MENU: Array<{ id: LayoutKind; label: string; icon: Component }> = [
  { id: 'justify', label: '两端对齐', icon: TextAlignJustify },
  { id: '2cols', label: '两列排版', icon: Columns2 },
  { id: 'cols', label: '多列排版', icon: Columns3 },
  { id: 'tabs', label: '选项卡', icon: PanelsTopLeft }
]

const DIAGRAM_SAMPLES: Record<DiagramKind, string> = {
  flow: `flowchart TD
  A[开始] --> B{条件判断}
  B -- 是 --> C[执行操作]
  B -- 否 --> D[结束]
  C --> D`,
  sequence: `sequenceDiagram
  participant 用户
  participant 服务端
  用户->>服务端: 发起请求
  服务端-->>用户: 返回数据`,
  state: `stateDiagram-v2
  [*] --> 待处理
  待处理 --> 处理中: 开始
  处理中 --> 已完成: 完成
  处理中 --> 已取消: 取消
  已完成 --> [*]`,
  class: `classDiagram
  class 用户 {
    +String 名称
    +登录()
  }
  class 订单 {
    +String 编号
    +提交()
  }
  用户 "1" --> "0..*" 订单`,
  pie: `pie title 使用占比
  "文档" : 42
  "图表" : 25
  "公式" : 18
  "其他" : 15`,
  gantt: `gantt
  title 项目排期
  dateFormat YYYY-MM-DD
  section 设计
  需求梳理 :a1, 2026-01-05, 5d
  原型设计 :a2, after a1, 4d
  section 开发
  前端开发 :b1, after a2, 8d
  后端开发 :b2, after a2, 10d
  section 测试
  联调测试 :c1, after b2, 5d`
}

/** 空行快捷格式条：标题 + 列表 / 引用 / 表格 / 代码（参考腾讯文档、Cherry 的空行悬浮条） */
type EmptyLineFormat = 'h1' | 'h2' | 'h3' | 'task' | 'quote' | 'table' | 'code'

const LINE_BAR_HEADINGS = [1, 2, 3] as const

const LINE_BAR_MENU: Array<{ id: EmptyLineFormat; label: string; icon: Component }> = [
  { id: 'task', label: '任务列表', icon: SquareCheckBig },
  { id: 'quote', label: '引用', icon: TextQuote },
  { id: 'table', label: '表格', icon: Table },
  { id: 'code', label: '代码块', icon: SquareCode }
]

/** 默认高亮会给标题加下划线，这里只用字号和字重表达标题 */
const markdownHighlight = HighlightStyle.define([
  { tag: tags.heading, fontWeight: '700', textDecoration: 'none' }
])

const renderer = getMomark({
  allowHtml: true,
  // 编辑器信任作者输入：放行 style 注入与 iframe 嵌入，其余危险标签仍被净化层拦截
  htmlWhiteList: ['style', 'iframe']
})
const editorEl = ref<HTMLElement | null>(null)
const toolbarEl = ref<HTMLElement | null>(null)
const toolbarRowEl = ref<HTMLElement | null>(null)
const toolbarOverflow = ref(false)
const scrollTrackStyle = ref<Record<string, string>>({})
const scrollThumbStyle = ref<Record<string, string>>({})
const panelEl = ref<HTMLElement | null>(null)
const panelLeft = ref(0)
const toolbarScrolled = ref(false)
const previewEl = ref<HTMLElement | null>(null)
const previewPaneEl = ref<HTMLElement | null>(null)
const fileInput = ref<HTMLInputElement | null>(null)
const fileAccept = ref(FILE_ACCEPT.image)
const fileKind = ref<FileKind>('image')
const html = ref('')
const stats = ref<MomarkStats>({ cjk: 0, words: 0, chars: 0, lines: 0, minutes: 1 })
const statusText = ref('就绪')
const dropdown = ref<DropdownId | null>(null)

/* ---------- 外部工具：注册表、布局、上下文与事件 ---------- */

interface ToolOverride {
  removed?: boolean
  patch?: Partial<MomarkToolbarItem>
  state?: Partial<MomarkToolbarItemState>
}

interface GroupOverride {
  removed?: boolean
  patch?: Partial<Omit<MomarkToolbarGroup, 'id' | 'tools'>>
}

const dynamicTools = ref<MomarkToolbarEntry[]>([])
const dynamicGroups = ref<MomarkToolbarGroup[]>([])
const toolOverrides = ref(new Map<string, ToolOverride>())
const itemStates = ref(new Map<string, Map<string, Partial<MomarkToolbarItemState>>>())
const groupOverrides = ref(new Map<string, GroupOverride>())
const externalPanel = ref<string | null>(null)
let toolbarAlive = true

/** 把命令式状态合并到外部条目上；已被移除的条目返回 null */
function withToolOverride(entry: MomarkToolbarEntry): MomarkToolbarEntry | null {
  if (isSeparator(entry)) return entry
  const override = toolOverrides.value.get(entry.id)
  if (override?.removed) return null
  let tool: MomarkToolbarItem = { ...entry }
  if (override?.patch) tool = { ...tool, ...override.patch }
  if (override?.state) tool = { ...tool, ...override.state }
  const states = itemStates.value.get(entry.id)
  if (states && tool.items) {
    tool = {
      ...tool,
      items: tool.items.map((item) => {
        if (isSeparator(item)) return item
        const state = states.get(item.id)
        return state ? { ...item, ...state } : item
      })
    }
  }
  if (tool.items) {
    const seenItemIds = new Set<string>()
    tool = {
      ...tool,
      items: tool.items.filter((item) => {
        if (isSeparator(item)) return true
        if (seenItemIds.has(item.id)) {
          warn(`工具「${tool.id}」的菜单项 id「${item.id}」重复，保留先声明者`)
          return false
        }
        seenItemIds.add(item.id)
        return true
      })
    }
  }
  return tool
}

const effectiveTools = computed<MomarkToolbarEntry[]>(() => {
  const merged = [...props.tools, ...dynamicTools.value]
  const result: MomarkToolbarEntry[] = []
  for (const entry of merged) {
    const next = withToolOverride(entry)
    if (next) result.push(next)
  }
  return result
})

const effectiveGroups = computed<MomarkToolbarGroup[]>(() => {
  const merged = [...props.groups, ...dynamicGroups.value]
  const result: MomarkToolbarGroup[] = []
  for (const group of merged) {
    const override = groupOverrides.value.get(group.id)
    if (override?.removed) continue
    const tools: MomarkToolbarEntry[] = []
    for (const entry of group.tools ?? []) {
      const next = withToolOverride(entry)
      if (next) tools.push(next)
    }
    result.push({ ...(override?.patch ? { ...group, ...override.patch } : group), tools })
  }
  return result
})

const toolbarLayout = computed(() => resolveToolbarLayout(effectiveTools.value, effectiveGroups.value))
const registeredToolIds = computed(() => new Set(toolbarLayout.value.allTools.map((tool) => tool.id)))

// Prop 引用整体替换：命令式增删与状态覆盖全部失效，以新 Prop 为准
watch(
  () => props.tools,
  () => {
    dynamicTools.value = []
    toolOverrides.value = new Map()
    itemStates.value = new Map()
  }
)
watch(
  () => props.groups,
  () => {
    dynamicGroups.value = []
    groupOverrides.value = new Map()
  }
)

function toolExists(id: string): boolean {
  return registeredToolIds.value.has(id)
}

function itemExists(toolId: string, itemId: string): boolean {
  const tool = toolbarLayout.value.allTools.find((item) => item.id === toolId)
  return Boolean(tool?.items?.some((item) => !isSeparator(item) && item.id === itemId))
}

/** 写入类方法统一入口：只读 / 预览 / 未挂载时返回 false */
function writeAtSelection(text: string): boolean {
  if (!toolbarAlive || !view || props.readonly) return false
  if (props.state.mode === 'preview') return false
  const { from, to } = view.state.selection.main
  view.dispatch({
    changes: { from, to, insert: text },
    selection: { anchor: from + text.length }
  })
  return true
}

function createToolbarContext(
  tool: MomarkToolbarItem,
  item?: MomarkToolbarMenuItem
): MomarkToolbarContext {
  const toolId = tool.id
  const itemId = item?.id
  const alive = (): boolean =>
    toolbarAlive && toolExists(toolId) && (!itemId || itemExists(toolId, itemId))
  return {
    insert(text: string): boolean {
      return alive() && writeAtSelection(text)
    },
    replaceSelection(text: string): boolean {
      return alive() && writeAtSelection(text)
    },
    getSelection(): { from: number; to: number; text: string } {
      if (!alive() || !view) return { from: 0, to: 0, text: '' }
      const { from, to } = view.state.selection.main
      return { from, to, text: view.state.sliceDoc(from, to) }
    },
    getText(): string {
      return alive() && view ? view.state.doc.toString() : ''
    },
    focus(): void {
      if (!alive() || !view || props.state.mode === 'preview') return
      view.focus()
    },
    setState(state: Partial<MomarkToolbarItemState>): void {
      if (alive()) setToolState(toolId, state)
    },
    setItemState(targetItemId: string, state: Partial<MomarkToolbarItemState>): void {
      if (alive()) setItemState(toolId, targetItemId, state)
    },
    get readonly(): boolean {
      return props.readonly
    },
    get mode(): 'edit' | 'wysiwyg' | 'split' | 'preview' {
      return props.state.mode
    }
  }
}

function patchToolState(id: string, patch: Partial<MomarkToolbarItem>): void {
  const current = toolOverrides.value.get(id) ?? {}
  toolOverrides.value = new Map(toolOverrides.value).set(id, {
    ...current,
    patch: { ...current.patch, ...patch }
  })
}

function setToolState(id: string, state: Partial<MomarkToolbarItemState>): boolean {
  if (!toolExists(id)) return false
  const current = toolOverrides.value.get(id) ?? {}
  toolOverrides.value = new Map(toolOverrides.value).set(id, {
    ...current,
    state: { ...current.state, ...state }
  })
  return true
}

function setItemState(
  toolId: string,
  itemId: string,
  state: Partial<MomarkToolbarItemState>
): boolean {
  if (!itemExists(toolId, itemId)) return false
  const toolMap = new Map(itemStates.value.get(toolId) ?? [])
  toolMap.set(itemId, { ...toolMap.get(itemId), ...state })
  itemStates.value = new Map(itemStates.value).set(toolId, toolMap)
  return true
}

function addTool(tool: MomarkToolbarItem, after?: string): boolean {
  if (!tool || !isValidId(tool.id)) {
    warn(`工具 id「${String(tool?.id)}」不合法，已拒绝`)
    return false
  }
  if (isBuiltinToolId(tool.id)) {
    warn(`工具 id「${tool.id}」与内置工具重名，已拒绝`)
    return false
  }
  if (toolExists(tool.id)) {
    warn(`工具 id「${tool.id}」已存在，已拒绝`)
    return false
  }
  const overrides = new Map(toolOverrides.value)
  overrides.delete(tool.id)
  toolOverrides.value = overrides
  const next: MomarkToolbarItem = after ? { ...tool, after } : { ...tool }
  dynamicTools.value = [...dynamicTools.value, next]
  return true
}

function removeTool(id: string): boolean {
  if (!toolExists(id)) {
    warn(`工具「${id}」不存在，无法移除`)
    return false
  }
  if (externalPanel.value === id) externalPanel.value = null
  const current = toolOverrides.value.get(id) ?? {}
  toolOverrides.value = new Map(toolOverrides.value).set(id, { ...current, removed: true })
  return true
}

function updateTool(id: string, patch: Partial<Omit<MomarkToolbarItem, 'id'>>): boolean {
  if (!toolExists(id)) return false
  const { id: ignoredId, ...rest } = patch as Partial<MomarkToolbarItem> & { id?: string }
  if (ignoredId !== undefined) warn(`updateTool 不允许修改 id「${id}」，已忽略 id 字段`)
  patchToolState(id, rest)
  return true
}

function getTools(): readonly MomarkToolbarEntry[] {
  return effectiveTools.value.map((entry) =>
    isSeparator(entry)
      ? { ...entry }
      : { ...entry, items: entry.items?.map((item) => ({ ...item })) }
  )
}

function addGroup(group: MomarkToolbarGroup): boolean {
  if (!group || !isValidId(group.id)) {
    warn(`分组 id「${String(group?.id)}」不合法，已拒绝`)
    return false
  }
  if (isBuiltinGroupId(group.id)) {
    warn(`分组 id「${group.id}」与内置分组冲突，已拒绝`)
    return false
  }
  if (props.groups.some((item) => item.id === group.id)) {
    warn(`分组 id「${group.id}」已存在，已拒绝`)
    return false
  }
  if (group.after && group.before) {
    warn(`分组「${group.id}」同时设置 after 与 before，已拒绝`)
    return false
  }
  if (dynamicGroups.value.some((item) => item.id === group.id)) {
    warn(`分组 id「${group.id}」已存在，已拒绝`)
    return false
  }
  const overrides = new Map(groupOverrides.value)
  overrides.delete(group.id)
  groupOverrides.value = overrides
  dynamicGroups.value = [...dynamicGroups.value, { ...group, tools: [...(group.tools ?? [])] }]
  return true
}

function removeGroup(id: string): boolean {
  if (!effectiveGroups.value.some((group) => group.id === id)) return false
  const current = groupOverrides.value.get(id) ?? {}
  groupOverrides.value = new Map(groupOverrides.value).set(id, { ...current, removed: true })
  return true
}

function updateGroup(
  id: string,
  patch: Partial<Omit<MomarkToolbarGroup, 'id' | 'tools'>>
): boolean {
  if (!effectiveGroups.value.some((group) => group.id === id)) return false
  const current = groupOverrides.value.get(id) ?? {}
  groupOverrides.value = new Map(groupOverrides.value).set(id, {
    ...current,
    patch: { ...current.patch, ...patch }
  })
  return true
}

const toolbarApi: MomarkToolbarApi = {
  addTool,
  removeTool,
  updateTool,
  setToolState,
  setItemState,
  getTools,
  addGroup,
  removeGroup,
  updateGroup
}

const externalProps = computed(() => ({
  afterMap: toolbarLayout.value.afterTool,
  ctxFor: createToolbarContext,
  panel: externalPanel.value,
  onOpenPanel: (key: string | null): void => {
    externalPanel.value = key
    if (key) dropdown.value = null
  },
  toolbarEl: toolbarEl.value,
  readonly: props.readonly,
  onTool: (id: string): void => {
    emit('tool', { id })
  },
  onToolItem: (toolId: string, itemId: string): void => {
    emit('tool-item', { toolId, itemId })
  },
  onPanelAction: (toolId: string, action: string, close: boolean): void => {
    emit('panel-action', { toolId, action, close })
  },
  onToolError: (id: string, error: unknown): void => {
    emit('tool-error', { id, error })
  },
  onActivate: (): void => {
    dropdown.value = null
  }
}))

const shortcutMap = computed(() => collectShortcuts(toolbarLayout.value.allTools))

/** 快捷键只在编辑器根内生效；面板展开时只允许 Escape */
function onToolbarShortcut(event: KeyboardEvent): void {
  const root = windowEl.value
  if (!root) return
  const target = event.target as Node | null
  if (target && !root.contains(target)) return
  if (event.key === 'Escape') {
    if (externalPanel.value) {
      externalPanel.value = null
      event.preventDefault()
      event.stopPropagation()
    }
    return
  }
  if (externalPanel.value || dropdown.value) return
  const combo = shortcutFromEvent(event)
  if (!combo) return
  const tool = shortcutMap.value.get(combo)
  if (!tool) return
  const button = root.querySelector<HTMLElement>(`[data-momark-tool="${tool.id}"]`)
  if (!button) return
  event.preventDefault()
  event.stopPropagation()
  button.click()
}

watch(
  () => props.readonly,
  () => {
    dropdown.value = null
    externalPanel.value = null
  }
)

watch(
  () => props.state.mode,
  () => {
    dropdown.value = null
    externalPanel.value = null
  }
)

// 面板所属工具被禁用、隐藏或移除时关闭面板
watch(
  () => toolbarLayout.value.allTools
    .map((tool) => `${tool.id}:${tool.visible !== false}:${!tool.disabled}`)
    .join('|'),
  () => {
    const openId = externalPanel.value
    if (!openId) return
    const tool = toolbarLayout.value.allTools.find((item) => item.id === openId)
    if (!tool || tool.visible === false || tool.disabled) externalPanel.value = null
  }
)

const colorTab = ref<'text' | 'background'>('text')
const outlineOpen = ref(!isPhone())
/** 分屏下的移动端预览：把预览正文限制成手机宽度看排版 */
const mobilePreview = ref(false)
const tocPure = ref(readTocModel())
const selectionTick = ref(0)
const lineBar = ref<{ top: number; left: number; height: number } | null>(null)
const lineBarEl = ref<HTMLElement | null>(null)
// 宽度不够时从右往左隐藏放不下的按钮
const lineBarHeadingsShown = ref(LINE_BAR_HEADINGS.length)
const lineBarMenuShown = ref(LINE_BAR_MENU.length)
const lineBarHeadings = computed(() => LINE_BAR_HEADINGS.slice(0, lineBarHeadingsShown.value))
const lineBarMenu = computed(() => LINE_BAR_MENU.slice(0, lineBarMenuShown.value))
// 分屏拖动分隔条期间隐藏空行工具条，避免它悬在半空/错位
let splitResizing = false
// 鼠标按住期间不出现空行工具条：否则会在 mouseup 之前冒出来盖住鼠标，吞掉 click
let pointerHeld = false

function onGlobalPointerDown(event: PointerEvent): void {
  // 按在工具条自身的按钮上时不算：否则工具条会在 mouseup 前被摘除，按钮收不到 click
  const target = event.target as Node | null
  pointerHeld = !(target && lineBarEl.value?.contains(target))
}

function onGlobalPointerUp(): void {
  if (!pointerHeld) return
  pointerHeld = false
  // 松开后光标已经落在空行上，这时才让工具条出现
  syncLineBar()
}
const scrollHost = ref<HTMLElement | null>(null)
let lineBarFrame = 0

let view: EditorView | null = null
let previewTimer: ReturnType<typeof setTimeout> | undefined

/** 只对可见的编辑器重新测量，隐藏时测量会触发 CodeMirror 的 measure 循环 */
function remeasure(): void {
  requestAnimationFrame(() => {
    if (!view || view.dom.clientWidth === 0) return
    view.requestMeasure()
    syncLineBar()
  })
}

const bodyEl = ref<HTMLElement | null>(null)
const SPLIT_WIDTH = 6
const LAYOUT_KEY = 'momark:layout'
const TOC_MODEL_KEY = 'momark:toc-model'

function readLayout(): { ratio: number } | null {
  if (typeof window === 'undefined') return null
  try {
    const parsed = JSON.parse(window.localStorage.getItem(LAYOUT_KEY) ?? 'null')
    if (!parsed) return null
    return {
      ratio: Math.max(0.15, Math.min(0.85, Number(parsed.ratio) || 0.5))
    }
  } catch {
    return null
  }
}

const storedLayout = readLayout()
const splitRatio = ref(storedLayout?.ratio ?? 0.5)
const editorPaneStyle = computed(() =>
  props.state.mode === 'split'
    ? { flexGrow: splitRatio.value, flexBasis: '0px' }
    : { flexGrow: 1, flexBasis: '0px' }
)
const previewPaneStyle = computed(() =>
  props.state.mode === 'split'
    ? { flexGrow: 1 - splitRatio.value, flexBasis: '0px' }
    : { flexGrow: 1, flexBasis: '0px' }
)

function saveLayout(): void {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(
      LAYOUT_KEY,
      JSON.stringify({ ratio: splitRatio.value })
    )
  } catch {
    /* 本地存储不可用时忽略 */
  }
}

/** 编辑器皮肤（仿 Cherry 主题菜单），挂在窗口根节点，主题 css 用 :has 命中外壳生效 */
const EDITOR_THEMES = [
  { id: 'default', label: '亮色' },
  { id: 'dark', label: '暗黑' },
  { id: 'mist', label: '晨雾' },
  { id: 'sakura', label: '樱云' },
  { id: 'green', label: '清新' },
  { id: 'warm', label: '护眼' }
] as const

const EDITOR_THEME_KEY = 'momark-editor-theme'

function readEditorTheme(): string {
  if (typeof window === 'undefined') return 'default'
  try {
    return window.localStorage.getItem(EDITOR_THEME_KEY) || 'default'
  } catch {
    return 'default'
  }
}

const editorTheme = ref(readEditorTheme())
const themeMenuOpen = ref(false)

/** 主题切换时皮肤跟着换：暗黑对应暗黑皮肤，回到浅色则回亮色皮肤；菜单里六套皮肤始终可选 */
watch(
  () => props.theme,
  (theme, prev) => {
    if (theme === 'dark') {
      editorTheme.value = 'dark'
      return
    }
    if (prev === 'dark' || editorTheme.value === 'dark') editorTheme.value = 'default'
  },
  { immediate: true }
)

function toggleThemeMenu(): void {
  themeMenuOpen.value = !themeMenuOpen.value
  if (themeMenuOpen.value) codeMenuOpen.value = false
}

function pickTheme(id: string): void {
  editorTheme.value = id
  try {
    window.localStorage.setItem(EDITOR_THEME_KEY, id)
  } catch {
    /* 本地存储不可用时忽略 */
  }
  themeMenuOpen.value = false
}

/** 代码高亮主题对：浅色/深色成对配置，预览里随 data-theme 自动切换 */
const CODE_THEME_PAIRS = [
  { id: 'github', label: 'GitHub', light: 'github-light', dark: 'github-dark' },
  { id: 'dimmed', label: 'GitHub Dimmed', light: 'github-light', dark: 'github-dark-dimmed' },
  { id: 'one', label: 'One', light: 'one-light', dark: 'one-dark-pro' },
  { id: 'vitesse', label: 'Vitesse', light: 'vitesse-light', dark: 'vitesse-dark' },
  { id: 'catppuccin', label: 'Catppuccin', light: 'catppuccin-latte', dark: 'catppuccin-macchiato' },
  { id: 'material', label: 'Material', light: 'material-theme-lighter', dark: 'material-theme-ocean' },
  { id: 'rosepine', label: 'Rosé Pine', light: 'rose-pine-dawn', dark: 'rose-pine-moon' },
  { id: 'everforest', label: 'Everforest', light: 'everforest-light', dark: 'everforest-dark' }
]

const CODE_THEME_KEY = 'momark-code-theme'

function readCodeTheme(): string {
  if (typeof window === 'undefined') return 'github'
  try {
    const id = window.localStorage.getItem(CODE_THEME_KEY)
    return CODE_THEME_PAIRS.some((t) => t.id === id) ? (id as string) : 'github'
  } catch {
    return 'github'
  }
}

const codeTheme = ref(readCodeTheme())
const codeMenuOpen = ref(false)

function toggleCodeMenu(): void {
  codeMenuOpen.value = !codeMenuOpen.value
  if (codeMenuOpen.value) themeMenuOpen.value = false
}

function pickCodeTheme(id: string): void {
  codeTheme.value = id
  try {
    window.localStorage.setItem(CODE_THEME_KEY, id)
  } catch {
    /* 本地存储不可用时忽略 */
  }
  codeMenuOpen.value = false
  // 所见模式下的代码块按主题缓存了高亮 HTML，换主题要清缓存并重建装饰
  clearWysiwygRenderCache()
  if (props.state.mode === 'wysiwyg') applyWysiwygMode('wysiwyg')
  void refreshPreview()
}

function currentCodeThemePair(): { light: string; dark: string } {
  const pair = CODE_THEME_PAIRS.find((t) => t.id === codeTheme.value) ?? CODE_THEME_PAIRS[0]
  return { light: pair.light, dark: pair.dark }
}

/** 用户是否在工具栏里手动选过代码主题（选过就以本地偏好为准） */
function hasStoredCodeTheme(): boolean {
  if (typeof window === 'undefined') return false
  try {
    return window.localStorage.getItem(CODE_THEME_KEY) !== null
  } catch {
    return false
  }
}

/** 编辑器渲染参数：宿主 options 覆盖内置默认值，extra 优先级最高 */
function resolveRenderOptions(extra: Partial<MomarkOptions> = {}): MomarkOptions {
  const base = props.options ?? {}
  const pair =
    base.codeTheme && !hasStoredCodeTheme()
      ? { ...currentCodeThemePair(), ...base.codeTheme }
      : currentCodeThemePair()
  return {
    allowHtml: true,
    // 编辑器信任作者输入：放行 style 注入与 iframe 嵌入，其余危险标签仍被净化层拦截
    htmlWhiteList: ['style', 'iframe'],
    drawioBaseUrl: DRAWIO_BASE_URL,
    abcjsUrl: ABCJS_URL,
    graphvizUrl: GRAPHVIZ_URL,
    echartsUrl: ECHARTS_URL,
    jszipUrl: JSZIP_URL,
    docxPreviewUrl: DOCX_PREVIEW_URL,
    xlsxUrl: XLSX_URL,
    pptxPreviewUrl: PPTX_PREVIEW_URL,
    ...base,
    ...extra,
    codeTheme: pair
  }
}

/** enhance 只认资源地址与 drawio 编辑开关 */
function resolveEnhanceOptions(
  extra: Partial<MomarkEnhanceOptions> = {}
): MomarkEnhanceOptions {
  const base = props.options ?? {}
  return {
    drawioBaseUrl: base.drawioBaseUrl ?? DRAWIO_BASE_URL,
    abcjsUrl: base.abcjsUrl ?? ABCJS_URL,
    graphvizUrl: base.graphvizUrl ?? GRAPHVIZ_URL,
    echartsUrl: base.echartsUrl ?? ECHARTS_URL,
    jszipUrl: base.jszipUrl ?? JSZIP_URL,
    docxPreviewUrl: base.docxPreviewUrl ?? DOCX_PREVIEW_URL,
    xlsxUrl: base.xlsxUrl ?? XLSX_URL,
    pptxPreviewUrl: base.pptxPreviewUrl ?? PPTX_PREVIEW_URL,
    ...extra
  }
}

/** 仿 Cherry：目录展开/收起模型存入 localStorage；默认与官网一致为收起刻度条 */
function readTocModel(): boolean {
  if (typeof window === 'undefined') return true
  return window.localStorage.getItem(TOC_MODEL_KEY) !== 'full'
}

function saveTocModel(pure: boolean): void {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(TOC_MODEL_KEY, pure ? 'pure' : 'full')
  } catch {
    /* 本地存储不可用时忽略 */
  }
}

const frameStyle = computed(() => {
  const state = props.state
  if (state.minimized) {
    return {
      left: `${state.x}px`,
      top: `${state.y}px`,
      width: `${state.width}px`,
      height: '40px',
      zIndex: state.z
    }
  }
  if (state.maximized) {
    return { left: '0px', top: '0px', width: '100%', height: '100%', zIndex: state.z }
  }
  return {
    left: `${state.x}px`,
    top: `${state.y}px`,
    width: `${state.width}px`,
    height: `${state.height}px`,
    zIndex: state.z
  }
})

const headingLevel = computed(() => {
  selectionTick.value
  if (!view) return 0
  const { from } = view.state.selection.main
  const text = view.state.doc.lineAt(from).text
  return /^(#{1,6})\s/.exec(text)?.[1].length ?? 0
})

interface OutlineItem {
  level: number
  text: string
  line: number
  id: string
}

/**
 * 源码兜底扫描：只有预览还没渲染出标题时才用。
 * 围栏代码块必须按 CommonMark 匹配同字符、同长度的闭合围栏，
 * 否则 ``` 出现在代码示例里会把后续标题全部误判成代码。
 */
function scanOutline(content: string): OutlineItem[] {
  const items: OutlineItem[] = []
  let fence: { char: string; length: number } | null = null
  content.split('\n').forEach((line, index) => {
    if (fence) {
      const closed = /^ {0,3}(`{3,}|~{3,})\s*$/.exec(line)
      if (closed && closed[1][0] === fence.char && closed[1].length >= fence.length) fence = null
      return
    }
    const opened = /^ {0,3}(`{3,}|~{3,})(.*)$/.exec(line)
    if (opened && !(opened[1][0] === '`' && opened[2].includes('`'))) {
      fence = { char: opened[1][0], length: opened[1].length }
      return
    }
    const matched = /^(#{1,6})\s+(.+?)\s*#*\s*$/.exec(line)
    if (matched) {
      items.push({ level: matched[1].length, text: matched[2], line: index + 1, id: '' })
    }
  })
  return items
}

/** 预览区渲染出的标题才是目录的唯一真相：行号与 DOM id 都能直接用来跳转 */
const renderedOutline = ref<OutlineItem[]>([])

function collectRenderedOutline(): OutlineItem[] {
  const root = previewEl.value
  if (!root) return []
  const items: OutlineItem[] = []
  root.querySelectorAll<HTMLElement>('h1,h2,h3,h4,h5,h6').forEach((heading) => {
    const line = Number.parseInt(heading.dataset.line ?? '', 10)
    if (!Number.isFinite(line) || line <= 0) return
    const clone = heading.cloneNode(true) as HTMLElement
    clone.querySelectorAll('.header-anchor').forEach((anchor) => anchor.remove())
    const text = (clone.textContent ?? '').replace(/\s+/g, ' ').trim()
    if (!text) return
    items.push({ level: Number(heading.tagName.slice(1)), text, line, id: heading.id })
  })
  return items
}

const outline = computed(() =>
  renderedOutline.value.length ? renderedOutline.value : scanOutline(props.doc.content)
)

const activeOutlineLine = computed(() => {
  selectionTick.value
  if (!view) return 0
  const current = view.state.doc.lineAt(view.state.selection.main.from).number
  let active = 0
  for (const item of outline.value) {
    if (item.line <= current) active = item.line
    else break
  }
  return active
})

/** 仿 Cherry 的 scroll spy：预览区可见时按滚动位置高亮，否则跟随光标 */
const tocActiveLine = ref(0)
const currentTocLine = computed(() => {
  const previewVisible =
    (props.state.mode === 'split' || props.state.mode === 'preview') && previewPaneEl.value
  // 编辑模式：滚动时用 scroll spy 的行号，切回光标位置后（spy 清零）再跟随光标
  if (previewVisible || tocActiveLine.value > 0) return tocActiveLine.value
  void selectionTick.value
  return activeOutlineLine.value
})

function updateTocCurrent(): void {
  const container = previewPaneEl.value
  const prose = previewEl.value
  if (!container || !prose || container.clientWidth === 0) return
  const minY = container.getBoundingClientRect().top
  const heads = prose.querySelectorAll<HTMLElement>('h1,h2,h3,h4,h5,h6')
  let index = 0
  for (; index < heads.length; index++) {
    if (heads[index].getBoundingClientRect().top > minY + 20) break
  }
  const target = index > 0 ? heads[index - 1] : heads[0]
  tocActiveLine.value = target ? Number(target.dataset.line || 0) : 0
}

/** 纯编辑模式：按编辑区顶部可见行做 scroll spy，目录跟着正文走 */
function currentEditorTopLine(): number {
  const editorView = view
  if (!editorView) return 0
  const top = Math.max(0, editorView.scrollDOM.scrollTop + 16)
  return editorView.state.doc.lineAt(editorView.lineBlockAtHeight(top).from).number
}

/** 预览区顶部对应的源码行号（浮点）：按顶层块的行号插值，比只认标题更细 */
function currentPreviewTopLinePrecise(): number {
  const pane = previewPaneEl.value
  const anchors = previewLineAnchors()
  if (!pane || !anchors.length) return 0
  const top = pane.scrollTop
  if (top <= anchors[0].preview) return anchors[0].line
  for (let index = 1; index < anchors.length; index += 1) {
    const prev = anchors[index - 1]
    const next = anchors[index]
    if (top <= next.preview) {
      const span = next.preview - prev.preview
      const ratio = span > 0 ? (top - prev.preview) / span : 0
      return prev.line + ratio * (next.line - prev.line)
    }
  }
  return anchors[anchors.length - 1].line
}

function currentPreviewTopLine(): number {
  return Math.round(currentPreviewTopLinePrecise())
}

function updateEditorTocCurrent(): void {
  const mode = props.state.mode
  if (!view || (mode !== 'edit' && mode !== 'wysiwyg')) return
  const line = currentEditorTopLine()
  let active = outline.value[0]?.line ?? 0
  for (const item of outline.value) {
    if (item.line <= line) active = item.line
    else break
  }
  tocActiveLine.value = active
}

/** 把预览区定位到指定源码行：按顶层块的行号插值，用于切换模式时补齐隐藏侧的位置 */
function scrollPreviewToLine(line: number): void {
  const pane = previewPaneEl.value
  const anchors = previewLineAnchors()
  if (!pane || !line || !anchors.length) return
  const last = anchors[anchors.length - 1]
  let top = last.preview
  if (line <= anchors[0].line) {
    top = anchors[0].preview
  } else if (line < last.line) {
    for (let index = 1; index < anchors.length; index += 1) {
      const prev = anchors[index - 1]
      const next = anchors[index]
      if (line <= next.line) {
        const span = next.line - prev.line
        const ratio = span > 0 ? (line - prev.line) / span : 0
        top = prev.preview + ratio * (next.preview - prev.preview)
        break
      }
    }
  }
  const max = Math.max(0, pane.scrollHeight - pane.clientHeight)
  applyScroll(pane, Math.max(0, Math.min(max, top)))
  updateTocCurrent()
}

function nextFrame(): Promise<void> {
  return new Promise((resolve) => {
    requestAnimationFrame(() => requestAnimationFrame(() => resolve()))
  })
}

let editorScrollToken = 0

/** 超过 1 万行的长文档，跳转动画又慢又晃，直接定位 */
const SCROLL_ANIMATION_MAX_LINES = 10000

function canAnimateJump(): boolean {
  const lines = view?.state.doc.lines ?? 0
  return lines > 0 && lines <= SCROLL_ANIMATION_MAX_LINES
}

/** 编辑区滚动动画：rAF 缓动，动画期间计入同步锁 */
function animateScrollTop(
  el: HTMLElement,
  target: number,
  cancelled: () => boolean
): Promise<void> {
  const to = Math.max(0, target)
  const from = el.scrollTop
  const distance = to - from
  if (Math.abs(distance) < 2) return Promise.resolve()
  smoothScrollLocks += 1
  return new Promise<void>((resolve) => {
    const duration = Math.min(600, 200 + Math.abs(distance) * 0.12)
    const startAt = performance.now()
    const finish = (): void => {
      smoothScrollLocks = Math.max(0, smoothScrollLocks - 1)
      resolve()
    }
    const tick = (now: number): void => {
      if (cancelled()) {
        finish()
        return
      }
      const t = Math.min(1, (now - startAt) / duration)
      // easeOutCubic
      el.scrollTop = from + distance * (1 - Math.pow(1 - t, 3))
      if (t < 1) {
        requestAnimationFrame(tick)
      } else {
        el.scrollTop = to
        finish()
      }
    }
    requestAnimationFrame(tick)
  })
}

/**
 * 大文档里 CodeMirror 的未测量区域高度是按平均值估算的，直接算位置会落偏几千行。
 * 短文档：按估算位置做滚动动画，到位后用目标行的真实渲染坐标补齐偏差。
 * 长文档：不做动画，先 scrollIntoView，再反复用渲染坐标 / 最新估算逼近。
 */
async function scrollEditorToPos(pos: number, animate = true): Promise<void> {
  const editorView = view
  if (!editorView) return
  const token = (editorScrollToken += 1)
  const aborted = (): boolean => view !== editorView || token !== editorScrollToken

  if (animate && canAnimateJump()) {
    for (let leg = 0; leg < 3; leg += 1) {
      const desired = Math.max(0, editorView.lineBlockAt(pos).top - 16)
      await animateScrollTop(editorView.scrollDOM, desired, aborted)
      if (aborted()) return
      await nextFrame()
      if (aborted()) return
      const coords = editorView.coordsAtPos(pos)
      if (!coords) continue
      const scrollerTop = editorView.scrollDOM.getBoundingClientRect().top
      const offset = coords.top - (scrollerTop + 16)
      if (Math.abs(offset) <= 2) return
      await animateScrollTop(editorView.scrollDOM, editorView.scrollDOM.scrollTop + offset, aborted)
      return
    }
    return
  }

  editorView.dispatch({ effects: EditorView.scrollIntoView(pos, { y: 'start', yMargin: 16 }) })
  for (let attempt = 0; attempt < 6; attempt += 1) {
    await nextFrame()
    if (aborted()) return
    const coords = editorView.coordsAtPos(pos)
    if (coords) {
      const scrollerTop = editorView.scrollDOM.getBoundingClientRect().top
      const offset = coords.top - (scrollerTop + 16)
      if (Math.abs(offset) <= 2) return
      editorView.scrollDOM.scrollTop += offset
      continue
    }
    // 目标行还没进入渲染窗口：用刷新过的高度估算继续靠近
    const desired = Math.max(0, editorView.lineBlockAt(pos).top - 16)
    if (Math.abs(desired - editorView.scrollDOM.scrollTop) <= 2) return
    editorView.scrollDOM.scrollTop = desired
  }
}

/** 把编辑区立即定位到指定行，用于从预览模式切回编辑 / 分屏 */
function scrollEditorToLine(line: number): void {
  const editorView = view
  if (!editorView || !line) return
  const target = editorView.state.doc.line(Math.min(Math.max(1, line), editorView.state.doc.lines))
  editorView.dispatch({ selection: { anchor: target.from } })
  tocActiveLine.value = target.number
  void scrollEditorToPos(target.from, false)
}

function setTocPure(pure: boolean): void {
  // 手机端目录是抽屉：点「收起」直接关掉，不进入刻度态
  if (isPhone()) {
    outlineOpen.value = false
    return
  }
  tocPure.value = pure
  saveTocModel(pure)
}

/** 复制当前 Markdown 源文 */
async function copyContent(): Promise<void> {
  try {
    await navigator.clipboard.writeText(props.doc.content)
    statusText.value = '已复制'
  } catch {
    statusText.value = '复制失败'
  }
}

function scrollToTop(): void {
  if (view) smoothScrollEl(view.scrollDOM, 0)
  if (previewPaneEl.value) smoothScrollEl(previewPaneEl.value, 0)
}

function toggleFullscreen(): void {
  const win = editorEl.value?.closest('.momark-window') as HTMLElement | null
  if (!document.fullscreenElement) {
    void win?.requestFullscreen?.()
  } else {
    void document.exitFullscreen?.()
  }
}

function canvasRect(): DOMRect | null {
  const canvas = editorEl.value?.closest('.momark-canvas') as HTMLElement | null
  return canvas?.getBoundingClientRect() ?? null
}

/**
 * 块的比对签名：按标签、属性、子节点递归序列化，data-line 这类行号属性变化不算内容变化。
 * 不能只看 textContent：图片 src、链接 href、任务清单勾选状态都藏在子节点的属性里，
 * 只比文本会让这些更新被误判成「块没变」，预览就一直停在旧内容。
 */
function previewNodeKey(node: Node): string {
  if (node.nodeType !== Node.ELEMENT_NODE) {
    return `#${node.nodeType}\u0000${node.textContent ?? ''}`
  }
  const el = node as Element
  const parts: string[] = [`<${el.tagName}`]
  for (const attr of Array.from(el.attributes)) {
    // 行号随编辑行数变化，不代表块内容变了
    if (attr.name === 'data-line') continue
    parts.push(`\u0001${attr.name}=${attr.value}`)
  }
  parts.push('>')
  for (const child of Array.from(el.childNodes)) parts.push(previewNodeKey(child))
  parts.push(`</${el.tagName}>`)
  return parts.join('')
}

/** 每个预览块插入时的原始渲染签名；增强层注入的属性（懒加载、缩放标记等）不参与比对 */
const previewBlockKeys = new WeakMap<Node, string>()

function storedPreviewKey(node: Node): string {
  return previewBlockKeys.get(node) ?? previewNodeKey(node)
}

/** 求新旧块序列的公共子序列，用来定位哪些块可以原样保留 */
function matchPreviewNodes(oldKeys: string[], nextKeys: string[]): Array<[number, number]> {
  const n = oldKeys.length
  const m = nextKeys.length
  const dp: number[][] = Array.from({ length: n + 1 }, () => new Array<number>(m + 1).fill(0))
  for (let i = n - 1; i >= 0; i--) {
    for (let j = m - 1; j >= 0; j--) {
      dp[i][j] = oldKeys[i] === nextKeys[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1])
    }
  }
  const pairs: Array<[number, number]> = []
  let i = 0
  let j = 0
  while (i < n && j < m) {
    if (oldKeys[i] === nextKeys[j]) {
      pairs.push([i, j])
      i++
      j++
    } else if (dp[i + 1][j] >= dp[i][j + 1]) {
      i++
    } else {
      j++
    }
  }
  return pairs
}

function syncPreviewAttributes(target: Node, source: Node): void {
  if (target.nodeType !== Node.ELEMENT_NODE || source.nodeType !== Node.ELEMENT_NODE) return
  const from = target as Element
  const to = source as Element
  for (const attr of Array.from(to.attributes)) {
    if (from.getAttribute(attr.name) !== attr.value) from.setAttribute(attr.name, attr.value)
  }
  for (const attr of Array.from(from.attributes)) {
    if (!to.hasAttribute(attr.name)) from.removeAttribute(attr.name)
  }
}

/**
 * 预览区增量更新：只替换真正变化的块，其余块保留原 DOM 节点。
 * 整棵 innerHTML 会把图片、图表、iframe 全部重建，还会让滚动位置乱跳。
 */
function patchPreviewDom(nextHtml: string): void {
  const root = previewEl.value
  if (!root) return
  const template = document.createElement('template')
  template.innerHTML = nextHtml
  const nextNodes = Array.from(template.content.childNodes)
  const oldNodes = Array.from(root.childNodes)
  const nextKeys = nextNodes.map(previewNodeKey)
  const oldKeys = oldNodes.map(storedPreviewKey)
  const pairs =
    oldNodes.length * nextNodes.length <= 250000
      ? matchPreviewNodes(oldKeys, nextKeys)
      : []
  // 结构完全对得上时只同步属性，节点一个都不动
  if (nextNodes.length === oldNodes.length && pairs.length === nextNodes.length) {
    for (const [oldIndex, newIndex] of pairs) syncPreviewAttributes(oldNodes[oldIndex], nextNodes[newIndex])
    return
  }
  const matches = new Map<number, number>()
  for (const [oldIndex, newIndex] of pairs) matches.set(newIndex, oldIndex)
  const fragment = document.createDocumentFragment()
  for (let index = 0; index < nextNodes.length; index++) {
    const oldIndex = matches.get(index)
    if (oldIndex === undefined) {
      fragment.appendChild(nextNodes[index])
      previewBlockKeys.set(nextNodes[index], nextKeys[index])
      continue
    }
    const oldNode = oldNodes[oldIndex]
    syncPreviewAttributes(oldNode, nextNodes[index])
    fragment.appendChild(oldNode)
  }
  root.replaceChildren(fragment)
}

/** 所见模式的单块渲染：与预览共用 core 管线（Shiki 代码高亮 / mermaid 等图表） */
async function renderWysiwygBlock(source: string): Promise<string> {
  const instance = await renderer
  const result = await instance.render(
    source,
    resolveRenderOptions({ drawioEditable: false })
  )
  return result.html
}

function enhanceWysiwygBlock(root: HTMLElement): void {
  enhance(root, resolveEnhanceOptions({ drawioEditable: false }))
}

async function refreshPreview(): Promise<void> {
  const instance = await renderer
  // 只有后台编辑器允许点击编辑 draw.io 图表，前台渲染不显示编辑入口
  const result = await instance.render(
    props.doc.content,
    resolveRenderOptions({ drawioEditable: true })
  )
  // 重渲染会把预览滚动位置顶回顶部，先记下来，渲染完再放回去，避免输入时预览上下抽动
  const previewPane = previewPaneEl.value
  const keepScrollTop = previewPane?.scrollTop ?? 0
  html.value = result.html
  patchPreviewDom(result.html)
  renderedOutline.value = collectRenderedOutline()
  stats.value = result.stats
  invalidateScrollAnchors()
  if (props.doc.title.startsWith('未命名') && result.title && result.title !== '未命名文稿') {
    emit('update:title', result.title)
  }
  emit('preview', { html: result.html, stats: result.stats })
  await nextTick()
  if (previewPane && keepScrollTop > 0 && Math.abs(previewPane.scrollTop - keepScrollTop) > 1) {
    applyScroll(previewPane, keepScrollTop)
  }
  if (previewEl.value && previewEl.value.clientWidth > 0) {
    enhance(previewEl.value, resolveEnhanceOptions({ drawioEditable: true }))
  }
  updateTocCurrent()
}

function schedulePreview(): void {
  clearTimeout(previewTimer)
  previewTimer = setTimeout(() => {
    void refreshPreview()
  }, 160)
}

/** draw.io 编辑器保存后：代码块更新 XML，图片则同时更新缩略图 */
function onDrawioSave(event: Event): void {
  const detail = (
    event as CustomEvent<{ kind?: string; xml?: string; image?: string; index?: number }>
  ).detail
  if (!detail || typeof detail.xml !== 'string' || typeof detail.index !== 'number') return
  const next =
    detail.kind === 'image' && detail.image
      ? replaceDrawioImage(props.doc.content, detail.index, detail.image, detail.xml)
      : replaceDrawioBlock(props.doc.content, detail.index, detail.xml)
  if (next !== props.doc.content) emit('update:content', next)
}

function mountEditor(): void {
  if (!editorEl.value) return
  view?.destroy()
  setWysiwygRenderers(renderWysiwygBlock, enhanceWysiwygBlock)
  view = new EditorView({
    parent: editorEl.value,
    state: EditorState.create({
      doc: props.doc.content.replace(/^\uFEFF/, ''),
      extensions: [
        keymap.of([
          {
            key: 'Mod-s',
            preventDefault: true,
            run: () => {
              void handleSave()
              return true
            }
          },
          { key: 'Mod-b', preventDefault: true, run: () => shortcut('bold') },
          { key: 'Mod-i', preventDefault: true, run: () => shortcut('italic') },
          { key: 'Mod-k', preventDefault: true, run: () => shortcut('link') },
          { key: 'Mod-Shift-x', preventDefault: true, run: () => shortcut('strike') }
        ]),
        basicSetup,
        markdownCompartment.of(
          props.state.mode === 'wysiwyg'
            ? markdown({ base: markdownLanguage, extensions: [accordionExt] })
            : markdown()
        ),
        wysiwygCompartment.of(props.state.mode === 'wysiwyg' ? wysiwyg : []),
        syntaxHighlighting(markdownHighlight),
        EditorView.lineWrapping,
        collapseLongData(),
        placeholderExtension(props.placeholder),
        EditorView.contentAttributes.of({ 'aria-label': 'Markdown 编辑器' }),
        EditorView.updateListener.of((update) => {
          if (update.selectionSet || update.docChanged) selectionTick.value += 1
          if (update.selectionSet || update.docChanged || update.focusChanged) syncLineBar()
          // 编辑模式里动了光标，目录高亮交回给光标，而不是沿用滚动 spy 的旧行号
          if (update.selectionSet && (props.state.mode === 'edit' || props.state.mode === 'wysiwyg')) tocActiveLine.value = 0
          if (update.selectionSet || update.focusChanged) {
            // 有选区时不再叠加高亮当前行，避免双击后下一行也像被激活
            const hasSelection = update.state.selection.ranges.some((range) => !range.empty)
            update.view.dom.classList.toggle('has-selection', hasSelection)
          }
          if (!update.docChanged) return
          const text = update.state.doc.toString()
          if (text !== props.doc.content) emit('update:content', text)
        })
      ]
    })
  })
  scrollHost.value = view.scrollDOM
  view.scrollDOM.addEventListener('scroll', onEditorScroll, { passive: true })
  view.scrollDOM.addEventListener('wheel', releaseScrollSync, { passive: true })
}

/** 所见模式装饰层开关：随模式切换热插拔，不影响其它模式 */
const wysiwygCompartment = new Compartment()
/** 所见模式下解析器切到 GFM（表格/删除线/任务/上下标）；其它模式保持原 Commonmark */
const markdownCompartment = new Compartment()

function applyWysiwygMode(mode: MomarkViewMode): void {
  const on = mode === 'wysiwyg'
  view?.dispatch({
    effects: [
      wysiwygCompartment.reconfigure(on ? wysiwyg : []),
      markdownCompartment.reconfigure(
        on ? markdown({ base: markdownLanguage, extensions: [accordionExt] }) : markdown()
      )
    ]
  })
}

/* ---------- 空行快捷格式条：光标停在空行时浮出 ---------- */

/** 空行快捷操作：直接复用工具条里的格式 / 插入能力 */
function formatEmptyLine(kind: EmptyLineFormat): void {
  switch (kind) {
    case 'h1':
      toggleHeading(1)
      break
    case 'h2':
      toggleHeading(2)
      break
    case 'h3':
      toggleHeading(3)
      break
    case 'task':
      togglePrefix('- [ ] ')
      break
    case 'quote':
      togglePrefix('> ')
      break
    case 'table':
      insertTable(3, 3)
      break
    case 'code':
      insertCodeBlock()
      break
  }
  syncLineBar()
}

function updateLineBar(): void {
  const editorView = view
  const pane = editorEl.value?.getBoundingClientRect()
  if (
    !editorView ||
    !pane ||
    pointerHeld ||
    !editorView.hasFocus ||
    props.state.mode === 'preview' ||
    splitResizing
  ) {
    lineBar.value = null
    return
  }
  const { head, empty } = editorView.state.selection.main
  const line = editorView.state.doc.lineAt(head)
  // 和 Cherry 的 FloatMenu 一致：只要光标在完全空白的空行上就出现（空文档首行也算）
  if (!empty || line.text.length > 0) {
    lineBar.value = null
    return
  }
  const coords = editorView.coordsAtPos(head)
  if (!coords || coords.bottom < pane.top || coords.top > pane.bottom) {
    lineBar.value = null
    return
  }
  // 坐标换算到 .cm-scroller 内容坐标系，工具条随编辑器滚动，始终贴在空行里
  const scroller = editorView.scrollDOM
  const scrollerRect = scroller.getBoundingClientRect()
  // 用整行 DOM 的高度而不是光标矩形：空行的光标 rect 往往比行盒矮，会导致高亮撑不满整行
  const domPos = editorView.domAtPos(head)
  let lineEl: HTMLElement | null =
    domPos.node.nodeType === Node.ELEMENT_NODE
      ? (domPos.node as HTMLElement)
      : domPos.node.parentElement
  while (lineEl && !lineEl.classList.contains('cm-line')) lineEl = lineEl.parentElement
  const lineRect = lineEl?.getBoundingClientRect()
  const barLeft = Math.round(coords.left - scrollerRect.left + scroller.scrollLeft + 56)
  // 先按全量渲染，渲染后按可用宽度决定隐藏最右侧放不下的按钮
  lineBarHeadingsShown.value = LINE_BAR_HEADINGS.length
  lineBarMenuShown.value = LINE_BAR_MENU.length
  lineBar.value = {
    top: Math.floor(
      (lineRect?.top ?? coords.top) - scrollerRect.top + scroller.scrollTop
    ),
    // 和 Cherry 一样在行首留出一段距离，保证光标不被盖住
    left: barLeft,
    height: Math.ceil(lineRect?.height ?? coords.bottom - coords.top)
  }
  const barLimit = scroller.clientWidth - barLeft - 6
  requestAnimationFrame(() => fitLineBar(barLimit))
}

/** 放不下的按钮整颗隐藏（不是裁切），从右往左依次隐藏 */
function fitLineBar(limit: number): void {
  const el = lineBarEl.value
  if (!el || !lineBar.value) return
  const children = Array.from(el.children) as HTMLElement[]
  let fit = 0
  for (const child of children) {
    if (child.offsetLeft + child.offsetWidth <= limit) fit++
    else break
  }
  if (fit >= children.length) return
  if (fit === 0) {
    lineBar.value = null
    return
  }
  lineBarHeadingsShown.value = Math.min(LINE_BAR_HEADINGS.length, fit)
  lineBarMenuShown.value = Math.max(0, fit - LINE_BAR_HEADINGS.length - 1)
}

function syncLineBar(): void {
  if (lineBarFrame) cancelAnimationFrame(lineBarFrame)
  lineBarFrame = requestAnimationFrame(() => {
    lineBarFrame = 0
    updateLineBar()
  })
}

/* ---------- 分屏滚动同步（按源码行建立锚点，四种模式之间切换也按行对齐） ---------- */

interface LineAnchor {
  line: number
  preview: number
}

let syncing = false
let syncFrame = 0
let previewAnchors: LineAnchor[] = []
let previewAnchorsAt = 0

function invalidateScrollAnchors(): void {
  previewAnchors = []
  previewAnchorsAt = 0
}

/** 预览区顶层块的（源码行号, 内容坐标 top），按行号升序；250ms 内复用，避免每帧量 DOM */
function previewLineAnchors(): LineAnchor[] {
  const now = performance.now()
  if (previewAnchors.length && now - previewAnchorsAt < 250) return previewAnchors
  const pane = previewPaneEl.value
  const prose = previewEl.value
  if (!pane || !prose || pane.clientWidth === 0) return previewAnchors
  const paneTop = pane.getBoundingClientRect().top
  const anchors: LineAnchor[] = []
  for (const child of Array.from(prose.children)) {
    if (!(child instanceof HTMLElement)) continue
    const line = Number.parseInt(child.dataset.line || '', 10)
    if (!line) continue
    anchors.push({ line, preview: child.getBoundingClientRect().top - paneTop + pane.scrollTop })
  }
  anchors.sort((a, b) => a.line - b.line)
  previewAnchors = anchors
  previewAnchorsAt = now
  return anchors
}

function applyScroll(to: HTMLElement, top: number): void {
  syncing = true
  to.scrollTop = top
  // 吞掉目标区域自身的 scroll 事件，避免两边互相拉扯
  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      syncing = false
    })
  })
}

let smoothScrollLocks = 0

/** 预览区内锚点链接（#标题）点击：平滑滚动到对应标题，替代浏览器瞬时跳转 */
function onPreviewAnchorClick(event: MouseEvent): void {
  const pane = previewPaneEl.value
  const anchor = (event.target as Element | null)?.closest<HTMLAnchorElement>('a[href^="#"]')
  if (!pane || !anchor || !pane.contains(anchor)) return
  let id = anchor.hash.slice(1)
  try {
    id = decodeURIComponent(id)
  } catch {
    /* 编码异常就按原文匹配 */
  }
  if (!id) return
  const target = previewEl.value?.querySelector<HTMLElement>(`#${CSS.escape(id)}`)
  if (!target) return
  event.preventDefault()
  const top = target.getBoundingClientRect().top - pane.getBoundingClientRect().top + pane.scrollTop - 16
  if (props.state.mode === 'split') {
    // 分屏：预览走原生平滑滚动且不加同步锁，编辑区由滚动事件持续跟随。
    // 不能再单独给编辑区定位一次，否则预览动画结束后联动校准会让编辑区又滑一次。
    const to = Math.max(0, Math.min(pane.scrollHeight - pane.clientHeight, top))
    if (canAnimateJump()) pane.scrollTo({ top: to, behavior: 'smooth' })
    else pane.scrollTop = to
  } else {
    smoothScrollEl(pane, top)
  }
}

/** 大纲跳转用：平滑滚动某个面板，动画期间屏蔽双向同步；超长文档直接定位 */
function smoothScrollEl(el: HTMLElement, top: number): Promise<void> {
  const target = Math.max(0, Math.min(el.scrollHeight - el.clientHeight, top))
  const distance = Math.abs(target - el.scrollTop)
  if (distance < 2) {
    el.scrollTop = target
    return Promise.resolve()
  }
  if (!canAnimateJump()) {
    applyScroll(el, target)
    return Promise.resolve()
  }
  smoothScrollLocks += 1
  return new Promise<void>((resolve) => {
    let timer = 0
    const finish = (): void => {
      window.clearTimeout(timer)
      el.removeEventListener('scrollend', finish)
      smoothScrollLocks = Math.max(0, smoothScrollLocks - 1)
      updateTocCurrent()
      resolve()
    }
    // scrollend 精确收尾，老浏览器按距离估个时长兜底
    el.addEventListener('scrollend', finish, { once: true })
    el.scrollTo({ top: target, behavior: 'smooth' })
    timer = window.setTimeout(finish, 300 + Math.min(900, distance * 0.6))
  })
}

/** 只改滚动位置、不动光标：分屏时预览滚动联动编辑区用（保留行内小数，滚动更顺） */
function scrollEditorToLineQuiet(line: number): void {
  const editorView = view
  if (!editorView || !line) return
  const doc = editorView.state.doc
  const value = Math.min(Math.max(1, line), doc.lines)
  const base = Math.min(Math.floor(value), doc.lines)
  const top = editorView.lineBlockAt(doc.line(base).from).top
  const next = base < doc.lines ? editorView.lineBlockAt(doc.line(base + 1).from).top : top
  const max = Math.max(0, editorView.scrollDOM.scrollHeight - editorView.scrollDOM.clientHeight)
  applyScroll(editorView.scrollDOM, Math.max(0, Math.min(max, top + (value - base) * (next - top))))
}

function syncScroll(source: 'editor' | 'preview'): void {
  if (props.state.mode !== 'split' || syncing || smoothScrollLocks > 0) return
  const scroller = view?.scrollDOM
  const pane = previewPaneEl.value
  if (!scroller || !pane) return
  const from = source === 'editor' ? scroller : pane
  const to = source === 'editor' ? pane : scroller
  const fromMax = from.scrollHeight - from.clientHeight
  const toMax = to.scrollHeight - to.clientHeight
  if (fromMax <= 1 || toMax <= 1) return

  if (from.scrollTop <= 1) {
    applyScroll(to, 0)
    return
  }
  if (from.scrollTop >= fromMax - 2) {
    applyScroll(to, toMax)
    return
  }

  // 按源码行对齐：两侧块高差异大时也不会像像素插值那样越滚越偏
  if (source === 'editor') scrollPreviewToLine(currentEditorTopLine())
  else scrollEditorToLineQuiet(currentPreviewTopLinePrecise())
}

function queueSync(source: 'editor' | 'preview'): void {
  if (syncing || smoothScrollLocks > 0) return
  if (syncFrame) cancelAnimationFrame(syncFrame)
  syncFrame = requestAnimationFrame(() => {
    syncFrame = 0
    syncScroll(source)
  })
}

function onEditorScroll(): void {
  queueSync('editor')
  updateEditorTocCurrent()
}

function onPreviewScroll(): void {
  queueSync('preview')
  updateTocCurrent()
}

/** 用户主动滚轮时立刻接管，不等锁定帧结束 */
function releaseScrollSync(): void {
  syncing = false
}

watch(
  () => props.doc.content,
  (value) => {
    const next = value.replace(/^\uFEFF/, '')
    if (view && view.state.doc.toString() !== next) {
      view.dispatch({ changes: { from: 0, to: view.state.doc.length, insert: next } })
    }
    invalidateScrollAnchors()
    schedulePreview()
  }
)

/* ---------- 拖动 ---------- */

let dragOrigin: { x: number; y: number; geometry: MomarkWindowGeometry } | null = null

function startDrag(event: PointerEvent): void {
  if (isPhone()) return
  if ((event.target as HTMLElement).closest('button')) return
  if (props.state.maximized) return
  dragOrigin = {
    x: event.clientX,
    y: event.clientY,
    geometry: {
      x: props.state.x,
      y: props.state.y,
      width: props.state.width,
      height: props.state.height
    }
  }
  emit('focus')
  window.addEventListener('pointermove', onDrag)
  window.addEventListener('pointerup', endDrag)
}

function onDrag(event: PointerEvent): void {
  if (!dragOrigin) return
  const canvas = canvasRect()
  const dx = event.clientX - dragOrigin.x
  const dy = event.clientY - dragOrigin.y
  const minX = -(dragOrigin.geometry.width - 160)
  const maxX = (canvas?.width ?? 900) - 160
  const maxY = (canvas?.height ?? 620) - 40
  emit('geometry', {
    x: Math.round(Math.max(minX, Math.min(maxX, dragOrigin.geometry.x + dx))),
    y: Math.round(Math.max(0, Math.min(maxY, dragOrigin.geometry.y + dy)))
  })
}

function endDrag(): void {
  dragOrigin = null
  dragging = false
  window.removeEventListener('pointermove', onDrag)
  window.removeEventListener('pointerup', endDrag)
}

/* ---------- 八向缩放 ---------- */

let resizeOrigin:
  | { x: number; y: number; dir: Handle; geometry: MomarkWindowGeometry }
  | null = null

function startResize(event: PointerEvent, dir: Handle): void {
  if (isPhone()) return
  if (props.state.maximized) return
  resizeOrigin = {
    x: event.clientX,
    y: event.clientY,
    dir,
    geometry: {
      x: props.state.x,
      y: props.state.y,
      width: props.state.width,
      height: props.state.height
    }
  }
  emit('focus')
  window.addEventListener('pointermove', onResize)
  window.addEventListener('pointerup', endResize)
}

function onResize(event: PointerEvent): void {
  if (!resizeOrigin) return
  const { dir, geometry } = resizeOrigin
  const dx = event.clientX - resizeOrigin.x
  const dy = event.clientY - resizeOrigin.y
  const canvas = canvasRect()
  const minWidth = 360
  const minHeight = 220

  let left = geometry.x
  let top = geometry.y
  let right = geometry.x + geometry.width
  let bottom = geometry.y + geometry.height

  if (dir.includes('e')) right += dx
  if (dir.includes('w')) left += dx
  if (dir.includes('s')) bottom += dy
  if (dir.includes('n')) top += dy

  if (right - left < minWidth) {
    if (dir.includes('w')) left = right - minWidth
    else right = left + minWidth
  }
  if (bottom - top < minHeight) {
    if (dir.includes('n')) top = bottom - minHeight
    else bottom = top + minHeight
  }

  if (canvas) {
    right = Math.min(right, canvas.width + 60)
    bottom = Math.min(bottom, canvas.height + 60)
    left = Math.max(left, -geometry.width + 160)
    top = Math.max(top, 0)
  }

  emit('geometry', {
    x: Math.round(left),
    y: Math.round(top),
    width: Math.round(right - left),
    height: Math.round(bottom - top)
  })
}

function endResize(): void {
  resizeOrigin = null
  window.removeEventListener('pointermove', onResize)
  window.removeEventListener('pointerup', endResize)
}

/* ---------- 编辑 / 预览宽度调节 ---------- */

let splitDrag: { startX: number; bodyWidth: number } | null = null
let splitDragHandle: HTMLElement | null = null
let splitDragPointerId = -1

function startEditorResize(event: PointerEvent): void {
  const body = bodyEl.value
  if (!body) return
  emit('focus')
  splitResizing = true
  lineBar.value = null
  splitDrag = {
    startX: event.clientX,
    bodyWidth: body.clientWidth
  }
  // 捕获指针：拖动经过预览区 iframe 时事件仍派发到分隔条，避免 iframe 吞掉 pointermove/pointerup 导致拖动失控
  const handle = event.currentTarget as HTMLElement
  handle.setPointerCapture(event.pointerId)
  splitDragPointerId = event.pointerId
  handle.addEventListener('pointermove', onSplitMove)
  handle.addEventListener('pointerup', endSplit)
  handle.addEventListener('pointercancel', endSplit)
  splitDragHandle = handle
}

function onSplitMove(event: PointerEvent): void {
  if (!splitDrag) return
  const { startX, bodyWidth } = splitDrag
  const body = bodyEl.value
  if (!body) return
  const rect = body.getBoundingClientRect()
  const available = bodyWidth - SPLIT_WIDTH
  if (available < 160) return
  const offset = event.clientX - rect.left
  splitRatio.value = Math.min(0.85, Math.max(0.15, offset / available))
}

function endSplit(): void {
  splitDrag = null
  splitResizing = false
  saveLayout()
  remeasure()
  if (splitDragHandle) {
    splitDragHandle.removeEventListener('pointermove', onSplitMove)
    splitDragHandle.removeEventListener('pointerup', endSplit)
    splitDragHandle.removeEventListener('pointercancel', endSplit)
    try {
      splitDragHandle.releasePointerCapture(splitDragPointerId)
    } catch {
      // 指针可能已释放，忽略
    }
    splitDragHandle = null
  }
}

/* ---------- 格式工具条 ---------- */

function lineRange(): { first: number; last: number } | null {
  if (!view) return null
  const { from, to } = view.state.selection.main
  return { first: view.state.doc.lineAt(from).number, last: view.state.doc.lineAt(to).number }
}

function wrapSelection(before: string, after: string, placeholder: string): void {
  if (!view) return
  const { from, to } = view.state.selection.main
  const text = view.state.sliceDoc(from, to) || placeholder
  const insert = `${before}${text}${after}`
  const anchor = from + before.length
  view.dispatch({
    changes: { from, to, insert },
    selection: { anchor, head: anchor + text.length }
  })
  view.focus()
}

function toggleHeading(level: number): void {
  if (!view) return
  const range = lineRange()
  if (!range) return
  const changes: Array<{ from: number; to: number; insert: string }> = []
  for (let n = range.first; n <= range.last; n += 1) {
    const line = view.state.doc.line(n)
    const matched = /^(#{1,6})\s+/.exec(line.text)
    const prefix = level > 0 ? `${'#'.repeat(level)} ` : ''
    if (matched) {
      changes.push({
        from: line.from,
        to: line.from + matched[0].length,
        insert: matched[1].length === level || level === 0 ? '' : prefix
      })
    } else if (level > 0) {
      changes.push({ from: line.from, to: line.from, insert: prefix })
    }
  }
  view.dispatch({ changes })
  view.focus()
}

function togglePrefix(prefix: string): void {
  if (!view) return
  const range = lineRange()
  if (!range) return
  const changes: Array<{ from: number; to: number; insert: string }> = []
  for (let n = range.first; n <= range.last; n += 1) {
    const line = view.state.doc.line(n)
    if (line.text.startsWith(prefix)) {
      changes.push({ from: line.from, to: line.from + prefix.length, insert: '' })
    } else {
      changes.push({ from: line.from, to: line.from, insert: prefix })
    }
  }
  view.dispatch({ changes })
  view.focus()
}

function toggleOrderedList(): void {
  if (!view) return
  const range = lineRange()
  if (!range) return
  const lines: Array<{ from: number; text: string }> = []
  for (let n = range.first; n <= range.last; n += 1) {
    const line = view.state.doc.line(n)
    lines.push({ from: line.from, text: line.text })
  }
  const allNumbered = lines.every((line) => /^\d+\.\s+/.test(line.text))
  const changes = lines.map((line, index) => {
    if (allNumbered) {
      const removed = /^(\d+\.\s+)/.exec(line.text)?.[0].length ?? 0
      return { from: line.from, to: line.from + removed, insert: '' }
    }
    return { from: line.from, to: line.from, insert: `${index + 1}. ` }
  })
  view.dispatch({ changes })
  view.focus()
}

function insertLink(): void {
  if (!view) return
  const { from, to } = view.state.selection.main
  const text = view.state.sliceDoc(from, to) || '链接文字'
  const url = 'https://'
  const insert = `[${text}](${url})`
  const urlStart = from + text.length + 3
  view.dispatch({
    changes: { from, to, insert },
    selection: { anchor: urlStart, head: urlStart + url.length }
  })
  view.focus()
}

function insertBlock(text: string): void {
  if (!view) return
  const { from } = view.state.selection.main
  const previous = from > 0 ? view.state.sliceDoc(from - 1, from) : '\n'
  const lead = previous === '\n' ? '' : '\n'
  const insert = `${lead}${text}\n`
  view.dispatch({ changes: { from, insert }, selection: { anchor: from + insert.length } })
  view.focus()
}

/** 插入 GitHub 风格提示块（渲染器支持 [!NOTE] 等告警） */
function insertCallout(type: string): void {
  closeDropdown()
  // 结尾多留一个空行，光标落在块外，连续插入不会嵌套进上一个提示块
  insertBlock(`> [!${type}]\n> 在这里写内容\n`)
}

/** 插入手风琴折叠块（+++ 标题 … +++），结尾只留一个换行，不额外插入空行 */
function insertAccordion(): void {
  insertBlock('+++ 点击展开\n在这里写内容\n+++')
}

/** 插入时间线（:::timeline … :::） */
function insertTimeline(): void {
  insertBlock(
    ':::timeline 发展历程\n' +
      ':: [milestone] 2024-01 项目启动\n' +
      '  第一个里程碑\n' +
      ':: [doing] 2024-06 持续迭代\n' +
      '  正在进行的工作\n' +
      ':: [todo] 未来计划\n' +
      ':::'
  )
}

/** 在时间线里插入一个节点（:: [状态] 年月 标题） */
function insertTimelineNode(status: string): void {
  closeDropdown()
  const now = new Date()
  const month = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`
  insertBlock(`:: [${status}] ${month} 标题`)
}

/** 从下拉网格插入指定行列的表格 */
function insertTableFromPicker(rows: number, cols: number): void {
  closeDropdown()
  insertTable(rows, cols)
}

function runHistory(kind: 'undo' | 'redo'): void {
  if (!view) return
  if (kind === 'undo') undo(view)
  else redo(view)
  view.focus()
}

function shortcut(id: ToolId): boolean {
  applyTool(id)
  return true
}

/** 下拉面板贴到触发按钮下方，并避免超出窗口右边界 */
async function placePanel(event?: MouseEvent): Promise<void> {
  const button = event?.currentTarget as HTMLElement | null
  const toolbar = toolbarEl.value
  if (!button || !toolbar) return
  const toolbarRect = toolbar.getBoundingClientRect()
  panelLeft.value = Math.max(4, button.getBoundingClientRect().left - toolbarRect.left)
  await nextTick()
  clampPanelToWindow()
  // 面板宽度要等一次绘制后才稳定，再兜底校正一次
  requestAnimationFrame(() => clampPanelToWindow())
}

/** 右侧碰到窗口边框时整体左移，保证面板完整可见 */
function clampPanelToWindow(): void {
  const panel = panelEl.value
  const toolbar = toolbarEl.value
  if (!panel || !toolbar) return
  const win = toolbar.closest('.momark-window') as HTMLElement | null
  const limit = (win ?? toolbar).getBoundingClientRect().right - 6
  const overflow = panel.getBoundingClientRect().right - limit
  if (overflow > 0) panelLeft.value = Math.max(4, panelLeft.value - overflow)
}

function toggleDropdown(id: DropdownId, event?: MouseEvent): void {
  externalPanel.value = null
  if (dropdown.value === id) {
    dropdown.value = null
    return
  }
  void placePanel(event)
  dropdown.value = id
}

function closeDropdown(): void {
  dropdown.value = null
}

// 任何入口打开的下拉都做一次边界校正
watch(dropdown, async (value) => {
  if (!value) return
  await nextTick()
  requestAnimationFrame(() => clampPanelToWindow())
})

/** 工具条滚到最左（复原）时，左侧固定组不再显示阴影 */
function onToolbarScroll(event: Event): void {
  closeDropdown()
  const row = event.currentTarget as HTMLElement
  toolbarScrolled.value = row.scrollLeft > 1
  measureToolbarScroll(row)
}

/** 计算滚动条轨道与滑块的尺寸（轨道从左侧固定组之后开始） */
function toolbarMetrics(row: HTMLElement): {
  trackLeft: number
  trackWidth: number
  thumbWidth: number
  maxLeft: number
  scrollable: number
} {
  const toolbar = toolbarEl.value
  const rowRect = row.getBoundingClientRect()
  // 叠加层以工具条 padding 盒为坐标原点
  const baseLeft = toolbar ? toolbar.getBoundingClientRect().left : rowRect.left
  const pin = toolbar?.querySelector<HTMLElement>('.momark-toolbar__group--pin')
  const trackLeft = pin ? Math.max(0, pin.getBoundingClientRect().right - baseLeft) : 0
  const trackWidth = Math.max(0, rowRect.right - baseLeft - trackLeft)
  const thumbWidth = Math.max(36, (trackWidth * row.clientWidth) / row.scrollWidth)
  return {
    trackLeft,
    trackWidth,
    thumbWidth,
    maxLeft: Math.max(1, trackWidth - thumbWidth),
    scrollable: Math.max(1, row.scrollWidth - row.clientWidth)
  }
}

/** 计算悬浮滚动条的长度与位置 */
function measureToolbarScroll(row: HTMLElement): void {
  toolbarOverflow.value = row.scrollWidth > row.clientWidth + 1
  if (!toolbarOverflow.value) return
  const { trackLeft, trackWidth, thumbWidth, maxLeft, scrollable } = toolbarMetrics(row)
  const ratio = row.scrollLeft / scrollable
  scrollTrackStyle.value = { left: `${trackLeft}px`, width: `${trackWidth}px` }
  scrollThumbStyle.value = {
    width: `${thumbWidth}px`,
    transform: `translateX(${maxLeft * ratio}px)`
  }
}

let toolbarObserver: ResizeObserver | null = null

function bindToolbarObserver(): void {
  toolbarObserver?.disconnect()
  const row = toolbarRowEl.value
  if (!row) return
  toolbarObserver = new ResizeObserver(() => measureToolbarScroll(row))
  toolbarObserver.observe(row)
  measureToolbarScroll(row)
}

/** 拖动悬浮滚动条带动工具条横向滚动 */
function startThumbDrag(event: PointerEvent): void {
  const row = toolbarRowEl.value
  if (!row) return
  const startX = event.clientX
  const startLeft = row.scrollLeft
  const { maxLeft, scrollable } = toolbarMetrics(row)
  const onMove = (moveEvent: PointerEvent): void => {
    row.scrollLeft = startLeft + ((moveEvent.clientX - startX) / maxLeft) * scrollable
  }
  const onUp = (): void => {
    window.removeEventListener('pointermove', onMove)
    window.removeEventListener('pointerup', onUp)
  }
  window.addEventListener('pointermove', onMove)
  window.addEventListener('pointerup', onUp)
}

function toggleOutline(): void {
  closeDropdown()
  outlineOpen.value = !outlineOpen.value
  if (outlineOpen.value) tocPure.value = false
  void nextTick().then(remeasure)
}

function chooseHeading(level: number): void {
  toggleHeading(level)
  closeDropdown()
}

function toolActive(id: ToolId): boolean {
  selectionTick.value
  if (!view) return false
  const { from, to } = view.state.selection.main
  const text = view.state.sliceDoc(from, to)
  const lineText = view.state.doc.lineAt(from).text
  const wrapped = (marker: string) =>
    text.length > marker.length * 2 && text.startsWith(marker) && text.endsWith(marker)
  switch (id) {
    case 'bold':
      return wrapped('**')
    case 'italic':
      return wrapped('*') || wrapped('_')
    case 'strike':
      return wrapped('~~')
    case 'mark':
      return wrapped('==')
    case 'code':
      return wrapped('`')
    case 'quote':
      return lineText.startsWith('> ')
    case 'ul':
      return /^[-*+]\s/.test(lineText) && !/^[-*+]\s\[[ x]\]/.test(lineText)
    case 'ol':
      return /^\d+\.\s/.test(lineText)
    case 'task':
      return /^[-*+]\s\[[ x]\]/.test(lineText)
    default:
      return false
  }
}

function insertTable(rows: number, cols: number): void {
  const head = `| ${Array.from({ length: cols }, (_, i) => `列 ${i + 1}`).join(' | ')} |`
  const divider = `| ${Array.from({ length: cols }, () => '---').join(' | ')} |`
  const body = Array.from(
    { length: rows },
    () => `| ${Array.from({ length: cols }, () => '内容').join(' | ')} |`
  )
  insertBlock([head, divider, ...body].join('\n'))
  closeDropdown()
}

function insertEmoji(emoji: string): void {
  insertAtCursor(emoji)
  closeDropdown()
}

function openColorPicker(tab: 'text' | 'background', event?: MouseEvent): void {
  if (dropdown.value === 'color' && colorTab.value === tab) {
    closeDropdown()
    return
  }
  colorTab.value = tab
  void placePanel(event)
  dropdown.value = 'color'
}

function applyColor(payload: { mode: 'text' | 'background'; color: string }): void {
  applyMarkSpec(payload.mode === 'text' ? 'fg' : 'bg', payload.color, '文字')
}

function applyFontSize(px: number): void {
  applyMarkSpec('fs', String(px), '文字')
}

/** 找到覆盖光标/选区的 ==...== 标记（带或不带 {spec} 前缀），带前缀的优先 */
function findMarkAround(): { start: number; end: number; spec: string; inner: string } | null {
  if (!view) return null
  const { from, to } = view.state.selection.main
  const text = view.state.doc.toString()
  const candidates: Array<{ start: number; end: number; spec: string; inner: string }> = []
  const patterns = [/==\{([^}]*)\}([\s\S]*?)==/g, /==([^=\n][\s\S]*?)==/g]
  for (const pattern of patterns) {
    pattern.lastIndex = 0
    let matched: RegExpExecArray | null
    while ((matched = pattern.exec(text)) !== null) {
      candidates.push({
        start: matched.index,
        end: matched.index + matched[0].length,
        spec: matched[1],
        inner: matched[2]
      })
    }
  }
  candidates.sort((a, b) => b.end - a.end)
  for (const candidate of candidates) {
    const inside =
      from === to
        ? candidate.start < from && from <= candidate.end
        : candidate.start <= from && to <= candidate.end
    if (inside) return candidate
  }
  return null
}

/** 应用颜色/字号：光标已在 mark 内则合并 spec（如 {fs:32 fg:#ee675c}），否则包一层新的 */
function applyMarkSpec(kind: 'fs' | 'fg' | 'bg', value: string, placeholder: string): void {
  if (!view) return
  const target = findMarkAround()
  if (!target) {
    wrapSelection(`=={${kind}:${value}}`, '==', placeholder)
    closeDropdown()
    return
  }
  let tokens = target.spec.trim().split(/[\s,]+/).filter(Boolean)
  tokens = tokens.filter((token) => {
    const colon = token.indexOf(':')
    const tokenKind = colon > 0 ? token.slice(0, colon) : ''
    if (tokenKind === kind) return false
    // 新背景色覆盖调色板 / 裸色值背景
    if (kind === 'bg' && colon < 0) return false
    return true
  })
  tokens.push(`${kind}:${value}`)
  const spec = tokens.join(' ')
  const insert = spec ? `=={${spec}}${target.inner}==` : `==${target.inner}==`
  const innerStart = target.start + (spec ? spec.length + 4 : 2)
  view.dispatch({
    changes: { from: target.start, to: target.end, insert },
    selection: { anchor: innerStart, head: innerStart + target.inner.length }
  })
  closeDropdown()
  view.focus()
}

/** 对当前段落套用对齐：光标在 mark 内则写进规格（=={… align:center}==），否则追加到段落末尾 {align:center}；
 *  重复点同一种对齐则取消 */
function applyAlign(kind: 'left' | 'center' | 'right'): void {
  if (!view) return
  closeDropdown()
  const { from, to } = view.state.selection.main
  const doc = view.state.doc

  // 光标已在 mark 内：直接合并进它的规格
  const target = findMarkAround()
  if (target) {
    const parts = target.spec.trim().split(/[\s,]+/).filter(Boolean)
    const existing = parts.find((part) => part === `align:${kind}`)
    let insert: string
    if (existing) {
      // 同一种对齐再点一次：从规格里移除
      const kept = parts.filter((part) => part !== existing)
      insert = kept.length ? `=={${kept.join(' ')}}${target.inner}==` : `==${target.inner}==`
    } else {
      const kept = parts.filter((part) => !part.startsWith('align:'))
      kept.push(`align:${kind}`)
      insert = `=={${kept.join(' ')}}${target.inner}==`
    }
    const anchor = target.start + insert.length - 2 - target.inner.length
    view.dispatch({
      changes: { from: target.start, to: target.end, insert },
      selection: { anchor, head: anchor + target.inner.length }
    })
    view.focus()
    return
  }

  // 不在 mark 内：作用到光标所在段落（连续非空行）的末尾
  let startLine = doc.lineAt(from).number
  let endLine = doc.lineAt(to).number
  while (startLine > 1 && doc.line(startLine - 1).text.trim() !== '') startLine -= 1
  while (endLine < doc.lines && doc.line(endLine + 1).text.trim() !== '') endLine += 1
  const line = doc.line(endLine)
  const matched = /\s*\{align:(left|center|right)\}\s*$/.exec(line.text)
  if (matched && matched[1] === kind) {
    // 同一种对齐再点一次：取消
    view.dispatch({ changes: { from: line.from + matched.index, to: line.to } })
  } else if (matched) {
    // 切换对齐：替换旧规格
    view.dispatch({
      changes: { from: line.from + matched.index, to: line.to, insert: ` {align:${kind}}` }
    })
  } else {
    // 新增规格
    view.dispatch({ changes: { from: line.to, insert: ` {align:${kind}}` } })
  }
  view.focus()
}

function clearColor(): void {
  if (!view) return
  const target = findMarkAround()
  // 只清颜色（fg/bg/调色板），保留字号；无 spec 时不动
  if (target && target.spec.trim()) {
    const tokens = target.spec
      .trim()
      .split(/[\s,]+/)
      .filter(Boolean)
      .filter((token) => {
        const colon = token.indexOf(':')
        return colon > 0 && token.slice(0, colon) === 'fs'
      })
    const insert = tokens.length
      ? `=={${tokens.join(' ')}}${target.inner}==`
      : `==${target.inner}==`
    const innerStart = target.start + (tokens.length ? tokens.join(' ').length + 4 : 2)
    view.dispatch({
      changes: { from: target.start, to: target.end, insert },
      selection: { anchor: innerStart, head: innerStart + target.inner.length }
    })
  }
  closeDropdown()
  view.focus()
}

function insertMathBlock(): void {
  if (!view) return
  const { from } = view.state.selection.main
  const previous = from > 0 ? view.state.sliceDoc(from - 1, from) : '\n'
  const lead = previous === '\n' ? '' : '\n'
  const insert = `${lead}$$\n\n$$\n`
  view.dispatch({
    changes: { from, insert },
    selection: { anchor: from + lead.length + 3 }
  })
  view.focus()
}

function insertInlineMath(): void {
  if (!view) return
  const { from, to } = view.state.selection.main
  const selected = view.state.sliceDoc(from, to)
  const body = selected || 'E=mc^2'
  const insert = `$${body}$`
  view.dispatch({
    changes: { from, to, insert },
    selection: { anchor: selected ? from + insert.length : from + 1 }
  })
  view.focus()
}

function runFormula(kind: 'inline' | 'block' | 'live'): void {
  closeDropdown()
  if (kind === 'inline') insertInlineMath()
  else if (kind === 'block') insertMathBlock()
  else window.open('https://www.latexlive.com/', '_blank', 'noopener')
}

/* ---------- 公式面板：仿 Cherry 的 快捷工具 / 公式模板 / 文本样式 ---------- */

type FormulaMainId = 'quick' | 'template' | 'style'
interface FormulaChip {
  tex: string
  label: string
  color?: string
  bg?: string
  size?: number
}
type FormulaItem = string | FormulaChip
interface FormulaTab {
  id: string
  label: string
  groups: Array<{ title: string; items: FormulaItem[] }>
}

const FORMULA_MAIN: Array<{ id: FormulaMainId; label: string }> = [
  { id: 'quick', label: '快捷工具' },
  { id: 'template', label: '公式模板' },
  { id: 'style', label: '文本样式' }
]

const FORMULA_TABS: Record<FormulaMainId, FormulaTab[]> = {
  quick: [
    {
      id: 'symbol',
      label: '常用符号',
      groups: [
        {
          title: '二元运算符',
          items: ['+', '-', '\\times', '\\div', '\\pm', '\\mp', '\\cdot', '\\ast', '\\circ', '\\oplus', '\\otimes', '\\cup', '\\cap', '\\setminus']
        },
        {
          title: '二元关系符',
          items: ['=', '\\neq', '<', '>', '\\leq', '\\geq', '\\approx', '\\equiv', '\\sim', '\\propto', '\\in', '\\notin', '\\subset', '\\supset', '\\subseteq', '\\supseteq']
        },
        {
          title: '箭头符号',
          items: ['\\to', '\\leftarrow', '\\rightarrow', '\\leftrightarrow', '\\Rightarrow', '\\Leftarrow', '\\Leftrightarrow', '\\uparrow', '\\downarrow', '\\mapsto', '\\implies']
        },
        {
          title: '其他符号',
          items: ['\\infty', '\\partial', '\\nabla', '\\emptyset', '\\forall', '\\exists', '\\therefore', '\\because', '\\angle', '\\perp', '\\parallel', '\\prime', '\\ldots', '\\cdots']
        }
      ]
    },
    {
      id: 'root',
      label: '根式角标',
      groups: [
        { title: '根式', items: ['\\sqrt{x}', '\\sqrt[3]{x}', '\\sqrt[4]{x}'] },
        { title: '上下标', items: ['x^{2}', 'x_{1}', 'x_{}^{}', 'x_{n}^{2}', '\\frac{a}{b}'] }
      ]
    },
    {
      id: 'limit',
      label: '极限对数',
      groups: [
        { title: '极限', items: ['\\lim_{x \\to 0}', '\\lim_{x \\to \\infty}', '\\infty'] },
        { title: '对数指数', items: ['\\log', '\\ln', '\\lg', '\\exp', 'e^{x}', '10^{x}'] }
      ]
    },
    {
      id: 'trig',
      label: '三角函数',
      groups: [
        { title: '三角函数', items: ['\\sin', '\\cos', '\\tan', '\\cot', '\\sec', '\\csc', '\\arcsin', '\\arccos', '\\arctan'] },
        { title: '双曲函数', items: ['\\sinh', '\\cosh', '\\tanh', '\\coth'] }
      ]
    }
  ],
  template: [
    {
      id: 'algebra',
      label: '代数',
      groups: [
        {
          title: '常用公式',
          items: [
            'a^{2}+b^{2}=c^{2}',
            'x=\\frac{-b\\pm\\sqrt{b^{2}-4ac}}{2a}',
            '(a+b)^{2}=a^{2}+2ab+b^{2}',
            '\\sum_{i=1}^{n}a_{i}',
            '\\prod_{i=1}^{n}a_{i}'
          ]
        }
      ]
    },
    {
      id: 'matrix',
      label: '矩阵',
      groups: [
        {
          title: '矩阵与方程组',
          items: [
            '\\begin{pmatrix}a & b\\\\ c & d\\end{pmatrix}',
            '\\begin{vmatrix}a & b\\\\ c & d\\end{vmatrix}',
            '\\begin{cases}x+y=1\\\\ x-y=0\\end{cases}'
          ]
        }
      ]
    },
    {
      id: 'geometry',
      label: '几何',
      groups: [
        {
          title: '向量与角',
          items: ['\\vec{a}', '\\vec{a}\\cdot\\vec{b}', '\\vec{a}\\times\\vec{b}', '\\angle ABC=90^{\\circ}']
        }
      ]
    },
    {
      id: 'triangle',
      label: '三角',
      groups: [
        {
          title: '三角形与恒等式',
          items: [
            '\\frac{a}{\\sin A}=\\frac{b}{\\sin B}',
            'c^{2}=a^{2}+b^{2}-2ab\\cos C',
            '\\sin(\\alpha+\\beta)=\\sin\\alpha\\cos\\beta+\\cos\\alpha\\sin\\beta'
          ]
        }
      ]
    }
  ],
  style: [
    {
      id: 'color',
      label: '颜色',
      groups: [
        {
          title: '文本颜色',
          items: [
            { tex: '{\\color{Blue} }', label: '蓝色 Blue', color: '#1976D2' },
            { tex: '{\\color{Brown} }', label: '棕色 Brown', color: '#8D6E63' },
            { tex: '{\\color{Gray} }', label: '灰色 Gray', color: '#757575' },
            { tex: '{\\color{Green} }', label: '绿色 Green', color: '#388E3C' },
            { tex: '{\\color{Orange} }', label: '橙色 Orange', color: '#FF9800' },
            { tex: '{\\color{Peach} }', label: '桃色 Peach', color: '#FFAB91' },
            { tex: '{\\color{Purple} }', label: '紫色 Purple', color: '#7B1FA2' },
            { tex: '{\\color{Red} }', label: '红色 Red', color: '#D32F2F' },
            { tex: '{\\color{Tan} }', label: '棕褐色 Tan', color: '#D2B48C' },
            { tex: '{\\color{Violet} }', label: '紫罗兰 Violet', color: '#8E24AA' },
            { tex: '{\\color{Yellow} }', label: '黄色 Yellow', color: '#FBC02D' },
            { tex: '{\\color[RGB]{0,0,0} }', label: '黑色 Black', color: '#000000' }
          ]
        },
        {
          title: '背景颜色',
          items: [
            { tex: '{\\colorbox{Blue}{ } }', label: '蓝色 Blue', color: '#1976D2', bg: '#E3F2FD' },
            { tex: '{\\colorbox{Brown}{ } }', label: '棕色 Brown', color: '#8D6E63', bg: '#EFEBE9' },
            { tex: '{\\colorbox{Gray}{ } }', label: '灰色 Gray', color: '#757575', bg: '#F5F5F5' },
            { tex: '{\\colorbox{Green}{ } }', label: '绿色 Green', color: '#388E3C', bg: '#E8F5E8' },
            { tex: '{\\colorbox{Orange}{ } }', label: '橙色 Orange', color: '#FF9800', bg: '#FFF3E0' },
            { tex: '{\\colorbox{Peach}{ } }', label: '桃色 Peach', color: '#FFAB91', bg: '#FFF8F5' },
            { tex: '{\\colorbox{Purple}{ } }', label: '紫色 Purple', color: '#7B1FA2', bg: '#F3E5F5' },
            { tex: '{\\colorbox{Red}{ } }', label: '红色 Red', color: '#D32F2F', bg: '#FFEBEE' },
            { tex: '{\\colorbox{Yellow}{ } }', label: '黄色 Yellow', color: '#F57F17', bg: '#FFFDE7' },
            { tex: '{\\colorbox{White}{ } }', label: '白色 White', color: '#424242', bg: '#FFFFFF' }
          ]
        }
      ]
    },
    {
      id: 'size',
      label: '字号',
      groups: [
        {
          title: '',
          items: [
            { tex: '{\\tiny }', label: 'tiny 极小', size: 8 },
            { tex: '{\\scriptsize }', label: 'script 脚本', size: 10 },
            { tex: '{\\normalsize }', label: 'normal 正常', size: 13 },
            { tex: '{\\large }', label: 'large 大', size: 15 },
            { tex: '{\\Large }', label: 'Large 较大', size: 17 },
            { tex: '{\\LARGE }', label: 'LARGE 很大', size: 19 },
            { tex: '{\\huge }', label: 'huge 巨大', size: 21 },
            { tex: '{\\Huge }', label: 'Huge 超大', size: 23 }
          ]
        }
      ]
    }
  ]
}

const formulaMain = ref<FormulaMainId>('quick')
const formulaTab = ref('insert')
const formulaCache = new Map<string, string>()

const currentFormulaTabs = computed<FormulaTab[]>(() => [
  { id: 'insert', label: '插入方式', groups: [] },
  ...FORMULA_TABS[formulaMain.value]
])
const activeFormulaTab = computed<FormulaTab | undefined>(
  () =>
    currentFormulaTabs.value.find((tab) => tab.id === formulaTab.value) ??
    currentFormulaTabs.value[0]
)

function selectFormulaMain(id: FormulaMainId): void {
  formulaMain.value = id
  formulaTab.value = FORMULA_TABS[id][0].id
}

function renderFormula(tex: string): string {
  const cached = formulaCache.get(tex)
  if (cached) return cached
  let html = tex
  try {
    html = katex.renderToString(tex, { throwOnError: false })
  } catch {
    // 渲染失败时保留原始文本
  }
  formulaCache.set(tex, html)
  return html
}

function openLatexLive(): void {
  closeDropdown()
  window.open('https://www.latexlive.com/', '_blank', 'noopener')
}

/** 颜色 / 字号按钮的底色（仿 Cherry 的色块预览） */
function itemStyle(item: FormulaChip): Record<string, string> | undefined {
  return item.bg ? { '--momark-formula-chip-bg': item.bg } : undefined
}

/** 点击面板里的符号：光标不在 $...$ 内时自动包一层行内公式 */
function insertFormulaTex(tex: string): void {
  if (!view) return
  const { from, to } = view.state.selection.main
  const lineStart = view.state.doc.lineAt(from).from
  const before = view.state.sliceDoc(lineStart, from).replace(/\\\$/g, '')
  const inMath = (before.match(/\$/g) || []).length % 2 === 1
  const insert = inMath ? tex : `$${tex}$`
  const hole = insert.indexOf('{}')
  let anchor = from + insert.length
  if (hole !== -1) anchor = from + hole + 1
  else if (!inMath) anchor = from + insert.length - 1
  view.dispatch({ changes: { from, to, insert }, selection: { anchor } })
  view.focus()
  closeDropdown()
}

function insertFootnote(): void {
  insertAtCursor('[^1]')
}

function indentLines(delta: 2 | -2): void {
  if (!view) return
  const range = lineRange()
  if (!range) return
  const changes: Array<{ from: number; to: number; insert: string }> = []
  for (let n = range.first; n <= range.last; n += 1) {
    const line = view.state.doc.line(n)
    if (!line.text.trim()) continue
    if (delta > 0) {
      changes.push({ from: line.from, to: line.from, insert: '  ' })
    } else if (line.text.startsWith('  ')) {
      changes.push({ from: line.from, to: line.from + 2, insert: '' })
    } else if (line.text.startsWith('\t')) {
      changes.push({ from: line.from, to: line.from + 1, insert: '' })
    }
  }
  view.dispatch({ changes })
  view.focus()
}

/** 按标题 id 优先、行号兜底，找到预览区对应的标题节点 */
function findPreviewHeading(lineNumber: number, id?: string): HTMLElement | null {
  const root = previewEl.value
  if (!root) return null
  if (id) {
    const byId = root.querySelector<HTMLElement>(`#${CSS.escape(id)}`)
    if (byId && /^H[1-6]$/.test(byId.tagName)) return byId
  }
  const byLine = root.querySelector<HTMLElement>(`[data-line="${lineNumber}"]`)
  if (byLine && /^H[1-6]$/.test(byLine.tagName)) return byLine
  return null
}

/**
 * 目录跳转：编辑区交给 CodeMirror 的 scrollIntoView 定位（刚切换模式时行高缓存可能还没刷新，
 * 自己用 lineBlockAt 算距离会滚错位置），预览区按标题 id / data-line 定位；
 * 两侧都到位前用同步锁屏蔽联动，避免程序滚动互相拉扯。
 */
function jumpToHeading(item: { line: number; id?: string }): void {
  const lineNumber = Math.max(1, item.line)
  const mode = props.state.mode
  const pane = previewPaneEl.value
  const editorVisible = mode !== 'preview' && !!view
  const previewVisible = (mode === 'split' || mode === 'preview') && !!pane
  const heading = findPreviewHeading(lineNumber, item.id)
  const tasks: Array<Promise<void>> = []

  smoothScrollLocks += 1
  let settled = false
  const settle = (): void => {
    if (settled) return
    settled = true
    smoothScrollLocks = Math.max(0, smoothScrollLocks - 1)
    updateTocCurrent()
    updateEditorTocCurrent()
  }

  if (editorVisible && view) {
    const line = view.state.doc.line(Math.min(lineNumber, view.state.doc.lines))
    view.dispatch({ selection: { anchor: line.from } })
    view.contentDOM.focus({ preventScroll: true })
    tasks.push(scrollEditorToPos(line.from))
  }

  if (previewVisible && pane && heading) {
    const top =
      heading.getBoundingClientRect().top - pane.getBoundingClientRect().top + pane.scrollTop - 16
    tasks.push(smoothScrollEl(pane, top))
  }

  // 先点亮被点击的条目，滚动动画结束后再由 scroll spy 校准
  tocActiveLine.value = lineNumber
  if (tasks.length) {
    void Promise.all(tasks).then(settle)
  } else {
    requestAnimationFrame(() => requestAnimationFrame(settle))
  }

  closeDropdown()
  if (isPhone()) outlineOpen.value = false
}

function insertInlineCode(): void {
  applyTool('code')
  closeDropdown()
}

function insertCodeBlock(lang = ''): void {
  if (!view) return
  const { from, to } = view.state.selection.main
  const body = view.state.sliceDoc(from, to)
  const fence = '```'
  const insert = `${fence}${lang}\n${body}\n${fence}`
  const caret = body ? from + insert.length : from + fence.length + lang.length + 1
  view.dispatch({ changes: { from, to, insert }, selection: { anchor: caret } })
  view.focus()
  closeDropdown()
}

/** 插入一段带基础图形的 draw.io 代码块（图片导出失败时兜底） */
function insertDrawioBlockAtCursor(xml: string): void {
  if (!view) return
  const { from, to } = view.state.selection.main
  const before = from > 0 && view.state.sliceDoc(from - 1, from) !== '\n' ? '\n' : ''
  const after = to < view.state.doc.length && view.state.sliceDoc(to, to + 1) !== '\n' ? '\n' : ''
  const insert = `${before}\`\`\`drawio\n${xml}\n\`\`\`${after}`
  view.dispatch({ changes: { from, to, insert }, selection: { anchor: from + insert.length } })
  view.focus()
  closeDropdown()
}

/** 打开本地 draw.io，保存后按腾讯文档的方式插入「图片 + data-xml」 */
async function insertDrawio(): Promise<void> {
  const stamp = Date.now().toString(36)
  const xml = [
    '<mxfile>',
    `  <diagram name="Page-1" id="momark-${stamp}">`,
    '    <mxGraphModel>',
    '      <root>',
    '        <mxCell id="0" />',
    '        <mxCell id="1" parent="0" />',
    '        <mxCell id="2" value="开始编辑" style="rounded=1;whiteSpace=wrap;html=1;" vertex="1" parent="1">',
    '          <mxGeometry x="80" y="60" width="140" height="60" as="geometry" />',
    '        </mxCell>',
    '      </root>',
    '    </mxGraphModel>',
    '  </diagram>',
    '</mxfile>'
  ].join('\n')

  const result = await editDrawio({ xml, image: true })
  if (!result) return
  if (!result.image) {
    insertDrawioBlockAtCursor(result.xml)
    return
  }
  insertAtCursor(`\n${createDrawioImageMarkdown(result.xml, result.image)}\n`)
  closeDropdown()
}

function applyTool(id: ToolId): void {
  switch (id) {
    case 'bold':
      wrapSelection('**', '**', '加粗文字')
      break
    case 'italic':
      wrapSelection('*', '*', '斜体文字')
      break
    case 'strike':
      wrapSelection('~~', '~~', '删除文字')
      break
    case 'mark':
      wrapSelection('==', '==', '高亮文字')
      break
    case 'code':
      wrapSelection('`', '`', 'code')
      break
    case 'sup':
      wrapSelection('^', '^', '上标')
      break
    case 'sub':
      wrapSelection('~', '~', '下标')
      break
    case 'quote':
      togglePrefix('> ')
      break
    case 'ul':
      togglePrefix('- ')
      break
    case 'ol':
      toggleOrderedList()
      break
    case 'task':
      togglePrefix('- [ ] ')
      break
    case 'indent':
      indentLines(2)
      break
    case 'outdent':
      indentLines(-2)
      break
    case 'footnote':
      insertFootnote()
      break
  }
}

/** 插入图表：生成带默认配置的 ```chart 代码块 */
function insertChart(kind: ChartKind): void {
  closeDropdown()
  insertBlock('```chart\n' + CHART_SAMPLES[kind] + '\n```\n')
}

/** 插入 Mermaid 图：生成带默认内容的 ```mermaid 代码块 */
function insertDiagram(kind: DiagramKind): void {
  closeDropdown()
  insertBlock('```mermaid\n' + DIAGRAM_SAMPLES[kind] + '\n```\n')
}

/** 插入布局块（Cherry 语法：::: justify / ::: cols / ::: tabs） */
function insertLayout(kind: LayoutKind): void {
  closeDropdown()
  if (kind === 'justify') {
    insertBlock('::: justify\n在这里写内容\n:::')
    return
  }
  if (kind === '2cols') {
    insertBlock('::: cols\n第一列内容\n::\n第二列内容\n:::')
    return
  }
  if (kind === 'cols') {
    insertBlock('::: cols\n第一列内容\n::\n第二列内容\n::\n第三列内容\n:::')
    return
  }
  insertBlock('::: tabs\n:: 选项卡一\n内容一\n:: 选项卡二\n内容二\n:::')
}

/** 插入菜单：图片 / 音频 / 视频 / 链接 / 分隔线 / 换行 / 目录 / 表格 / 附件 */
function runInsert(id: InsertId): void {
  closeDropdown()
  switch (id) {
    case 'image':
    case 'audio':
    case 'video':
    case 'pdf':
    case 'word':
    case 'file':
      pickFiles(id)
      break
    case 'link':
      insertLink()
      break
    case 'quote':
      togglePrefix('> ')
      break
    case 'ul':
      togglePrefix('- ')
      break
    case 'ol':
      toggleOrderedList()
      break
    case 'task':
      togglePrefix('- [ ] ')
      break
    case 'hr':
      insertBlock('---')
      break
    case 'br':
      insertAtCursor('<br>')
      break
    case 'sup':
      applyTool('sup')
      break
    case 'sub':
      applyTool('sub')
      break
    case 'toc':
      insertBlock('[TOC]')
      break
    case 'table':
      insertTable(3, 3)
      break
    case 'abc':
      insertBlock('```abc\nX:1\nT:小星星\nM:4/4\nL:1/4\nK:C\nC D E F | G G A A | G4 | F F E E | D4 |\n```\n')
      break
    case 'dot':
      insertBlock(
        '```dot\ndigraph G {\n  rankdir=LR;\n  A [label="开始"];\n  B [label="处理"];\n  C [label="结束"];\n  A -> B -> C;\n}\n```\n'
      )
      break
    case 'iframe':
      insertBlock(
        '<iframe src="https://example.com" width="100%" height="360" style="border:0;" loading="lazy" allowfullscreen></iframe>\n'
      )
      break
    case 'footnote':
      insertFootnote()
      break
  }
}

function pickFiles(kind: FileKind): void {
  fileKind.value = kind
  fileAccept.value = FILE_ACCEPT[kind]
  // Vue 更新 DOM 是异步的：等 accept 属性真正写入 input 后再弹选择框，否则会带上一次的 accept
  void nextTick(() => fileInput.value?.click())
}

async function onFilePicked(event: Event): Promise<void> {
  const input = event.target as HTMLInputElement
  const files = Array.from(input.files ?? [])
  input.value = ''
  if (!files.length) return
  if (fileKind.value === 'image') await handleFiles(files)
  else await handleAttachments(files, fileKind.value)
  view?.focus()
}

/** 音频 / 视频用 HTML 标签，pdf、word 及其他文件插入为链接 */
async function handleAttachments(
  files: File[],
  kind: Exclude<FileKind, 'image'>
): Promise<void> {
  for (const file of files) {
    statusText.value = `正在插入 ${file.name}…`
    try {
      const url = await uploadFile(file, kind)
      if (kind === 'audio') insertAtCursor(`\n<audio controls src="${url}"></audio>\n`)
      else if (kind === 'video') insertAtCursor(`\n<video controls src="${url}"></video>\n`)
      else insertAtCursor(`\n[${file.name}](${url})\n`)
      statusText.value = '已插入'
    } catch {
      statusText.value = '插入失败'
    }
  }
  fileKind.value = 'image'
  fileAccept.value = FILE_ACCEPT.image
}

/* ---------- 文件上传 ---------- */

function insertAtCursor(text: string): void {
  if (!view) return
  const { from } = view.state.selection.main
  view.dispatch({ changes: { from, insert: text }, selection: { anchor: from + text.length } })
  view.focus()
}

async function uploadFile(file: File, kind: FileKind): Promise<string> {
  // 接入方传了 upload 就走真实上传；否则只插占位路径，由接入方决定怎么把文件放到对应位置
  if (props.upload) return await props.upload(file, kind)
  return `uploads/${encodeURIComponent(file.name)}`
}

async function handleFiles(files: File[]): Promise<void> {
  const images = files.filter((file) => file.type.startsWith('image/'))
  if (!images.length) return
  for (const file of images) {
    statusText.value = `正在插入 ${file.name}…`
    try {
      const url = await uploadFile(file, 'image')
      const alt = file.name.replace(/\.[^.]+$/, '') || 'image'
      insertAtCursor(`\n![${alt}](${url})\n`)
      statusText.value = '图片已插入'
    } catch {
      statusText.value = '图片插入失败'
    }
  }
}

/* ---------- 导出 ---------- */

/** 导出文件名：取文稿标题，去掉文件系统不允许的字符 */
function exportBaseName(): string {
  const raw = props.doc.title.trim() || 'momark'
  return raw.replace(/[\\/:*?"<>|]+/g, '-').replace(/\s+/g, ' ').slice(0, 80) || 'momark'
}

function downloadFile(filename: string, content: string, mime: string): void {
  const url = URL.createObjectURL(new Blob([content], { type: mime }))
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  link.click()
  URL.revokeObjectURL(url)
}

/** 收集同源样式表内联进导出文件，离线打开也能保持排版 */
function collectDocumentStyles(): string {
  const chunks: string[] = []
  for (const sheet of Array.from(document.styleSheets)) {
    try {
      for (const rule of Array.from(sheet.cssRules)) chunks.push(rule.cssText)
    } catch {
      // 跨域样式表读不到规则，跳过
    }
  }
  return chunks.join('\n')
}

function escapeText(value: string): string {
  return value.replace(
    /[&<>"]/g,
    (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[char] ?? char
  )
}

function currentExportTheme(): 'light' | 'dark' {
  const themed = windowEl.value?.closest('[data-theme]') ?? document.documentElement
  return themed.getAttribute('data-theme') === 'dark' ? 'dark' : 'light'
}

/** 导出 / 保存共用的渲染参数 */
function exportRenderOptions(): MomarkOptions {
  return resolveRenderOptions({ drawioEditable: false })
}

/** 只渲染正文，不做图表增强：结果可直接存库，交由前台 SDK 的 enhance 挂载图表 */
async function renderHtmlBody(): Promise<{ title: string; htmlBody: string }> {
  const instance = await renderer
  const result = await instance.render(props.doc.content, exportRenderOptions())
  return {
    title: props.doc.title.trim() || result.title || 'Momark',
    htmlBody: result.html
  }
}

/** 用和预览一致的管线渲染出可独立打开的完整 HTML 文档 */
async function buildExportHtml(
  theme: 'light' | 'dark'
): Promise<{ title: string; html: string; htmlBody: string }> {
  const instance = await renderer
  const result = await instance.render(props.doc.content, exportRenderOptions())
  const title = props.doc.title.trim() || result.title || 'Momark'
  // 原始正文片段：图表仍是可被 enhance 挂载的占位结构，适合存库后由前台 SDK 渲染
  const htmlBody = result.html

  // 离屏渲染一遍：先让 Mermaid / ECharts 等异步出图，再把图整体烘焙成静态图片
  const host = document.createElement('div')
  host.className = 'momark-prose'
  host.setAttribute('data-theme', theme)
  host.style.cssText = 'position:fixed;left:-10000px;top:0;width:820px;padding:48px;'
  host.innerHTML = result.html
  document.body.appendChild(host)
  let content = result.html
  try {
    enhance(host, resolveEnhanceOptions({ drawioEditable: false }))
    await waitForMedia(host)
    bakeChartCanvases(host)
    content = host.innerHTML
  } finally {
    host.remove()
  }

  const html = `<!doctype html>
<html lang="zh-CN" data-theme="${theme}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeText(title)}</title>
<style>
${collectDocumentStyles()}
</style>
<style>
/* 内联的宿主样式里可能有 html/body{height:100%;overflow:hidden}，这里显式恢复滚动 */
html, body { height: auto; min-height: 100%; overflow: visible; }
body { margin: 0; padding: 40px 20px; background: var(--momark-bg, #fff); }
.momark-prose { max-width: 820px; margin: 0 auto; }
@page { margin: 16mm; }
@media print {
  body { padding: 0; background: #fff; }
  .momark-prose { max-width: none; }
  .momark-progress, .momark-backtop { display: none !important; }
}
</style>
</head>
<body>
<article class="momark-prose">${content}</article>
</body>
</html>`
  return { title, html, htmlBody }
}

function exportMarkdown(): void {
  closeDropdown()
  downloadFile(`${exportBaseName()}.md`, props.doc.content, 'text/markdown;charset=utf-8')
  statusText.value = '已导出 Markdown'
}

async function exportHtml(): Promise<void> {
  closeDropdown()
  statusText.value = '正在导出 HTML…'
  try {
    const { title, html } = await buildExportHtml(currentExportTheme())
    downloadFile(`${exportBaseName()}.html`, html, 'text/html;charset=utf-8')
    statusText.value = `已导出 ${title}.html`
  } catch {
    statusText.value = '导出 HTML 失败'
  }
}

/* ---------- 保存 ---------- */

/** 按 saveFormat 决定保存回调内容；markdown 始终回传 */
async function handleSave(): Promise<void> {
  const format = props.saveFormat
  if (format === 'md') {
    emit('save', { markdown: props.doc.content })
    return
  }
  statusText.value = format === 'htmlBody' ? '正在生成 HTML 片段…' : '正在生成 HTML…'
  try {
    if (format === 'htmlBody') {
      // 只渲染正文，跳过图表烘焙：存库后交给前台 SDK 的 enhance 挂载图表
      const { htmlBody } = await renderHtmlBody()
      emit('save', { markdown: props.doc.content, htmlBody })
    } else {
      const { html } = await buildExportHtml(currentExportTheme())
      emit('save', { markdown: props.doc.content, html })
    }
    statusText.value = '已保存'
  } catch {
    statusText.value = '保存失败：HTML 生成出错'
  }
}

/* ---------- PDF 生成 ---------- */

/** 等待 enhance 里的 Mermaid / 简谱 / Graphviz / 图表异步入渲染完成 */
async function waitForMedia(host: HTMLElement): Promise<void> {
  const pendingSelector =
    '.momark-mermaid__canvas:empty, .momark-abc__canvas:empty, .momark-graphviz__canvas:empty, .momark-chart__canvas:empty'
  const deadline = Date.now() + 5000
  while (Date.now() < deadline && host.querySelector(pendingSelector)) {
    await new Promise((resolve) => window.setTimeout(resolve, 120))
  }
  // 远端图片可能一直不返回，整体限时，避免导出卡死
  await Promise.race([
    Promise.all(
      Array.from(host.querySelectorAll('img')).map((image) =>
        image.complete
          ? Promise.resolve()
          : new Promise<void>((resolve) => {
              image.addEventListener('load', () => resolve(), { once: true })
              image.addEventListener('error', () => resolve(), { once: true })
            })
      )
    ),
    new Promise((resolve) => window.setTimeout(resolve, 3000))
  ])
  await Promise.race([
    document.fonts?.ready ?? Promise.resolve(),
    new Promise((resolve) => window.setTimeout(resolve, 2000))
  ])
  // 给 SVG / canvas 的最后一帧留时间
  await new Promise((resolve) => window.setTimeout(resolve, 120))
}

/** ECharts 画在 canvas 上，innerHTML 序列化会丢内容，这里转成 PNG；其余图表本身是 SVG，可直接内联 */
function bakeChartCanvases(root: HTMLElement): void {
  root.querySelectorAll<HTMLCanvasElement>('.momark-chart.is-rendered canvas').forEach((canvas) => {
    try {
      const image = document.createElement('img')
      image.src = canvas.toDataURL('image/png')
      image.alt = '图表'
      image.style.cssText = 'display:block;max-width:100%;height:auto;margin:0 auto;'
      canvas.replaceWith(image)
    } catch {
      // 单张转换失败就保留原 canvas
    }
  })
}

/** 离屏渲染浅色版正文，截图成一张长画布供 PDF 分页 */
async function capturePdfCanvas(): Promise<HTMLCanvasElement> {
  const instance = await renderer
  const result = await instance.render(props.doc.content, exportRenderOptions())

  const host = document.createElement('div')
  host.className = 'momark-prose'
  host.setAttribute('data-theme', 'light')
  // A4 宽 210mm ≈ 794px（96dpi），左右各留 48px 页边距
  host.style.cssText =
    'position:fixed;left:-10000px;top:0;width:794px;padding:48px;background:#ffffff;'
  host.innerHTML = result.html
  document.body.appendChild(host)

  try {
    enhance(host, resolveEnhanceOptions({ drawioEditable: false }))
    await waitForMedia(host)
    const { default: html2canvas } = await import('html2canvas-pro')
    const shot = html2canvas(host, {
      scale: 2,
      useCORS: true,
      backgroundColor: '#ffffff',
      logging: false
    })
    // 截图异常时不能一直挂着，超时直接报错让状态栏回到可用状态
    return await Promise.race([
      shot,
      new Promise<never>((_, reject) =>
        window.setTimeout(() => reject(new Error('pdf capture timeout')), 20000)
      )
    ])
  } finally {
    host.remove()
  }
}

async function exportPdf(): Promise<void> {
  closeDropdown()
  statusText.value = '正在生成 PDF…'
  try {
    const canvas = await capturePdfCanvas()
    const { jsPDF } = await import('jspdf')
    const pdf = new jsPDF({ unit: 'mm', format: 'a4', orientation: 'portrait' })
    const pageWidth = pdf.internal.pageSize.getWidth()
    const pageHeight = pdf.internal.pageSize.getHeight()
    const image = canvas.toDataURL('image/jpeg', 0.95)
    const imageHeight = (canvas.height * pageWidth) / canvas.width
    // 一张长图按 A4 高度逐页偏移，保证跨页内容连续
    let heightLeft = imageHeight
    let position = 0
    pdf.addImage(image, 'JPEG', 0, position, pageWidth, imageHeight)
    heightLeft -= pageHeight
    while (heightLeft > 0) {
      position -= pageHeight
      pdf.addPage()
      pdf.addImage(image, 'JPEG', 0, position, pageWidth, imageHeight)
      heightLeft -= pageHeight
    }
    pdf.save(`${exportBaseName()}.pdf`)
    statusText.value = '已导出 PDF'
  } catch {
    statusText.value = '导出 PDF 失败'
  }
}

function onPaste(event: ClipboardEvent): void {
  const files = Array.from(event.clipboardData?.files ?? [])
  if (!files.some((file) => file.type.startsWith('image/'))) return
  event.preventDefault()
  void handleFiles(files)
}

function onDrop(event: DragEvent): void {
  const files = Array.from(event.dataTransfer?.files ?? [])
  if (!files.some((file) => file.type.startsWith('image/'))) return
  void handleFiles(files)
}

watch(
  () => props.active,
  async (active) => {
    if (!active) return
    await nextTick()
    if (previewEl.value && previewEl.value.clientWidth > 0) {
      enhance(previewEl.value, resolveEnhanceOptions({ drawioEditable: true }))
    }
    remeasure()
  }
)

watch(
  () => props.state.mode,
  async (mode, prevMode) => {
    // 先记下切换前可见那一侧的位置：另一侧随后会被 display:none，滚动读数就没了
    const sourceLine = prevMode === 'preview' ? currentPreviewTopLine() : currentEditorTopLine()
    toolbarScrolled.value = false
    lineBar.value = null
    applyWysiwygMode(mode)
    await nextTick()
    bindToolbarObserver()
    await nextTick()
    if (previewEl.value && previewEl.value.clientWidth > 0) {
      enhance(previewEl.value, resolveEnhanceOptions({ drawioEditable: true }))
    }
    remeasure()
    // 隐藏侧的量高结果不可用，切换后必须重新采集锚点
    invalidateScrollAnchors()
    updateTocCurrent()
    updateEditorTocCurrent()
    // 编辑 / 所见 / 分屏都算「编辑侧」，预览是另一侧；任意两侧之间都按源码行对齐
    const wasPreview = prevMode === 'preview'
    const isPreview = mode === 'preview'
    if (isPreview && !wasPreview) {
      // 任意编辑侧切到预览：预览对齐到编辑器当前所在行
      scrollPreviewToLine(sourceLine)
    } else if (!isPreview && wasPreview) {
      // 预览切回编辑 / 所见 / 分屏：编辑器落到预览顶部所在行
      scrollEditorToLine(sourceLine)
    } else {
      // 编辑 / 所见 / 分屏之间切换：块的渲染高度不同，按行把顶部位置还原
      scrollEditorToLineQuiet(sourceLine)
      if (mode === 'split' && prevMode !== 'split') scrollPreviewToLine(sourceLine)
    }
  }
)

watch(
  () => props.state.maximized,
  async () => {
    await nextTick()
    remeasure()
  }
)

const MOBILE_QUERY = '(max-width: 720px)'

function isPhone(): boolean {
  return typeof window !== 'undefined' && window.matchMedia(MOBILE_QUERY).matches
}

/** 窗口跨过移动端断点时：桌面常驻目录，手机默认收起 */
function onMobileChange(event: MediaQueryListEvent): void {
  outlineOpen.value = !event.matches
  void nextTick().then(remeasure)
}

function onDocumentPointerDown(event: PointerEvent): void {
  const target = event.target as HTMLElement
  if (!target.closest('.momark-toolbar')) {
    closeDropdown()
    externalPanel.value = null
  }
  if (
    (themeMenuOpen.value || codeMenuOpen.value) &&
    !target.closest('.momark-sidebar__dropdown')
  ) {
    themeMenuOpen.value = false
    codeMenuOpen.value = false
  }
  if (
    outlineOpen.value &&
    isPhone() &&
    !target.closest('.momark-toc-panel') &&
    !target.closest('.momark-toolbar')
  ) {
    outlineOpen.value = false
  }
}

/* ---------- data-tip 悬浮提示：统一接管工具条 / 侧栏等 [data-tip] 元素 ---------- */

const windowEl = ref<HTMLElement | null>(null)
const flyTip = ref<{ text: string; top: number; left: number; placement: 'bottom' | 'left' } | null>(null)

const showFlyTip = (target: Element): void => {
  const text = target.getAttribute('data-tip')
  if (!text) return
  const rect = target.getBoundingClientRect()
  if (!rect.width && !rect.height) return
  // 右侧栏 / 目录面板贴边，气泡向左弹；其余（工具条等）向下方弹出
  if (target.closest('.momark-sidebar, .momark-toc-panel')) {
    flyTip.value = {
      text,
      placement: 'left',
      top: Math.round(rect.top + rect.height / 2),
      left: Math.round(rect.left - 8)
    }
  } else {
    const center = rect.left + rect.width / 2
    flyTip.value = {
      text,
      placement: 'bottom',
      top: Math.round(rect.bottom + 8),
      left: Math.round(Math.min(Math.max(center, 100), window.innerWidth - 100))
    }
  }
}
const onFlyTipOver = (event: MouseEvent): void => {
  const target = (event.target as Element | null)?.closest('[data-tip]') ?? null
  if (!target || !windowEl.value?.contains(target)) {
    flyTip.value = null
    return
  }
  showFlyTip(target)
}
const hideFlyTip = (): void => {
  flyTip.value = null
}

onMounted(() => {
  mountEditor()
  previewPaneEl.value?.addEventListener('scroll', onPreviewScroll, { passive: true })
  previewPaneEl.value?.addEventListener('wheel', releaseScrollSync, { passive: true })
  previewPaneEl.value?.addEventListener('momark:drawio-save', onDrawioSave)
  previewPaneEl.value?.addEventListener('click', onPreviewAnchorClick, true)
  document.addEventListener('pointerdown', onDocumentPointerDown)
  window.addEventListener('pointerdown', onGlobalPointerDown, true)
  window.addEventListener('pointerup', onGlobalPointerUp, true)
  window.addEventListener('pointercancel', onGlobalPointerUp, true)
  document.addEventListener('keydown', onToolbarShortcut)
  document.addEventListener('mouseover', onFlyTipOver, true)
  document.addEventListener('scroll', hideFlyTip, true)
  document.addEventListener('pointerdown', hideFlyTip, true)
  const mobileQuery = window.matchMedia(MOBILE_QUERY)
  mobileQuery.addEventListener('change', onMobileChange)
  void nextTick().then(() => {
    bindToolbarObserver()
    refreshPreview()
  })
})

onBeforeUnmount(() => {
  toolbarAlive = false
  clearTimeout(previewTimer)
  setWysiwygRenderers(null)
  if (syncFrame) cancelAnimationFrame(syncFrame)
  if (lineBarFrame) cancelAnimationFrame(lineBarFrame)
  document.removeEventListener('pointerdown', onDocumentPointerDown)
  window.removeEventListener('pointerdown', onGlobalPointerDown, true)
  window.removeEventListener('pointerup', onGlobalPointerUp, true)
  window.removeEventListener('pointercancel', onGlobalPointerUp, true)
  document.removeEventListener('keydown', onToolbarShortcut)
  document.removeEventListener('mouseover', onFlyTipOver, true)
  document.removeEventListener('scroll', hideFlyTip, true)
  document.removeEventListener('pointerdown', hideFlyTip, true)
  window.matchMedia(MOBILE_QUERY).removeEventListener('change', onMobileChange)
  previewPaneEl.value?.removeEventListener('scroll', onPreviewScroll)
  previewPaneEl.value?.removeEventListener('wheel', releaseScrollSync)
  previewPaneEl.value?.removeEventListener('momark:drawio-save', onDrawioSave)
  previewPaneEl.value?.removeEventListener('click', onPreviewAnchorClick, true)
  view?.scrollDOM.removeEventListener('scroll', onEditorScroll)
  view?.scrollDOM.removeEventListener('wheel', releaseScrollSync)
  window.removeEventListener('pointermove', onDrag)
  window.removeEventListener('pointerup', endDrag)
  window.removeEventListener('pointermove', onResize)
  window.removeEventListener('pointerup', endResize)
  window.removeEventListener('pointermove', onSplitMove)
  window.removeEventListener('pointerup', endSplit)
  toolbarObserver?.disconnect()
  toolbarObserver = null
  view?.destroy()
  view = null
})

/** 编辑器对外暴露：刷新预览 + 工具栏 API + 元素级编辑方法 */
function focusEditor(): void {
  if (props.state.mode === 'preview') return
  view?.focus()
}

function getSelectionSnapshot(): { from: number; to: number; text: string } {
  if (!toolbarAlive || !view) return { from: 0, to: 0, text: '' }
  const { from, to } = view.state.selection.main
  return { from, to, text: view.state.sliceDoc(from, to) }
}

function getEditorText(): string {
  if (!toolbarAlive) return ''
  return view?.state.doc.toString() ?? props.doc.content
}

defineExpose({
  refreshPreview,
  toolbar: toolbarApi,
  addTool,
  removeTool,
  updateTool,
  setToolState,
  setItemState,
  getTools,
  addGroup,
  removeGroup,
  updateGroup,
  insertText: writeAtSelection,
  replaceSelection: writeAtSelection,
  getSelection: getSelectionSnapshot,
  getText: getEditorText,
  focus: focusEditor
})
</script>
