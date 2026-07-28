<script setup lang="ts">
import type { Subcategory } from '~/types'
import { SUBCATEGORY_ICONS } from '~/utils/categories'
import { estimateSessionMinutes } from '~/utils/srs'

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
const { state, updateSettings } = useReviewState()
const { pending, topicStats, masteredCount } = useStatistics()
const { dueCountForMode, startSession } = usePracticeSession()

const greeting = useGreeting()
const tip = useTipOfTheDay()
const sessionSize = computed(() => state.value.settings.sessionSize)
const dueCount = computed(() =>
  dueCountForMode(state.value.settings.defaultPracticeMode)
)
const displayDueCount = computed(() =>
  Math.min(dueCount.value || sessionSize.value, sessionSize.value)
)
const estimatedMinutes = computed(() => estimateSessionMinutes(dueCount.value || sessionSize.value))

const firstName = computed(() => {
  const name = user.value?.name || user.value?.login || ''
  return name.split(' ')[0] || 'there'
})

const focusTopics = computed(() => topicStats.value.filter(t => t.rated > 0).slice(0, 3))

/** Personal progress only — library size is not a home metric. */
const homeStats = computed(() => [
  { label: 'Questions due today', value: dueCount.value },
  {
    label: 'Day streak',
    value: state.value.currentStreak,
    hint: state.value.longestStreak > state.value.currentStreak
      ? `best ${state.value.longestStreak}`
      : null
  },
  { label: 'Mastered', value: masteredCount.value }
])

function startTodaySession() {
  const count = startSession(state.value.settings.defaultPracticeMode)
  if (count === 0) {
    navigateTo('/practice')
    return
  }
  navigateTo('/practice/session')
}

function startFocusSession(subcategory: Subcategory) {
  updateSettings({ customSubcategories: [subcategory] })
  const count = startSession('custom')
  if (count === 0) {
    navigateTo('/practice')
    return
  }
  navigateTo('/practice/session')
}

defineShortcuts({
  enter: () => startTodaySession()
})
</script>

<template>
  <div class="flex flex-col">
    <!-- ============================= VISITOR LANDING ============================= -->
    <template v-if="isVisitor">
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
            Never blank on a JavaScript question again.
          </h1>

          <p class="max-w-xl text-base text-muted sm:text-lg">
            Daily spaced-repetition drills for JavaScript, TypeScript, Vue, and behavioral interviews —
            so the right answer is already in memory when it counts.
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
        </div>
      </section>
    </template>

    <!-- ============================= SIGNED-IN HOME ============================= -->
    <template v-else>
      <section class="relative grid gap-12 py-6 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)] lg:items-center lg:gap-20 lg:min-h-[calc(100dvh-7rem)] lg:py-10">
        <!-- Soft vertical rules — Learnin atmosphere, stays within design tokens -->
        <div
          aria-hidden="true"
          class="pointer-events-none absolute inset-0 -z-10 hidden bg-[linear-gradient(to_right,transparent_0,rgba(0,0,0,0.04)_1px,transparent_1px)] bg-size-[4.5rem_100%] opacity-70 lg:block dark:bg-[linear-gradient(to_right,transparent_0,rgba(255,255,255,0.05)_1px,transparent_1px)]"
        />

        <!-- Primary: identity + CTA (left on laptop — F-pattern / Learnin) -->
        <div class="flex flex-col items-start gap-8">
          <div class="flex items-center gap-3">
            <UAvatar
              :src="user?.avatarUrl"
              :alt="user?.name || user?.login"
              size="md"
              class="ring-1 ring-default"
            />
            <p class="text-sm text-muted">
              {{ greeting }}
            </p>
          </div>

          <div class="space-y-3">
            <h1 class="font-display text-4xl font-semibold leading-[1.05] tracking-tight text-highlighted sm:text-5xl lg:text-6xl">
              {{ firstName }}
            </h1>
            <p class="max-w-md text-base text-muted">
              A short session today keeps recall sharp. Start when you're ready — Enter anytime.
            </p>
          </div>

          <div class="space-y-3">
            <div class="flex flex-wrap items-center gap-3">
              <UButton
                size="xl"
                :loading="pending"
                class="h-14 rounded-2xl px-8 text-base font-medium sm:h-16 sm:px-10"
                @click="startTodaySession"
              >
                Start Session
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
                Custom practice
              </UButton>
            </div>

            <p class="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-dimmed">
              <span>{{ displayDueCount }} in this session</span>
              <span aria-hidden="true">·</span>
              <span>~{{ estimatedMinutes }} min</span>
              <template v-if="state.currentStreak > 0">
                <span aria-hidden="true">·</span>
                <span class="inline-flex items-center gap-1">
                  <UIcon
                    name="i-lucide-flame"
                    class="size-3.5"
                  />
                  {{ state.currentStreak }} day streak
                </span>
              </template>
            </p>
          </div>

          <p class="max-w-md border-l-2 border-default pl-4 text-sm text-muted">
            <span class="font-medium text-highlighted">Tip.</span>
            {{ tip }}
          </p>

          <div
            v-if="focusTopics.length"
            class="w-full max-w-md space-y-2"
          >
            <p class="text-xs font-medium uppercase tracking-wide text-dimmed">
              Focus next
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

        <!-- Secondary: progress proof (right — Learnin stats column) -->
        <aside class="lg:border-l lg:border-default/70 lg:pl-8">
          <div
            v-for="(stat, index) in homeStats"
            :key="stat.label"
            class="py-5 first:pt-0 last:pb-0"
            :class="index > 0 ? 'border-t border-default/70' : ''"
          >
            <p class="font-mono text-4xl font-semibold tabular-nums tracking-tight text-highlighted sm:text-5xl">
              {{ stat.value }}
            </p>
            <p class="mt-1.5 text-sm text-muted">
              {{ stat.label }}
              <span
                v-if="stat.hint"
                class="text-dimmed"
              > · {{ stat.hint }}</span>
            </p>
          </div>

          <NuxtLink
            to="/statistics"
            class="mt-2 inline-flex items-center gap-1 text-sm text-muted transition-colors hover:text-highlighted"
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
