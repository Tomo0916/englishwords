import { useEffect } from 'react'
import { Delete } from '../icons'

/** 計算用の数字キー（スマホのキーボードを出さずに、すばやく入力できる） */
export function NumPad({ value, onChange, onSubmit, minus = false, disabled = false }: { value: string; onChange: (v: string) => void; onSubmit: () => void; minus?: boolean; disabled?: boolean }) {
  const press = (k: string) => {
    if (disabled) return
    if (k === 'del') return onChange(value.slice(0, -1))
    if (k === 'ok') return value && value !== '−' && onSubmit()
    if (k === '−') return onChange(value.startsWith('−') ? value.slice(1) : '−' + value)
    if (value.replace('−', '').length >= 4) return
    onChange(value + k)
  }
  // パソコンのキーボードでも入力できる
  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement) return
      if (/^[0-9]$/.test(e.key)) press(e.key)
      else if (e.key === 'Backspace') press('del')
      else if (e.key === 'Enter') press('ok')
      else if (minus && (e.key === '-' || e.key === 'ー')) press('−')
      else return
      e.preventDefault()
    }
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  })
  const keys = ['7', '8', '9', '4', '5', '6', '1', '2', '3', minus ? '−' : 'del', '0', minus ? 'del' : 'ok']
  return (
    <div className="numpad">
      <div className="numpad-keys">
        {keys.map((k) => (
          <button key={k} type="button" disabled={disabled} className={k === 'ok' ? 'ok' : k === 'del' ? 'del' : ''} onClick={() => press(k)} aria-label={k === 'del' ? '1文字消す' : k === 'ok' ? '決定' : k}>
            {k === 'del' ? <Delete size={22} /> : k === 'ok' ? '決定' : k}
          </button>
        ))}
      </div>
      {minus && (
        <button type="button" className="numpad-ok" disabled={disabled} onClick={() => press('ok')}>
          決定
        </button>
      )}
    </div>
  )
}
