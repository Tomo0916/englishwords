/**
 * ヨット（サイコロ5個）のルールと、確率の正確な計算。
 * 役は「世界のアソビ大全51」の形：1〜6・チョイス・フォーダイス・フルハウス・S/Bストレート・ヨット（12欄、上段63点以上で+35）。
 * 確率は、振り直す目の出方（6^k 通り）をすべて数えて分数で出す。あと2回振れるときは、1回目の結果を見て
 * いちばんよい残し方をした場合の確率（すべての残し方を調べる）。
 */

export type Dice = number[]
export const CATS = ['ones', 'twos', 'threes', 'fours', 'fives', 'sixes', 'choice', 'four', 'full', 'sstr', 'bstr', 'yacht'] as const
export type Cat = (typeof CATS)[number]
export const CAT_LABEL: Record<Cat, string> = {
  ones: '1',
  twos: '2',
  threes: '3',
  fours: '4',
  fives: '5',
  sixes: '6',
  choice: 'チョイス',
  four: 'フォーダイス',
  full: 'フルハウス',
  sstr: 'S.ストレート',
  bstr: 'B.ストレート',
  yacht: 'ヨット',
}
export const CAT_HOW: Record<Cat, string> = {
  ones: '1の目の合計',
  twos: '2の目の合計',
  threes: '3の目の合計',
  fours: '4の目の合計',
  fives: '5の目の合計',
  sixes: '6の目の合計',
  choice: '5個の合計',
  four: '同じ目が4個以上で、5個の合計',
  full: '3個と2個の組（同じ目×3＋別の同じ目×2）で、5個の合計',
  sstr: '4つ続いた数で15点',
  bstr: '5つ続いた数で30点',
  yacht: '5個とも同じ目で50点',
}
export const UPPER: Cat[] = ['ones', 'twos', 'threes', 'fours', 'fives', 'sixes']
export const BONUS_NEED = 63
export const BONUS = 35

export const counts = (d: Dice) => {
  const c = [0, 0, 0, 0, 0, 0, 0]
  for (const v of d) c[v]++
  return c
}
const sum = (d: Dice) => d.reduce((a, b) => a + b, 0)
const has = (c: number[], run: number[]) => run.every((v) => c[v] > 0)

export function score(cat: Cat, d: Dice): number {
  const c = counts(d)
  const i = UPPER.indexOf(cat)
  if (i >= 0) return c[i + 1] * (i + 1)
  const max = Math.max(...c)
  switch (cat) {
    case 'choice':
      return sum(d)
    case 'four':
      return max >= 4 ? sum(d) : 0
    case 'full':
      return c.includes(3) && c.includes(2) ? sum(d) : 0
    case 'sstr':
      return has(c, [1, 2, 3, 4]) || has(c, [2, 3, 4, 5]) || has(c, [3, 4, 5, 6]) ? 15 : 0
    case 'bstr':
      return has(c, [1, 2, 3, 4, 5]) || has(c, [2, 3, 4, 5, 6]) ? 30 : 0
    case 'yacht':
      return max === 5 ? 50 : 0
  }
  return 0
}

export type Sheet = Partial<Record<Cat, number>>
export const upperSum = (s: Sheet) => UPPER.reduce((a, k) => a + (s[k] ?? 0), 0)
export const total = (s: Sheet) => CATS.reduce((a, k) => a + (s[k] ?? 0), 0) + (upperSum(s) >= BONUS_NEED ? BONUS : 0)

// ================= 確率 =================

/** できごと（5個の目がそろったときに成り立つか） */
export type Ev =
  | { t: 'cat'; cat: Cat } // その役になる（点が入る）
  | { t: 'atleast'; face: number; n: number } // face の目が n 個以上
  | { t: 'sumge'; s: number } // 合計が s 以上
  | { t: 'catge'; cat: Cat; v: number } // その欄が v 点以上

export function holds(ev: Ev, d: Dice): boolean {
  switch (ev.t) {
    case 'cat':
      return score(ev.cat, d) > 0
    case 'atleast':
      return counts(d)[ev.face] >= ev.n
    case 'sumge':
      return sum(d) >= ev.s
    case 'catge':
      return score(ev.cat, d) >= ev.v
  }
}

export function evText(ev: Ev): string {
  switch (ev.t) {
    case 'cat':
      return ev.cat === 'four' ? 'フォーダイス（同じ目が4個以上）' : CAT_LABEL[ev.cat]
    case 'atleast':
      return `${ev.face}の目が${ev.n}個以上`
    case 'sumge':
      return `5個の合計が${ev.s}以上`
    case 'catge':
      return `「${CAT_LABEL[ev.cat]}」の欄が${ev.v}点以上`
  }
}

/** k 個の目の出方をすべて（6^k 通り） */
const SEQ: number[][][] = [[[]]]
for (let k = 1; k <= 5; k++) SEQ[k] = SEQ[k - 1].flatMap((s) => [1, 2, 3, 4, 5, 6].map((v) => [...s, v]))
export const outcomes = (k: number) => SEQ[k]

const keyOf = (ev: Ev) => JSON.stringify(ev)
const msKey = (d: Dice) => [...d].sort().join('')
const memo1 = new Map<string, number>()

/** 残した目 kept のまま、残りを1回振ってできごとが起こる場合の数（分母は 6^(5-kept.length)） */
export function count1(kept: Dice, ev: Ev): number {
  const key = keyOf(ev) + '|' + msKey(kept)
  const hit = memo1.get(key)
  if (hit != null) return hit
  let n = 0
  for (const r of SEQ[5 - kept.length]) if (holds(ev, [...kept, ...r])) n++
  memo1.set(key, n)
  return n
}

/** 5個の目から、残し方（部分集合）をすべて（同じ目の組は1回だけ） */
function keeps(d: Dice): Dice[] {
  const seen = new Set<string>()
  const out: Dice[] = []
  for (let m = 0; m < 32; m++) {
    const k = d.filter((_, i) => m & (1 << i))
    const s = msKey(k)
    if (!seen.has(s)) {
      seen.add(s)
      out.push(k)
    }
  }
  return out
}

export interface Frac {
  n: number
  d: number
}
const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a)
export const frac = (n: number, d: number): Frac => {
  const g = gcd(n, d) || 1
  return { n: n / g, d: d / g }
}
export const fval = (f: Frac) => f.n / f.d

/** 1回振れるとき */
export function prob1(kept: Dice, ev: Ev): Frac {
  return frac(count1(kept, ev), 6 ** (5 - kept.length))
}

const memo2 = new Map<string, number>()
/** 5個の目 d を見て、あと1回振れるとき、いちばんよい残し方での確率（分母 6^5 にそろえた分子） */
function best1(d: Dice, ev: Ev): number {
  const key = keyOf(ev) + '|' + msKey(d)
  const hit = memo2.get(key)
  if (hit != null) return hit
  let best = 0
  for (const k of keeps(d)) best = Math.max(best, count1(k, ev) * 6 ** k.length) // 分母 6^5 にそろえる
  memo2.set(key, best)
  return best
}

/** あと2回振れるとき：kept を残して振り、その結果を見てうまく残し直してもう1回振る */
export function prob2(kept: Dice, ev: Ev): Frac {
  const k = 5 - kept.length
  let n = 0
  for (const r of SEQ[k]) n += best1([...kept, ...r], ev)
  return frac(n, 6 ** k * 6 ** 5)
}

/** そのときにいちばんよい残し方（1回振れるとき） */
export function bestKeep(d: Dice, ev: Ev): Dice {
  let best: Dice = []
  let v = -1
  for (const k of keeps(d)) {
    const p = fval(prob1(k, ev))
    if (p > v + 1e-12 || (Math.abs(p - v) < 1e-12 && k.length > best.length)) {
      v = p
      best = k
    }
  }
  return best
}

// ================= 難しさ =================

export interface Diff {
  score: number // 0〜100
  why: string[] // 何が難しいか（先生・生徒向けの説明）
}

/** できごとを満たす目の出方のうち、目の組（並べ方をのぞいたもの）がいくつあるか */
function shapes(kept: Dice, ev: Ev) {
  const k = 5 - kept.length
  const set = new Set<string>()
  let seqs = 0
  for (const r of SEQ[k])
    if (holds(ev, [...kept, ...r])) {
      seqs++
      set.add(msKey(r))
    }
  return { seqs, sets: set.size }
}

/** 1問の難しさを、必要な考え方から点数にする */
export function difficulty(kept: Dice, ev: Ev, rolls: 1 | 2, compare = false): Diff {
  const k = 5 - kept.length
  const why: string[] = []
  let s = [0, 8, 22, 38, 55, 68][k]
  why.push(`振り直すのは${k}個（${6 ** k}通り）`)
  if (rolls === 1 && k > 0) {
    const { seqs, sets } = shapes(kept, ev)
    if (seqs > sets) {
      s += Math.min(14, 4 + Math.log2(seqs / sets) * 3)
      why.push('並べ方（どのサイコロがどの目か）を数える')
    }
    if (sets >= 3) {
      s += Math.min(12, 3 + sets * 0.6)
      why.push('いくつかの場合に分けて数える')
    }
    const p = count1(kept, ev) / 6 ** k
    if (p > 0.5 && k >= 2) {
      s += 8
      why.push('余事象（起こらない場合）を使うと速い')
    }
    if (ev.t === 'sumge' || ev.t === 'catge') {
      s += 6
      why.push('合計（点数）を考える')
    }
  }
  if (rolls === 2) {
    s += 30
    why.push('2回振り直す（1回目の結果で残し方を変える・高校レベル）')
  }
  if (compare) {
    s += 6
    why.push('2つの残し方をくらべる')
  }
  return { score: Math.max(1, Math.min(100, Math.round(s))), why }
}

export const diffLevel = (s: number) => (s < 20 ? 1 : s < 40 ? 2 : s < 60 ? 3 : s < 80 ? 4 : 5)
export const LEVEL_NAME = ['', 'Lv1 はじめ', 'Lv2 基本', 'Lv3 標準', 'Lv4 発展', 'Lv5 チャレンジ']
