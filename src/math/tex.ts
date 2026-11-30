/** 「$…$」の中を KaTeX で数式にして、HTML の文字にする（ほかの部分は文字のまま） */
import katex from 'katex'
import 'katex/dist/katex.min.css'

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!)
const cache = new Map<string, string>()
export function texHtml(text: string) {
  const hit = cache.get(text)
  if (hit) return hit
  const out = text
    .split(/(\$[^$]+\$)/)
    .map((part) =>
      part.startsWith('$') && part.endsWith('$') && part.length > 1
        ? katex.renderToString(part.slice(1, -1), { throwOnError: false, macros: { '\\parallel': '\\mathbin{/\\!/}' } })
        : esc(part),
    )
    .join('')
  if (cache.size > 500) cache.clear()
  cache.set(text, out)
  return out
}
