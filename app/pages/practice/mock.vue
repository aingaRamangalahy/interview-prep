<script setup lang="ts">
import type { Question, Rating, Subcategory } from '~/types'
import { keyPointsFor, matchKeyPoints, suggestRating } from '~/utils/answer-check'
import { ALL_SUBCATEGORIES, formatSubcategory, SUBCATEGORY_ICONS } from '~/utils/categories'
import { applyRating, averageConfidence, todayISO } from '~/utils/srs'

definePageMeta({
  layout: 'focus'
})

useSiteSeo({
  title: 'Mock Interview',
  description: 'Timed mock interview: no hints, a clock on every question, follow-ups, then a review against the key points.',
  noindex: true
})

interface MockItem {
  question: Question
  answer: string
  choice: number | null
  followUpAnswer: string
  keyPoints: string[]
  checked: boolean[]
  detected: boolean[]
  rating: Rating | null
}

const { state, hydrated, ensureReview, recordSession } = useReviewState()
const { questions } = useQuestions()

const phase = ref<'setup' | 'running' | 'review' | 'saved'>('setup')
const topics = ref<Subcategory[]>([...state.value.settings.targetSubcategories])
const count = ref(5)
const secondsPerQuestion = ref(120)
const FOLLOW_UP_SECONDS = 60

const items = ref<MockItem[]>([])
const index = ref(0)
const stage = ref<'main' | 'followup'>('main')
const remaining = ref(0)
const startedAt = ref(0)
let timer: ReturnType<typeof setInterval> | null = null

// Pre-fill with the interview's topics once saved progress has loaded.
watch(hydrated, (ready) => {
  if (ready && phase.value === 'setup' && topics.value.length === 0) {
    topics.value = [...state.value.settings.targetSubcategories]
  }
}, { immediate: true })

const pool = computed(() => {
  const muted = new Set(state.value.mutedQuestionIds)
  return (questions.value ?? []).filter(q =>
    q.status !== 'archived'
    && !muted.has(q.id)
    && (topics.value.length === 0 || topics.value.includes(q.subcategory))
  )
})

const current = computed(() => items.value[index.value])
const currentFollowUp = computed(() => current.value?.question.followUps?.[0])
const limit = computed(() => (stage.value === 'main' ? secondsPerQuestion.value : FOLLOW_UP_SECONDS))
const timePercent = computed(() => Math.round((remaining.value / limit.value) * 100))

function formatClock(total: number) {
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`
}

function shuffle<T>(list: T[]): T[] {
  const copy = [...list]
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j]!, copy[i]!]
  }
  return copy
}

function startClock() {
  remaining.value = limit.value
  if (timer) clearInterval(timer)
  timer = setInterval(() => {
    remaining.value -= 1
    if (remaining.value <= 0) next()
  }, 1000)
}

function stopClock() {
  if (timer) clearInterval(timer)
  timer = null
}

function start() {
  items.value = shuffle(pool.value).slice(0, count.value).map(question => ({
    question,
    answer: '',
    choice: null,
    followUpAnswer: '',
    keyPoints: question.kind === 'output' ? [] : keyPointsFor(question),
    checked: [],
    detected: [],
    rating: null
  }))
  if (!items.value.length) return
  index.value = 0
  stage.value = 'main'
  startedAt.value = Date.now()
  phase.value = 'running'
  startClock()
}

/** Advance: main answer → follow-up (if any) → next question → review. */
function next() {
  const item = current.value
  if (!item) return

  if (stage.value === 'main' && item.question.kind !== 'output' && currentFollowUp.value) {
    stage.value = 'followup'
    startClock()
    return
  }

  if (index.value < items.value.length - 1) {
    index.value += 1
    stage.value = 'main'
    startClock()
    return
  }

  stopClock()
  prepareReview()
}

function prepareReview() {
  for (const item of items.value) {
    if (item.question.kind === 'output') {
      item.rating = item.choice === item.question.correctChoice ? 'good' : 'again'
      continue
    }
    item.detected = matchKeyPoints(`${item.answer}\n${item.followUpAnswer}`, item.keyPoints)
    item.checked = [...item.detected]
  }
  phase.value = 'review'
}

function suggestedFor(item: MockItem) {
  return suggestRating(item.checked.filter(Boolean).length, item.keyPoints.length)
}

const coverage = computed(() => {
  const open = items.value.filter(item => item.keyPoints.length)
  const total = open.reduce((sum, item) => sum + item.keyPoints.length, 0)
  const covered = open.reduce((sum, item) => sum + item.checked.filter(Boolean).length, 0)
  return total ? Math.round((covered / total) * 100) : null
})

const outputScore = computed(() => {
  const output = items.value.filter(item => item.question.kind === 'output')
  if (!output.length) return null
  return `${output.filter(item => item.choice === item.question.correctChoice).length}/${output.length}`
})

const allRated = computed(() => items.value.every(item => item.rating))

function save() {
  const today = todayISO()
  for (const item of items.value) {
    if (!item.rating) continue
    const review = ensureReview(item.question.id)
    state.value.reviews[item.question.id] = applyRating(review, item.rating, today)
  }
  const ratings = items.value.map(item => item.rating!).filter(Boolean)
  recordSession({
    date: today,
    questionsCount: ratings.length,
    averageConfidence: averageConfidence(ratings),
    durationMinutes: Math.max(1, Math.round((Date.now() - startedAt.value) / 60000))
  })
  phase.value = 'saved'
}

function quit() {
  stopClock()
  navigateTo('/practice')
}

onBeforeUnmount(stopClock)

defineShortcuts({
  meta_enter: {
    usingInput: true,
    handler: () => {
      if (phase.value === 'running') next()
    }
  },
  escape: {
    usingInput: true,
    handler: quit
  }
})
</script>

<template>
  <div class="flex flex-1 flex-col gap-6">
    <div class="flex items-center justify-between text-sm text-muted">
      <span class="inline-flex items-center gap-2">
        <UIcon
          name="i-lucide-timer"
          class="size-4"
        />
        Mock interview
        <template v-if="phase === 'running'">
          · {{ index + 1 }} / {{ items.length }}
        </template>
      </span>
      <UButton
        color="neutral"
        variant="ghost"
        size="sm"
        icon="i-lucide-x"
        @click="quit"
      >
        Exit
        <UKbd class="ml-1 hidden sm:inline-flex">
          Esc
        </UKbd>
      </UButton>
    </div>

    <!-- Setup -->
    <template v-if="phase === 'setup'">
      <div class="space-y-2">
        <h1 class="text-3xl font-semibold tracking-tight text-highlighted">
          Mock interview
        </h1>
        <p class="max-w-xl text-muted">
          A clock on every question, no hints, and the interviewer's follow-up. You only see the ideal answers at the end —
          like the real thing.
        </p>
      </div>

      <div class="space-y-5 rounded-2xl border border-default/80 bg-elevated/35 p-5">
        <UFormField
          label="Topics"
          description="Leave empty to mix everything."
        >
          <TopicChips
            v-model="topics"
            :options="ALL_SUBCATEGORIES"
          />
        </UFormField>
        <div class="grid gap-5 sm:grid-cols-2">
          <UFormField label="Questions">
            <USelect
              v-model="count"
              :items="[3, 5, 8].map(n => ({ label: `${n} questions`, value: n }))"
              class="w-full"
            />
          </UFormField>
          <UFormField label="Time per question">
            <USelect
              v-model="secondsPerQuestion"
              :items="[{ label: '1 minute', value: 60 }, { label: '2 minutes', value: 120 }, { label: '3 minutes', value: 180 }]"
              class="w-full"
            />
          </UFormField>
        </div>
      </div>

      <div class="flex items-center gap-3">
        <UButton
          size="xl"
          icon="i-lucide-play"
          :disabled="pool.length === 0"
          @click="start"
        >
          Start the interview
        </UButton>
        <span class="text-sm text-muted">{{ pool.length }} questions available</span>
      </div>
    </template>

    <!-- Running -->
    <template v-else-if="phase === 'running' && current">
      <div class="space-y-2">
        <div class="flex items-center justify-between font-mono text-sm">
          <span :class="remaining <= 15 ? 'text-error' : 'text-muted'">{{ formatClock(Math.max(0, remaining)) }}</span>
          <span class="text-dimmed">{{ stage === 'followup' ? 'Follow-up' : 'Question' }}</span>
        </div>
        <UProgress
          :model-value="timePercent"
          size="xs"
          :color="remaining <= 15 ? 'error' : 'primary'"
        />
      </div>

      <div class="space-y-3 rounded-2xl border border-default/80 bg-elevated/35 p-5 sm:p-6">
        <UBadge
          color="neutral"
          variant="subtle"
          :icon="SUBCATEGORY_ICONS[current.question.subcategory]"
        >
          {{ formatSubcategory(current.question.subcategory) }}
        </UBadge>
        <p
          v-if="stage === 'followup'"
          class="text-sm text-muted"
        >
          Follow-up on “{{ current.question.title }}”
        </p>
        <h1 class="text-2xl font-semibold leading-snug text-highlighted">
          {{ stage === 'followup' ? currentFollowUp?.question : current.question.title }}
        </h1>
      </div>

      <OutputQuestion
        v-if="current.question.kind === 'output'"
        :key="current.question.id"
        v-model="current.choice"
        :question="current.question"
        hide-explanation
      />
      <AnswerDraft
        v-else-if="stage === 'main'"
        :key="`${current.question.id}-main`"
        v-model="current.answer"
        :max-seconds="secondsPerQuestion"
      />
      <AnswerDraft
        v-else
        :key="`${current.question.id}-followup`"
        v-model="current.followUpAnswer"
        :max-seconds="FOLLOW_UP_SECONDS"
      />

      <div class="flex justify-end">
        <UButton
          size="lg"
          trailing-icon="i-lucide-arrow-right"
          @click="next"
        >
          {{ index === items.length - 1 && (stage === 'followup' || !currentFollowUp || current.question.kind === 'output') ? 'Finish' : 'Next' }}
          <UKbd class="ml-1 hidden sm:inline-flex">
            ⌘ Enter
          </UKbd>
        </UButton>
      </div>
    </template>

    <!-- Review -->
    <template v-else-if="phase === 'review'">
      <div class="space-y-1">
        <h1 class="text-3xl font-semibold tracking-tight text-highlighted">
          How did it go?
        </h1>
        <p class="text-muted">
          <template v-if="coverage !== null">
            Key points covered: <span class="font-medium text-highlighted">{{ coverage }}%</span>.
          </template>
          <template v-if="outputScore">
            Output questions: <span class="font-medium text-highlighted">{{ outputScore }}</span>.
          </template>
          Tick what you really covered, then rate each answer.
        </p>
      </div>

      <div
        v-for="(item, i) in items"
        :key="item.question.id"
        class="space-y-4 rounded-2xl border border-default/80 p-5"
      >
        <p class="text-xs font-medium uppercase tracking-wide text-dimmed">
          Question {{ i + 1 }} · {{ formatSubcategory(item.question.subcategory) }}
        </p>
        <h2 class="text-lg font-semibold text-highlighted">
          {{ item.question.title }}
        </h2>

        <OutputQuestion
          v-if="item.question.kind === 'output'"
          v-model="item.choice"
          :question="item.question"
          locked
        />

        <template v-else>
          <div class="rounded-xl bg-elevated/50 p-3 text-sm">
            <p class="mb-1 text-xs text-dimmed">
              You answered
            </p>
            <p class="whitespace-pre-wrap text-muted">
              {{ item.answer.trim() || '(nothing typed — maybe you answered out loud)' }}
            </p>
          </div>

          <KeyPointsChecklist
            v-if="item.keyPoints.length"
            v-model="item.checked"
            :points="item.keyPoints"
            :detected="item.detected"
          />

          <div
            v-if="item.question.followUps?.[0]"
            class="space-y-1 rounded-xl border border-primary/25 bg-primary/5 p-3 text-sm"
          >
            <p class="font-medium text-highlighted">
              Follow-up: {{ item.question.followUps[0].question }}
            </p>
            <p class="text-muted">
              <span class="text-dimmed">You:</span> {{ item.followUpAnswer.trim() || '—' }}
            </p>
            <p class="text-muted">
              <span class="text-dimmed">Model answer:</span> {{ item.question.followUps[0].answer }}
            </p>
          </div>

          <UCollapsible>
            <UButton
              color="neutral"
              variant="ghost"
              size="sm"
              trailing-icon="i-lucide-chevron-down"
            >
              Full answer
            </UButton>
            <template #content>
              <div class="prose dark:prose-invert mt-2 max-w-none">
                <MarkdownContent :content="item.question.answer" />
              </div>
            </template>
          </UCollapsible>

          <RatingButtons
            :suggested="item.rating ?? suggestedFor(item)"
            @rate="item.rating = $event"
          />
        </template>
      </div>

      <div class="sticky bottom-0 -mx-4 flex items-center justify-between gap-3 border-t border-default/80 bg-default/90 px-4 py-3 backdrop-blur sm:-mx-6 sm:px-6">
        <span class="text-sm text-muted">
          {{ items.filter(item => item.rating).length }} / {{ items.length }} rated
        </span>
        <UButton
          size="lg"
          icon="i-lucide-save"
          :disabled="!allRated"
          @click="save"
        >
          Save to my reviews
        </UButton>
      </div>
    </template>

    <!-- Saved -->
    <div
      v-else-if="phase === 'saved'"
      class="flex flex-1 flex-col items-center justify-center gap-4 text-center"
    >
      <p class="text-5xl">
        🎤
      </p>
      <h1 class="text-2xl font-semibold text-highlighted">
        Mock interview saved
      </h1>
      <p class="max-w-md text-muted">
        Your ratings were added to your reviews, so the questions you struggled with come back soon.
      </p>
      <div class="flex gap-3">
        <UButton
          to="/"
          icon="i-lucide-house"
        >
          Home
        </UButton>
        <UButton
          color="neutral"
          variant="soft"
          icon="i-lucide-rotate-ccw"
          @click="phase = 'setup'"
        >
          Another round
        </UButton>
      </div>
    </div>
  </div>
</template>
