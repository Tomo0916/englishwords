import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  type Battle,
  SUBJECT_KINDS,
  type Subject,
  type BattleKind,
  KIND_INFO,
  TEAM_NAMES,
  adminAwards,
  adminClose,
  adminFinalize,
  awards,
  adminCreate,
  adminFinish,
  adminLatest,
  adminMove,
  adminStart,
  fetchBattle,
  isHiddenNow,
  isLastChance,
  livePhase,
  mmss,
  msLeft,
  msToStart,
  playerName,
  teamName,
} from '../battle'
import { SUBJECT_LABEL } from '../battle'
import type { Word } from '../types'
import { REGIONS } from '../social/geo'
import { UNITS } from '../subjects/units'
import { ArrowLeft, Maximize, Play, Square, Trophy } from '../icons'
import { Awards, RankList } from './BattleParts'
import { Avatar } from '../avatar/Avatar'

const SETUP_KEY = 'battle-setup-v1'
interface Setup {
  subject: Subject
  round: number | 'all'
  from: number
  to: number
  kinds: BattleKind[]
  sec: number
  mode: 'team' | 'solo'
  teams: number
  hideLast: boolean
  /** 社会：地方（REGIONS の番号） */
  regions: number[]
  fun: boolean
  handicap: boolean
  /** 一問一答の単元 */
  units: string[]
}
const DEFAULT_SETUP: Setup = { subject: 'english', round: 1, from: 1, to: 100, kinds: [...SUBJECT_KINDS.english], sec: 180, mode: 'team', teams: 2, hideLast: true, regions: [0], fun: true, handicap: false, units: [] }
function loadSetup(): Setup {
  try {
    return { ...DEFAULT_SETUP, ...(JSON.parse(localStorage.getItem(SETUP_KEY) ?? 'null') as Partial<Setup> | null) }
  } catch {
    return DEFAULT_SETUP
  }
}

/** 講師：バトルを作る → 参加者を待つ → スタート → 途中経過（プロジェクター用）→ 結果 */
export function BattleHost({ words, onBack }: { words: Word[]; onBack: () => void }) {
  const [b, setB] = useState<Battle | null | undefined>(undefined)
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const [, tick] = useState(0)

  const load = useCallback(async (id?: string) => {
    try {
      setB(id ? await fetchBattle(id) : await adminLatest())
      setErr('')
    } catch (e) {
      setErr(String((e as Error).message ?? e))
    }
  }, [])
  useEffect(() => void load(), [load])
  const phase = b ? livePhase(b) : null
  useEffect(() => {
    if (!b || phase === 'closed') return
    const t = setInterval(() => void load(b.id), phase === 'done' ? 5000 : 2000)
    return () => clearInterval(t)
  }, [b?.id, phase, load]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    const t = setInterval(() => tick((n) => n + 1), 250)
    return () => clearInterval(t)
  }, [])
  // 表彰を記録する（集計が終わってから1回だけ）
  const sent = useRef('')
  const aggregated = !!b && phase === 'done' && msLeft(b) <= -4000
  useEffect(() => {
    if (!b || !aggregated || sent.current === b.id) return
    sent.current = b.id
    void adminAwards(b.id, awards(b))
      .then(() => adminFinalize(b.id))
      .catch(() => (sent.current = ''))
  }, [aggregated, b])

  const act = async (f: () => Promise<Battle | null | void>) => {
    setBusy(true)
    try {
      const v = await f()
      if (v) setB(v)
    } catch (e) {
      window.alert(`うまくいきませんでした：${(e as Error).message}`)
    }
    setBusy(false)
  }

  if (b === undefined) return <div className="center">{err ? `読み込めませんでした：${err}（supabase/battle.sql を実行したか確認してください）` : '読み込み中…'}</div>

  if (!b || phase === 'closed')
    return <SetupForm words={words} busy={busy} onBack={onBack} onCreate={(o) => act(async () => { const id = await adminCreate(o); return id ? fetchBattle(id) : null })} />

  const full = () => void document.documentElement.requestFullscreen?.().catch(() => {})
  return (
    <div className="battle-host">
      <div className="battle-top">
        <button className="ghost" onClick={onBack}>
          <ArrowLeft size={18} /> 講師用ページ
        </button>
        <b>{SUBJECT_LABEL[b.subject ?? 'english'].replace('英語', '英単語')}バトル{b.title ? `：${b.title}` : ''}</b>
        <button className="ghost" onClick={full} aria-label="全画面">
          <Maximize size={18} /> 全画面
        </button>
      </div>
      {err && <p className="error fine">通信がうまくいっていません：{err}</p>}

      {phase === 'ready' && (
        <>
          <div className="host-big">
            <span>生徒はアプリのホームの「バトル」の案内から参加できます</span>
            <b>参加 {b.players.length}人</b>
          </div>
          {b.mode === 'team' ? (
            <div className="host-teams">
              {Array.from({ length: b.teams }, (_, t) => (
                <div key={t} className={`host-team t${t}`}>
                  <h3>
                    {teamName(t)}（{b.players.filter((p) => p.team === t).length}人）
                  </h3>
                  <ul>
                    {b.players
                      .filter((p) => p.team === t)
                      .map((p) => (
                        <li key={p.user_id}>
                          <button title="タップで次のチームへ" disabled={busy} onClick={() => void act(() => adminMove(b.id, p.user_id, (t + 1) % b.teams))}>
                            <Avatar value={p.avatar} size={22} />
                            {playerName(p.email)}
                          </button>
                        </li>
                      ))}
                  </ul>
                </div>
              ))}
            </div>
          ) : (
            <ul className="host-names">
              {b.players.map((p) => (
                <li key={p.user_id}>
                  <Avatar value={p.avatar} size={22} />
                  {playerName(p.email)}
                </li>
              ))}
            </ul>
          )}
          {b.mode === 'team' && <p className="fine">名前をタップすると、となりのチームに移せます。</p>}
          <div className="row host-actions">
            <button className="ghost" disabled={busy} onClick={() => void act(async () => (await adminClose(b.id), setB(null)))}>
              設定にもどる
            </button>
            <button className="start-btn" disabled={busy || !b.players.length} onClick={() => void act(() => adminStart(b.id))}>
              <Play size={18} fill="currentColor" /> スタート
            </button>
          </div>
        </>
      )}

      {phase === 'countdown' && (
        <div className="battle-count huge">
          <span>まもなくスタート</span>
          <b>{Math.max(1, Math.ceil(msToStart(b) / 1000))}</b>
        </div>
      )}

      {phase === 'run' && (
        <>
          <div className={`host-timer ${msLeft(b) < 10_000 ? 'hurry' : ''}`}>{mmss(msLeft(b))}</div>
          {isHiddenNow(b) && <p className="host-secret">最後の1分！ 順位はひみつ</p>}
          {isLastChance(b) && <p className="host-secret last">ラストチャンス！ 正解すると点数2倍</p>}
          <RankList b={b} big limit={b.mode === 'solo' ? 10 : undefined} />
          <div className="row host-actions">
            <button
              className="stop-btn"
              disabled={busy}
              onClick={() => window.confirm('時間を待たずに終わりにしますか？') && void act(() => adminFinish(b.id))}
            >
              <Square size={16} fill="currentColor" /> ここで終わる
            </button>
          </div>
        </>
      )}

      {phase === 'done' && (
        <>
          <div className="result-head big">
            <Trophy size={44} />
            <b>結果発表</b>
          </div>
          {msLeft(b) > -4000 ? (
            <div className="battle-count small">集計中…</div>
          ) : (
            <>
              <Awards b={b} big />
              <RankList b={b} big />
            </>
          )}
          <div className="row host-actions">
            <button className="primary" disabled={busy} onClick={() => void act(async () => (await adminClose(b.id), setB(null)))}>
              バトルを閉じて、次の設定へ
            </button>
          </div>
          <p className="fine">閉じると、生徒のホームからバトルの案内が消えます。</p>
        </>
      )}
    </div>
  )
}

function SetupForm({ words, busy, onBack, onCreate }: { words: Word[]; busy: boolean; onBack: () => void; onCreate: (o: Parameters<typeof adminCreate>[0]) => void }) {
  const [s, setS] = useState<Setup>(loadSetup)
  const set = (p: Partial<Setup>) =>
    setS((cur) => {
      const n = { ...cur, ...p }
      try {
        localStorage.setItem(SETUP_KEY, JSON.stringify(n))
      } catch {
        /* ignore */
      }
      return n
    })
  const rounds = useMemo(() => [...new Set(words.map((w) => w.round))].sort((a, c) => a - c), [words])
  const pickRound = (r: number | 'all') => {
    const ws = words.filter((w) => r === 'all' || w.round === r)
    set({ round: r, from: Math.min(...ws.map((w) => w.id)), to: Math.max(...ws.map((w) => w.id)) })
  }
  const ids = words.filter((w) => w.id >= s.from && w.id <= s.to && (s.round === 'all' || w.round === s.round)).map((w) => w.id)
  const kinds = s.kinds.filter((k) => SUBJECT_KINDS[s.subject].includes(k))
  const title =
    s.subject === 'math'
      ? kinds.map((k) => KIND_INFO[k].label).join('・')
      : s.subject !== 'english'
        ? [
            ...(kinds.some((k) => k !== 'qa') ? s.regions.map((i) => REGIONS[i].label.replace('地方', '')) : []),
            ...(kinds.includes('qa') ? s.units.map((id) => UNITS.find((u) => u.id === id)?.label ?? '') : []),
          ].join('・')
        : s.round === 'all'
        ? `No.${s.from}〜${s.to}`
        : s.round === 13
          ? `付録`
          : `ROUND ${s.round}（No.${s.from}〜${s.to}）`
  const unitsOk = (s.subject === 'social' || s.subject === 'science' || s.subject === 'japanese') && kinds.includes('qa') ? s.units.some((id) => UNITS.find((u) => u.id === id)?.subject === s.subject) : true
  const regionsOk = s.subject === 'social' && kinds.some((k) => k !== 'qa') ? s.regions.length > 0 : true
  const ok = (s.subject !== 'english' || ids.length >= 4) && kinds.length > 0 && unitsOk && regionsOk

  return (
    <div className="battle-setup admin">
      <div className="list-top">
        <button className="ghost" onClick={onBack}>
          <ArrowLeft size={18} /> 戻る
        </button>
        <h2>バトルを開く</h2>
      </div>

      <section>
        <h3>教科</h3>
        <div className="seg">
          {(['english', 'math', 'social', 'science', 'japanese'] as Subject[]).filter((sub) => !['science', 'japanese'].includes(sub) || UNITS.some((u) => u.subject === sub)).map((sub) => (
            <button key={sub} className={s.subject === sub ? 'on' : ''} onClick={() => set({ subject: sub, kinds: [...SUBJECT_KINDS[sub]] })}>
              {sub === 'english' ? '英語（英単語）' : sub === 'math' ? '数学（計算・証明）' : sub === 'social' ? '社会' : sub === 'science' ? '理科' : '国語'}
            </button>
          ))}
        </div>
      </section>

      {s.subject === 'english' && <section>
        <h3>出題範囲</h3>
        <div className="seg wrap">
          {rounds.map((r) => (
            <button key={r} className={s.round === r ? 'on' : ''} onClick={() => pickRound(r)}>
              {r === 13 ? '付録' : `ROUND ${r}`}
            </button>
          ))}
          <button className={s.round === 'all' ? 'on' : ''} onClick={() => pickRound('all')}>
            すべて
          </button>
        </div>
        {s.round !== 13 && (
          <div className="range-row">
            No.
            <input type="number" inputMode="numeric" value={s.from} onChange={(e) => set({ from: Number(e.target.value) })} />〜
            <input type="number" inputMode="numeric" value={s.to} onChange={(e) => set({ to: Number(e.target.value) })} />
            <span className="fine">（{ids.length}語）</span>
          </div>
        )}
      </section>}

      {(s.subject === 'social' || s.subject === 'science' || s.subject === 'japanese') && kinds.includes('qa') && (
        <section>
          <h3>一問一答の単元</h3>
          <div className="seg wrap">
            {UNITS.filter((u) => u.subject === s.subject).map((u) => (
              <button key={u.id} className={s.units.includes(u.id) ? 'on' : ''} onClick={() => set({ units: s.units.includes(u.id) ? s.units.filter((x) => x !== u.id) : [...s.units, u.id] })}>
                {u.field}：{u.label}
              </button>
            ))}
          </div>
        </section>
      )}
      {s.subject === 'social' && kinds.some((k) => k !== 'qa') && (
        <section>
          <h3>地方（日本地理）</h3>
          <div className="seg wrap">
            {REGIONS.map((r, i) => (
              <button key={r.key} className={s.regions.includes(i) ? 'on' : ''} onClick={() => set({ regions: s.regions.includes(i) ? s.regions.filter((x) => x !== i) : [...s.regions, i].sort() })}>
                {r.label}
              </button>
            ))}
          </div>
        </section>
      )}

      <section>
        <h3>問題の種類</h3>
        {SUBJECT_KINDS[s.subject].map((k) => (
          <label key={k} className="toggle">
            <input
              type="checkbox"
              checked={s.kinds.includes(k)}
              onChange={(e) => set({ kinds: e.target.checked ? SUBJECT_KINDS[s.subject].filter((x) => x === k || s.kinds.includes(x)) : s.kinds.filter((x) => x !== k) })}
            />
            {KIND_INFO[k].label}（{KIND_INFO[k].detail}）{KIND_INFO[k].pts}点
          </label>
        ))}
      </section>

      <section>
        <h3>制限時間</h3>
        <div className="seg">
          {[60, 120, 180, 300, 420, 600].map((x) => (
            <button key={x} className={s.sec === x ? 'on' : ''} onClick={() => set({ sec: x })}>
              {x / 60}分
            </button>
          ))}
        </div>
      </section>

      <section>
        <h3>対戦のしかた</h3>
        <div className="seg">
          <button className={s.mode === 'team' ? 'on' : ''} onClick={() => set({ mode: 'team' })}>
            チーム戦
          </button>
          <button className={s.mode === 'solo' ? 'on' : ''} onClick={() => set({ mode: 'solo' })}>
            個人戦
          </button>
        </div>
        {s.mode === 'team' && (
          <div className="seg">
            {[2, 3, 4, 5, 6].map((n) => (
              <button key={n} className={s.teams === n ? 'on' : ''} onClick={() => set({ teams: n })}>
                {n}チーム
              </button>
            ))}
          </div>
        )}
        {s.mode === 'team' && (
          <p className="fine">
            {TEAM_NAMES.slice(0, s.teams).join('・')}。参加した順に、人数がそろうように自動で分けます（あとで先生が移せます）。順位はチームの平均点で決まります。
          </p>
        )}
        <label className="toggle">
          <input type="checkbox" checked={s.hideLast} disabled={s.sec <= 90} onChange={(e) => set({ hideLast: e.target.checked })} />
          最後の1分は順位を隠す（2分以上のとき）
        </label>
      </section>

      <section>
        <h3>ゲームのルール</h3>
        <label className="toggle">
          <input type="checkbox" checked={s.fun} onChange={(e) => set({ fun: e.target.checked })} />
          運の要素：ラッキー問題（ときどき点数2倍）・ラストチャンス（最後の30秒は2倍）・シールド（5連続正解でもらえ、ミスしても連続が切れない）
        </label>
        <label className="toggle">
          <input type="checkbox" checked={s.handicap} onChange={(e) => set({ handicap: e.target.checked })} />
          ハンデ：これまでのバトルの成績に合わせて、得点の倍率を0.7〜1.3倍にする（得意な子は低め）
        </label>
      </section>

      <button
        className="primary big-btn"
        disabled={!ok || busy}
        onClick={() => onCreate({ subject: s.subject, mode: s.mode, teams: s.teams, ids: s.subject === 'english' ? ids : s.subject === 'social' ? s.regions : [], units: s.units.filter((id) => UNITS.find((u) => u.id === id)?.subject === s.subject), kinds, sec: s.sec, hideLast: s.hideLast && s.sec > 90, title, fun: s.fun, handicap: s.handicap })}
      >
        バトルを開く（参加の受付を始める）
      </button>
      {!ok && <p className="error fine">{s.subject === 'english' ? '範囲に4語以上、' : ''}問題の種類を1つ以上選んでください{kinds.includes('qa') ? '（一問一答は単元も）' : ''}。</p>}
    </div>
  )
}
