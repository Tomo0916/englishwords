import { useEffect, useMemo, useState } from 'react'
import { activityMine, dayKey, localDays, logActivity, onActivity } from '../activity'
import { makeCalc } from '../math/calc'
import { meaningText, pickDistractors } from '../quiz'
import { FACTS } from '../social/geo'
import { UNITS } from '../subjects/units'
import type { Word } from '../types'
import { Check, Flame, Sparkles, X } from '../icons'

const GOAL_KEY = 'daily-goal-v1'
const DONE_KEY = 'daily-q-v1'
const SERVER_KEY = 'activity-days-v1'

/** その日の日付から決まる乱数（全員が同じ「今日の1問」になる） */
function seeded(seed: string) {
  let h = 2166136261
  for (const c of seed) h = Math.imul(h ^ c.charCodeAt(0), 16777619)
  return () => {
    h ^= h << 13
    h ^= h >>> 17
    h ^= h << 5
    return ((h >>> 0) % 100000) / 100000
  }
}
function seededShuffle<T>(a: T[], r: () => number) {
  const b = a.slice()
  for (let i = b.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1))
    ;[b[i], b[j]] = [b[j], b[i]]
  }
  return b
}

interface DailyQ {
  subject: 'english' | 'math' | 'social' | 'science' | 'japanese'
  label: string
  prompt: string
  choices: string[]
  answer: string
  note?: string
}
function todaysQuestion(words: Word[], day: string): DailyQ {
  const r = seeded(day)
  const kinds = ['english', 'math', 'social', ...(UNITS.length ? ['unit'] : [])]
  const k = kinds[Math.floor(r() * kinds.length)]
  if (k === 'math') {
    // 日付で決まるように、Math.random を一時的に差しかえる
    const orig = Math.random
    Math.random = r
    try {
      const c = makeCalc(r() < 0.5 ? 'signed' : 'muldiv')
      const wrong = new Set<number>()
      for (const d of [1, -1, 2, -2, 10, -10]) if (wrong.size < 3 && c.answer + d !== c.answer) wrong.add(c.answer + d)
      const f = (n: number) => (n < 0 ? `−${-n}` : String(n))
      return { subject: 'math', label: '数学', prompt: `${c.text} = ?`, choices: seededShuffle([f(c.answer), ...[...wrong].slice(0, 3).map(f)], r), answer: f(c.answer) }
    } finally {
      Math.random = orig
    }
  }
  if (k === 'social') {
    const f = FACTS[Math.floor(r() * FACTS.length)]
    return { subject: 'social', label: '社会', prompt: f.q, choices: seededShuffle([f.a, ...f.wrong.slice(0, 3)], r), answer: f.a, note: f.note }
  }
  if (k === 'unit') {
    const fixed = UNITS.filter((x) => !x.gen && x.items.length)
    const u = fixed[Math.floor(r() * fixed.length)]
    const it = u.items[Math.floor(r() * u.items.length)]
    return { subject: u.subject, label: u.subject === 'science' ? '理科' : u.subject === 'japanese' ? '国語' : '社会', prompt: it.q, choices: seededShuffle([it.a, ...it.wrong.slice(0, 3)], r), answer: it.a, note: it.note }
  }
  const main = words.filter((w) => w.round <= 12)
  const w = main[Math.floor(r() * main.length)] ?? words[0]
  const orig = Math.random
  Math.random = r
  try {
    const wrong = pickDistractors(w, main, 3, meaningText).map(meaningText)
    return { subject: 'english', label: '英語', prompt: `「${w.word}」の意味は？`, choices: seededShuffle([meaningText(w), ...wrong], r), answer: meaningText(w) }
  } finally {
    Math.random = orig
  }
}

/** 続けて練習した日数（今日まだなら、昨日までの分） */
function streakOf(days: Record<string, number>) {
  const has = (d: Date) => (days[dayKey(d)] ?? 0) > 0
  const d = new Date()
  const today = has(d)
  if (!today) d.setDate(d.getDate() - 1)
  let n = 0
  while (has(d)) {
    n++
    d.setDate(d.getDate() - 1)
  }
  return { n, today }
}

/** ホームの「今日の目標」と「連続記録」と「今日の1問」 */
export function DailyCard({ words }: { words: Word[] | null }) {
  const [, bump] = useState(0)
  const [goal, setGoal] = useState(() => Number(localStorage.getItem(GOAL_KEY)) || 30)
  const [server, setServer] = useState<Record<string, number>>(() => {
    try {
      return JSON.parse(localStorage.getItem(SERVER_KEY) ?? '{}') as Record<string, number>
    } catch {
      return {}
    }
  })
  useEffect(() => {
    const load = () =>
      navigator.onLine &&
      void activityMine()
        .then((d) => {
          setServer(d)
          try {
            localStorage.setItem(SERVER_KEY, JSON.stringify(d))
          } catch {
            /* ignore */
          }
        })
        .catch(() => {})
    load()
    return onActivity(() => {
      bump((n) => n + 1)
      setTimeout(load, 2000)
    })
  }, [])
  // 端末の記録とサーバーの記録の、多い方を使う（別の端末で練習した分も入る）
  const days: Record<string, number> = { ...server }
  for (const [k, v] of Object.entries(localDays())) days[k] = Math.max(days[k] ?? 0, v)
  const today = dayKey()
  const done = days[today] ?? 0
  const { n: streak, today: didToday } = streakOf(days)
  const pct = Math.min(1, done / goal)

  const q = useMemo(() => (words?.length ? todaysQuestion(words, today) : null), [words, today])
  const [chosen, setChosen] = useState<string | null>(() => {
    try {
      const s = JSON.parse(localStorage.getItem(DONE_KEY) ?? 'null') as { day: string; chosen: string } | null
      return s?.day === today ? s.chosen : null
    } catch {
      return null
    }
  })
  const answer = (c: string) => {
    if (chosen || !q) return
    setChosen(c)
    try {
      localStorage.setItem(DONE_KEY, JSON.stringify({ day: today, chosen: c }))
    } catch {
      /* ignore */
    }
    logActivity(q.subject, 'daily', c === q.answer ? 1 : 0, 1)
  }

  return (
    <section className="daily">
      <div className="daily-top">
        <div className={`streak ${didToday ? 'on' : ''}`}>
          <Flame size={22} />
          <b>{streak}</b>
          <span>日連続</span>
        </div>
        <div className="goal">
          <div className="goal-text">
            今日 <b>{done}</b> / {goal}問
            {done >= goal && <span className="goal-ok">達成！</span>}
          </div>
          <div className="goal-bar">
            <i style={{ width: `${pct * 100}%` }} />
          </div>
          <select
            aria-label="1日の目標"
            value={goal}
            onChange={(e) => {
              setGoal(Number(e.target.value))
              localStorage.setItem(GOAL_KEY, e.target.value)
            }}
          >
            {[10, 20, 30, 50, 100].map((g) => (
              <option key={g} value={g}>
                目標 {g}問
              </option>
            ))}
          </select>
        </div>
      </div>
      {!didToday && streak > 0 && <p className="fine daily-hint">今日も1問やると {streak + 1}日連続！</p>}
      {q && (
        <div className="daily-q">
          <div className="daily-q-head">
            <Sparkles size={16} /> 今日の1問 <span className="hw-subject">{q.label}</span>
          </div>
          <p className="daily-prompt">{q.prompt}</p>
          <div className="daily-choices">
            {q.choices.map((c) => {
              const cls = !chosen ? '' : c === q.answer ? 'right' : c === chosen ? 'wrong' : 'dim'
              return (
                <button key={c} className={`choice ${cls}`} disabled={!!chosen} onClick={() => answer(c)}>
                  {c}
                  {chosen && c === q.answer && <Check size={16} />}
                  {chosen && c === chosen && c !== q.answer && <X size={16} />}
                </button>
              )
            })}
          </div>
          {chosen && <p className="fine">{chosen === q.answer ? '正解！ また明日。' : '明日はがんばろう！'}{q.note ? ` ${q.note}` : ''}</p>}
        </div>
      )}
    </section>
  )
}
