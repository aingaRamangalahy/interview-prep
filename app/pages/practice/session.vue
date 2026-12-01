<script setup lang="ts">
import type { Rating } from '~/types'
import { inlineCode, keyPointsFor, matchKeyPoints, suggestRating } from '~/utils/answer-check'
import { STORY_THEMES, themesForQuestion } from '~/utils/stories'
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
const showFullAnswer = ref(true)
const confirmExit = ref(false)
const draft = ref('')
const recordedSeconds = ref(0)
const checked = ref<boolean[]>([])
const detected = ref<boolean[]>([])
const selectedChoice = ref<number | null>(null)
const outputRef = ref<{ choose: (index: number) => void } | null>(null)

onMounted(() => {
  if (!activeSession.value) {
    const count = startSession(state.value.settings.defaultPracticeMode)
    if (count === 0) router.replace('/practice')
  }
})

function resetQuestionState() {
  showHint.value = false
  showAnswer.value = false
  showFullAnswer.value = true
  draft.value = ''
  recordedSeconds.value = 0
  checked.value = []
  detected.value = []
  selectedChoice.value = null
}

watch(currentQuestion, resetQuestionState)

/** Behavioral questions: point to the user's own STAR stories. */
const storyThemes = computed(() => (currentQuestion.value ? themesForQuestion(currentQuestion.value) : []))
const matchingStories = computed(() =>
  (state.value.stories ?? []).filter(story => story.themes.some(theme => storyThemes.value.includes(theme)))
)
const storyThemeLabel = computed(() => STORY_THEMES.find(t => t.value === storyThemes.value[0])?.label ?? '')

const isOutput = computed(() => currentQuestion.value?.kind === 'output')
const answerFirst = computed(() => state.value.settings.answerFirst && !isOutput.value)
const keyPoints = computed(() => (currentQuestion.value ? keyPointsFor(currentQuestion.value) : []))
const titleHtml = computed(() => inlineCode(currentQuestion.value?.title ?? ''))

const intervals = computed(() =>
  currentQuestion.value ? previewIntervals(state.value.reviews[currentQuestion.value.id]) : undefined
)

const suggested = computed<Rating | null>(() => {
  if (!showAnswer.value || isOutput.value) return null
  return suggestRating(checked.value.filter(Boolean).length, keyPoints.value.length)
})

/** Output questions are graded automatically: right = Good, wrong = Again. */
const outputRating = computed<Rating | null>(() => {
  if (!isOutput.value || selectedChoice.value === null) return null
  return selectedChoice.value === currentQuestion.value?.correctChoice ? 'good' : 'again'
})

const progressPercent = computed(() =>
  sessionProgress.value.total === 0
    ? 0
    : Math.round((sessionProgress.value.answered / sessionProgress.value.total) * 100)
)

function revealAnswer() {
  if (showAnswer.value || isOutput.value) return
  const matches = matchKeyPoints(draft.value, keyPoints.value)
  detected.value = matches
  checked.value = [...matches]
  // With a checklist to work through, keep the long answer folded at first.
  showFullAnswer.value = keyPoints.value.length === 0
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
  if (confirmExit.value) return
  if (isOutput.value ? selectedChoice.value === null : !showAnswer.value) return
  rateCurrentQuestion(rating)
  if (isSessionComplete.value) finish()
}

function continueOutput() {
  if (outputRating.value) handleRate(outputRating.value)
}

/** Number keys pick an option on output questions, and rate on open ones. */
function handleNumber(index: number, rating: Rating) {
  if (isOutput.value) {
    if (selectedChoice.value === null) outputRef.value?.choose(index)
    return
  }
  handleRate(rating)
}

/** Leaving with answers given asks first — and still credits the work done. */
function leaveNow() {
  confirmExit.value = false
  clearSession()
  router.push('/')
}

function requestExit() {
  // Nothing answered, or the current question is gone: there is nothing to confirm.
  if (sessionProgress.value.answered === 0 || !currentQuestion.value) {
    leaveNow()
    return
  }
  confirmExit.value = true
}

defineShortcuts({
  ' ': () => {
    if (isOutput.value) continueOutput()
    else revealAnswer()
  },
  'enter': () => {
    if (isOutput.value) continueOutput()
  },
  'meta_enter': {
    usingInput: true,
    handler: () => revealAnswer()
  },
  'h': revealHint,
  'escape': {
    usingInput: true,
    handler: () => {
      if (confirmExit.value) confirmExit.value = false
      else requestExit()
    }
  },
  '1': () => handleNumber(0, 'again'),
  '2': () => handleNumber(1, 'hard'),
  '3': () => handleNumber(2, 'good'),
  '4': () => handleNumber(3, 'easy')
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
    <div class="flex flex-wrap justify-center gap-2">
      <UButton
        color="neutral"
        variant="soft"
        icon="i-lucide-x"
        @click="leaveNow"
      >
        Leave session
      </UButton>
      <UButton
        to="/practice"
        @click="clearSession"
      >
        Choose a mode
      </UButton>
    </div>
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
        <UBadge
          v-if="isOutput"
          color="primary"
          variant="subtle"
          icon="i-lucide-terminal"
        >
          Predict the output
        </UBadge>
      </div>

      <!-- eslint-disable vue/no-v-html -- titleHtml is escaped by inlineCode() -->
      <h1
        class="text-2xl font-semibold leading-snug text-highlighted"
        v-html="titleHtml"
      />
      <!-- eslint-enable vue/no-v-html -->
    </div>

    <!-- Output questions: pick an option, graded instantly -->
    <OutputQuestion
      v-if="isOutput"
      ref="outputRef"
      v-model="selectedChoice"
      :question="currentQuestion"
    />

    <!-- Open questions: answer first, then check against the key points -->
    <div
      v-else
      class="flex flex-col gap-4"
    >
      <AnswerDraft
        v-if="answerFirst && !showAnswer"
        v-model="draft"
        @recorded="recordedSeconds = $event"
      />

      <div
        v-if="storyThemes.length && !showAnswer"
        class="flex flex-wrap items-center gap-2 text-sm text-muted"
      >
        <UIcon
          name="i-lucide-book-open-text"
          class="size-4"
        />
        <template v-if="matchingStories.length">
          Your stories for this:
          <UBadge
            v-for="story in matchingStories"
            :key="story.id"
            color="primary"
            variant="subtle"
          >
            {{ story.title }}
          </UBadge>
        </template>
        <template v-else>
          No {{ storyThemeLabel.toLowerCase() }} story yet —
          <NuxtLink
            :to="`/stories?theme=${storyThemes[0]}`"
            class="font-medium text-highlighted underline-offset-4 hover:underline"
          >write one in the story bank</NuxtLink>
        </template>
      </div>

      <div
        v-if="!showAnswer"
        class="flex flex-wrap items-center gap-2"
      >
        <UButton
          size="lg"
          icon="i-lucide-eye"
          @click="revealAnswer"
        >
          {{ answerFirst ? 'Check my answer' : 'Reveal answer' }}
          <UKbd class="ml-2 hidden sm:inline-flex">
            {{ answerFirst ? '⌘ Enter' : 'Space' }}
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

      <template v-if="showAnswer">
        <div
          v-if="draft.trim()"
          class="rounded-2xl border border-default/70 p-4 text-sm"
        >
          <p class="mb-1 text-xs font-medium uppercase tracking-wide text-dimmed">
            You wrote
          </p>
          <p class="whitespace-pre-wrap text-muted">
            {{ draft }}
          </p>
        </div>

        <KeyPointsChecklist
          v-if="keyPoints.length"
          v-model="checked"
          :points="keyPoints"
          :detected="detected"
        />

        <FollowUpCard
          v-for="(followUp, index) in currentQuestion.followUps ?? []"
          :key="followUp.question"
          :follow-up="followUp"
          :index="(currentQuestion.followUps?.length ?? 0) > 1 ? index + 1 : undefined"
        />

        <div>
          <UButton
            v-if="keyPoints.length"
            color="neutral"
            variant="ghost"
            :trailing-icon="showFullAnswer ? 'i-lucide-chevron-up' : 'i-lucide-chevron-down'"
            @click="showFullAnswer = !showFullAnswer"
          >
            {{ showFullAnswer ? 'Hide full answer' : 'Read the full answer' }}
          </UButton>
          <UCard
            v-if="showFullAnswer"
            class="prose dark:prose-invert mt-2 max-w-none"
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
      </template>
    </div>

    <!-- Pinned so you never have to scroll past a long answer to rate it. -->
    <div
      v-if="showAnswer || outputRating"
      class="sticky bottom-0 -mx-4 mt-auto border-t border-default/80 bg-default/90 px-4 py-3 backdrop-blur sm:-mx-6 sm:px-6"
    >
      <div
        v-if="outputRating"
        class="flex items-center justify-between gap-3"
      >
        <p class="text-sm text-muted">
          {{ outputRating === 'good' ? 'Nice — this comes back in a few days.' : 'It will come back tomorrow.' }}
        </p>
        <UButton
          size="lg"
          trailing-icon="i-lucide-arrow-right"
          @click="continueOutput"
        >
          Continue
          <UKbd class="ml-1 hidden sm:inline-flex">
            Enter
          </UKbd>
        </UButton>
      </div>
      <template v-else>
        <p class="mb-2 text-sm text-muted">
          <template v-if="suggested">
            Suggested from your checklist: <span class="font-medium text-highlighted">{{ suggested }}</span> — your call.
          </template>
          <template v-else>
            How well did you know this?
          </template>
        </p>
        <RatingButtons
          :intervals="intervals"
          :suggested="suggested"
          :disabled="confirmExit"
          @rate="handleRate"
        />
      </template>
    </div>
  </div>
</template>
