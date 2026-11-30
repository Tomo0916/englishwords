import { useEffect, useMemo, useState } from 'react'
import { type Battle, type BattleKind, KIND_INFO, SUBJECT_KINDS, type Subject, livePhase, roomCreate, roomJoin, roomMine } from '../battle'
import { REGIONS } from '../social/geo'
import { UNITS } from '../subjects/units'
import type { Word } from '../types'
import { ArrowLeft, Swords, Users } from '../icons'

const SAVE = 'room-setup-v1'
interface Setup {
  subject: Subject
  round: number
  kinds: BattleKind[]
  regions: number[]
  units: string[]
  sec: number
}
const DEF: Setup = { subject: 'english', round: 1, kinds: ['en2ja', 'ja2en'], regions: [0], units: [], sec: 120 }

/** 生徒同士の対戦ルーム：作る（合言葉が出る）／合言葉で入る */
export function RoomPage({ words, onOpen, onBack }: { words: Word[]; onOpen: (id: string) => void; onBack: () => void }) {
  const [s, setS] = useState<Setup>(() => {
    try {
      return { ...DEF, ...(JSON.parse(localStorage.getItem(SAVE) ?? 'null') as Partial<Setup> | null) }
    } catch {
      return DEF
    }
  })
  const set = (p: Partial<Setup>) =>
    setS((c) => {
      const n = { ...c, ...p }
      try {
        localStorage.setItem(SAVE, JSON.stringify(n))
      } catch {
        /* ignore */
      }
      return n
    })
  const [code, setCode] = useState('')
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const [mine, setMine] = useState<Battle | null>(null)
  useEffect(() => {
    void roomMine()
      .then((b) => b && livePhase(b) !== 'closed' && setMine(b))
      .catch(() => {})
  }, [])
  const rounds = useMemo(() => [...new Set(words.map((w) => w.round))].filter((r) => r <= 12).sort((a, c) => a - c), [words])
  const kinds = s.kinds.filter((k) => SUBJECT_KINDS[s.subject].includes(k))

  const go = async (f: () => Promise<Battle | null>) => {
    setBusy(true)
    setErr('')
    try {
      const b = await f()
      if (b) onOpen(b.id)
    } catch (e) {
      setErr((e as Error).message)
    }
    setBusy(false)
  }
  const create = () => {
    const ids = s.subject === 'english' ? words.filter((w) => w.round === s.round).map((w) => w.id) : s.subject === 'social' ? s.regions : []
    const units = s.units.filter((id) => UNITS.find((u) => u.id === id)?.subject === s.subject)
    const title =
      s.subject === 'english'
        ? `英単語 ROUND ${s.round}`
        : s.subject === 'math'
          ? kinds.map((k) => KIND_INFO[k].label).join('・')
          : [...(kinds.some((k) => k !== 'qa') ? s.regions.map((i) => REGIONS[i].label.replace('地方', '')) : []), ...(kinds.includes('qa') ? units.map((id) => UNITS.find((u) => u.id === id)?.label ?? '') : [])].join('・')
    void go(() => roomCreate({ subject: s.subject, kinds, ids, sec: s.sec, title, units }))
  }

  return (
    <div className="room-page admin">
      <div className="list-top">
        <button className="ghost" onClick={onBack}>
          <ArrowLeft size={18} /> 戻る
        </button>
        <h2>対戦ルーム</h2>
      </div>
      {mine && (
        <button className="battle-banner" onClick={() => onOpen(mine.id)}>
          <Users size={26} />
          <span>
            <b>参加中のルーム（合言葉 {mine.code}）</b>
            <small>タップしてもどる</small>
          </span>
        </button>
      )}

      <section>
        <h3>合言葉で入る</h3>
        <div className="code-row">
          <input inputMode="numeric" maxLength={4} placeholder="4けたの数字" value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 4))} />
          <button className="primary" disabled={busy || code.length !== 4} onClick={() => void go(() => roomJoin(code))}>
            入る
          </button>
        </div>
      </section>

      <section>
        <h3>ルームを作る</h3>
        <p className="fine">作ると4けたの合言葉が出ます。友だちに教えて、そろったらスタート。2〜8人で遊べます。</p>
        <div className="seg">
          {(['english', 'math', 'social', 'science', 'japanese'] as Subject[]).filter((sub) => !['science', 'japanese'].includes(sub) || UNITS.some((u) => u.subject === sub)).map((sub) => (
            <button key={sub} className={s.subject === sub ? 'on' : ''} onClick={() => set({ subject: sub, kinds: SUBJECT_KINDS[sub].filter((k) => sub !== 'math' || k !== 'qa') })}>
              {sub === 'english' ? '英語' : sub === 'math' ? '数学' : sub === 'social' ? '社会' : sub === 'science' ? '理科' : '国語'}
            </button>
          ))}
        </div>
        {s.subject === 'english' && (
          <div className="seg wrap">
            {rounds.map((r) => (
              <button key={r} className={s.round === r ? 'on' : ''} onClick={() => set({ round: r })}>
                R{r}
              </button>
            ))}
          </div>
        )}
        {s.subject !== 'english' && kinds.includes('qa') && (
          <div className="seg wrap">
            {UNITS.filter((u) => u.subject === s.subject).map((u) => (
              <button key={u.id} className={s.units.includes(u.id) ? 'on' : ''} onClick={() => set({ units: s.units.includes(u.id) ? s.units.filter((x) => x !== u.id) : [...s.units, u.id] })}>
                {u.label}
              </button>
            ))}
          </div>
        )}
        {s.subject === 'social' && kinds.some((k) => k !== 'qa') && (
          <div className="seg wrap">
            {REGIONS.map((r, i) => (
              <button key={r.key} className={s.regions.includes(i) ? 'on' : ''} onClick={() => set({ regions: s.regions.includes(i) ? s.regions.filter((x) => x !== i) : [...s.regions, i].sort() })}>
                {r.label.replace('地方', '')}
              </button>
            ))}
          </div>
        )}
        {SUBJECT_KINDS[s.subject].map((k) => (
          <label key={k} className="toggle">
            <input type="checkbox" checked={s.kinds.includes(k)} onChange={(e) => set({ kinds: e.target.checked ? [...s.kinds, k] : s.kinds.filter((x) => x !== k) })} />
            {KIND_INFO[k].label}（{KIND_INFO[k].pts}点）
          </label>
        ))}
        <div className="seg">
          {[60, 120, 180].map((x) => (
            <button key={x} className={s.sec === x ? 'on' : ''} onClick={() => set({ sec: x })}>
              {x / 60}分
            </button>
          ))}
        </div>
        <button
          className="primary big-btn"
          disabled={
            busy ||
            !kinds.length ||
            (s.subject === 'social' && kinds.some((k) => k !== 'qa') && !s.regions.length) ||
            (kinds.includes('qa') && !s.units.some((id) => UNITS.find((u) => u.id === id)?.subject === s.subject))
          }
          onClick={create}
        >
          <Swords size={18} /> ルームを作る
        </button>
      </section>
      {err && <p className="error">{err}</p>}
      <p className="fine">対戦ルームでは、表彰はその場で出ますが、トロフィーにはなりません（トロフィーは先生のバトルでもらえます）。</p>
    </div>
  )
}
