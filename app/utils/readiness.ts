import type { Question, ReviewState, Subcategory } from '~/types'
import { formatSubcategory } from '~/utils/categories'
import { daysBetween, isNew, todayISO } from '~/utils/srs'

const RATING_RECALL = {
  again: 0.2,
  hard: 0.5,
  good: 0.8,
  easy: 0.95
} as const

/**
 * Rough chance you could answer this question in an interview today (0–1).
 * Unseen = 0. Recall decays the longer a review is overdue.
 */
export function questionReadiness(review: ReviewState | undefined, today = todayISO()): number {
  if (isNew(review) || !review!.lastRating) return 0
  const base = review!.mastered ? 1 : RATING_RECALL[review!.lastRating]
  if (!review!.nextReviewDate) return base

  const overdue = daysBetween(review!.nextReviewDate, today)
  if (overdue <= 0) return base
  const interval = Math.max(1, review!.intervalDays ?? 1)
  return base * Math.max(0.4, 1 - overdue / (interval * 2))
}

export interface TopicReadiness {
  subcategory: Subcategory
  label: string
  percent: number
  total: number
  unseen: number
}

export interface ReadinessReport {
  percent: number
  topics: TopicReadiness[]
  unseen: number
  total: number
  daysLeft: number | null
  /** New questions per day needed to see every target question before the interview. */
  neededPerDay: number | null
  onTrack: boolean | null
}

export function buildReadiness(
  questions: Question[],
  reviews: Record<string, ReviewState>,
  options: { targets: Subcategory[], interviewDate: string | null, newPerDay: number },
  today = todayISO()
): ReadinessReport {
  const pool = options.targets.length
    ? questions.filter(q => options.targets.includes(q.subcategory))
    : questions

  const byTopic = new Map<Subcategory, { sum: number, total: number, unseen: number }>()
  let sum = 0
  let unseen = 0

  for (const question of pool) {
    const review = reviews[question.id]
    const score = questionReadiness(review, today)
    const entry = byTopic.get(question.subcategory) ?? { sum: 0, total: 0, unseen: 0 }
    entry.sum += score
    entry.total += 1
    if (isNew(review)) {
      entry.unseen += 1
      unseen += 1
    }
    byTopic.set(question.subcategory, entry)
    sum += score
  }

  const topics = [...byTopic.entries()]
    .map(([subcategory, entry]) => ({
      subcategory,
      label: formatSubcategory(subcategory),
      percent: Math.round((entry.sum / entry.total) * 100),
      total: entry.total,
      unseen: entry.unseen
    }))
    .sort((a, b) => a.percent - b.percent)

  const daysLeft = options.interviewDate ? daysBetween(today, options.interviewDate) : null
  const neededPerDay = daysLeft !== null && daysLeft > 0 ? Math.ceil(unseen / daysLeft) : null

  return {
    percent: pool.length ? Math.round((sum / pool.length) * 100) : 0,
    topics,
    unseen,
    total: pool.length,
    daysLeft,
    neededPerDay,
    onTrack: neededPerDay === null ? null : neededPerDay <= options.newPerDay
  }
}
