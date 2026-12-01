<script setup lang="ts">
import type { Subcategory } from '~/types'
import { SUBCATEGORY_ICONS } from '~/utils/categories'
import { estimateSessionMinutes, liveStreak, pluralize, todayISO } from '~/utils/srs'

useSiteSeo({
  title: 'Daily Interview Practice',
  description: 'Start a daily interview practice session with spaced repetition. Track due questions, streaks, and weak topics.',
  path: '/',
  og: {
    title: 'Master your next JavaScript interview',
    description: 'Daily spaced-repetition practice for JavaScript, TypeScript, Vue, and behavioral interviews.',
    eyebrow: 'Daily Practice'
  }
})

const { user, isVisitor, signIn } = useAuth()
const { state, hydrated } = useReviewState()
const { pending, topicStats, masteredCount } = useStatistics()
const { dueCountForMode, sessionCountForMode, startSession } = usePracticeSession()

const greeting = useGreeting()
const tip = useTipOfTheDay()
const mode = computed(() => state.value.settings.defaultPracticeMode)

/**
 * Visitors who already practised get the real home, not the marketing page.
 * Their progress lives in localStorage, so wait until it is loaded — deciding
 * earlier would differ from the server render (hydration mismatch).
 */
const hasProgress = computed(() => Object.keys(state.value.reviews).length > 0)
const showLanding = computed(() => isVisitor.value && (!hydrated.value || !hasProgress.value))

const dueCount = computed(() => dueCountForMode(mode.value))
const sessionCount = computed(() => sessionCountForMode(mode.value))
const reviewsInSession = computed(() => Math.min(dueCount.value, sessionCount.value))
const newInSession = computed(() => sessionCount.value - reviewsInSession.value)
const estimatedMinutes = computed(() => estimateSessionMinutes(sessionCount.value))
const streak = computed(() => liveStreak(state.value.lastSessionDate, state.value.currentStreak))
const practicedToday = computed(() => state.value.lastSessionDate === todayISO())

const firstName = computed(() => {
  const name = user.value?.name || user.value?.login || ''
  return name.split(' ')[0] || ''
})

const missionTitle = computed(() => {
  if (sessionCount.value === 0) return 'You\'re all caught up.'
  if (practicedToday.value) return 'Done for today ✓'
  return `Today: ${pluralize(sessionCount.value, 'question')}`
})

const missionDetail = computed(() => {
  if (sessionCount.value === 0) {
    return 'No reviews due and today\'s new questions are done. Come back tomorrow — or keep going.'
  }
  if (practicedToday.value) {
    return `Want a bonus round? ${pluralize(sessionCount.value, 'more question')} ready · ~${estimatedMinutes.value} min`
  }
  const parts: string[] = []
  if (reviewsInSession.value) parts.push(`${pluralize(reviewsInSession.value, 'review')} you're about to forget`)
  if (newInSession.value) parts.push(`${newInSession.value} new`)
  return `${parts.join(' · ')} · ~${estimatedMinutes.value} min`
})

const focusTopics = computed(() =>
  [...topicStats.value]
    .filter(t => t.rated > 0)
    .sort((a, b) => a.confidence - b.confidence)
    .slice(0, 3)
)

const homeStats = computed(() => [
  { label: 'Reviews due today', value: dueCount.value },
  {
    label: 'Day streak',
    value: streak.value,
    hint: state.value.longestStreak > streak.value ? `best ${state.value.longestStreak}` : null
  },
  { label: 'Mastered', value: masteredCount.value }
])

function startTodaySession() {
  const count = startSession(mode.value, { includeExtra: sessionCount.value === 0 })
  navigateTo(count === 0 ? '/practice' : '/practice/session')
}

function startFocusSession(subcategory: Subcategory) {
  // One-off focus: does not overwrite the saved custom topic selection.
  const count = startSession('custom', { subcategories: [subcategory], includeExtra: true })
  navigateTo(count === 0 ? '/practice' : '/practice/session')
}

defineShortcuts({
  enter: () => startTodaySession()
})
</script>

<template>
  <div class="flex flex-col">
    <!-- ============================= VISITOR LANDING ============================= -->
    <template v-if="showLanding">
      <section class="relative -mx-4 flex min-h-[calc(100dvh-5.5rem)] flex-col justify-center overflow-hidden px-4 py-10 sm:-mx-8 sm:px-8 lg:px-12">
        <div
          class="pointer-events-none absolute inset-0 -z-20 mask-[radial-gradient(ellipse_at_top,black,transparent_72%)] bg-[linear-gradient(to_right,rgba(0,0,0,0.05)_1px,transparent_1px),linear-gradient(to_bottom,rgba(0,0,0,0.05)_1px,transparent_1px)] bg-size-[36px_36px] dark:bg-[linear-gradient(to_right,rgba(255,255,255,0.06)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.06)_1px,transparent_1px)]"
        />
        <div
          class="pointer-events-none absolute -top-40 left-1/2 -z-20 h-104 w-4xl -translate-x-1/2 rounded-full bg-[radial-gradient(closest-side,rgba(0,0,0,0.07),transparent)] blur-3xl dark:bg-[radial-gradient(closest-side,rgba(255,255,255,0.09),transparent)]"
        />

        <!-- Session preview as atmospheric background -->
        <div
          aria-hidden="true"
          class="pointer-events-none absolute inset-x-0 bottom-0 -z-10 flex justify-center px-4 select-none sm:px-8"
        >
          <div class="w-full max-w-xl translate-y-8 opacity-40 mask-[linear-gradient(to_bottom,transparent,black_18%,black_55%,transparent)] sm:translate-y-12 dark:opacity-30">
            <div class="overflow-hidden rounded-2xl border border-default/80 bg-elevated/50 text-left shadow-2xl shadow-black/10 backdrop-blur">
              <div class="flex items-center gap-1.5 border-b border-default/70 px-4 py-3">
                <span class="size-2.5 rounded-full bg-error/50" />
                <span class="size-2.5 rounded-full bg-warning/50" />
                <span class="size-2.5 rounded-full bg-success/50" />
                <span class="ml-2 truncate font-mono text-xs text-dimmed">practice/session</span>
              </div>
              <div class="space-y-4 p-5">
                <div class="flex items-center gap-2">
                  <UBadge
                    color="neutral"
                    variant="subtle"
                    size="sm"
                    icon="i-simple-icons-javascript"
                  >
                    JavaScript
                  </UBadge>
                  <UBadge
                    color="warning"
                    variant="subtle"
                    size="sm"
                  >
                    Medium
                  </UBadge>
                </div>
                <p class="font-medium text-highlighted">
                  What's the difference between <code class="font-mono text-sm">null</code> and <code class="font-mono text-sm">undefined</code>?
                </p>
                <div class="rounded-lg border border-dashed border-default/70 p-3 font-mono text-xs text-dimmed">
                  Reveal answer →
                </div>
                <div class="flex flex-wrap gap-2 font-mono text-xs">
                  <span
                    v-for="r in ['Again', 'Hard', 'Good', 'Easy']"
                    :key="r"
                    class="rounded-lg border border-default/70 px-3 py-1.5 text-muted"
                  >
                    {{ r }}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div class="relative mx-auto flex max-w-3xl flex-col items-center gap-7 text-center">
          <div class="inline-flex items-center gap-2 rounded-full border border-default/70 bg-elevated/50 px-3 py-1 font-mono text-xs uppercase tracking-wider text-muted">
            <UIcon
              name="i-lucide-sparkles"
              class="size-3.5 shrink-0"
            />
            Spaced repetition for developers
          </div>

          <h1 class="font-display text-[2.5rem] font-semibold leading-[1.05] tracking-tight text-highlighted sm:text-6xl lg:text-7xl">
            Never blank in a tech interview again.
          </h1>

          <p class="max-w-xl text-base text-muted sm:text-lg">
            Five minutes a day. Answer out loud, check yourself against the key points,
            and let spaced repetition bring back what you're about to forget.
          </p>

          <div class="flex flex-col items-center gap-3 sm:flex-row">
            <UButton
              size="xl"
              :loading="pending"
              class="h-16 rounded-2xl px-10 text-base font-medium"
              @click="startTodaySession"
            >
              Start practicing — it's free
              <UKbd class="ml-2 hidden sm:inline-flex">
                Enter
              </UKbd>
            </UButton>
            <UButton
              size="xl"
              icon="i-simple-icons-github"
              color="neutral"
              variant="soft"
              class="h-16 rounded-2xl px-8 text-base font-medium"
              @click="signIn"
            >
              Sign in with GitHub
            </UButton>
          </div>

          <div class="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-xs text-dimmed">
            <span class="inline-flex items-center gap-1">
              <UIcon
                name="i-lucide-check"
                class="size-3.5"
              />
              No signup required
            </span>
            <span class="inline-flex items-center gap-1">
              <UIcon
                name="i-lucide-check"
                class="size-3.5"
              />
              Free, forever
            </span>
          </div>

          <NuxtLink
            to="/daily"
            class="inline-flex items-center gap-1.5 text-sm font-medium text-highlighted underline-offset-4 hover:underline"
          >
            <UIcon
              name="i-lucide-terminal"
              class="size-4"
            />
            Or try today's one-minute JavaScript puzzle
            <UIcon
              name="i-lucide-arrow-right"
              class="size-4"
            />
          </NuxtLink>
        </div>
      </section>
    </template>

    <!-- ============================= SIGNED-IN HOME ============================= -->
    <template v-else>
      <section class="relative grid gap-12 py-6 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)] lg:items-center lg:gap-20 lg:min-h-[calc(100dvh-7rem)] lg:py-10">
        <!-- Soft vertical rules — Learnin atmosphere, stays within design tokens -->
        <div
          aria-hidden="true"
          class="pointer-events-none absolute inset-0 -z-10 hidden bg-[linear-gradient(to_right,transparent_0,rgba(0,0,0,0.04)_1px,transparent_1px)] bg-size-[4.5rem_100%] opacity-70 lg:block dark:bg-[linear-gradient(to_right,transparent_0,rgba(255,255,255,0.05)_1px,transparent_1px)]"
        />

        <!-- Primary: today's mission + CTA -->
        <div class="flex flex-col items-start gap-8">
          <div class="flex items-center gap-3">
            <UAvatar
              v-if="user"
              :src="user.avatarUrl"
              :alt="user.name || user.login"
              size="sm"
              class="ring-1 ring-default"
            />
            <p class="text-sm text-muted">
              {{ greeting }}<template v-if="firstName">
                , {{ firstName }}
              </template>
            </p>
          </div>

          <div class="space-y-3">
            <h1 class="font-display text-4xl font-semibold leading-[1.05] tracking-tight text-highlighted sm:text-5xl lg:text-6xl">
              {{ missionTitle }}
            </h1>
            <p class="max-w-md text-base text-muted">
              {{ missionDetail }}
            </p>
          </div>

          <div class="flex flex-wrap items-center gap-3">
            <UButton
              size="xl"
              :loading="pending"
              class="h-14 rounded-2xl px-8 text-base font-medium sm:h-16 sm:px-10"
              @click="startTodaySession"
            >
              {{ sessionCount === 0 || practicedToday ? 'Practice more' : 'Start session' }}
              <UKbd class="ml-2 hidden sm:inline-flex">
                Enter
              </UKbd>
            </UButton>
            <UButton
              to="/practice"
              size="xl"
              color="neutral"
              variant="soft"
              class="h-14 rounded-2xl px-8 text-base font-medium sm:h-16 sm:px-10"
            >
              Choose topics
            </UButton>
          </div>

          <UAlert
            v-if="isVisitor"
            class="max-w-md"
            color="neutral"
            variant="subtle"
            icon="i-simple-icons-github"
            title="Progress saved in this browser only"
            description="Sign in to keep your streak across devices."
            :actions="[{ label: 'Sign in', color: 'neutral', variant: 'solid', onClick: signIn }]"
          />

          <p
            v-else
            class="max-w-md border-l-2 border-default pl-4 text-sm text-muted"
          >
            <span class="font-medium text-highlighted">Tip.</span>
            {{ tip }}
          </p>

          <div
            v-if="focusTopics.length"
            class="w-full max-w-md space-y-2"
          >
            <p class="text-xs font-medium uppercase tracking-wide text-dimmed">
              Weakest topics — one click to drill
            </p>
            <div class="flex flex-wrap gap-2">
              <button
                v-for="topic in focusTopics"
                :key="topic.subcategory"
                type="button"
                class="inline-flex items-center gap-1.5 rounded-lg border border-default/80 bg-elevated/40 px-3 py-1.5 text-sm text-highlighted transition-colors hover:border-primary/35 hover:bg-elevated/70"
                @click="startFocusSession(topic.subcategory)"
              >
                <UIcon
                  :name="SUBCATEGORY_ICONS[topic.subcategory]"
                  class="size-3.5 shrink-0 text-muted"
                />
                {{ topic.label }}
                <span class="font-mono text-xs text-dimmed">{{ topic.confidence }}%</span>
              </button>
            </div>
          </div>
        </div>

        <!-- Secondary: daily question, interview readiness, progress -->
        <aside class="space-y-4 lg:border-l lg:border-default/70 lg:pl-8">
          <DailyTeaser />

          <ReadinessCard />

          <div class="grid grid-cols-3 gap-3">
            <div
              v-for="stat in homeStats"
              :key="stat.label"
            >
              <p class="font-mono text-3xl font-semibold tabular-nums tracking-tight text-highlighted">
                {{ stat.value }}
              </p>
              <p class="mt-1 text-xs text-muted">
                {{ stat.label }}
                <span
                  v-if="stat.hint"
                  class="text-dimmed"
                > · {{ stat.hint }}</span>
              </p>
            </div>
          </div>

          <NuxtLink
            to="/statistics"
            class="inline-flex items-center gap-1 text-sm text-muted transition-colors hover:text-highlighted"
          >
            Full statistics
            <UIcon
              name="i-lucide-arrow-up-right"
              class="size-3.5"
            />
          </NuxtLink>
        </aside>
      </section>
    </template>
  </div>
</template>
