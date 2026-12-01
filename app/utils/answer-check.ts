import type { Question, Rating } from '~/types'

const STOP_WORDS = new Set([
  'about', 'after', 'again', 'also', 'before', 'being', 'between', 'both', 'does', 'each',
  'from', 'have', 'into', 'just', 'like', 'make', 'makes', 'more', 'most', 'must', 'only',
  'other', 'over', 'same', 'some', 'such', 'than', 'that', 'their', 'them', 'then', 'there',
  'these', 'they', 'this', 'those', 'through', 'used', 'uses', 'using', 'very', 'what', 'when',
  'where', 'which', 'while', 'with', 'without', 'your', 'instead', 'until', 'never', 'always',
  'every', 'gives', 'give', 'keep', 'keeps', 'works', 'work', 'good', 'better'
])

/** Lowercase words with a 5-letter stem so "microtasks" matches "microtask". */
function stems(text: string): string[] {
  return (text.toLowerCase().match(/[a-z0-9$#@.]+/g) ?? [])
    .map(word => word.replace(/^[.]+|[.]+$/g, ''))
    .filter(word => word.length >= 3 && !STOP_WORDS.has(word))
    .map(word => word.slice(0, 5))
}

/**
 * Cheap, offline check: a key point counts as "mentioned" when at least half
 * of its meaningful words appear in what the user typed (or dictated).
 */
export function matchKeyPoints(userAnswer: string, keyPoints: string[]): boolean[] {
  const answerStems = new Set(stems(userAnswer))
  if (answerStems.size === 0) return keyPoints.map(() => false)

  return keyPoints.map((point) => {
    const pointStems = [...new Set(stems(point))]
    if (pointStems.length === 0) return false
    const hits = pointStems.filter(stem => answerStems.has(stem)).length
    return hits / pointStems.length >= 0.5
  })
}

/** Map how many key points were covered to a rating suggestion. */
export function suggestRating(covered: number, total: number): Rating | null {
  if (total === 0) return null
  const ratio = covered / total
  if (ratio >= 0.9) return 'easy'
  if (ratio >= 0.6) return 'good'
  if (ratio >= 0.3) return 'hard'
  return 'again'
}

function stripInline(text: string): string {
  return text.replace(/[*_`]/g, '').replace(/\[([^\]]+)]\([^)]*\)/g, '$1').trim()
}

/**
 * Questions without authored key points fall back to the answer's bold terms,
 * or its top-level bullet points.
 */
export function keyPointsFor(question: Pick<Question, 'keyPoints' | 'answer'>): string[] {
  if (question.keyPoints?.length) return question.keyPoints

  const withoutCode = (question.answer ?? '').replace(/```[\s\S]*?```/g, '')
  const bold = [...withoutCode.matchAll(/\*\*([^*]{3,60})\*\*/g)]
    .map(match => stripInline(match[1]!))
  const uniqueBold = [...new Set(bold.map(b => b.toLowerCase()))]
    .map(lower => bold.find(b => b.toLowerCase() === lower)!)
  if (uniqueBold.length >= 3) return uniqueBold.slice(0, 6)

  const bullets = [...withoutCode.matchAll(/^[-*] (.+)$/gm)]
    .map(match => stripInline(match[1]!).split(/[.:—]/)[0]!.trim())
    .filter(text => text.length > 3)
  return bullets.slice(0, 6)
}

/** Render `code` spans in plain titles without trusting any HTML in them. */
export function inlineCode(text: string): string {
  const escaped = text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
  return escaped.replace(/`([^`]+)`/g, '<code class="rounded bg-elevated px-1 py-0.5 font-mono text-[0.9em]">$1</code>')
}
