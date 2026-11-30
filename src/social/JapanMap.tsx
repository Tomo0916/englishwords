import japan from '@svg-maps/japan'
import { PREFS } from './geo'

interface Loc {
  id: string
  name: string
  path: string
}
const LOCS = (japan as unknown as { locations: Loc[] }).locations
const REGION_OF = new Map(PREFS.map((p) => [p.id, p.region]))

/** 日本地図（地図：SVG Maps / CC BY 4.0）。view の範囲を表示し、highlight の県を赤くする */
export function JapanMap({ view, region, highlight }: { view: string; region?: string; highlight?: string }) {
  return (
    <svg className="jp-map" viewBox={view} role="img" aria-label="地図">
      <rect x="0" y="0" width="438" height="516" className="sea" />
      {LOCS.map((l) => (
        <path
          key={l.id}
          d={l.path}
          className={l.id === highlight ? 'hit' : REGION_OF.get(l.id) === region ? 'in' : 'out'}
          vectorEffect="non-scaling-stroke"
        />
      ))}
    </svg>
  )
}

export const MAP_CREDIT = '地図：SVG Maps（Victor Cazanave）CC BY 4.0'
