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
