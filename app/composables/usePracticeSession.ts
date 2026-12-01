import type { ActiveSession, PracticeModePreset, Question, Rating, SessionSummary, Subcategory } from '~/types'
import {
  addDays,
  applyRating,
  averageConfidence,
  countDue,
  countDueOn,
  filterQuestionsByMode,
  newIntroducedToday,
  selectSessionQuestions,
  todayISO
} from '~/utils/srs'

export interface StartSessionOptions {
  /** Fill the session with not-yet-due questions when nothing else is left. */
  includeExtra?: boolean
  /** Practice these topics once, without changing saved settings. */
  subcategories?: Subcategory[]
  /** Practice exactly these questions (e.g. "review the ones I missed"). */
  questionIds?: string[]
}

export function usePracticeSession() {
  const { questions } = useQuestions()
  const { state, ensureReview, recordSession } = useReviewState()

  const activeSession = useState<ActiveSession | null>('active-session', () => null)
  const sessionSummary = useState<SessionSummary | null>('session-summary', () => null)

  function poolForMode(mode: PracticeModePreset, subcategories?: Subcategory[]) {
    return filterQuestionsByMode(
      questions.value ?? [],
      mode,
      state.value.settings,
      state.value.mutedQuestionIds,
      { subcategories }
    )
  }

  function remainingNewToday() {
    return Math.max(0, state.value.settings.newPerDay - newIntroducedToday(state.value.reviews))
  }

  function selectForMode(mode: PracticeModePreset, options: StartSessionOptions = {}): Question[] {
    if (options.questionIds?.length) {
      const byId = new Map((questions.value ?? []).map(q => [q.id, q]))
      return options.questionIds.map(id => byId.get(id)).filter(Boolean) as Question[]
    }

    return selectSessionQuestions(
      poolForMode(mode, options.subcategories),
      state.value.reviews,
      state.value.settings.sessionSize,
      { includeExtra: options.includeExtra, newLimit: remainingNewToday() }
    )
  }

  function startSession(mode: PracticeModePreset, options: StartSessionOptions = {}) {
    const selected = selectForMode(mode, options)
    sessionSummary.value = null

    activeSession.value = {
      questionIds: selected.map(q => q.id),
      currentIndex: 0,
      startedAt: Date.now(),
      mode,
      ratings: []
    }

    return selected.length
  }

  const sessionQuestions = computed(() => {
    if (!activeSession.value) return [] as Question[]
    return activeSession.value.questionIds
      .map(id => questions.value?.find(q => q.id === id))
      .filter(Boolean) as Question[]
  })

  const currentQuestion = computed(() => {
    if (!activeSession.value) return null
    const id = activeSession.value.questionIds[activeSession.value.currentIndex]
    return questions.value?.find(q => q.id === id) ?? null
  })

  const isSessionComplete = computed(() => {
    if (!activeSession.value) return false
    return activeSession.value.currentIndex >= activeSession.value.questionIds.length
  })

  /** `answered` drives the progress bar so it starts at 0%, not at 1/N. */
  const sessionProgress = computed(() => {
    if (!activeSession.value || activeSession.value.questionIds.length === 0) {
      return { current: 0, total: 0, answered: 0 }
    }
    const total = activeSession.value.questionIds.length
    return {
      current: Math.min(activeSession.value.currentIndex + 1, total),
      total,
      answered: activeSession.value.ratings.length
    }
  })

  function rateCurrentQuestion(rating: Rating) {
    if (!activeSession.value || !currentQuestion.value) return

    const review = ensureReview(currentQuestion.value.id)
    state.value.reviews[currentQuestion.value.id] = applyRating(review, rating)
    activeSession.value.ratings.push(rating)
    activeSession.value.currentIndex += 1
  }

  /**
   * Ends the session. Partial sessions still count toward the streak —
   * the ratings were already saved, so the work should be credited.
   */
  function completeSession(): SessionSummary | null {
    const session = activeSession.value
    if (!session) return null

    const ratings = [...session.ratings]
    activeSession.value = null
    if (ratings.length === 0) return null

    const durationMinutes = Math.max(1, Math.round((Date.now() - session.startedAt) / 60000))
    const summary: SessionSummary = {
      questionsCount: ratings.length,
      averageConfidence: averageConfidence(ratings),
      durationMinutes,
      results: ratings.map((rating, index) => ({ questionId: session.questionIds[index]!, rating })),
      dueTomorrow: countDueOn(questions.value ?? [], state.value.reviews, addDays(todayISO(), 1)),
      partial: ratings.length < session.questionIds.length
    }

    recordSession({
      date: todayISO(),
      questionsCount: summary.questionsCount,
      averageConfidence: summary.averageConfidence,
      durationMinutes: summary.durationMinutes
    })

    sessionSummary.value = summary
    return summary
  }

  function clearSession() {
    activeSession.value = null
  }

  /** Size of the session that "Start" would create right now. */
  function sessionCountForMode(mode: PracticeModePreset, subcategories?: Subcategory[]) {
    return selectForMode(mode, { subcategories }).length
  }

  /** Real number of reviews due today (not capped by session size). */
  function dueCountForMode(mode: PracticeModePreset) {
    return countDue(poolForMode(mode), state.value.reviews)
  }

  function availableCountForMode(mode: PracticeModePreset) {
    return poolForMode(mode).length
  }

  return {
    activeSession,
    sessionSummary,
    sessionQuestions,
    currentQuestion,
    isSessionComplete,
    sessionProgress,
    startSession,
    rateCurrentQuestion,
    completeSession,
    clearSession,
    sessionCountForMode,
    dueCountForMode,
    availableCountForMode,
    remainingNewToday
  }
}
