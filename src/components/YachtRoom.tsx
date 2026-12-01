/**
 * みんなでヨット：合言葉のルームで、順番にサイコロを振る（2〜6人）。
 * サイコロ・点数はサーバーで決める。見ている人には、振り直した場面の確率クイズが出る。
 */
import { useCallback, useEffect, useRef, useState } from 'react'
import { BONUS, BONUS_NEED, CATS, CAT_HOW, CAT_LABEL, type Cat, type Sheet, UPPER, score, total, upperSum } from '../math/yacht/engine'
import { type YQ, keptDice, loadRating, makeYQFromGame, updateRating } from '../math/yacht/quiz'
import { type YRoom, type YRPlayer, yrCreate, yrJoin, yrLeave, yrMine, yrQuiz, yrRoll, yrScore, yrSkip, yrStart, yrView } from '../math/yacht/api'
import { Avatar } from '../avatar/Avatar'
import { ArrowLeft, Crown, Sparkles, Star, Users } from '../icons'
import { Die, YQView } from './Yacht'

const errText = (e: unknown) => (e && typeof e === 'object' && 'message' in e ? String((e as { message: string }).message) : 'うまくいきませんでした')
const sheetOf = (p: YRPlayer) => p.sheet as Sheet

export function YachtRoom({ onExit }: { onExit: () => void }) {
  const [room, setRoom] = useState<YRoom | null>(null)
  const [code, setCode] = useState('')
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const [checked, setChecked] = useState(false)

  // 開いたとき、入っているルームがあればもどる
  useEffect(() => {
    yrMine()
      .then((r) => r && setRoom(r))
      .catch(() => {})
      .finally(() => setChecked(true))
  }, [])

  // 1.2秒ごとに読み直す
  useEffect(() => {
    if (!room || room.status === 'closed') return
    const id = room.id
    const t = setInterval(() => {
      yrView(id)
        .then((r) => r && setRoom(r))
        .catch(() => {})
    }, 1200)
    return () => clearInterval(t)
  }, [room?.id, room?.status, room])

  const run = useCallback(async (f: () => Promise<YRoom | null>) => {
    setBusy(true)
    setErr('')
    try {
      const r = await f()
      if (r) setRoom(r)
    } catch (e) {
      setErr(errText(e))
    } finally {
      setBusy(false)
    }
  }, [])

  if (!room)
    return (
      <div className="drill yacht-game">
        <div className="battle-top">
          <button className="ghost" onClick={onExit}>
            <ArrowLeft size={18} /> もどる
          </button>
          <b>みんなでヨット</b>
        </div>
        <p className="fine">2〜6人で、順番にサイコロを振ります。ほかの人の番のときは、その場面の確率クイズに答えられます。</p>
        {!checked ? (
          <p className="fine">読み込み中…</p>
        ) : (
          <div className="yroom-lobby">
            <button className="primary big-btn" disabled={busy} onClick={() => run(yrCreate)}>
              ルームを作る
            </button>
            <p className="center-text fine">または、友だちの合言葉で入る</p>
            <div className="row">
              <input inputMode="numeric" maxLength={4} placeholder="4けたの合言葉" value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 4))} />
              <button disabled={busy || code.length !== 4} onClick={() => run(() => yrJoin(code))}>
                入る
              </button>
            </div>
          </div>
        )}
        {err && <p className="error">{err}</p>}
      </div>
    )

  const leave = async () => {
    try {
      if (room.status === 'wait' || room.host) await yrLeave(room.id)
    } catch {
      /* ignore */
    }
    setRoom(null)
    onExit()
  }

  if (room.status === 'closed')
    return (
      <div className="drill yacht-game">
        <p>このルームは閉じられました。</p>
        <button onClick={() => setRoom(null)}>もどる</button>
      </div>
    )

  if (room.status === 'wait')
    return (
      <div className="drill yacht-game">
        <div className="battle-top">
          <button className="ghost" onClick={leave}>
            <ArrowLeft size={18} /> {room.host ? '閉じる' : '抜ける'}
          </button>
          <b>みんなでヨット</b>
        </div>
        <div className="room-code-big">
          <small>合言葉</small>
          <b>{room.code}</b>
        </div>
        <p className="fine center-text">友だちは「数学 → ヨット → みんなでヨット」で、この合言葉を入れます（6人まで）。</p>
        <ul className="yroom-players">
          {room.players.map((p) => (
            <li key={p.user_id} className={p.me ? 'me' : ''}>
              <Avatar value={p.avatar} size={36} />
              <span>{p.name}</span>
              {p.seat === 0 && <small className="fine">（作った人）</small>}
            </li>
          ))}
        </ul>
        {room.host ? (
          <button className="primary big-btn" disabled={busy} onClick={() => run(() => yrStart(room.id))}>
            {room.players.length}人で はじめる
          </button>
        ) : (
          <p className="center-text">作った人がはじめるのを待っています…</p>
        )}
        {err && <p className="error">{err}</p>}
      </div>
    )

  return <Playing room={room} run={run} busy={busy} err={err} onLeave={leave} />
}

function Playing({ room, run, busy, err, onLeave }: { room: YRoom; run: (f: () => Promise<YRoom | null>) => Promise<void>; busy: boolean; err: string; onLeave: () => void }) {
  const me = room.players.find((p) => p.me)
  const cur = room.players.find((p) => p.seat === room.turn)
  const myTurn = room.status === 'play' && !!me && me.seat === room.turn
  const [held, setHeld] = useState<boolean[]>([false, false, false, false, false])
  const [view, setView] = useState<string | null>(null) // 点数表で見る人
  const lastKey = useRef('')

  // 番やロールが変わったら、残す目をサーバーの値にそろえる
  const key = `${room.turn}-${room.round}-${room.rolls}`
  useEffect(() => {
    if (lastKey.current === key) return
    lastKey.current = key
    setHeld(room.rolls === 0 ? [false, false, false, false, false] : room.held)
  }, [key, room.rolls, room.held])

  // ---- 見ている人の確率クイズ ----
  const [quiz, setQuiz] = useState<{ no: number; q: YQ } | null>(null)
  const [chosen, setChosen] = useState<string | null>(null)
  const [rating, setRating] = useState(loadRating)
  const seen = useRef(me?.quiz_seen ?? 0)
  useEffect(() => {
    const s = room.scene
    if (!s || myTurn || !me || room.status !== 'play') return
    if (s.no <= seen.current || (quiz && quiz.no === s.no)) return
    if (quiz && chosen == null) return // 答えている途中は次を出さない
    const open = CATS.filter((c) => cur && cur.sheet[c] == null)
    const q = makeYQFromGame(s.dice, s.held, open)
    seen.current = s.no
    if (q) {
      setQuiz({ no: s.no, q })
      setChosen(null)
    }
  }, [room.scene, myTurn, me, room.status, quiz, chosen, cur])

  if (room.status === 'done') return <RoomResult room={room} onLeave={onLeave} />

  const sheetP = room.players.find((p) => p.user_id === view) ?? me ?? room.players[0]
  const hideDice = !!quiz && chosen == null && !myTurn
  const canHold = myTurn && room.rolls > 0 && room.rolls < 3

  return (
    <div className="drill yacht-game">
      <div className="battle-top">
        <button className="ghost" onClick={onLeave}>
          <ArrowLeft size={18} /> {room.host ? '閉じる' : '出る'}
        </button>
        <b>
          ターン {room.round}/12
        </b>
        <span className="fine">合言葉 {room.code}</span>
      </div>

      <div className="yroom-turns">
        {room.players.map((p) => (
          <button key={p.user_id} className={`yroom-chip ${p.seat === room.turn ? 'now' : ''} ${p.me ? 'me' : ''} ${sheetP.user_id === p.user_id ? 'view' : ''}`} onClick={() => setView(p.user_id)}>
            <Avatar value={p.avatar} size={26} />
            <span>{p.name}</span>
            <b>{total(sheetOf(p))}</b>
          </button>
        ))}
      </div>

      <p className="center-text yroom-who">{myTurn ? <b className="accent">あなたの番です</b> : <span>{cur?.name ?? '？'}さんの番</span>}</p>

      {quiz && !myTurn && (
        <div className="yroom-quiz">
          <p className="fine">
            <Sparkles size={14} /> {cur?.name}さんが {keptDice(quiz.q.dice, quiz.q.kept).join('・')} を残して振り直しました。結果の前に答えよう！
          </p>
          <YQView
            q={quiz.q}
            chosen={chosen}
            onAnswer={(c) => {
              setChosen(c)
              const ok = c === quiz.q.answer
              setRating(updateRating(rating, quiz.q.diff, ok))
              yrQuiz(room.id, quiz.no, ok).catch(() => {})
            }}
          />
          {chosen != null && (
            <button className="ghost" onClick={() => setQuiz(null)}>
              とじる
            </button>
          )}
        </div>
      )}

      {hideDice ? (
        <p className="center-text fine">（クイズに答えると、振った結果が見えます）</p>
      ) : (
        <div className="dice-row big">
          {room.dice.map((v, i) => (
            <Die key={i} v={v} held={(myTurn ? held : room.held)[i] && room.rolls > 0 && room.rolls < 3} unknown={room.rolls === 0} size={56} onClick={canHold ? () => setHeld((h) => h.map((x, k) => (k === i ? !x : x))) : undefined} />
          ))}
        </div>
      )}

      {myTurn && (
        <button className="primary big-btn" disabled={busy || room.rolls >= 3} onClick={() => run(() => yrRoll(room.id, held))}>
          {room.rolls === 0 ? 'サイコロを振る' : room.rolls >= 3 ? '欄を選んでください' : `振り直す（あと${3 - room.rolls}回）`}
        </button>
      )}
      {!myTurn && room.host && (
        <button className="ghost small" disabled={busy} onClick={() => confirmSkip() && run(() => yrSkip(room.id))}>
          {cur?.name}さんの番を代わりに進める（止まっているとき）
        </button>
      )}
      {err && <p className="error">{err}</p>}

      <h4 className="yroom-sheet-title">
        {sheetP.me ? 'あなた' : `${sheetP.name}さん`}の点数表{myTurn && sheetP.me && room.rolls > 0 ? '（欄をタップして点を書く）' : ''}
      </h4>
      <SheetTable
        sheet={sheetOf(sheetP)}
        preview={myTurn && sheetP.me && room.rolls > 0 ? room.dice : null}
        onPick={myTurn && sheetP.me && room.rolls > 0 && !busy ? (c) => run(() => yrScore(room.id, c)) : undefined}
      />
    </div>
  )
}

const confirmSkip = () => window.confirm('止まっている人の番を代わりに進めますか？（振っていれば点の高い欄、振っていなければ空いている欄に0点が入ります）')

function SheetTable({ sheet, preview, onPick }: { sheet: Sheet; preview: number[] | null; onPick?: (c: Cat) => void }) {
  return (
    <table className="yacht-sheet">
      <tbody>
        {CATS.map((c) => {
          const done = sheet[c] != null
          const pv = preview && !done ? score(c, preview) : null
          return (
            <tr key={c} className={`${done ? 'done' : ''} ${pv != null && onPick ? 'can' : ''}`} onClick={() => !done && pv != null && onPick?.(c)}>
              <th>{CAT_LABEL[c]}</th>
              <td className="fine">{CAT_HOW[c]}</td>
              <td className="pts">{done ? sheet[c] : pv != null ? <span className="preview">{pv}</span> : ''}</td>
            </tr>
          )
        })}
        <tr className="bonus">
          <th>ボーナス</th>
          <td className="fine">
            1〜6の合計 {upperSum(sheet)}/{BONUS_NEED}
          </td>
          <td className="pts">{upperSum(sheet) >= BONUS_NEED ? BONUS : UPPER.every((u) => sheet[u] != null) ? 0 : ''}</td>
        </tr>
        <tr className="bonus">
          <th>合計</th>
          <td />
          <td className="pts">{total(sheet)}</td>
        </tr>
      </tbody>
    </table>
  )
}

function RoomResult({ room, onLeave }: { room: YRoom; onLeave: () => void }) {
  const ranked = [...room.players].sort((a, b) => total(sheetOf(b)) - total(sheetOf(a)))
  const top = (f: (p: YRPlayer) => number, min = 1) => {
    const best = Math.max(...room.players.map(f))
    return best >= min ? room.players.filter((p) => f(p) === best) : []
  }
  const awards: { icon: typeof Crown; title: string; who: YRPlayer[]; value: string }[] = [
    { icon: Crown, title: '優勝', who: top((p) => total(sheetOf(p)), 0), value: `${total(sheetOf(ranked[0]))}点` },
    { icon: Star, title: 'ヨット達成', who: room.players.filter((p) => p.sheet.yacht === 50), value: '50点' },
    { icon: Sparkles, title: '確率王', who: top((p) => p.quiz_ok), value: `${Math.max(...room.players.map((p) => p.quiz_ok))}問正解` },
    { icon: Users, title: 'ボーナス達成', who: room.players.filter((p) => upperSum(sheetOf(p)) >= BONUS_NEED), value: `+${BONUS}点` },
  ].filter((a) => a.who.length > 0)
  return (
    <div className="drill yacht-game">
      <div className="battle-top">
        <b>みんなでヨット 結果</b>
      </div>
      <ol className="yacht-rank">
        {ranked.map((p, k) => (
          <li key={p.user_id} className={p.me ? 'me' : ''}>
            <span className="place">{k + 1}</span>
            <Avatar value={p.avatar} size={32} />
            <span className="name">{p.name}</span>
            <b>{total(sheetOf(p))}点</b>
            <small className="fine">
              クイズ {p.quiz_ok}/{p.quiz_n}
            </small>
          </li>
        ))}
      </ol>
      <section className="awards">
        <div className="award-grid">
          {awards.map((a) => {
            const Icon = a.icon
            return (
              <div key={a.title} className="award">
                <Icon size={22} />
                <b className="award-title">{a.title}</b>
                <span className="award-name">{a.who.map((p) => p.name).join('・')}</span>
                <span className="award-value">{a.value}</span>
              </div>
            )
          })}
        </div>
      </section>
      <button className="primary big-btn" onClick={onLeave}>
        もどる
      </button>
    </div>
  )
}
