<script setup lang="ts">
import type { Rating } from '~/types'
import { DIFFICULTY_COLORS, formatDifficulty, formatSubcategory, SUBCATEGORY_ICONS } from '~/utils/categories'
import { previewIntervals } from '~/utils/srs'

definePageMeta({
  layout: 'focus'
})

useSiteSeo({
  title: 'Practice Session',
  description: 'Active interview practice session.',
  noindex: true
})

const router = useRouter()
const { state } = useReviewState()
const { pending } = useQuestions()
const {
  activeSession,
  currentQuestion,
  isSessionComplete,
  sessionProgress,
  startSession,
  rateCurrentQuestion,
  completeSession,
  clearSession
} = usePracticeSession()

const showHint = ref(false)
const showAnswer = ref(false)
const confirmExit = ref(false)

onMounted(() => {
  if (!activeSession.value) {
    const count = startSession(state.value.settings.defaultPracticeMode)
    if (count === 0) router.replace('/practice')
  }
})

watch(currentQuestion, () => {
  showHint.value = false
  showAnswer.value = false
})

const intervals = computed(() =>
  currentQuestion.value ? previewIntervals(state.value.reviews[currentQuestion.value.id]) : undefined
)

const progressPercent = computed(() =>
  sessionProgress.value.total === 0
    ? 0
    : Math.round((sessionProgress.value.answered / sessionProgress.value.total) * 100)
)

function revealAnswer() {
  showAnswer.value = true
}

function revealHint() {
  if (currentQuestion.value?.hint) showHint.value = true
}

function finish() {
  const summary = completeSession()
  router.push(summary ? '/practice/complete' : '/')
}

function handleRate(rating: Rating) {
  if (!showAnswer.value || confirmExit.value) return
  rateCurrentQuestion(rating)
  if (isSessionComplete.value) finish()
}

/** Leaving with answers given asks first — and still credits the work done. */
function requestExit() {
  if (sessionProgress.value.answered === 0) {
    clearSession()
    router.push('/')
    return
  }
  confirmExit.value = true
}

defineShortcuts({
  ' ': () => {
    if (!showAnswer.value) revealAnswer()
  },
  'h': revealHint,
  'escape': () => {
    if (confirmExit.value) confirmExit.value = false
    else requestExit()
  },
  '1': () => handleRate('again'),
  '2': () => handleRate('hard'),
  '3': () => handleRate('good'),
  '4': () => handleRate('easy')
})
</script>

<template>
  <div
    v-if="pending"
    class="flex flex-1 items-center justify-center"
  >
    <UIcon
      name="i-lucide-loader-circle"
      class="size-8 animate-spin text-muted"
    />
  </div>

  <div
    v-else-if="!currentQuestion"
    class="flex flex-1 flex-col items-center justify-center gap-4 rounded-2xl border border-dashed border-default p-10 text-center"
  >
    <UIcon
      name="i-lucide-notebook-pen"
      class="size-8 text-muted"
    />
    <p class="text-muted">
      No questions available for this session.
    </p>
    <UButton to="/practice">
      Choose a mode
    </UButton>
  </div>

  <div
    v-else
    class="flex flex-1 flex-col gap-6"
  >
    <div class="space-y-3">
      <div class="flex items-center justify-between text-sm text-muted">
        <span>Question {{ sessionProgress.current }} / {{ sessionProgress.total }}</span>
        <UButton
          color="neutral"
          variant="ghost"
          size="sm"
          icon="i-lucide-x"
          @click="requestExit"
        >
          Exit
          <UKbd class="ml-1 hidden sm:inline-flex">
            Esc
          </UKbd>
        </UButton>
      </div>
      <UProgress
        :model-value="progressPercent"
        size="xs"
      />
    </div>

    <UAlert
      v-if="confirmExit"
      color="neutral"
      variant="subtle"
      icon="i-lucide-door-open"
      title="End this session?"
      :description="`Your ${sessionProgress.answered} answered ${sessionProgress.answered === 1 ? 'question counts' : 'questions count'} toward today's streak.`"
      :actions="[
        { label: 'End session', color: 'neutral', variant: 'solid', onClick: finish },
        { label: 'Keep going', color: 'neutral', variant: 'ghost', onClick: () => { confirmExit = false } }
      ]"
    />

    <div class="space-y-3 rounded-2xl border border-default/80 bg-elevated/35 p-5 sm:p-6">
      <div class="flex flex-wrap items-center gap-2">
        <UBadge
          color="neutral"
          variant="subtle"
          :icon="SUBCATEGORY_ICONS[currentQuestion.subcategory]"
        >
          {{ formatSubcategory(currentQuestion.subcategory) }}
        </UBadge>
        <UBadge
          :color="DIFFICULTY_COLORS[currentQuestion.difficulty]"
          variant="subtle"
        >
          {{ formatDifficulty(currentQuestion.difficulty) }}
        </UBadge>
      </div>

      <h1 class="text-2xl font-semibold leading-snug text-highlighted">
        {{ currentQuestion.title }}
      </h1>
    </div>

    <div class="flex flex-col gap-4">
      <div class="flex flex-wrap gap-2">
        <UButton
          v-if="!showAnswer"
          size="lg"
          icon="i-lucide-eye"
          @click="revealAnswer"
        >
          Reveal Answer
          <UKbd class="ml-2 hidden sm:inline-flex">
            Space
          </UKbd>
        </UButton>
        <UButton
          v-if="currentQuestion.hint && !showHint"
          color="neutral"
          variant="soft"
          size="lg"
          icon="i-lucide-lightbulb"
          @click="revealHint"
        >
          Hint
          <UKbd class="ml-2 hidden sm:inline-flex">
            H
          </UKbd>
        </UButton>
      </div>

      <UAlert
        v-if="showHint && currentQuestion.hint"
        color="warning"
        variant="subtle"
        icon="i-lucide-lightbulb"
        :description="currentQuestion.hint"
      />

      <UCard
        v-if="showAnswer"
        class="prose dark:prose-invert max-w-none"
      >
        <MarkdownContent
          v-if="currentQuestion.answer"
          :content="currentQuestion.answer"
        />
        <p
          v-else
          class="text-muted"
        >
          No answer content yet.
        </p>
      </UCard>
    </div>

    <!-- Pinned so you never have to scroll past a long answer to rate it. -->
    <div
      v-if="showAnswer"
      class="sticky bottom-0 -mx-4 mt-auto border-t border-default/80 bg-default/90 px-4 py-3 backdrop-blur sm:-mx-6 sm:px-6"
    >
      <p class="mb-2 text-sm text-muted">
        How well did you know this?
      </p>
      <RatingButtons
        :intervals="intervals"
        :disabled="confirmExit"
        @rate="handleRate"
      />
    </div>
  </div>
</template>
