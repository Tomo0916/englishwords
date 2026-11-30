import { useEffect, useState } from 'react'
import { type Assignment, SUBJECT_NAME, assignmentsMine, onActivity } from '../activity'
import { Check, ChevronRight, ClipboardList } from '../icons'

/** ホームの「宿題」：先生が出した宿題。タップするとその練習が始まる */
export function HomeworkCard({ onLaunch }: { onLaunch: (a: Assignment) => void }) {
  const [list, setList] = useState<Assignment[]>(() => {
    try {
      return JSON.parse(localStorage.getItem('homework-cache-v1') ?? '[]') as Assignment[]
    } catch {
      return []
    }
  })
  useEffect(() => {
    const load = () =>
      navigator.onLine &&
      void assignmentsMine()
        .then((l) => {
          setList(l)
          try {
            localStorage.setItem('homework-cache-v1', JSON.stringify(l))
          } catch {
            /* ignore */
          }
        })
        .catch(() => {})
    load()
    // 練習が終わったら、少し待ってから読み直す（やった印をつける）
    const off = onActivity(() => setTimeout(load, 1500))
    return off
  }, [])
  if (!list.length) return null
  const sorted = [...list].sort((a, b) => Number(!!a.done) - Number(!!b.done))
  return (
    <section className="homework">
      <h3>
        <ClipboardList size={18} /> 宿題
      </h3>
      {sorted.map((a) => (
        <button key={a.id} className={`hw-item ${a.done ? 'done' : ''}`} onClick={() => onLaunch(a)}>
          <span className="hw-subject">{SUBJECT_NAME[a.subject] ?? a.subject}</span>
          <span className="hw-title">
            <b>{a.title}</b>
            <small>{a.done ? 'やった！（もう一度やってもOK）' : a.due ? `しめきり ${a.due.slice(5).replace('-', '/')}` : 'しめきりなし'}</small>
          </span>
          {a.done ? <Check size={20} /> : <ChevronRight size={18} />}
        </button>
      ))}
    </section>
  )
}
