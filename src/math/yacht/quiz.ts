/**
 * ヨットの場面から確率の問題を作る。難しさは engine.difficulty で 0〜100 に点数化し、
 * 生徒の「確率の力」（rating）に近い問題を選ぶ。
 */
import { type Dice, type Ev, CAT_LABEL, type Cat, bestKeep, count1, counts, diffLevel, difficulty, evText, fval, frac, type Frac, holds, outcomes, prob1, prob2 } from './engine'

export type YQKind = 'prob' | 'compare' | 'prob2'
export interface YQ {
  kind: YQKind
  dice: Dice // 5個の目
  kept: boolean[] // 残す目（prob・prob2）
  keptB?: boolean[] // compare のときのもう1つの残し方
  rolls: 1 | 2
  ev: Ev
  prompt: string
  choices: string[] // TeX（$…$）をふくむ
  answer: string
  note: string
  diff: number
  why: string[]
}

const r6 = () => 1 + Math.floor(Math.random() * 6)
const pick = <T,>(a: T[]) => a[Math.floor(Math.random() * a.length)]
const shuffle = <T,>(a: T[]) => {
  const b = [...a]
  for (let i = b.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[b[i], b[j]] = [b[j], b[i]]
  }
  return b
}
const pct = (v: number) => (v * 100 < 0.1 ? `${(v * 100).toFixed(2)}%` : `${(v * 100).toFixed(1)}%`)
export const ftex = (f: Frac) => (f.n === 0 ? '$0$' : f.d === 1 ? `$${f.n}$` : `$\\dfrac{${f.n}}{${f.d}}$`)

/** 残す目（boolean の並び）から目の配列へ */
export const keptDice = (d: Dice, k: boolean[]) => d.filter((_, i) => k[i])
/** 目の配列に合わせて、どのサイコロを残すかの印をつける */
export function markKeep(d: Dice, keep: Dice): boolean[] {
  const rest = [...keep]
  return d.map((v) => {
    const i = rest.indexOf(v)
    if (i < 0) return false
    rest.splice(i, 1)
    return true
  })
}

/** その目から、ねらいになりそうなできごとの候補 */
function events(d: Dice): Ev[] {
  const c = counts(d)
  const top = c.indexOf(Math.max(...c.slice(1)))
  const evs: Ev[] = [
    { t: 'cat', cat: 'yacht' },
    { t: 'cat', cat: 'four' },
    { t: 'cat', cat: 'full' },
    { t: 'cat', cat: 'sstr' },
    { t: 'cat', cat: 'bstr' },
    { t: 'atleast', face: top, n: Math.min(5, c[top] + 1) },
    { t: 'atleast', face: r6(), n: 1 + Math.floor(Math.random() * 3) },
    { t: 'sumge', s: 18 + Math.floor(Math.random() * 10) },
  ]
  const face = r6()
  const catU = (['ones', 'twos', 'threes', 'fours', 'fives', 'sixes'] as Cat[])[face - 1]
  evs.push({ t: 'catge', cat: catU, v: face * (2 + Math.floor(Math.random() * 3)) })
  return evs
}

/** ふつうに考えられる残し方（いちばんよい残し方か、同じ目・続いた目を残す） */
function someKeep(d: Dice, ev: Ev): Dice {
  if (Math.random() < 0.65) {
    const b = bestKeep(d, ev)
    if (b.length > 0 && b.length < 5) return b
  }
  const n = 1 + Math.floor(Math.random() * 4)
  return shuffle(d).slice(0, n)
}

/** 4択のまちがい：よくある考えちがいから */
function distractors(kept: Dice, ev: Ev, right: Frac): Frac[] {
  const k = 5 - kept.length
  const N = 6 ** k
  const c = count1(kept, ev)
  const sets = new Set<string>()
  for (const r of outcomesOf(k)) if (holdsAll(kept, r, ev)) sets.add([...r].sort().join(''))
  const out: Frac[] = []
  const add = (n: number, d: number) => {
    if (n <= 0 || d <= 0 || n > d) return
    const f = frac(n, d)
    if (f.n === right.n && f.d === right.d) return
    if (out.some((x) => x.n === f.n && x.d === f.d)) return
    out.push(f)
  }
  add(sets.size, N) // 並べ方を数え忘れた
  add(N - c, N) // 余事象とまちがえた
  add(Math.min(k, 6), 6) // 「1個あたり 1/6 を足す」
  add(1, N) // 1通りだけと考えた
  add(c, 6 ** Math.max(1, k - 1)) // 分母をまちがえた
  add(c, 6 * k)
  for (let j = 1; out.length < 3 && j < 30; j++) add(c + (j % 2 ? j : -j), N)
  return out.slice(0, 3)
}
const outcomesOf = outcomes
const holdsAll = (kept: Dice, r: number[], ev: Ev) => holds(ev, [...kept, ...r])

const diceStr = (d: Dice) => d.join('・')

function makeProb(d: Dice, kept: Dice, ev: Ev): YQ | null {
  const k = 5 - kept.length
  if (k < 1) return null
  const c = count1(kept, ev)
  const N = 6 ** k
  if (c === 0 || c === N) return null
  const right = frac(c, N)
  const ws = distractors(kept, ev, right)
  if (ws.length < 3) return null
  const sets = new Set<string>()
  for (const r of outcomes(k)) if (holds(ev, [...kept, ...r])) sets.add([...r].sort().join(''))
  const df = difficulty(kept, ev, 1)
  let note = `振り直す${k}個の出方は 6${k > 1 ? '⁰¹²³⁴⁵'[k] : ''} = ${N}通り。そのうち「${evText(ev)}」になるのは ${c}通り`
  if (c > sets.size) note += `（目の組は${sets.size}種類、それぞれの並べ方を入れて${c}通り）`
  note += `。だから ${c}/${N}`
  if (right.d !== N) note += ` = ${right.n}/${right.d}`
  note += `（約${pct(fval(right))}）。`
  if (c / N > 0.5 && k >= 2) note += `起こらない場合（${N - c}通り）を数えて 1 − ${N - c}/${N} としても求められる。`
  const answer = ftex(right)
  return {
    kind: 'prob',
    dice: d,
    kept: markKeep(d, kept),
    rolls: 1,
    ev,
    prompt: `${diceStr(kept)} を残して、${k}個を1回振り直します。「${evText(ev)}」になる確率は？`,
    choices: shuffle([answer, ...ws.map(ftex)]),
    answer,
    note,
    diff: df.score,
    why: df.why,
  }
}

function makeCompare(d: Dice, ev: Ev): YQ | null {
  const a = bestKeep(d, ev)
  let b: Dice = []
  for (let t = 0; t < 10; t++) {
    b = shuffle(d).slice(0, 1 + Math.floor(Math.random() * 4))
    if ([...b].sort().join('') !== [...a].sort().join('')) break
  }
  if (a.length === 0 || a.length === 5 || b.length === 0) return null
  const pa = prob1(a, ev)
  const pb = prob1(b, ev)
  if (fval(pa) === 0 && fval(pb) === 0) return null
  const [A, B] = Math.random() < 0.5 ? [a, b] : [b, a]
  const fA = prob1(A, ev)
  const fB = prob1(B, ev)
  const va = fval(fA)
  const vb = fval(fB)
  const opts = [`A（${diceStr(A)} を残す）`, `B（${diceStr(B)} を残す）`, 'どちらも同じ']
  const answer = Math.abs(va - vb) < 1e-12 ? opts[2] : va > vb ? opts[0] : opts[1]
  const df = difficulty(A.length <= B.length ? A : B, ev, 1, true)
  return {
    kind: 'compare',
    dice: d,
    kept: markKeep(d, A),
    keptB: markKeep(d, B),
    rolls: 1,
    ev,
    prompt: `「${evText(ev)}」をねらいます。あと1回振れるとき、なりやすいのはどちらの残し方？`,
    choices: [...opts, '条件によって変わるので決まらない'],
    answer,
    note: `A は ${fA.n === 0 ? "0（なれない）" : `${fA.n}/${fA.d}（約${pct(va)}）`}、B は ${fB.n === 0 ? "0（なれない）" : `${fB.n}/${fB.d}（約${pct(vb)}）`}。`,
    diff: df.score,
    why: df.why,
  }
}

function makeProb2(d: Dice, kept: Dice, ev: Ev): YQ | null {
  const k = 5 - kept.length
  if (k < 1) return null
  const p2 = prob2(kept, ev)
  const p1 = prob1(kept, ev)
  const v2 = fval(p2)
  const v1 = fval(p1)
  if (v2 <= 0 || v2 >= 1) return null
  const right = pct(v2)
  const naive = 1 - (1 - v1) ** 2 // 「2回とも同じ残し方でやり直す」と考えた
  const cands = [v1, Math.min(1, v1 * 2), naive, v2 * 0.6, Math.min(0.999, v2 * 1.5), v2 / 2].map(pct)
  const ws = [...new Set(cands.filter((x) => x !== right))].slice(0, 3)
  if (ws.length < 3) return null
  const df = difficulty(kept, ev, 2)
  return {
    kind: 'prob2',
    dice: d,
    kept: markKeep(d, kept),
    rolls: 2,
    ev,
    prompt: `${diceStr(kept)} を残して${k}個を振ります。あと2回振れて、1回目の結果を見てうまく残し直すとき、「${evText(ev)}」になる確率に近いのは？`,
    choices: shuffle([right, ...ws]),
    answer: right,
    note: `1回目に出た目ごとに、いちばんなりやすい残し方を選んでもう1回振る、として全部の場合を計算すると約${right}（${p2.n}/${p2.d}）。1回だけなら約${pct(v1)}なので、2回目のチャンスでぐっと上がる。`,
    diff: df.score,
    why: df.why,
  }
}

/** 1問作る（目の値を指定すると、その場面から） */
export function makeYQ(opt: { kind?: YQKind; dice?: Dice; kept?: Dice; ev?: Ev } = {}): YQ | null {
  const d = opt.dice ?? Array.from({ length: 5 }, r6)
  const ev = opt.ev ?? pick(events(d))
  const kind = opt.kind ?? 'prob'
  if (kind === 'compare') return makeCompare(d, ev)
  const kept = opt.kept ?? someKeep(d, ev)
  return kind === 'prob2' ? makeProb2(d, kept, ev) : makeProb(d, kept, ev)
}

/** ねらいの難しさ target に近い問題を選ぶ（いくつか作って、いちばん近いもの） */
export function makeYQNear(target: number): YQ {
  let best: YQ | null = null
  for (let i = 0; i < 24; i++) {
    const r = Math.random()
    const kind: YQKind = target >= 60 && r < 0.3 ? 'prob2' : r < 0.82 ? 'prob' : 'compare'
    const q = makeYQ({ kind })
    if (!q) continue
    if (!best || Math.abs(q.diff - target) < Math.abs(best.diff - target)) best = q
    if (Math.abs(best.diff - target) <= 3) break
  }
  return best ?? makeYQ({ kind: 'prob', dice: [6, 6, 6, 6, 1], kept: [6, 6, 6, 6], ev: { t: 'cat', cat: 'yacht' } })!
}

/** 盤面（ゲーム中）から：いま残している目で、いちばん関係のありそうなできごとの問題 */
export function makeYQFromGame(d: Dice, held: boolean[], open: Cat[]): YQ | null {
  const kept = keptDice(d, held)
  if (kept.length === 0 || kept.length === 5) return null
  const evs: Ev[] = open
    .filter((c) => c !== 'choice')
    .map((c): Ev => (['ones', 'twos', 'threes', 'fours', 'fives', 'sixes'].includes(c) ? { t: 'atleast', face: ['ones', 'twos', 'threes', 'fours', 'fives', 'sixes'].indexOf(c) + 1, n: 3 } : { t: 'cat', cat: c }))
  const ok = evs
    .map((ev) => ({ ev, c: count1(kept, ev), N: 6 ** (5 - kept.length) }))
    .filter((x) => x.c > 0 && x.c < x.N)
    .sort((a, b) => b.c / b.N - a.c / a.N)
  if (!ok.length) return null
  const ev = pick(ok.slice(0, 3)).ev
  return makeProb(d, kept, ev)
}

export { CAT_LABEL, diffLevel }

// ================= 確率の力（生徒ごと・この端末） =================
const KEY = 'yacht-rating-v1'
export function loadRating(): number {
  try {
    const v = Number(localStorage.getItem(KEY))
    return Number.isFinite(v) && v > 0 ? v : 15
  } catch {
    return 15
  }
}
/** 正解・不正解で確率の力を上げ下げ（難しい問題に正解すると大きく上がる） */
export function updateRating(r: number, diff: number, ok: boolean) {
  const expect = 1 / (1 + Math.exp((diff - r) / 12))
  const next = Math.max(0, Math.min(100, r + 10 * ((ok ? 1 : 0) - expect)))
  try {
    localStorage.setItem(KEY, String(next))
  } catch {
    /* ignore */
  }
  return next
}
