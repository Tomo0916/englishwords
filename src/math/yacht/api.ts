/** ヨットの記録（Supabase）：自分の点を送る・ランキングを見る */
import { supabase } from '../../supabase'
import { playerName } from '../../battle'

export interface YachtRank {
  name: string
  avatar: string | null
  score: number
  quiz_ok: number
  quiz_n: number
  me: boolean
}

export async function yachtSubmit(score: number, quizOk: number, quizN: number) {
  const { error } = await supabase!.rpc('yacht_submit', { p_score: score, p_quiz_ok: quizOk, p_quiz_n: quizN })
  if (error) throw error
}

export async function yachtRanking(period: 'week' | 'all'): Promise<YachtRank[]> {
  const { data, error } = await supabase!.rpc('yacht_ranking', { p_period: period })
  if (error) throw error
  return ((data ?? []) as { email: string; avatar: string | null; score: number; quiz_ok: number; quiz_n: number; me: boolean }[]).map((r) => ({ ...r, name: playerName(r.email) }))
}

// ---------------- みんなでヨット（ルーム） ----------------
export interface YRPlayer {
  user_id: string
  email: string
  name: string
  seat: number
  sheet: Record<string, number>
  quiz_ok: number
  quiz_n: number
  quiz_seen: number
  me: boolean
  avatar: string | null
}
export interface YRoom {
  id: string
  code: string
  status: 'wait' | 'play' | 'done' | 'closed'
  host: boolean
  turn: number
  round: number
  dice: number[]
  held: boolean[]
  rolls: number
  scene: { no: number; dice: number[]; held: boolean[] } | null
  players: YRPlayer[]
}

async function call(fn: string, args: Record<string, unknown> = {}): Promise<YRoom | null> {
  const { data, error } = await supabase!.rpc(fn, args)
  if (error) throw error
  if (!data) return null
  const r = data as YRoom
  return { ...r, players: (r.players ?? []).map((p) => ({ ...p, name: playerName(p.email) })) }
}
export const yrCreate = () => call('yacht_room_create')
export const yrJoin = (code: string) => call('yacht_room_join', { p_code: code })
export const yrMine = () => call('yacht_room_mine')
export const yrView = (id: string) => call('yacht_room_view', { p_id: id })
export const yrStart = (id: string) => call('yacht_room_start', { p_id: id })
export const yrRoll = (id: string, held: boolean[]) => call('yacht_room_roll', { p_id: id, p_held: held })
export const yrScore = (id: string, cat: string) => call('yacht_room_score', { p_id: id, p_cat: cat })
export const yrSkip = (id: string) => call('yacht_room_skip', { p_id: id })
export async function yrQuiz(id: string, no: number, ok: boolean) {
  const { error } = await supabase!.rpc('yacht_room_quiz', { p_id: id, p_no: no, p_ok: ok })
  if (error) throw error
}
export async function yrLeave(id: string) {
  const { error } = await supabase!.rpc('yacht_room_leave', { p_id: id })
  if (error) throw error
}
