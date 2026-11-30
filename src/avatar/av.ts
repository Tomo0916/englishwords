/**
 * アバター：16×16 のドット絵（SQL練習アプリの「冒険」から移したもの）。
 * 見た目だけで、問題の採点には関係しない。特別な色（金・虹など）はトロフィーの数で使えるようになる。
 * 保存の形："2:" + 使った色（カンマ区切り）+ ":" + 256 文字（0 = 色なし、1… = n 番目の色）
 */
export const AV = 16
export const PALETTE = ['', '#1b1b25', '#ffffff', '#ffe0bd', '#e8b48a', '#a0663f', '#e23b3b', '#f08a24', '#f6d23c', '#5cc25a', '#2f7a43', '#7fd3f5', '#3463d6', '#8a4fd1', '#7a4a26', '#9aa0a8']
const LETTER: Record<string, number> = { '.': 0, k: 1, w: 2, s: 3, t: 4, d: 5, r: 6, o: 7, y: 8, g: 9, G: 10, c: 11, b: 12, p: 13, n: 14, a: 15 }
const grid = (rows: string[]) => rows.map((r) => [...r].map((ch) => (LETTER[ch] || 0).toString(16)).join('')).join('')
/** はじめに選べるひな形 */
export const AV_TEMPLATES: Record<string, string> = {
  knight: grid([
    '................', '.....kkkkkk.....', '....knnnnnnk....', '...knnnnnnnnk...', '...knssssssnk...', '...ksksssskskk..',
    '...kssssssssk...', '....ksssrssk....', '.....kssssk.....', '...kkbbbbbbkk...', '..kabbyybbbbak..', '..ksbbbbbbbbsk..',
    '..ksbbbbbbbbsk..', '...knnnnnnnnk...', '....kbbk.kbbk...', '....kkkk.kkkk...']),
  mage: grid([
    '.......kk.......', '......kppk......', '.....kpppk......', '....kppppppk....', '...kppppppppk...', '..kkkkkkkkkkkk..',
    '....kssssssk....', '....ksksssksk...', '....kssssssk....', '.....kswwsk.....', '....kpwwwwpk....', '...kpppwwpppk...',
    '..kspppppppppsk.', '...kppppppppk...', '...kppppppppk...', '....kkkkkkkk....']),
  fighter: grid([
    '................', '.....kkkkkk.....', '....kkkkkkkk....', '...kkkkkkkkkk...', '...krrrrrrrrk...', '...ksksssskskk..',
    '...kssssssssk...', '....kssttssk....', '.....kssssk.....', '...kkooooookk...', '..ksooookooosk..', '..ksoooooooosk..',
    '...kookkkkook...', '...koooooooook..', '....kssk.kssk...', '....kkkk.kkkk...']),
  ranger: grid([
    '................', '.....kGGGGk.....', '....kGggggGk....', '...kGggggggGk...', '...kGsssssgGk...', '...kGkssskgGk...',
    '...kGssssssGk...', '....kssttssk....', '...kGGssssGGk...', '..kGggggggggGk..', '..ksggnnggggsk..', '..ksgggggggggk..',
    '...knnnnnnnnk...', '...kggggggggk...', '....knnk.knnk...', '....kkkk.kkkk...'])
};

export const TEMPLATE_LABEL: Record<string, string> = { knight: '騎士', mage: '魔法使い', fighter: '格闘家', ranger: '弓使い' }

/** 特別な色：[名前, 明るい, 中間, 暗い] */
export const SPECIAL: Record<string, [string, string?, string?, string?]> = {
  g: ['金', '#fff3b0', '#ffc61a', '#a87200'], h: ['銀', '#ffffff', '#c9d1dc', '#7d8796'], i: ['ピンク', '#ffd6ea', '#ff7eb6', '#c2336f'],
  j: ['ミント', '#d9fff2', '#6ff0c6', '#1fa37a'], k: ['夜空', '#5b66d1', '#232a63', '#090c2a'], l: ['マグマ', '#ffe066', '#ff4d1a', '#7a1200'],
  m: ['クリスタル', '#ffffff', '#b9f3ff', '#4fa6d9'], n: ['虹'],
}
/** 特別な色を使うのに必要なトロフィーの数 */
export const SPECIAL_NEED: Record<string, number> = { g: 1, h: 3, i: 5, j: 7, k: 9, l: 11, m: 13, n: 15 }
const RB_STOPS = ['#ff4d4d', '#ffd23c', '#4dd67a', '#4d8cff', '#b45cff']

/** マス1つの CSS の色 */
export function avCss(c: string) {
  if (!c) return ''
  if (c === 'n') return `linear-gradient(135deg,${RB_STOPS.join(',')})`
  const sp = SPECIAL[c]
  if (sp) return `linear-gradient(135deg,${sp[2]} 0%,${sp[1]} 35%,${sp[2]} 55%,${sp[3]} 100%)`
  return '#' + c
}

const ALPH = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ-_'
export const AV_MAX_COLORS = 63
const V2 = /^2:([0-9a-n,]*):([0-9a-zA-Z_-]{256})$/
const cache = new Map<string, string[] | null>()
/** 保存された文字 → 256 マスの色（'' = 色なし、'rrggbb'、特別な色は1文字）。おかしければ null */
export function avCells(s: unknown): string[] | null {
  if (typeof s !== 'string') return null
  if (cache.has(s)) return cache.get(s)!
  let out: string[] | null = null
  if (/^[0-9a-n]{256}$/.test(s)) {
    out = [...s].map((ch) => {
      const i = parseInt(ch, 36)
      return i === 0 ? '' : i >= 16 ? ch : PALETTE[i].slice(1)
    })
  } else {
    const m = V2.exec(s)
    if (m) {
      const cols = m[1] ? m[1].split(',') : []
      if (cols.length <= AV_MAX_COLORS && cols.every((c) => /^[0-9a-f]{6}$/.test(c) || (c.length === 1 && SPECIAL[c]))) {
        const cs = [...m[2]].map((ch) => {
          const i = ALPH.indexOf(ch)
          return i === 0 ? '' : cols[i - 1]
        })
        if (!cs.includes(undefined as unknown as string)) out = cs
      }
    }
  }
  if (cache.size > 400) cache.clear()
  cache.set(s, out)
  return out
}

const rgbOf = (h: string) => [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)]
const dist = (a: string, b: string) => {
  const x = rgbOf(a)
  const y = rgbOf(b)
  return (x[0] - y[0]) ** 2 * 2 + (x[1] - y[1]) ** 2 * 4 + (x[2] - y[2]) ** 2 * 3
}
/** 色が多すぎるときは、近い色どうしをまとめる */
function avReduce(cells: string[], max = AV_MAX_COLORS) {
  let cs = cells.slice()
  for (;;) {
    const count = new Map<string, number>()
    cs.forEach((c) => c && count.set(c, (count.get(c) ?? 0) + 1))
    if (count.size <= max) break
    const hex = [...count.keys()].filter((c) => c.length === 6)
    let best: [number, string, string] | null = null
    for (let i = 0; i < hex.length; i++) for (let j = i + 1; j < hex.length; j++) {
      const d = dist(hex[i], hex[j])
      if (!best || d < best[0]) best = [d, hex[i], hex[j]]
    }
    if (!best) break
    const [, a, b] = best
    const keep = count.get(a)! >= count.get(b)! ? a : b
    const drop = keep === a ? b : a
    cs = cs.map((c) => (c === drop ? keep : c))
  }
  return cs
}
/** 256 マス → 保存する文字 */
export function avEncode(cells: string[]) {
  const cs = avReduce(cells)
  const cols = [...new Set(cs.filter(Boolean))]
  return `2:${cols.join(',')}:${cs.map((c) => (c ? ALPH[cols.indexOf(c) + 1] : '0')).join('')}`
}
/** (x, y) から同じ色のつながった所を c でぬる */
export function avFill(cells: string[], x: number, y: number, c: string) {
  const a = cells.slice()
  const from = a[y * AV + x]
  if (from === c) return a
  const st: [number, number][] = [[x, y]]
  while (st.length) {
    const [px, py] = st.pop()!
    if (px < 0 || py < 0 || px >= AV || py >= AV || a[py * AV + px] !== from) continue
    a[py * AV + px] = c
    st.push([px + 1, py], [px - 1, py], [px, py + 1], [px, py - 1])
  }
  return a
}
/** 使っている特別な色 */
export const specialsIn = (cells: string[]) => [...new Set(cells.filter((c) => c.length === 1))]
export const RAINBOW = RB_STOPS
export const AV_EMPTY_CELLS: string[] = Array(AV * AV).fill('')
