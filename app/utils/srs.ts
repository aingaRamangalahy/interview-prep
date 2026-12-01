import type { AppSettings, PracticeModePreset, Question, Rating, ReviewState, Subcategory } from '~/types'
import { getSubcategoriesForMode } from '~/utils/categories'

/** Interval used the first time a question is rated (no history yet). */
const FIRST_INTERVAL_DAYS: Record<Rating, number> = {
  again: 1,
  hard: 2,
  good: 4,
  easy: 7
}

const DEFAULT_EASE = 2.5
const MIN_EASE = 1.3
const MAX_INTERVAL_DAYS = 180
/** A question counts as mastered once it is scheduled at least this far out. */
export const MASTERED_INTERVAL_DAYS = 21

export const RATING_CONFIDENCE: Record<Rating, number> = {
  easy: 100,
  good: 78,
  hard: 50,
  again: 25
}

export type RatingColor = 'success' | 'info' | 'warning' | 'error'

export const RATING_LABELS: Record<Rating, { label: string, description: string, icon: string, color: RatingColor }> = {
  easy: { label: 'Easy', description: 'I knew it immediately.', icon: 'i-lucide-smile-plus', color: 'success' },
  good: { label: 'Good', description: 'I remembered after thinking.', icon: 'i-lucide-meh', color: 'info' },
  hard: { label: 'Hard', description: 'I struggled.', icon: 'i-lucide-annoyed', color: 'warning' },
  again: { label: 'Again', description: 'I didn\'t know.', icon: 'i-lucide-frown', color: 'error' }
}

function pad(value: number) {
  return String(value).padStart(2, '0')
}

/** Local calendar date (not UTC) so a session at 1 AM counts for the right day. */
export function toLocalISO(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

export function todayISO(): string {
  return toLocalISO(new Date())
}

function parseISO(dateISO: string): Date {
  const [year, month, day] = dateISO.split('-').map(Number)
  return new Date(year!, (month ?? 1) - 1, day ?? 1, 12)
}

export function addDays(dateISO: string, days: number): string {
  const date = parseISO(dateISO)
  date.setDate(date.getDate() + days)
  return toLocalISO(date)
}

export function daysBetween(fromISO: string, toISO: string): number {
  return Math.round((parseISO(toISO).getTime() - parseISO(fromISO).getTime()) / 86400000)
}

export function createReviewState(questionId: string): ReviewState {
  return {
    questionId,
    lastRating: null,
    nextReviewDate: null,
    reviewCount: 0,
    lastReviewedAt: null,
    mastered: false,
    intervalDays: 0,
    ease: DEFAULT_EASE,
    lapses: 0,
    firstReviewedAt: null
  }
}

/** Older saved states have no interval — infer it from the dates we do have. */
function currentInterval(state: ReviewState): number {
  if (state.intervalDays) return state.intervalDays
  if (state.lastReviewedAt && state.nextReviewDate) {
    return Math.max(1, daysBetween(state.lastReviewedAt, state.nextReviewDate))
  }
  return 0
}

/**
 * SM-2 style scheduling: intervals grow each time you recall a question,
 * and reset when you forget it. Recalling an overdue question earns credit
 * for the extra days it survived.
 */
export function applyRating(state: ReviewState, rating: Rating, today = todayISO()): ReviewState {
  const previous = currentInterval(state)
  let ease = state.ease ?? DEFAULT_EASE
  let interval: number
  let lapses = state.lapses ?? 0

  // Re-practising the same day (e.g. "retry the ones I missed") must not
  // inflate the schedule: only a fresh "Again" shortens it.
  if (state.reviewCount > 0 && state.lastReviewedAt === today) {
    const interval = rating === 'again' ? 1 : Math.max(1, previous)
    return {
      ...state,
      lastRating: rating,
      reviewCount: state.reviewCount + 1,
      intervalDays: interval,
      nextReviewDate: addDays(today, interval),
      mastered: interval >= MASTERED_INTERVAL_DAYS && rating !== 'again'
    }
  }

  if (state.reviewCount === 0 || previous === 0) {
    interval = FIRST_INTERVAL_DAYS[rating]
    if (rating === 'again') lapses += 1
  } else {
    const overdueDays = state.nextReviewDate ? Math.max(0, daysBetween(state.nextReviewDate, today)) : 0
    const effective = previous + overdueDays / 2

    switch (rating) {
      case 'again':
        interval = 1
        ease = Math.max(MIN_EASE, ease - 0.2)
        lapses += 1
        break
      case 'hard':
        interval = Math.max(previous + 1, Math.round(effective * 1.2))
        ease = Math.max(MIN_EASE, ease - 0.15)
        break
      case 'good':
        interval = Math.max(previous + 1, Math.round(effective * ease))
        break
      case 'easy':
        interval = Math.max(previous + 2, Math.round(effective * ease * 1.3))
        ease += 0.15
        break
    }
  }

  interval = Math.min(MAX_INTERVAL_DAYS, interval)

  return {
    ...state,
    lastRating: rating,
    nextReviewDate: addDays(today, interval),
    reviewCount: state.reviewCount + 1,
    lastReviewedAt: today,
    firstReviewedAt: state.firstReviewedAt ?? today,
    intervalDays: interval,
    ease: Math.round(ease * 100) / 100,
    lapses,
    mastered: interval >= MASTERED_INTERVAL_DAYS && rating !== 'again'
  }
}

/** Preview the next interval (in days) for each rating — shown on the rating buttons. */
export function previewIntervals(state: ReviewState | undefined, today = todayISO()): Record<Rating, number> {
  const base = state ?? createReviewState('preview')
  return {
    again: applyRating(base, 'again', today).intervalDays ?? 1,
    hard: applyRating(base, 'hard', today).intervalDays ?? 1,
    good: applyRating(base, 'good', today).intervalDays ?? 1,
    easy: applyRating(base, 'easy', today).intervalDays ?? 1
  }
}

export function formatInterval(days: number): string {
  if (days <= 1) return '1d'
  if (days < 30) return `${days}d`
  if (days < 365) return `${Math.round(days / 30)}mo`
  return `${Math.round(days / 365)}y`
}

export function isNew(review: ReviewState | undefined): boolean {
  return !review || review.reviewCount === 0
}

/** Due = already seen and scheduled for today or earlier. New questions are not "due". */
export function isDue(review: ReviewState | undefined, date = todayISO()): boolean {
  if (isNew(review)) return false
  if (!review!.nextReviewDate) return true
  return review!.nextReviewDate <= date
}

export function isMastered(review: ReviewState | undefined): boolean {
  return !!review?.mastered
}

/** How many brand-new questions were started today (for the daily new-question cap). */
export function newIntroducedToday(reviews: Record<string, ReviewState>, today = todayISO()): number {
  return Object.values(reviews).filter((review) => {
    // Older saved reviews have no firstReviewedAt: a single review today means it was new today.
    const first = review.firstReviewedAt ?? (review.reviewCount === 1 ? review.lastReviewedAt : null)
    return first === today
  }).length
}

export interface SessionFilterOptions {
  /** Overrides the mode's topics without touching saved settings. */
  subcategories?: Subcategory[]
}

export function filterQuestionsByMode(
  questions: Question[],
  mode: PracticeModePreset,
  settings: AppSettings,
  mutedQuestionIds: string[] = [],
  options: SessionFilterOptions = {}
): Question[] {
  const subcategories = options.subcategories ?? getSubcategoriesForMode(mode, settings.customSubcategories)
  const muted = new Set(mutedQuestionIds)

  return questions.filter((q) => {
    if (q.status === 'archived') return false
    if (muted.has(q.id)) return false
    if (subcategories && !subcategories.includes(q.subcategory)) return false
    return true
  })
}

export interface SelectOptions {
  /** Fill remaining slots with not-yet-due questions. */
  includeExtra?: boolean
  /** Max new questions allowed in this session. */
  newLimit?: number
}

/**
 * Most-overdue reviews first (they are closest to being forgotten),
 * then new questions up to the daily cap, then optional extras.
 */
export function selectSessionQuestions(
  questions: Question[],
  reviews: Record<string, ReviewState>,
  sessionSize: number,
  options: SelectOptions = {}
): Question[] {
  const today = todayISO()
  const due: Question[] = []
  const fresh: Question[] = []
  const later: Question[] = []

  for (const question of questions) {
    const review = reviews[question.id]
    if (isNew(review)) fresh.push(question)
    else if (isDue(review, today)) due.push(question)
    else later.push(question)
  }

  due.sort((a, b) =>
    (reviews[a.id]?.nextReviewDate ?? '').localeCompare(reviews[b.id]?.nextReviewDate ?? '')
  )
  later.sort((a, b) =>
    (reviews[a.id]?.nextReviewDate ?? '').localeCompare(reviews[b.id]?.nextReviewDate ?? '')
  )

  const selected = due.slice(0, sessionSize)
  const newLimit = Math.max(0, options.newLimit ?? sessionSize)
  const newSlots = Math.min(newLimit, sessionSize - selected.length)
  selected.push(...shuffle(fresh).slice(0, newSlots))

  if (options.includeExtra && selected.length < sessionSize) {
    selected.push(...later.slice(0, sessionSize - selected.length))
  }

  return shuffle(selected)
}

/** Questions in the pool whose review is due today (uncapped). */
export function countDue(questions: Question[], reviews: Record<string, ReviewState>, date = todayISO()): number {
  return questions.filter(q => isDue(reviews[q.id], date)).length
}

export function countDueOn(questions: Question[], reviews: Record<string, ReviewState>, date: string): number {
  return questions.filter(q => reviews[q.id]?.nextReviewDate === date).length
}

function shuffle<T>(items: T[]): T[] {
  const copy = [...items]
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j]!, copy[i]!]
  }
  return copy
}

export function estimateSessionMinutes(count: number): number {
  return Math.max(2, Math.round(count * 2.2))
}

export function averageConfidence(ratings: Rating[]): number {
  if (ratings.length === 0) return 0
  const total = ratings.reduce((sum, rating) => sum + RATING_CONFIDENCE[rating], 0)
  return Math.round(total / ratings.length)
}

export function updateStreak(
  lastSessionDate: string | null,
  currentStreak: number,
  longestStreak: number,
  sessionDate = todayISO()
): { lastSessionDate: string, currentStreak: number, longestStreak: number } {
  if (lastSessionDate === sessionDate) {
    return { lastSessionDate, currentStreak, longestStreak }
  }

  const yesterday = addDays(sessionDate, -1)
  const nextStreak = lastSessionDate === yesterday ? currentStreak + 1 : 1

  return {
    lastSessionDate: sessionDate,
    currentStreak: nextStreak,
    longestStreak: Math.max(longestStreak, nextStreak)
  }
}

/** Streak shown to the user: it is only broken once a full day was missed. */
export function liveStreak(lastSessionDate: string | null, currentStreak: number, today = todayISO()): number {
  if (!lastSessionDate) return 0
  if (lastSessionDate === today || lastSessionDate === addDays(today, -1)) return currentStreak
  return 0
}

export function pluralize(count: number, singular: string, plural = `${singular}s`): string {
  return `${count} ${count === 1 ? singular : plural}`
}
