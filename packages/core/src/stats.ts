import type { MomarkStats } from './types'

export function countStats(text: string): MomarkStats {
  const source = text ?? ''
  const cjk = (source.match(/[\u3400-\u4dbf\u4e00-\u9fff]/g) ?? []).length
  const words = (source.match(/[A-Za-z0-9]+(?:['-][A-Za-z0-9]+)*/g) ?? []).length
  const lines = source ? source.split(/\r?\n/).length : 0
  const chars = cjk + words
  return {
    cjk,
    words,
    chars,
    lines,
    minutes: Math.max(1, Math.round(chars / 400))
  }
}
