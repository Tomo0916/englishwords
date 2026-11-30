import { useEffect, useRef, useState } from 'react'
import { logActivity } from '../activity'
import { CALC_INFO, CALC_KINDS, type CalcKind, type CalcQ, makeCalc, parseAnswer } from '../math/calc'
import { ArrowLeft, Calculator, ExternalLink, Triangle } from '../icons'
import { NumPad } from './NumPad'

const PROOF_URL = 'https://tomo0916.github.io/proof/'
const BEST_KEY = 'calc-best-v1'
const COUNT = 20

type Best = Record<string, { ms: number; miss: number; at: number }>
function loadBest(): Best {
  try {
    return JSON.parse(localStorage.getItem(BEST_KEY) ?? '{}') as Best
  } catch {
    return {}
  }
}
const bestKey = (kind: CalcKind, dan?: number) => (dan ? `${kind}:${dan}` : kind)
const sec = (ms: number) => `${(ms / 1000).toFixed(1)}秒`

/** 数学のホーム：計算トレーニングと、単元（図形の証明はいまは別のアプリ） */
export function MathHome({ launch, onLaunched }: { launch?: { calc?: CalcKind; n: number } | null; onLaunched?: () => void }) {
  const [drill, setDrill] = useState<{ kind: CalcKind; dan?: number } | null>(null)
  // 宿題から来たら、すぐに始める
  useEffect(() => {
    if (launch?.calc) {
      setDrill({ kind: launch.calc })
      onLaunched?.()
    }
  }, [launch?.n]) // eslint-disable-line react-hooks/exhaustive-deps
  const [best, setBest] = useState<Best>(loadBest)
  if (drill)
    return (
      <Drill
        {...drill}
        onDone={() => {
          setBest(loadBest())
          setDrill(null)
        }}
      />
    )

  return (
    <div className="math-home">
      <section className="subject-section">
        <h3>
          <Calculator size={18} /> 計算トレーニング
        </h3>
        <p className="fine">{COUNT}問をどれだけ速く正確に解けるか。自己ベストに挑戦しよう。</p>
        <div className="drill-grid">
          {CALC_KINDS.map((k) => {
            const b = best[bestKey(k)]
            return (
              <button key={k} className="drill-card" onClick={() => setDrill({ kind: k })}>
                <span className="grade">{CALC_INFO[k].grade}</span>
                <b>{CALC_INFO[k].label}</b>
                <small>{CALC_INFO[k].detail}</small>
                <small className="best">{b ? `ベスト ${sec(b.ms)}` : 'まだ記録なし'}</small>
              </button>
            )
          })}
        </div>
        <details className="dan-pick">
          <summary>九九を段ごとに練習する</summary>
          <div className="seg wrap">
            {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((d) => (
              <button key={d} onClick={() => setDrill({ kind: 'kuku', dan: d })}>
                {d}の段{best[bestKey('kuku', d)] ? ' ✓' : ''}
              </button>
            ))}
          </div>
        </details>
      </section>

      <section className="subject-section">
        <h3>
          <Triangle size={18} /> 単元
        </h3>
        <a className="unit-link" href={PROOF_URL} target="_blank" rel="noreferrer">
          <span>
            <b>中2 図形の証明（合同）</b>
            <small>証明トレーニングのアプリが開きます</small>
          </span>
          <ExternalLink size={18} />
        </a>
        <p className="fine">確率など、ほかの単元はこれから増えていきます。</p>
      </section>
    </div>
  )
}

function Drill({ kind, dan, onDone }: { kind: CalcKind; dan?: number; onDone: () => void }) {
  const [q, setQ] = useState<CalcQ>(() => makeCalc(kind, dan))
  const [n, setN] = useState(0)
  const [miss, setMiss] = useState(0)
  const [val, setVal] = useState('')
  const [shown, setShown] = useState<null | 'right' | 'wrong'>(null)
  const start = useRef(0)
  const [done, setDone] = useState<{ ms: number; isBest: boolean; prev?: number } | null>(null)
  const end = done
  const [, tick] = useState(0)
  useEffect(() => {
    if (!start.current) start.current = Date.now()
    if (end) return
    const t = setInterval(() => tick((x) => x + 1), 100)
    return () => clearInterval(t)
  }, [end])

  const submit = () => {
    if (shown) return
    const a = parseAnswer(val)
    if (a === null) return
    if (a === q.answer) {
      setShown('right')
      setTimeout(() => {
        setShown(null)
        setVal('')
        if (n + 1 >= COUNT) {
          const ms = Date.now() - start.current
          const all = loadBest()
          const prev = all[bestKey(kind, dan)]
          const isBest = !prev || ms < prev.ms
          if (isBest) {
            all[bestKey(kind, dan)] = { ms, miss, at: Date.now() }
            try {
              localStorage.setItem(BEST_KEY, JSON.stringify(all))
            } catch {
              /* ignore */
            }
          }
          setDone({ ms, isBest, prev: prev?.ms })
          logActivity('math', kind, COUNT, COUNT + miss, ms)
        } else {
          setN(n + 1)
          setQ(makeCalc(kind, dan))
        }
      }, 180)
    } else {
      setMiss((m) => m + 1)
      setShown('wrong')
      setTimeout(() => {
        setShown(null)
        setVal('')
      }, 700) // もう一度同じ問題
    }
  }

  const title = dan ? `九九 ${dan}の段` : CALC_INFO[kind].label
  if (done) {
    const { ms, isBest, prev } = done
    return (
      <div className="drill-result">
        <h2>{title}</h2>
        <div className="big-time">{sec(ms)}</div>
        <p>
          {COUNT}問・まちがい {miss}回
        </p>
        {isBest ? <p className="new-best">自己ベスト更新！</p> : <p className="fine">ベスト {sec(prev ?? ms)}</p>}
        <div className="row">
          <button className="ghost" onClick={() => onDone()}>
            もどる
          </button>
          <button
            className="primary"
            onClick={() => {
              start.current = Date.now()
              setDone(null)
              setN(0)
              setMiss(0)
              setQ(makeCalc(kind, dan))
            }}
          >
            もう一回
          </button>
        </div>
      </div>
    )
  }
  return (
    <div className="drill">
      <div className="battle-top">
        <button className="ghost" onClick={() => onDone()}>
          <ArrowLeft size={18} /> やめる
        </button>
        <b>{title}</b>
        <span className="fine">
          {n + 1}/{COUNT}・{sec(Date.now() - start.current)}
        </span>
      </div>
      <div className="progress-line">
        <i style={{ width: `${(n / COUNT) * 100}%` }} />
      </div>
      <CalcPrompt q={q} val={val} shown={shown} />
      <NumPad value={val} onChange={setVal} onSubmit={submit} minus={kind === 'signed'} disabled={!!shown} />
    </div>
  )
}

/** 式と答えの入力欄（バトルでも使う） */
export function CalcPrompt({ q, val, shown, hideNote = false }: { q: CalcQ; val: string; shown: null | 'right' | 'wrong'; hideNote?: boolean }) {
  return (
    <div className={`calc-prompt ${shown ?? ''}`}>
      <span className="expr">{q.text} =</span>
      <span className="ans">{val || ' '}</span>
      {shown === 'wrong' && !hideNote && <span className="calc-note">もう一度！</span>}
    </div>
  )
}
