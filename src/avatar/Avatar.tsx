import { memo } from 'react'
import { AV, AV_TEMPLATES, RAINBOW, SPECIAL, avCells } from './av'

/** アバターの絵（同じ色が横に続くところは1つの四角にまとめる） */
export const Avatar = memo(function Avatar({ value, size = 32, label = '' }: { value: string | null | undefined; size?: number; label?: string }) {
  const cs = avCells(value) ?? avCells(AV_TEMPLATES.knight)!
  const rects: { x: number; y: number; w: number; c: string }[] = []
  const used = new Set<string>()
  for (let y = 0; y < AV; y++) {
    let x = 0
    while (x < AV) {
      const c = cs[y * AV + x]
      let w = 1
      while (x + w < AV && cs[y * AV + x + w] === c) w++
      if (c) {
        if (SPECIAL[c]) used.add(c)
        rects.push({ x, y, w, c })
      }
      x += w
    }
  }
  return (
    <svg className="av" viewBox="0 0 16 16" width={size} height={size} shapeRendering="crispEdges" role="img" aria-label={label}>
      {used.size > 0 && (
        <defs>
          {[...used].map((c) =>
            c === 'n' ? (
              <linearGradient key={c} id="av-n" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="16" y2="16">
                {RAINBOW.map((x, i) => (
                  <stop key={i} offset={i / (RAINBOW.length - 1)} stopColor={x} />
                ))}
              </linearGradient>
            ) : (
              <linearGradient key={c} id={`av-${c}`} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="8" y2="8" spreadMethod="reflect">
                <stop offset="0" stopColor={SPECIAL[c][3]} />
                <stop offset=".45" stopColor={SPECIAL[c][2]} />
                <stop offset=".6" stopColor={SPECIAL[c][1]} />
                <stop offset=".75" stopColor={SPECIAL[c][2]} />
                <stop offset="1" stopColor={SPECIAL[c][3]} />
              </linearGradient>
            ),
          )}
        </defs>
      )}
      {rects.map((r, i) => (
        <rect key={i} x={r.x} y={r.y} width={r.w} height={1} fill={SPECIAL[r.c] ? `url(#av-${r.c})` : `#${r.c}`} />
      ))}
    </svg>
  )
})
