<template>
  <div class="momark-colorpicker">
    <div class="momark-colorpicker__head">
      <div class="momark-colorpicker__tabs">
        <button
          type="button"
          :class="{ 'is-active': mode === 'text' }"
          @click="mode = 'text'"
        >
          文字
        </button>
        <button
          type="button"
          :class="{ 'is-active': mode === 'background' }"
          @click="mode = 'background'"
        >
          背景
        </button>
      </div>
      <button class="momark-colorpicker__clear" type="button" @click="emit('clear')">
        清除颜色
      </button>
    </div>

    <div
      ref="svEl"
      class="momark-colorpicker__sv"
      :style="{ backgroundColor: hueColor }"
      @pointerdown="onPointerDown"
      @pointermove="onPointerMove"
      @pointerup="onPointerUp"
      @pointercancel="onPointerUp"
    >
      <span class="momark-colorpicker__sv-white"></span>
      <span class="momark-colorpicker__sv-black"></span>
      <span
        class="momark-colorpicker__thumb"
        :style="{ left: `${saturation * 100}%`, top: `${(1 - value) * 100}%`, backgroundColor: currentColor }"
      ></span>
    </div>

    <input
      v-model.number="hue"
      class="momark-colorpicker__hue"
      type="range"
      min="0"
      max="360"
      step="1"
      aria-label="色相"
    />

    <p class="momark-colorpicker__label">最近使用颜色</p>
    <div class="momark-colorpicker__grid">
      <button
        v-for="(color, index) in recentSlots"
        :key="`recent-${index}`"
        type="button"
        class="momark-colorpicker__swatch"
        :class="{ 'is-empty': !color }"
        :style="color ? { backgroundColor: color } : undefined"
        :title="color || '暂无'"
        @click="color && apply(color)"
      ></button>
    </div>

    <p class="momark-colorpicker__label">系统预设颜色</p>
    <div class="momark-colorpicker__grid">
      <button
        v-for="color in PRESET_COLORS"
        :key="color"
        type="button"
        class="momark-colorpicker__swatch"
        :style="{ backgroundColor: color }"
        :title="color"
        @click="apply(color)"
      ></button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'

type ColorMode = 'text' | 'background'

const props = withDefaults(defineProps<{ initialMode?: ColorMode }>(), {
  initialMode: 'text'
})

const emit = defineEmits<{
  pick: [payload: { mode: ColorMode; color: string }]
  clear: []
}>()

const STORAGE_KEY = 'momark:recent-colors'
const MAX_RECENT = 7

const PRESET_COLORS = [
  '#e8f0fe', '#d2e3fc', '#aecbfa', '#8ab4f8', '#669df6', '#4285f4', '#1a73e8', '#174ea6',
  '#fce8e6', '#fad2cf', '#f6aea9', '#f28b82', '#ee675c', '#d93025', '#c5221f', '#a50e0e',
  '#fef7e0', '#feefc3', '#fde293', '#fdd663', '#fcc934', '#fbbc04', '#f29900', '#ea8600',
  '#e6f4ea', '#ceead6', '#a8dab5', '#81c995', '#5bb974', '#34a853', '#1e8e3e', '#137333',
  '#f3e8fd', '#e9d2fd', '#d7aefb', '#c58af9', '#af5cf7', '#9334e6', '#7b1fa2', '#4a148c',
  '#f1f3f4', '#e8eaed', '#dadce0', '#bdc1c6', '#9aa0a6', '#80868b', '#5f6368', '#3c4043'
]

const mode = ref<ColorMode>(props.initialMode)
const hue = ref(0)
const saturation = ref(1)
const value = ref(1)
const svEl = ref<HTMLElement | null>(null)
const recent = ref<string[]>(readRecent())

watch(
  () => props.initialMode,
  (next) => {
    mode.value = next
  }
)

const hueColor = computed(() => `hsl(${hue.value} 100% 50%)`)
const currentColor = computed(() => hsvToHex(hue.value, saturation.value, value.value))
const recentSlots = computed(() => {
  const slots = recent.value.slice(0, MAX_RECENT)
  while (slots.length < MAX_RECENT) slots.push('')
  return slots
})

function clamp(input: number): number {
  return Math.min(1, Math.max(0, input))
}

function hsvToHex(h: number, s: number, v: number): string {
  const c = v * s
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1))
  const m = v - c
  let r = 0
  let g = 0
  let b = 0
  if (h < 60) [r, g, b] = [c, x, 0]
  else if (h < 120) [r, g, b] = [x, c, 0]
  else if (h < 180) [r, g, b] = [0, c, x]
  else if (h < 240) [r, g, b] = [0, x, c]
  else if (h < 300) [r, g, b] = [x, 0, c]
  else [r, g, b] = [c, 0, x]
  const toHex = (channel: number) =>
    Math.round((channel + m) * 255)
      .toString(16)
      .padStart(2, '0')
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`
}

function hexToHsv(hex: string): { h: number; s: number; v: number } | null {
  const matched = /^#([0-9a-f]{6})$/i.exec(hex)
  if (!matched) return null
  const r = Number.parseInt(matched[1].slice(0, 2), 16) / 255
  const g = Number.parseInt(matched[1].slice(2, 4), 16) / 255
  const b = Number.parseInt(matched[1].slice(4, 6), 16) / 255
  const max = Math.max(r, g, b)
  const min = Math.min(r, g, b)
  const delta = max - min
  let h = 0
  if (delta > 0) {
    if (max === r) h = 60 * (((g - b) / delta) % 6)
    else if (max === g) h = 60 * ((b - r) / delta + 2)
    else h = 60 * ((r - g) / delta + 4)
  }
  if (h < 0) h += 360
  return { h, s: max === 0 ? 0 : delta / max, v: max }
}

function syncFromHex(color: string): void {
  const hsv = hexToHsv(color)
  if (!hsv) return
  hue.value = Math.round(hsv.h)
  saturation.value = hsv.s
  value.value = hsv.v
}

function readRecent(): string[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    const parsed = raw ? JSON.parse(raw) : []
    return Array.isArray(parsed) ? parsed.filter((item) => typeof item === 'string') : []
  } catch {
    return []
  }
}

function persistRecent(): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(recent.value))
  } catch {
    // 隐私模式下忽略
  }
}

function apply(color: string): void {
  syncFromHex(color)
  recent.value = [color, ...recent.value.filter((item) => item.toLowerCase() !== color.toLowerCase())].slice(
    0,
    MAX_RECENT
  )
  persistRecent()
  emit('pick', { mode: mode.value, color })
}

let dragging = false

function updateFromPointer(event: PointerEvent): void {
  const target = svEl.value
  if (!target) return
  const rect = target.getBoundingClientRect()
  saturation.value = clamp((event.clientX - rect.left) / rect.width)
  value.value = 1 - clamp((event.clientY - rect.top) / rect.height)
}

function onPointerDown(event: PointerEvent): void {
  dragging = true
  ;(event.currentTarget as HTMLElement).setPointerCapture(event.pointerId)
  updateFromPointer(event)
}

function onPointerMove(event: PointerEvent): void {
  if (!dragging) return
  updateFromPointer(event)
}

function onPointerUp(event: PointerEvent): void {
  if (!dragging) return
  dragging = false
  const target = event.currentTarget as HTMLElement
  if (target.hasPointerCapture(event.pointerId)) target.releasePointerCapture(event.pointerId)
  apply(currentColor.value)
}
</script>

<style scoped>
.momark-colorpicker {
  display: flex;
  flex-direction: column;
  gap: 8px;
  width: 296px;
  padding: 10px;
  border: 1px solid var(--momark-border);
  border-radius: 12px;
  background: var(--momark-panel-solid);
  backdrop-filter: blur(18px) saturate(140%);
  -webkit-backdrop-filter: blur(18px) saturate(140%);
  box-shadow: 0 18px 40px -24px rgba(20, 26, 42, 0.5);
  color: var(--momark-text);
  font-size: 12px;
}

.momark-colorpicker__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.momark-colorpicker__tabs {
  display: flex;
  gap: 2px;
}

.momark-colorpicker__tabs button,
.momark-colorpicker__clear {
  border: 0;
  border-radius: 6px;
  background: transparent;
  color: var(--momark-text-dim);
  font: inherit;
  cursor: pointer;
}

.momark-colorpicker__tabs button {
  padding: 4px 9px;
}

.momark-colorpicker__tabs button.is-active {
  background: var(--momark-accent-soft);
  color: var(--momark-accent);
  font-weight: 600;
}

.momark-colorpicker__clear {
  padding: 4px 6px;
  font-size: 11.5px;
}

.momark-colorpicker__clear:hover {
  color: var(--momark-text);
}

.momark-colorpicker__sv {
  position: relative;
  height: 150px;
  border-radius: 8px;
  cursor: crosshair;
  touch-action: none;
  overflow: hidden;
}

.momark-colorpicker__sv-white,
.momark-colorpicker__sv-black {
  position: absolute;
  inset: 0;
}

.momark-colorpicker__sv-white {
  background: linear-gradient(to right, #fff, rgba(255, 255, 255, 0));
}

.momark-colorpicker__sv-black {
  background: linear-gradient(to top, #000, rgba(0, 0, 0, 0));
}

.momark-colorpicker__thumb {
  position: absolute;
  width: 12px;
  height: 12px;
  border: 2px solid #fff;
  border-radius: 50%;
  box-shadow: 0 0 0 1px rgba(0, 0, 0, 0.35);
  transform: translate(-50%, -50%);
  pointer-events: none;
}

.momark-colorpicker__hue {
  width: 100%;
  height: 10px;
  margin: 0;
  border-radius: 999px;
  background: linear-gradient(to right, #f00, #ff0, #0f0, #0ff, #00f, #f0f, #f00);
  appearance: none;
  -webkit-appearance: none;
  cursor: pointer;
}

.momark-colorpicker__hue::-webkit-slider-thumb {
  width: 14px;
  height: 14px;
  border: 2px solid #fff;
  border-radius: 50%;
  background: var(--momark-panel);
  box-shadow: 0 0 0 1px rgba(0, 0, 0, 0.25);
  appearance: none;
  -webkit-appearance: none;
}

.momark-colorpicker__hue::-moz-range-thumb {
  width: 12px;
  height: 12px;
  border: 2px solid #fff;
  border-radius: 50%;
  background: var(--momark-panel);
  box-shadow: 0 0 0 1px rgba(0, 0, 0, 0.25);
}

.momark-colorpicker__label {
  margin: 4px 0 0;
  color: var(--momark-text-dim);
  font-size: 11px;
}

.momark-colorpicker__grid {
  display: grid;
  grid-template-columns: repeat(8, 1fr);
  gap: 4px;
}

.momark-colorpicker__swatch {
  height: auto;
  min-width: 0;
  aspect-ratio: 1;
  border: 1px solid var(--momark-border);
  border-radius: 4px;
  cursor: pointer;
  padding: 0;
}

.momark-colorpicker__swatch:hover {
  outline: 2px solid color-mix(in oklch, var(--momark-accent) 45%, transparent);
  outline-offset: 1px;
}

.momark-colorpicker__swatch.is-empty {
  background: transparent;
  border-style: dashed;
  cursor: default;
}
</style>
