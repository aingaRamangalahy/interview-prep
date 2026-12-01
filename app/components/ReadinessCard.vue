<script setup lang="ts">
import { ALL_SUBCATEGORIES, SUBCATEGORY_ICONS } from '~/utils/categories'
import { buildReadiness } from '~/utils/readiness'
import { addDays, pluralize, todayISO } from '~/utils/srs'

/** Countdown to the next interview and how ready you are for it. */
const { state, updateSettings } = useReviewState()
const { questions } = useQuestions()

const editing = ref(false)
const draftDate = ref<string>('')
const draftTargets = ref<typeof ALL_SUBCATEGORIES>([])

const settings = computed(() => state.value.settings)

const report = computed(() => {
  const muted = new Set(state.value.mutedQuestionIds)
  const active = (questions.value ?? []).filter(q => q.status !== 'archived' && !muted.has(q.id))
  return buildReadiness(active, state.value.reviews, {
    targets: settings.value.targetSubcategories,
    interviewDate: settings.value.interviewDate,
    newPerDay: settings.value.newPerDay
  })
})

const countdown = computed(() => {
  const days = report.value.daysLeft
  if (days === null) return null
  if (days < 0) return 'Your interview date has passed'
  if (days === 0) return 'Interview today — good luck!'
  if (days === 1) return 'Interview tomorrow'
  return `Interview in ${days} days`
})

const paceMessage = computed(() => {
  const r = report.value
  if (r.daysLeft === null || r.daysLeft <= 0) return null
  if (r.unseen === 0) return 'You have seen every question for this interview. Keep reviewing to lock it in.'
  if (r.onTrack) {
    return `At ${pluralize(settings.value.newPerDay, 'new question')} a day you'll see all ${r.unseen} remaining in time.`
  }
  return `${r.unseen} questions still unseen. You need ${r.neededPerDay} new a day to see them all — you're set to ${settings.value.newPerDay}.`
})

function startEditing() {
  draftDate.value = settings.value.interviewDate ?? addDays(todayISO(), 14)
  draftTargets.value = [...settings.value.targetSubcategories]
  editing.value = true
}

function save() {
  updateSettings({
    interviewDate: draftDate.value || null,
    targetSubcategories: [...draftTargets.value]
  })
  editing.value = false
}

function clearDate() {
  updateSettings({ interviewDate: null })
  editing.value = false
}

function raisePace() {
  if (report.value.neededPerDay) {
    updateSettings({ newPerDay: Math.min(30, report.value.neededPerDay) })
  }
}
</script>

<template>
  <div class="space-y-4 rounded-2xl border border-default/80 bg-elevated/35 p-5">
    <template v-if="editing">
      <p class="font-medium text-highlighted">
        Your next interview
      </p>
      <UFormField label="Date">
        <UInput
          v-model="draftDate"
          type="date"
          :min="todayISO()"
        />
      </UFormField>
      <UFormField
        label="Topics it covers"
        description="Leave empty for all topics."
      >
        <TopicChips
          v-model="draftTargets"
          :options="ALL_SUBCATEGORIES"
        />
      </UFormField>
      <div class="flex flex-wrap gap-2">
        <UButton @click="save">
          Save
        </UButton>
        <UButton
          color="neutral"
          variant="ghost"
          @click="editing = false"
        >
          Cancel
        </UButton>
        <UButton
          v-if="settings.interviewDate"
          color="error"
          variant="ghost"
          class="ml-auto"
          @click="clearDate"
        >
          Remove date
        </UButton>
      </div>
    </template>

    <template v-else-if="settings.interviewDate">
      <div class="flex items-start justify-between gap-3">
        <div>
          <p class="text-sm text-muted">
            {{ countdown }}
          </p>
          <p class="mt-1 font-mono text-4xl font-semibold tabular-nums text-highlighted">
            {{ report.percent }}%
            <span class="font-sans text-base font-normal text-muted">ready</span>
          </p>
        </div>
        <UButton
          color="neutral"
          variant="ghost"
          size="sm"
          icon="i-lucide-pencil"
          aria-label="Edit interview"
          @click="startEditing"
        />
      </div>

      <UProgress
        :model-value="report.percent"
        size="sm"
      />

      <ul class="space-y-2">
        <li
          v-for="topic in report.topics.slice(0, 5)"
          :key="topic.subcategory"
          class="flex items-center gap-2 text-sm"
        >
          <UIcon
            :name="SUBCATEGORY_ICONS[topic.subcategory]"
            class="size-3.5 shrink-0 text-muted"
          />
          <span class="w-28 truncate text-highlighted">{{ topic.label }}</span>
          <UProgress
            :model-value="topic.percent"
            size="xs"
            class="flex-1"
          />
          <span class="w-10 text-right font-mono text-xs text-muted">{{ topic.percent }}%</span>
        </li>
      </ul>

      <div
        v-if="paceMessage"
        class="flex flex-wrap items-center gap-2 text-sm"
        :class="report.onTrack ? 'text-muted' : 'text-warning'"
      >
        <span>{{ paceMessage }}</span>
        <UButton
          v-if="report.onTrack === false"
          size="xs"
          color="warning"
          variant="soft"
          @click="raisePace"
        >
          Raise to {{ Math.min(30, report.neededPerDay ?? 0) }}/day
        </UButton>
      </div>
    </template>

    <template v-else>
      <div class="flex items-start gap-3">
        <UIcon
          name="i-lucide-calendar-clock"
          class="mt-0.5 size-5 shrink-0 text-muted"
        />
        <div class="space-y-1">
          <p class="font-medium text-highlighted">
            Got an interview coming up?
          </p>
          <p class="text-sm text-muted">
            Set the date and topics to get a readiness score and a daily pace that gets you there.
          </p>
        </div>
      </div>
      <UButton
        color="neutral"
        variant="soft"
        icon="i-lucide-calendar-plus"
        @click="startEditing"
      >
        Set interview date
      </UButton>
    </template>
  </div>
</template>
