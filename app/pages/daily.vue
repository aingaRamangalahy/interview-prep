<script setup lang="ts">
useSiteSeo({
  title: 'Daily JavaScript Question',
  description: 'One "what does this log?" JavaScript question a day — the same for everyone. Solve it in a minute and compare with other developers.',
  path: '/daily',
  og: {
    title: 'Can you predict the output?',
    description: 'One JavaScript question a day. Same for everyone. One minute.',
    eyebrow: 'Daily question'
  }
})

const {
  info,
  pending,
  error,
  question,
  result,
  dailyStreak,
  percentCorrect,
  submit,
  shareText
} = useDailyQuestion()
const toast = useToast()

const selected = ref<number | null>(null)
const startedAt = ref(0)
const outputRef = ref<{ choose: (index: number) => void } | null>(null)

onMounted(() => {
  startedAt.value = Date.now()
})

watch(result, (value) => {
  if (value) selected.value = value.choice
}, { immediate: true })

function onAnswered() {
  if (selected.value === null) return
  const seconds = Math.max(1, Math.round((Date.now() - startedAt.value) / 1000))
  submit(selected.value, seconds)
}

/** "Output: calling a method…" → "Calling a method…" */
const topic = computed(() => {
  const text = question.value?.title.replace(/^Output:\s*/, '') ?? ''
  return text ? text.charAt(0).toUpperCase() + text.slice(1) : ''
})

const totalAnswers = computed(() => (info.value?.counts ?? []).reduce((sum, n) => sum + n, 0))

function percentFor(index: number) {
  if (!totalAnswers.value) return 0
  return Math.round(((info.value?.counts[index] ?? 0) / totalAnswers.value) * 100)
}

async function share() {
  const text = shareText(window.location.origin)
  if (!text) return
  try {
    if (navigator.share) {
      await navigator.share({ text })
      return
    }
  } catch {
    // Cancelled or unsupported — fall back to copying.
  }
  await navigator.clipboard.writeText(text)
  toast.add({ title: 'Result copied — paste it anywhere', color: 'success', icon: 'i-lucide-clipboard-check' })
}

defineShortcuts({
  1: () => outputRef.value?.choose(0),
  2: () => outputRef.value?.choose(1),
  3: () => outputRef.value?.choose(2),
  4: () => outputRef.value?.choose(3)
})
</script>

<template>
  <div class="mx-auto max-w-2xl space-y-6">
    <div class="space-y-1">
      <p class="font-mono text-xs uppercase tracking-wider text-muted">
        Daily question{{ info ? ` #${info.number}` : '' }}
      </p>
      <h1 class="text-3xl font-semibold tracking-tight text-highlighted">
        What does this log?
      </h1>
      <p class="text-sm text-muted">
        <template v-if="topic">
          {{ topic }} ·
        </template>
        Same question for everyone today. No hints — trust your instinct.
      </p>
    </div>

    <!-- The question depends on the visitor's local date, so it renders in the browser only. -->
    <ClientOnly>
      <template #fallback>
        <div class="flex justify-center py-16">
          <UIcon
            name="i-lucide-loader-circle"
            class="size-8 animate-spin text-muted"
          />
        </div>
      </template>

      <div
        v-if="pending"
        class="flex justify-center py-16"
      >
        <UIcon
          name="i-lucide-loader-circle"
          class="size-8 animate-spin text-muted"
        />
      </div>

      <UAlert
        v-else-if="error || !question"
        color="error"
        variant="subtle"
        title="Couldn't load today's question"
        description="Check your connection and refresh."
      />

      <template v-else>
        <OutputQuestion
          ref="outputRef"
          v-model="selected"
          :question="question"
          @answered="onAnswered"
        />

        <div
          v-if="result"
          class="space-y-5 rounded-2xl border border-default/80 bg-elevated/35 p-5"
        >
          <div class="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p class="text-lg font-semibold text-highlighted">
                {{ result.correct ? 'Solved' : 'Missed it' }} in {{ result.seconds }}s
              </p>
              <p class="text-sm text-muted">
                <template v-if="percentCorrect !== null">
                  {{ percentCorrect }}% of {{ totalAnswers }} developers got it right.
                </template>
                <template v-if="dailyStreak > 1">
                  🔥 {{ dailyStreak }}-day daily streak.
                </template>
              </p>
            </div>
            <UButton
              icon="i-lucide-share-2"
              @click="share"
            >
              Share result
            </UButton>
          </div>

          <ul
            v-if="totalAnswers"
            class="space-y-2"
          >
            <li
              v-for="(choice, index) in question.choices"
              :key="choice"
              class="space-y-1"
            >
              <div class="flex justify-between font-mono text-xs">
                <span :class="index === question.correctChoice ? 'text-success' : 'text-muted'">{{ choice }}</span>
                <span class="text-muted">{{ percentFor(index) }}%</span>
              </div>
              <UProgress
                :model-value="percentFor(index)"
                size="xs"
                :color="index === question.correctChoice ? 'success' : 'neutral'"
              />
            </li>
          </ul>

          <div class="flex flex-wrap items-center gap-2 border-t border-default/70 pt-4">
            <p class="flex-1 text-sm text-muted">
              Come back tomorrow for #{{ (info?.number ?? 0) + 1 }}. Meanwhile, today's 5-minute session keeps the rest sharp.
            </p>
            <UButton
              to="/"
              color="neutral"
              variant="soft"
              trailing-icon="i-lucide-arrow-right"
            >
              Today's session
            </UButton>
          </div>
        </div>
      </template>
    </ClientOnly>
  </div>
</template>
