/** 自分のアバター・称号・表彰（トロフィー）。サーバーに保存し、端末にも控えを置く */
import { useSyncExternalStore } from 'react'
import { supabase } from '../supabase'
import { AV_TEMPLATES } from './av'

export interface Profile {
  avatar: string | null
  title: string | null
  /** 賞の種類 → 回数 */
  awards: Record<string, number>
  /** 確認テストに合格した単元 → いちばん良い点（%） */
  passes?: Record<string, number>
}

const KEY = 'profile-v1'
let state: Profile = (() => {
  try {
    return { avatar: null, title: null, awards: {}, ...(JSON.parse(localStorage.getItem(KEY) ?? '{}') as Partial<Profile>) }
  } catch {
    return { avatar: null, title: null, awards: {} }
  }
})()
const subs = new Set<() => void>()
function put(p: Profile) {
  state = p
  try {
    localStorage.setItem(KEY, JSON.stringify(p))
  } catch {
    /* ignore */
  }
  subs.forEach((f) => f())
}
export const useProfile = () =>
  useSyncExternalStore(
    (f) => (subs.add(f), () => subs.delete(f)),
    () => state,
  )

export async function loadProfile() {
  if (!supabase || !navigator.onLine) return state
  const { data, error } = await supabase.rpc('profile_mine')
  if (!error && data) put({ avatar: null, title: null, awards: {}, ...(data as Partial<Profile>) })
  return state
}

export async function saveProfile(avatar: string | null, title: string | null) {
  if (!supabase) throw new Error('サーバーにつながっていません')
  const { error } = await supabase.rpc('profile_save', { p_avatar: avatar, p_title: title })
  if (error) throw new Error(error.message)
  put({ ...state, avatar, title })
}

/** まだ決めていない人は、ひな形の騎士 */
export const DEFAULT_AVATAR = AV_TEMPLATES.knight
export const trophyCount = (p: Profile) => Object.values(p.awards).reduce((a, b) => a + b, 0)

export { awardName } from '../battle'

/** 称号：表彰でもらえる。id はサーバーに保存する */
export const TITLES: { id: string; label: string; how: string; ok: (a: Record<string, number>, total: number) => boolean }[] = [
  { id: 'rookie', label: 'ルーキー', how: 'はじめから', ok: () => true },
  { id: 'first', label: 'はじめての表彰', how: '表彰を1回', ok: (_, t) => t >= 1 },
  { id: 'mvp1', label: 'MVP', how: 'MVPを1回', ok: (a) => (a.mvp ?? 0) >= 1 },
  { id: 'mvp5', label: 'MVP常連', how: 'MVPを5回', ok: (a) => (a.mvp ?? 0) >= 5 },
  { id: 'correct', label: '正解王', how: '正解王を1回', ok: (a) => (a.correct ?? 0) >= 1 },
  { id: 'streak', label: '連続の達人', how: '連続正解賞を1回', ok: (a) => (a.streak ?? 0) >= 1 },
  { id: 'accuracy', label: 'ノーミスの人', how: 'ノーミス賞を1回', ok: (a) => (a.accuracy ?? 0) >= 1 },
  { id: 'challenge', label: 'チャレンジャー', how: 'チャレンジ賞を1回', ok: (a) => (a.challenge ?? 0) >= 1 },
  { id: 'comeback', label: '逆転の天才', how: '大逆転賞を1回', ok: (a) => (a.comeback ?? 0) >= 1 },
  { id: 'firsthalf', label: 'ロケットスタート', how: '前半リード賞を1回', ok: (a) => (a.firsthalf ?? 0) >= 1 },
  { id: 'spurt', label: 'ラストスパーター', how: 'ラストスパート賞を1回', ok: (a) => (a.spurt ?? 0) >= 1 },
  { id: 'first', label: '一番乗り', how: '一番乗り賞を1回', ok: (a) => (a.first ?? 0) >= 1 },
  { id: 'bigshot', label: 'ビッグショット', how: 'ビッグショット賞を1回', ok: (a) => (a.bigshot ?? 0) >= 1 },
  { id: 'lucky', label: '幸運の持ち主', how: 'ラッキー賞を1回', ok: (a) => (a.lucky ?? 0) >= 1 },
  { id: 'shield', label: '鉄壁の守り', how: '鉄壁賞を1回', ok: (a) => (a.shield ?? 0) >= 1 },
  { id: 'genre', label: 'ジャンルマスター', how: '問題の種類の王を3回', ok: (a) => Object.entries(a).filter(([k]) => k.startsWith('k_')).reduce((x, [, n]) => x + n, 0) >= 3 },
  { id: 'pillar', label: 'チームの柱', how: 'チームの柱を1回', ok: (a) => Object.entries(a).some(([k, n]) => k.startsWith('team') && n >= 1) },
  { id: 'col10', label: 'トロフィーコレクター', how: '表彰を10回', ok: (_, t) => t >= 10 },
  { id: 'legend', label: '伝説の勇者', how: '表彰を30回', ok: (_, t) => t >= 30 },
]
export const titleLabel = (id: string | null | undefined) => TITLES.find((t) => t.id === id)?.label ?? ''
