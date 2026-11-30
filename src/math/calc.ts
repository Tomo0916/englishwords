/** 数学：計算トレーニングの問題（九九・暗算・正負の数）。バトルと練習で共通に使う */

export type CalcKind = 'kuku' | 'addsub' | 'muldiv' | 'signed'

export interface CalcInfo {
  label: string
  detail: string
  grade: string
}
export const CALC_INFO: Record<CalcKind, CalcInfo> = {
  kuku: { label: '九九', detail: '1の段〜9の段のかけ算', grade: '小学校' },
  addsub: { label: 'たし算・ひき算', detail: '2けたの暗算', grade: '小学校' },
  muldiv: { label: 'かけ算・わり算', detail: '2けた×1けた、わり切れるわり算', grade: '小学校' },
  signed: { label: '正負の数', detail: '負の数のたし算・ひき算・かけ算', grade: '中1' },
}
export const CALC_KINDS = Object.keys(CALC_INFO) as CalcKind[]

export interface CalcQ {
  kind: CalcKind
  /** 画面に出す式（例：7 × 8） */
  text: string
  answer: number
}

const rnd = (lo: number, hi: number) => lo + Math.floor(Math.random() * (hi - lo + 1))
const MINUS = '−'
/** 負の数はかっこをつけて表示 */
const num = (n: number) => (n < 0 ? `(${MINUS}${-n})` : String(n))

/** dan を指定すると、その段だけ（九九の練習用） */
export function makeCalc(kind: CalcKind, dan?: number): CalcQ {
  switch (kind) {
    case 'kuku': {
      const a = dan ?? rnd(1, 9)
      const b = rnd(1, 9)
      return { kind, text: `${a} × ${b}`, answer: a * b }
    }
    case 'addsub': {
      if (Math.random() < 0.5) {
        const a = rnd(11, 89)
        const b = rnd(11, 99 - a > 11 ? 99 - a : 11)
        return { kind, text: `${a} + ${b}`, answer: a + b }
      }
      const a = rnd(30, 99)
      const b = rnd(11, a - 1)
      return { kind, text: `${a} ${MINUS} ${b}`, answer: a - b }
    }
    case 'muldiv': {
      if (Math.random() < 0.5) {
        const a = rnd(12, 49)
        const b = rnd(2, 9)
        return { kind, text: `${a} × ${b}`, answer: a * b }
      }
      const b = rnd(2, 9)
      const q = rnd(2, 12)
      return { kind, text: `${b * q} ÷ ${b}`, answer: q }
    }
    case 'signed': {
      let a = rnd(-9, 9)
      let b = rnd(-9, 9)
      if (a >= 0 && b >= 0) a = -Math.max(1, a) // どちらかは負の数に
      if (b === 0) b = -rnd(1, 9)
      const op = rnd(0, 2)
      if (op === 0) return { kind, text: `${num(a)} + ${num(b)}`, answer: a + b }
      if (op === 1) return { kind, text: `${num(a)} ${MINUS} ${num(b)}`, answer: a - b }
      return { kind, text: `${num(a)} × ${num(b)}`, answer: a * b }
    }
  }
}

/** 入力された文字を数に（全角や「−」も受け付ける） */
export function parseAnswer(s: string): number | null {
  const t = s
    .replace(/[０-９]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0xfee0))
    .replace(/[−ー－‐]/g, '-')
    .replace(/\s/g, '')
  if (!/^-?\d+$/.test(t)) return null
  return Number(t)
}
