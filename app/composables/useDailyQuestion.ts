import type { DailyResult } from '~/types'
import { addDays, applyRating, todayISO } from '~/utils/srs'

interface DailyInfo {
  date: string
  number: number
  questionId: string
  counts: number[]
}

/** One shared "predict the output" question per day — the same for everyone. */
export function useDailyQuestion() {
  const { state, ensureReview } = useReviewState()
  const { getQuestionById } = useQuestions()
  const date = useState('daily-date', () => todayISO())

  const { data: info, pending, error } = useFetch<DailyInfo>('/api/daily', {
    key: `daily-${date.value}`,
    query: { date },
    server: false
  })

  const question = computed(() => (info.value ? getQuestionById(info.value.questionId) : undefined))
  const result = computed<DailyResult | undefined>(() => state.value.dailyResults?.[date.value])
  const solvedToday = computed(() => !!result.value)

  /** Consecutive days with a daily answer, ending today (or yesterday if not played yet). */
  const dailyStreak = computed(() => {
    const results = state.value.dailyResults ?? {}
    let day = results[date.value] ? date.value : addDays(date.value, -1)
    let streak = 0
    while (results[day]) {
      streak += 1
      day = addDays(day, -1)
    }
    return streak
  })

  const percentCorrect = computed(() => {
    const counts = info.value?.counts ?? []
    const total = counts.reduce((sum, n) => sum + n, 0)
    const correct = question.value?.correctChoice
    if (!total || correct === undefined) return null
    return Math.round(((counts[correct] ?? 0) / total) * 100)
  })

  async function submit(choice: number, seconds: number) {
    if (!info.value || !question.value || result.value) return
    const correct = choice === question.value.correctChoice

    state.value.dailyResults = {
      ...(state.value.dailyResults ?? {}),
      [date.value]: { questionId: question.value.id, choice, correct, seconds }
    }

    // The daily also feeds spaced repetition, unless it was already practised today.
    const review = ensureReview(question.value.id)
    if (review.lastReviewedAt !== date.value) {
      state.value.reviews[question.value.id] = applyRating(review, correct ? 'good' : 'again')
    }

    try {
      const response = await $fetch<{ counts: number[] }>('/api/daily', {
        method: 'POST',
        body: { date: date.value, choice }
      })
      info.value = { ...info.value, counts: response.counts }
    } catch {
      // Stats are optional; the result is already saved locally.
    }
  }

  /** Spoiler-free text to paste anywhere. */
  function shareText(origin: string) {
    if (!info.value || !result.value) return ''
    const mark = result.value.correct ? '🟩' : '🟥'
    const streak = dailyStreak.value > 1 ? `\n🔥 ${dailyStreak.value}-day streak` : ''
    return `Daily JS question #${info.value.number} ${mark} in ${result.value.seconds}s${streak}\n${origin}/daily`
  }

  return {
    date,
    info,
    pending,
    error,
    question,
    result,
    solvedToday,
    dailyStreak,
    percentCorrect,
    submit,
    shareText
  }
}
