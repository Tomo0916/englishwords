/** 単語バトル：サーバーとのやりとりと、問題・順位の計算 */
import { displayName, isNickAccount } from './account'
import { meaningText, pickDistractors, shuffle, supports } from './quiz'
import { supabase } from './supabase'
import type { Word } from './types'
import { type CalcKind, type CalcQ, makeCalc } from './math/calc'
import { type ChoiceKind, type ChoiceQ, makeChoice } from './math/more'
import { type ProofKind, type ProofQ, makeProof } from './math/proof'
import { type GeoKind, type GeoQ, REGIONS, makeGeo } from './social/geo'
import { type UnitQ, makeUnitQ } from './subjects/units'

export type Subject = 'english' | 'math' | 'social' | 'science' | 'japanese'
export type EnglishKind = 'en2ja' | 'listen' | 'ja2en' | 'spell'
export type BattleKind = EnglishKind | CalcKind | ChoiceKind | ProofKind | GeoKind | 'qa'
export type Phase = 'ready' | 'countdown' | 'run' | 'done' | 'closed'

export const KIND_INFO: Record<BattleKind, { label: string; detail: string; pts: number }> = {
  en2ja: { label: '意味を選ぶ', detail: '英単語 → 日本語を4択', pts: 10 },
  listen: { label: '聞き取り', detail: '音声だけ → 意味を4択', pts: 15 },
  ja2en: { label: '単語を選ぶ', detail: '日本語 → 英単語を4択', pts: 15 },
  spell: { label: 'スペル', detail: '日本語 → 英単語を入力', pts: 30 },
  kuku: { label: '九九', detail: '1の段〜9の段', pts: 10 },
  addsub: { label: 'たし算・ひき算', detail: '2けたの暗算', pts: 15 },
  muldiv: { label: 'かけ算・わり算', detail: '2けた×1けた、わり算', pts: 20 },
  signed: { label: '正負の数', detail: '中1・負の数の計算', pts: 20 },
  eq: { label: '1次方程式', detail: '中1・x の値', pts: 20 },
  frac: { label: '分数の計算', detail: '4択', pts: 20 },
  expr: { label: '文字式', detail: '中1・4択', pts: 20 },
  prob: { label: '確率', detail: '中2・4択', pts: 25 },
  pcond: { label: '合同条件えらび', detail: '中2・図を見て合同条件を選ぶ', pts: 20 },
  preason: { label: '理由あて', detail: '中2・等しい理由を選ぶ', pts: 20 },
  pcorr: { label: '対応する頂点', detail: '中2・合同な三角形の対応', pts: 15 },
  gpref: { label: '県名あて', detail: '地図の赤い県の名前', pts: 15 },
  gcap: { label: '県庁所在地', detail: '県名から県庁所在地', pts: 15 },
  gfact: { label: '地域の特色', detail: '自然・産業・文化の一問一答', pts: 20 },
  qa: { label: '単元から', detail: '選んだ単元（教科書の章）から', pts: 15 },
}
export const SUBJECT_KINDS: Record<Subject, BattleKind[]> = {
  english: ['en2ja', 'listen', 'ja2en', 'spell'],
  math: ['kuku', 'addsub', 'muldiv', 'signed', 'eq', 'frac', 'expr', 'prob', 'pcond', 'preason', 'pcorr', 'qa'],
  social: ['gpref', 'gcap', 'gfact', 'qa'],
  science: ['qa'],
  japanese: ['qa'],
}
export const SUBJECT_LABEL: Record<Subject, string> = { english: '英語', math: '数学', social: '社会', science: '理科', japanese: '国語' }
export const ALL_KINDS = SUBJECT_KINDS.english
/** 3問連続正解ごとのボーナス */
export const STREAK_BONUS = 5
/** まちがえたあと、次の問題に進めるまでの時間 */
export const PENALTY_MS = 1000

export interface Player {
  user_id: string
  email: string
  team: number
  me: boolean
  score: number | null
  answered: number | null
  correct: number | null
  best_streak: number | null
  avatar?: string | null
  title?: string | null
  half_score?: number | null
  lv?: number
  mult?: number
  shields?: number | null
  /** 表彰用の記録（終わってから届く） */
  stats?: {
    lucky?: number
    last_pts?: number
    shield_saves?: number
    first_ms?: number | null
    max_add?: number
    kinds?: Record<string, number>
  } | null
}

export interface Battle {
  id: string
  subject?: Subject
  /** ラッキー問題・ラストチャンス・シールド */
  fun?: boolean
  /** 強さに合わせて得点の倍率を変える */
  handicap?: boolean
  /** 生徒同士の対戦ルーム */
  room?: boolean
  owner_me?: boolean
  code?: string | null
  status: 'ready' | 'run' | 'closed'
  phase: Phase
  mode: 'team' | 'solo'
  teams: number
  word_ids: number[]
  /** 一問一答の単元 */
  units?: string[]
  kinds: BattleKind[]
  sec: number
  hide_last: boolean
  title: string | null
  start_at: string | null
  end_at: string | null
  now: string
  hidden: boolean
  players: Player[]
  /** 受け取ったときの端末の時刻（サーバーとの時計のずれを直すため） */
  at: number
}

export const TEAM_NAMES = ['レッド', 'ブルー', 'グリーン', 'イエロー', 'パープル', 'オレンジ']
export const teamName = (t: number) => `${TEAM_NAMES[t] ?? t + 1}チーム`

/** ランキングに出す名前（メールアドレスで登録した人は @ の前だけ） */
export const playerName = (email: string) => (isNickAccount(email) ? displayName(email) : email.split('@')[0])

/** サーバーの時刻で見た「いま」（ミリ秒） */
export const serverNow = (b: Battle) => Date.parse(b.now) + (Date.now() - b.at)
export function msLeft(b: Battle) {
  return b.end_at ? Date.parse(b.end_at) - serverNow(b) : 0
}
export function msToStart(b: Battle) {
  return b.start_at ? Date.parse(b.start_at) - serverNow(b) : 0
}
/** 手元の時計で今の段階を計算する（サーバーに聞き直さなくても、時間切れが分かる） */
export function livePhase(b: Battle): Phase {
  if (b.phase === 'closed' || b.phase === 'ready') return b.phase
  if (msToStart(b) > 0) return 'countdown'
  if (msLeft(b) > 0) return 'run'
  return 'done'
}
/** 最後の1分を隠す時間帯か */
export const isHiddenNow = (b: Battle) => b.hide_last && livePhase(b) === 'run' && msLeft(b) <= 60_000
/** ラストチャンス（最後の30秒は点数2倍）の時間帯か */
export const isLastChance = (b: Battle) => b.fun !== false && livePhase(b) === 'run' && msLeft(b) <= 30_000

const stamp = (data: unknown): Battle | null => (data ? { ...(data as Omit<Battle, 'at'>), at: Date.now() } : null)

async function call(fn: string, args?: Record<string, unknown>): Promise<Battle | null> {
  if (!supabase) return null
  const { data, error } = await supabase.rpc(fn, args)
  if (error) throw new Error(error.message)
  return stamp(data)
}

export const fetchCurrent = () => call('battle_current')
export const fetchBattle = (id: string) => call('battle_get', { p_id: id })
export const joinBattle = (id: string) => call('battle_join', { p_id: id })
export const adminLatest = () => call('admin_battle_latest')
export const adminStart = (id: string) => call('admin_battle_start', { p_id: id })
export const adminFinish = (id: string) => call('admin_battle_finish', { p_id: id })
export const adminMove = (id: string, user: string, team: number) => call('admin_battle_move', { p_id: id, p_user: user, p_team: team })
export async function adminAwards(id: string, list: { key: string; userId: string }[]) {
  if (!supabase || !list.length) return
  await supabase.rpc('admin_battle_awards', { p_id: id, p_awards: list.map((a) => ({ key: a.key, user_id: a.userId })) })
}
export async function adminClose(id: string) {
  if (!supabase) return
  const { error } = await supabase.rpc('admin_battle_close', { p_id: id })
  if (error) throw new Error(error.message)
}
export const roomJoin = (code: string) => call('room_join', { p_code: code })
export const roomStart = (id: string) => call('room_start', { p_id: id })
export const roomMine = () => call('room_mine')
export const roomCreate = (o: { subject: Subject; kinds: BattleKind[]; ids: number[]; sec: number; title: string; units?: string[] }) =>
  call('room_create', { p_subject: o.subject, p_kinds: o.kinds, p_ids: o.ids, p_sec: o.sec, p_title: o.title, p_units: o.units ?? [] })
export async function roomClose(id: string) {
  if (!supabase) return
  await supabase.rpc('room_close', { p_id: id })
}
export async function adminFinalize(id: string) {
  if (!supabase) return
  await supabase.rpc('admin_battle_finalize', { p_id: id })
}
export async function adminCreate(o: { subject: Subject; mode: 'team' | 'solo'; teams: number; ids: number[]; kinds: BattleKind[]; sec: number; hideLast: boolean; title: string; fun: boolean; handicap: boolean; units?: string[] }) {
  if (!supabase) return null
  const { data, error } = await supabase.rpc('admin_battle_create', {
    p_mode: o.mode,
    p_teams: o.teams,
    p_ids: o.ids,
    p_kinds: o.kinds,
    p_sec: o.sec,
    p_hide_last: o.hideLast,
    p_title: o.title,
    p_subject: o.subject,
    p_fun: o.fun,
    p_handicap: o.handicap,
    p_units: o.units ?? [],
  })
  if (error) throw new Error(error.message)
  return data as string
}

/** 答えを送る。通信に失敗したら少し待って送り直す（順番は保つ） */
let queue: Promise<unknown> = Promise.resolve()
export interface AnswerResult {
  add: number
  streak: number
  lucky?: boolean
  last?: boolean
  shield_got?: boolean
  shield_used?: boolean
  shields?: number
}
export function sendAnswer(id: string, kind: BattleKind, correct: boolean): Promise<AnswerResult | null> {
  const p = queue.then(async () => {
    if (!supabase) return null
    for (let i = 0; i < 4; i++) {
      const { data, error } = await supabase.rpc('battle_answer', { p_id: id, p_kind: kind, p_correct: correct })
      if (!error) return data as AnswerResult | null
      await new Promise((r) => setTimeout(r, 800 * (i + 1)))
    }
    return null
  })
  queue = p.catch(() => null)
  return p
}

// ---------- 問題 ----------

export interface BQuestion {
  key: number
  kind: BattleKind
  /** 英語の問題の単語 */
  word?: Word
  /** 数学（計算）の問題 */
  calc?: CalcQ
  /** 数学（証明）の問題 */
  proof?: ProofQ
  /** 数学（4択：分数・文字式・確率） */
  mathq?: ChoiceQ
  /** 社会（地理）の問題 */
  geo?: GeoQ
  /** 一問一答 */
  unitq?: UnitQ
  /** 4択の選択肢（スペル・計算は空） */
  options: string[]
  answer: string
}

const canAsk = (w: Word, k: BattleKind) => (k === 'spell' ? supports(w, 'spell') : supports(w, 'en2ja'))

/** 数学（計算）の問題の列 */
export function makeMathStream(kinds: BattleKind[], units: string[] = []) {
  let key = 0
  const ks = kinds.filter((k) => SUBJECT_KINDS.math.includes(k) && (k !== 'qa' || units.length > 0))
  const recent: string[] = []
  const isProof = (k: BattleKind): k is ProofKind => k === 'pcond' || k === 'preason' || k === 'pcorr'
  let last = ''
  return function next(): BQuestion {
    const kind = ks[Math.floor(Math.random() * ks.length)] ?? 'kuku'
    key++
    if (kind === 'qa') {
      let u = makeUnitQ(units)
      for (let i = 0; i < 8 && recent.includes(u.key); i++) u = makeUnitQ(units)
      recent.push(u.key)
      if (recent.length > 8) recent.shift()
      return { key, kind: 'qa', unitq: u, options: u.choices, answer: u.answer }
    }
    if (isProof(kind)) {
      // 同じ問題が続かないように
      let proof = makeProof(kind)
      for (let i = 0; i < 5 && proof.key === last; i++) proof = makeProof(kind)
      last = proof.key
      const right = proof.choices.find((c) => c.correct)!
      return { key, kind, proof, options: proof.choices.map((c) => c.label), answer: right.label }
    }
    if (kind === 'frac' || kind === 'expr' || kind === 'prob') {
      const mq = makeChoice(kind)
      return { key, kind, mathq: mq, options: mq.choices, answer: mq.answer }
    }
    const calc = makeCalc(kind as CalcKind)
    return { key, kind, calc, options: [], answer: String(calc.answer) }
  }
}

/** 出題範囲から、終わりのない問題の列を作る（同じ語は一巡するまで出さない） */
export function makeQuestionStream(words: Word[], kinds: BattleKind[], pool: Word[]) {
  let bag: Word[] = []
  let key = 0
  return function next(): BQuestion {
    if (!bag.length) bag = shuffle(words)
    const w = bag.pop()!
    const ok = kinds.filter((k): k is EnglishKind => SUBJECT_KINDS.english.includes(k) && canAsk(w, k))
    const kind = ok[Math.floor(Math.random() * ok.length)] ?? 'en2ja'
    key++
    if (kind === 'spell') return { key, word: w, kind, options: [], answer: w.word }
    const toEn = kind === 'ja2en'
    const keyOf = toEn ? (x: Word) => x.word : meaningText
    const wrong = pickDistractors(w, pool, 3, keyOf).map(keyOf)
    return { key, word: w, kind, options: shuffle([keyOf(w), ...wrong]), answer: keyOf(w) }
  }
}

/** 社会（地理）の問題の列。地方はバトルの word_ids に番号（REGIONS の順）で入れてある */
export function makeSocialStream(kinds: BattleKind[], regionIdx: number[], units: string[] = []) {
  let key = 0
  const ks = kinds.filter((k): k is GeoKind => k !== 'qa' && SUBJECT_KINDS.social.includes(k))
  const regions = regionIdx.map((i) => REGIONS[i]?.key).filter(Boolean)
  const recent: string[] = []
  const useQa = kinds.includes('qa') && units.length > 0
  return function next(): BQuestion {
    // 一問一答と地理をまぜる（地理の種類がなければ一問一答だけ）
    if (useQa && (!ks.length || !regions.length || Math.random() < 1 / (ks.length + 1))) {
      let u = makeUnitQ(units)
      for (let i = 0; i < 8 && recent.includes(u.key); i++) u = makeUnitQ(units)
      recent.push(u.key)
      if (recent.length > 8) recent.shift()
      key++
      return { key, kind: 'qa', unitq: u, options: u.choices, answer: u.answer }
    }
    let geo = makeGeo(ks[Math.floor(Math.random() * ks.length)] ?? 'gpref', regions)
    for (let i = 0; i < 8 && recent.includes(geo.key); i++) geo = makeGeo(ks[Math.floor(Math.random() * ks.length)] ?? 'gpref', regions)
    recent.push(geo.key)
    if (recent.length > 6) recent.shift()
    key++
    return { key, kind: geo.kind, geo, options: geo.choices, answer: geo.answer }
  }
}

// ---------- 順位 ----------

export interface Rank {
  key: string
  avatar?: string | null
  name: string
  score: number
  sub: string
  team?: number
  me?: boolean
}

/** 個人戦は点数順。チーム戦は「答えた人の平均点」順（人数の差が出ないように） */
export function ranking(b: Battle): Rank[] {
  if (b.mode === 'solo') {
    return b.players
      .map((p) => ({ key: p.user_id, avatar: p.avatar, name: playerName(p.email), score: p.score ?? 0, sub: p.answered != null ? `${p.correct}/${p.answered}問` : '', me: p.me }))
      .sort((a, c) => c.score - a.score)
  }
  const out: Rank[] = []
  for (let t = 0; t < b.teams; t++) {
    const ms = b.players.filter((p) => p.team === t)
    const active = ms.filter((p) => (p.answered ?? 0) > 0)
    const base = active.length ? active : ms
    const avg = base.length ? base.reduce((s, p) => s + (p.score ?? 0), 0) / base.length : 0
    out.push({ key: `t${t}`, name: teamName(t), score: Math.round(avg * 10) / 10, sub: `${ms.length}人`, team: t, me: ms.some((p) => p.me) })
  }
  return out.sort((a, c) => c.score - a.score)
}

/** 同点は同じ順位 */
export function places(rs: Rank[]) {
  return rs.map((r, i) => 1 + rs.findIndex((x, j) => j <= i && x.score === r.score))
}

export const mmss = (ms: number) => {
  const s = Math.max(0, Math.ceil(ms / 1000))
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
}

// ---------- MVP ----------

export type AwardGroup = 'main' | 'special' | 'genre' | 'team'
export const AWARD_GROUP_LABEL: Record<AwardGroup, string> = { main: 'メインの賞', special: 'とくべつ賞', genre: '問題の種類の王', team: 'チームの柱' }

export interface Award {
  key: string
  group: AwardGroup
  avatar?: string | null
  title: string
  desc: string
  name: string
  userId: string
  value: string
  me: boolean
  team: number
}

/** 賞の名前（記録・マイページで使う。種類の王・チームの柱は key から作る） */
export function awardName(key: string) {
  if (key.startsWith('k_')) return `${KIND_INFO[key.slice(2) as BattleKind]?.label ?? key.slice(2)}王`
  if (/^team\d$/.test(key)) return `${teamName(Number(key.slice(4)))}の柱`
  return AWARD_TITLE[key] ?? key
}
export const AWARD_TITLE: Record<string, string> = {
  mvp: 'MVP',
  correct: '正解王',
  streak: '連続正解賞',
  accuracy: 'ノーミス賞',
  challenge: 'チャレンジ賞',
  comeback: '大逆転賞',
  firsthalf: '前半リード賞',
  spurt: 'ラストスパート賞',
  first: '一番乗り賞',
  bigshot: 'ビッグショット賞',
  lucky: 'ラッキー賞',
  shield: '鉄壁賞',
}

/**
 * 結果から賞を決める。同じ人が取りすぎないよう、メインととくべつ賞は1人2つまで（その部門の次の人へ）。
 * 問題の種類の王・チームの柱は、その中でいちばんの人に。
 */
export function awards(b: Battle): Award[] {
  const ps = b.players.filter((p) => (p.answered ?? 0) > 0)
  if (!ps.length) return []
  const count = new Map<string, number>()
  const out: Award[] = []
  const give = (group: AwardGroup, key: string, desc: string, score: (p: Player) => number, show: (p: Player) => string, ok: (p: Player) => boolean = () => true, from: Player[] = ps, limit = true) => {
    const cand = from.filter((p) => ok(p) && score(p) > 0).sort((a, c) => score(c) - score(a) || (c.score ?? 0) - (a.score ?? 0))
    const pick = (limit ? cand.find((p) => (count.get(p.user_id) ?? 0) < 2) : null) ?? cand[0]
    if (!pick) return
    if (limit) count.set(pick.user_id, (count.get(pick.user_id) ?? 0) + 1)
    // 上の人がほかの賞をとっていて次の人に回ったときは、そう書く（「いちばん」がうそにならないように）
    const passed = pick !== cand[0] && score(pick) !== score(cand[0])
    out.push({ key, group, avatar: pick.avatar, title: awardName(key), desc: passed ? `${desc}（ほかの賞をとった人をのぞいて）` : desc, name: playerName(pick.email), userId: pick.user_id, value: show(pick), me: pick.me, team: pick.team })
  }
  const st = (p: Player) => p.stats ?? {}
  // ---- メインの賞 ----
  give('main', 'mvp', 'いちばん多く点を取った人', (p) => p.score ?? 0, (p) => `${p.score}点`)
  give('main', 'correct', 'いちばん多く正解した人', (p) => p.correct ?? 0, (p) => `${p.correct}問正解`)
  give('main', 'streak', 'いちばん長く連続で正解した人', (p) => p.best_streak ?? 0, (p) => `${p.best_streak}連続`, (p) => (p.best_streak ?? 0) >= 3)
  give('main', 'accuracy', '正解率がいちばん高い人（5問以上）', (p) => (p.correct ?? 0) / (p.answered ?? 1), (p) => `${Math.round(((p.correct ?? 0) / (p.answered ?? 1)) * 100)}%`, (p) => (p.answered ?? 0) >= 5)
  give('main', 'challenge', 'いちばん多く問題に挑戦した人', (p) => p.answered ?? 0, (p) => `${p.answered}問`)
  // 大逆転賞：折り返し地点の順位から、いちばん順位を上げた人（2つ以上）
  if (ps.length >= 3) {
    const rankBy = (f: (p: Player) => number) => {
      const sorted = [...ps].sort((a, c) => f(c) - f(a))
      return new Map(ps.map((p) => [p.user_id, 1 + sorted.findIndex((x) => f(x) === f(p))]))
    }
    const half = rankBy((p) => p.half_score ?? 0)
    const fin = rankBy((p) => p.score ?? 0)
    const up = (p: Player) => half.get(p.user_id)! - fin.get(p.user_id)!
    give('main', 'comeback', '折り返し地点から、いちばん順位を上げた人', up, (p) => `${half.get(p.user_id)}位 → ${fin.get(p.user_id)}位`, (p) => up(p) >= 2)
  }
  // ---- とくべつ賞 ----
  give('special', 'firsthalf', '前半（折り返しまで）にいちばん点を取った人', (p) => p.half_score ?? 0, (p) => `前半 ${p.half_score}点`)
  give('special', 'spurt', '最後の30秒でいちばん点を取った人', (p) => st(p).last_pts ?? 0, (p) => `ラスト30秒で ${st(p).last_pts}点`)
  // 一番乗り：いちばん早く最初の正解をした人（早いほど高い点にする）
  give('special', 'first', 'スタートしていちばん早く正解した人', (p) => (st(p).first_ms != null ? 1e7 - st(p).first_ms! : 0), (p) => `${((st(p).first_ms ?? 0) / 1000).toFixed(1)}秒`)
  give('special', 'bigshot', '1問でいちばん大きな点を取った人', (p) => st(p).max_add ?? 0, (p) => `1問で ${st(p).max_add}点`, (p) => (st(p).max_add ?? 0) > 0)
  give('special', 'lucky', 'ラッキー問題（2倍）をいちばん多く引いた人', (p) => st(p).lucky ?? 0, (p) => `ラッキー ${st(p).lucky}回`)
  give('special', 'shield', 'シールドでいちばん多く連続正解を守った人', (p) => st(p).shield_saves ?? 0, (p) => `${st(p).shield_saves}回ガード`)
  // ---- 問題の種類の王（2種類以上のとき） ----
  const kinds = b.kinds.filter((k) => ps.some((p) => (st(p).kinds?.[k] ?? 0) > 0))
  if (kinds.length >= 2)
    for (const k of kinds) give('genre', `k_${k}`, `「${KIND_INFO[k]?.label ?? k}」でいちばん多く正解した人`, (p) => st(p).kinds?.[k] ?? 0, (p) => `${st(p).kinds?.[k]}問正解`, () => true, ps, false)
  // ---- チームの柱（チーム戦） ----
  if (b.mode === 'team')
    for (let t = 0; t < b.teams; t++) {
      const ms = ps.filter((p) => p.team === t)
      if (ms.length >= 2) give('team', `team${t}`, `${teamName(t)}でいちばん点を取った人`, (p) => p.score ?? 0, (p) => `${p.score}点`, () => true, ms, false)
    }
  return out
}
