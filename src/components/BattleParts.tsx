import { useEffect, useState } from 'react'
import { type Battle, fetchCurrent, isHiddenNow, livePhase, places, ranking } from '../battle'
import { ChevronRight, Swords } from '../icons'

/** 順位の一覧（チーム戦は平均点、個人戦は点数）。big はプロジェクター用 */
export function RankList({ b, big = false, limit }: { b: Battle; big?: boolean; limit?: number }) {
  const hidden = isHiddenNow(b)
  const ranks = ranking(b)
  const pl = places(ranks)
  const top = Math.max(1, ...ranks.map((r) => r.score))
  const shown = limit ? ranks.slice(0, limit) : ranks
  if (!ranks.length) return <p className="fine">まだ参加者がいません</p>
  return (
    <ol className={`rank-list ${big ? 'big' : ''} ${hidden ? 'hidden' : ''}`}>
      {shown.map((r, i) => (
        <li key={r.key} className={`${r.me ? 'me' : ''} ${r.team != null ? `t${r.team}` : ''}`}>
          <span className="place">{hidden ? '?' : pl[i]}</span>
          <span className="name">{r.name}</span>
          <span className="rbar">
            <i style={{ width: hidden ? '0%' : `${(r.score / top) * 100}%` }} />
          </span>
          <span className="pts">{hidden ? '???' : `${r.score}点`}</span>
          <span className="sub">{r.sub}</span>
        </li>
      ))}
    </ol>
  )
}

/** ホームの「単語バトル開催中」の案内（開いている間、10秒ごとに確かめる） */
export function BattleBanner({ onOpen }: { onOpen: (id: string) => void }) {
  const [b, setB] = useState<Battle | null>(null)
  useEffect(() => {
    let alive = true
    const check = () =>
      document.visibilityState === 'visible' &&
      navigator.onLine &&
      void fetchCurrent()
        .then((v) => alive && setB(v))
        .catch(() => {})
    check()
    const t = setInterval(check, 10000)
    return () => {
      alive = false
      clearInterval(t)
    }
  }, [])
  if (!b) return null
  const phase = livePhase(b)
  if (phase === 'closed') return null
  const joined = b.players.some((p) => p.me)
  const text =
    phase === 'ready' ? (joined ? '参加中：スタートを待っています' : '参加者を募集中！') : phase === 'done' ? '結果発表' : joined ? 'バトル中：もどる' : 'バトル中！ いまからでも参加できます'
  return (
    <button className={`battle-banner ${phase}`} onClick={() => onOpen(b.id)}>
      <Swords size={28} />
      <span>
        <b>単語バトル{b.title ? `：${b.title}` : ''}</b>
        <small>{text}</small>
      </span>
      <ChevronRight />
    </button>
  )
}
