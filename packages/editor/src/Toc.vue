<template>
  <div class="momark-toc-panel" :class="pure ? 'is-pure' : 'is-full'">
    <div class="momark-toc-panel__head">
      <span class="momark-toc-panel__title">目录</span>
      <button
        v-if="!pure"
        class="momark-toc-panel__toggle"
        type="button"
        aria-label="收起目录"
        @click="$emit('update:pure', true)"
        @mouseenter="showTip($event, '收起目录')"
        @mouseleave="hideTip"
      >
        <ChevronsRight :size="14" :stroke-width="2" />
      </button>
      <button
        v-else
        class="momark-toc-panel__toggle"
        type="button"
        aria-label="展开目录"
        @click="$emit('update:pure', false)"
        @mouseenter="showTip($event, '展开目录')"
        @mouseleave="hideTip"
      >
        <ChevronsLeft :size="14" :stroke-width="2" />
      </button>
    </div>
    <div ref="listEl" class="momark-toc-panel__list" @scroll.capture="hideTip">
      <a
        v-for="item in items"
        :key="item.line"
        class="momark-toc-panel__link"
        :class="[`momark-toc-panel__link--${Math.min(item.level, 5)}`, { current: item.line === activeLine }]"
        href="#"
        @click.prevent="$emit('select', item)"
        @mouseenter="showTip($event, item.text)"
        @mouseleave="hideTip"
      >
        {{ item.text }}
      </a>
    </div>
    <Teleport to="body">
      <Transition name="momark-toc-tip">
        <div v-if="tip" class="momark-toc-tip" :style="{ top: `${tip.top}px`, left: `${tip.left}px` }">
          {{ tip.text }}
        </div>
      </Transition>
    </Teleport>
  </div>
</template>

<script setup lang="ts">
import { nextTick, ref, watch } from 'vue'
import { ChevronsLeft, ChevronsRight } from 'lucide-vue-next'

export interface TocItem {
  level: number
  text: string
  line: number
  /** 预览区标题的 DOM id，取不到时跳转退化为按行号定位 */
  id?: string
}

const props = defineProps<{
  items: TocItem[]
  pure: boolean
  activeLine: number
}>()

const listEl = ref<HTMLElement | null>(null)

/* ---------- 悬浮气泡：替代原生 title 提示 ---------- */

const tip = ref<{ text: string; top: number; left: number } | null>(null)

const showTip = (event: MouseEvent, text: string): void => {
  if (!text || window.innerWidth <= 720) return
  const el = event.currentTarget as HTMLElement
  if (!el) return
  // 收起态（pure）条目只有色条，始终提示；展开态仅在被截断时提示
  if (!props.pure && el.scrollWidth <= el.clientWidth + 1) return
  const rect = el.getBoundingClientRect()
  tip.value = {
    text,
    top: Math.round(rect.top + rect.height / 2),
    left: Math.round(rect.left - 8)
  }
}
const hideTip = (): void => {
  tip.value = null
}

watch(
  () => props.pure,
  () => hideTip()
)

/** 高亮项滚出可视区时，目录自己平滑跟过去（仿 Cherry） */
watch(
  () => props.activeLine,
  async (line) => {
    if (!line) return
    await nextTick()
    const list = listEl.value
    if (!list) return
    const active = list.querySelector<HTMLElement>('.momark-toc-panel__link.current')
    if (!active) return
    const listRect = list.getBoundingClientRect()
    const activeRect = active.getBoundingClientRect()
    const edge = 12
    if (activeRect.top < listRect.top + edge) {
      list.scrollBy({ top: activeRect.top - listRect.top - edge, behavior: 'smooth' })
    } else if (activeRect.bottom > listRect.bottom - edge) {
      list.scrollBy({ top: activeRect.bottom - listRect.bottom + edge, behavior: 'smooth' })
    }
  }
)

defineEmits<{
  (e: 'select', item: TocItem): void
  (e: 'update:pure', pure: boolean): void
}>()
</script>

<style scoped>
/* ---------- 复刻 Cherry .cherry-flex-toc ---------- */

.momark-toc-panel {
  position: absolute;
  top: 120px;
  right: 0;
  z-index: 11;
  width: 160px;
  height: calc(100% - 200px);
  min-height: 120px;
  max-height: 600px;
  overflow: hidden;
  border-radius: 10px;
  background: color-mix(in oklab, var(--momark-panel-solid) 87%, transparent);
  box-shadow: 0 10px 28px -16px rgba(10, 14, 22, 0.45);
  box-sizing: border-box;
  white-space: nowrap;
  text-overflow: ellipsis;
  user-select: none;
  transition: all 0.3s;
}
.momark-toc-panel:hover {
  background: var(--momark-panel-solid);
  width: 260px;
}

.momark-toc-panel__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  height: 25px;
  padding: 0 5px;
  border-bottom: 1px dashed var(--momark-border);
  box-sizing: border-box;
}
.momark-toc-panel__title {
  padding-left: 5px;
  color: var(--momark-accent);
  font-size: 13px;
  font-weight: bold;
}
.momark-toc-panel__toggle {
  display: inline-flex;
  padding: 5px;
  border: 0;
  border-radius: 5px;
  background: transparent;
  color: var(--momark-text-dim);
  cursor: pointer;
}
.momark-toc-panel__toggle:hover {
  color: var(--momark-accent);
}

.momark-toc-panel__list {
  width: 100%;
  height: calc(100% - 25px);
  padding-bottom: 10px;
  overflow-x: hidden;
  overflow-y: auto;
  box-sizing: border-box;
}
.momark-toc-panel__link {
  display: block;
  height: 28px;
  padding-left: 10px;
  overflow: hidden;
  border-left: 5px solid color-mix(in oklab, var(--momark-accent) 22%, transparent);
  color: var(--momark-text);
  font-size: 13px;
  line-height: 28px;
  word-break: break-all;
  text-overflow: ellipsis;
  cursor: pointer;
  transition: border-color 0.3s, color 0.3s;
}
.momark-toc-panel__link:hover,
.momark-toc-panel__link.current {
  border-left-color: var(--momark-accent);
  color: var(--momark-accent);
}
.momark-toc-panel__link--1 { font-weight: bold; }
.momark-toc-panel__link--2 { padding-left: 20px; }
.momark-toc-panel__link--3 { padding-left: 40px; }
.momark-toc-panel__link--4 { padding-left: 60px; }
.momark-toc-panel__link--5 { padding-left: 80px; }

/* ---------- pure：复刻 .cherry-flex-toc__pure ---------- */

.momark-toc-panel.is-pure {
  width: 30px;
  max-width: 30px;
  /* 顶部由主题规则给定，底部钳在窗口内：条目再多也不超出 */
  bottom: 14px;
  height: auto;
  max-height: none;
  overflow: hidden;
  background: transparent;
  box-shadow: none;
  border: 0;
  border-radius: 0;
  backdrop-filter: none;
}
/* 收起态悬停不弹白板 */
.momark-toc-panel.is-pure:hover {
  width: 30px;
  background: transparent;
  box-shadow: none;
}
.momark-toc-panel.is-pure .momark-toc-panel__head {
  justify-content: center;
  border-bottom-color: transparent;
}
.momark-toc-panel.is-pure .momark-toc-panel__title { display: none; }
.momark-toc-panel.is-pure .momark-toc-panel__list {
  height: calc(100% - 25px);
  padding: 0 0 0 7px;
  overflow-x: hidden;
  overflow-y: auto;
  scrollbar-width: none;
}
.momark-toc-panel.is-pure .momark-toc-panel__list::-webkit-scrollbar { display: none; }
.momark-toc-panel.is-pure .momark-toc-panel__link {
  width: 0;
  height: 6px;
  margin-bottom: 3px;
  padding: 0;
  overflow: hidden;
  border-left-width: 18px;
  border-left-color: color-mix(in oklab, var(--momark-text) 26%, transparent);
  font-size: 0;
  line-height: 0;
}
.momark-toc-panel.is-pure .momark-toc-panel__link:hover,
.momark-toc-panel.is-pure .momark-toc-panel__link.current {
  border-left-color: var(--momark-accent);
}

/* ---------- 移动端：左侧浮窗 ---------- */

@media (max-width: 720px) {
  .momark-toc-panel {
    top: 8px;
    left: 8px;
    right: auto;
    /* 文本多大框多大：宽随最长标题，高随条目数，超出一屏才滚动 */
    width: fit-content;
    max-width: min(84%, 320px);
    height: fit-content;
    max-height: calc(100% - 16px);
    min-height: 0;
    border-radius: 14px;
    /* 抽屉必须不透明，否则编辑器行号和正文会透出来 */
    background: var(--momark-panel-solid);
    box-shadow: 0 18px 48px -18px rgba(10, 14, 22, 0.5);
    pointer-events: auto;
    display: flex;
    flex-direction: column;
  }
  .momark-toc-panel:hover {
    width: fit-content;
    background: var(--momark-panel-solid);
  }
  .momark-toc-panel__head {
    flex: 0 0 auto;
    height: 44px;
    padding: 0 8px 0 12px;
    border-bottom: 1px solid var(--momark-border);
  }
  .momark-toc-panel__title {
    padding-left: 0;
    font-size: 14px;
  }
  .momark-toc-panel__toggle { padding: 9px; }
  /* 手机端这个按钮是「关闭抽屉」，箭头朝左表示收回去 */
  .momark-toc-panel__toggle svg { transform: rotate(180deg); }
  .momark-toc-panel__list {
    flex: 0 1 auto;
    min-height: 0;
    height: auto;
    padding: 4px 0 calc(8px + env(safe-area-inset-bottom));
    overscroll-behavior: contain;
    -webkit-overflow-scrolling: touch;
  }
  /* 手机上放大点击区域 */
  .momark-toc-panel__link {
    height: 38px;
    line-height: 38px;
    font-size: 13.5px;
  }
  .momark-toc-panel.is-pure {
    width: 30px;
    height: auto;
    max-height: none;
  }
}

/* ---------- 悬浮气泡（Teleport 到 body，替代原生 title） ---------- */

.momark-toc-tip {
  position: fixed;
  z-index: 9999;
  max-width: 260px;
  padding: 5px 10px;
  overflow: hidden;
  border: 1px solid var(--momark-border-strong);
  border-radius: 8px;
  background: var(--momark-panel-solid);
  color: var(--momark-text);
  font-size: 12px;
  line-height: 1.45;
  white-space: nowrap;
  text-overflow: ellipsis;
  box-shadow: 0 8px 24px -12px rgb(10 14 22 / 45%);
  transform: translate(-100%, -50%);
  pointer-events: none;
}
.momark-toc-tip-enter-active,
.momark-toc-tip-leave-active {
  transition: opacity 0.15s ease;
}
.momark-toc-tip-enter-from,
.momark-toc-tip-leave-to {
  opacity: 0;
}
</style>
