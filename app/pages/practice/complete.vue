<script setup lang="ts">
import { formatSubcategory, SUBCATEGORY_ICONS } from '~/utils/categories'
import { pluralize, RATING_LABELS } from '~/utils/srs'

definePageMeta({
  layout: 'focus'
})

useSiteSeo({
  title: 'Session Complete',
  description: 'Practice session summary.',
  noindex: true
})

const { state } = useReviewState()
const { getQuestionById } = useQuestions()
const { sessionSummary, startSession } = usePracticeSession()
const { isVisitor, signIn } = useAuth()

onMounted(() => {
  if (!sessionSummary.value) navigateTo('/')
})

const results = computed(() =>
  (sessionSummary.value?.results ?? []).map(result => ({
    ...result,
    question: getQuestionById(result.questionId)
  }))
)

const missedIds = computed(() =>
  results.value.filter(r => r.rating === 'again' || r.rating === 'hard').map(r => r.questionId)
)

const headline = computed(() => {
  const confidence = sessionSummary.value?.averageConfidence ?? 0
  if (sessionSummary.value?.partial) return 'Session saved'
  if (confidence >= 85) return 'Sharp session'
  if (confidence >= 60) return 'Solid session'
  return 'Good work — the hard ones will stick'
})

function reviewMissed() {
  if (startSession(state.value.settings.defaultPracticeMode, { questionIds: missedIds.value })) {
    navigateTo('/practice/session')
  }
}

function practiceMore() {
  if (startSession(state.value.settings.defaultPracticeMode, { includeExtra: true })) {
    navigateTo('/practice/session')
  }
}

defineShortcuts({
  enter: () => navigateTo('/')
})
</script>

<template>
  <div
    v-if="sessionSummary"
    class="mx-auto flex w-full max-w-xl flex-1 flex-col justify-center gap-8 py-8"
  >
    <div class="space-y-2 text-center">
      <p class="text-5xl">
        {{ sessionSummary.partial ? '✅' : '🎉' }}
      </p>
      <h1 class="text-2xl font-semibold text-highlighted">
        {{ headline }}
      </h1>
      <p class="text-sm text-muted">
        {{ pluralize(sessionSummary.questionsCount, 'question') }} · {{ sessionSummary.averageConfidence }}% confidence · {{ sessionSummary.durationMinutes }} min
      </p>
    </div>

    <div class="grid grid-cols-2 gap-3">
      <div class="rounded-2xl border border-default/80 bg-elevated/35 p-4">
        <p class="text-sm text-muted">
          Streak
        </p>
        <p class="mt-1 text-2xl font-semibold text-highlighted">
          🔥 {{ pluralize(state.currentStreak, 'day') }}
        </p>
      </div>
      <div class="rounded-2xl border border-default/80 bg-elevated/35 p-4">
        <p class="text-sm text-muted">
          Tomorrow
        </p>
        <p class="mt-1 text-2xl font-semibold text-highlighted">
          {{ sessionSummary.dueTomorrow ? pluralize(sessionSummary.dueTomorrow, 'review') : 'New questions' }}
        </p>
      </div>
    </div>

    <UAlert
      v-if="isVisitor"
      color="primary"
      variant="subtle"
      icon="i-simple-icons-github"
      title="Keep your streak on every device"
      description="Your progress is saved in this browser only. Sign in to keep it."
      :actions="[{ label: 'Sign in with GitHub', color: 'primary', variant: 'solid', onClick: signIn }]"
    />

    <div class="space-y-2">
      <p class="text-xs font-medium uppercase tracking-wide text-dimmed">
        This session
      </p>
      <ul class="divide-y divide-default/70 overflow-hidden rounded-2xl border border-default/80">
        <li
          v-for="result in results"
          :key="result.questionId"
        >
          <NuxtLink
            :to="result.question?.path ?? '/questions'"
            class="flex items-center gap-3 px-4 py-3 text-sm transition-colors hover:bg-elevated/60"
          >
            <UIcon
              v-if="result.question"
              :name="SUBCATEGORY_ICONS[result.question.subcategory]"
              :title="formatSubcategory(result.question.subcategory)"
              class="size-4 shrink-0 text-muted"
            />
            <span class="min-w-0 flex-1 truncate text-highlighted">
              {{ result.question?.title ?? result.questionId }}
            </span>
            <UBadge
              :color="RATING_LABELS[result.rating].color"
              variant="subtle"
              size="sm"
            >
              {{ RATING_LABELS[result.rating].label }}
            </UBadge>
          </NuxtLink>
        </li>
      </ul>
    </div>

    <div class="flex flex-wrap justify-center gap-3">
      <UButton
        to="/"
        size="lg"
        icon="i-lucide-check"
      >
        Done for today
        <UKbd class="ml-1 hidden sm:inline-flex">
          Enter
        </UKbd>
      </UButton>
      <UButton
        v-if="missedIds.length"
        color="neutral"
        variant="soft"
        size="lg"
        icon="i-lucide-rotate-ccw"
        @click="reviewMissed"
      >
        {{ missedIds.length === 1 ? 'Retry the one I struggled with' : `Retry the ${missedIds.length} I struggled with` }}
      </UButton>
      <UButton
        v-else
        color="neutral"
        variant="soft"
        size="lg"
        icon="i-lucide-plus"
        @click="practiceMore"
      >
        Practice more
      </UButton>
    </div>
  </div>
</template>
