<script setup lang="ts">
import type { Story, StoryTheme } from '~/types'
import { createStory, STAR_PARTS, STORY_THEMES, storyFeedback, storyScore } from '~/utils/stories'
import { todayISO } from '~/utils/srs'

useSiteSeo({
  title: 'STAR Story Bank',
  description: 'Write your behavioral interview stories in the STAR format, check them, and rehearse them out loud.',
  path: '/stories'
})

const { state } = useReviewState()
const toast = useToast()
const route = useRoute()

const draft = ref<Story | null>(null)
const rehearsing = ref<Story | null>(null)
const rehearsalPrompt = ref('')
const showNotes = ref(false)
const confirmDelete = ref(false)

const stories = computed(() => state.value.stories ?? [])

const coverage = computed(() =>
  STORY_THEMES.map(theme => ({
    ...theme,
    count: stories.value.filter(story => story.themes.includes(theme.value)).length
  }))
)

const draftFeedback = computed(() => (draft.value ? storyFeedback(draft.value) : []))
const isNewDraft = computed(() => !!draft.value && !stories.value.some(s => s.id === draft.value!.id))

function newStory(theme?: StoryTheme) {
  const story = createStory()
  if (theme) story.themes = [theme]
  draft.value = story
  rehearsing.value = null
}

function edit(story: Story) {
  draft.value = JSON.parse(JSON.stringify(story)) as Story
  rehearsing.value = null
  confirmDelete.value = false
}

function toggleTheme(theme: StoryTheme) {
  if (!draft.value) return
  const themes = draft.value.themes
  draft.value.themes = themes.includes(theme) ? themes.filter(t => t !== theme) : [...themes, theme]
}

function save() {
  if (!draft.value) return
  if (!draft.value.title.trim()) {
    toast.add({ title: 'Give your story a short title', color: 'warning' })
    return
  }
  const saved = { ...draft.value, updatedAt: new Date().toISOString() }
  const list = [...stories.value]
  const index = list.findIndex(s => s.id === saved.id)
  if (index >= 0) list[index] = saved
  else list.unshift(saved)
  state.value.stories = list
  draft.value = null
  toast.add({ title: 'Story saved', color: 'success' })
}

function remove() {
  if (!draft.value) return
  state.value.stories = stories.value.filter(s => s.id !== draft.value!.id)
  draft.value = null
  confirmDelete.value = false
}

function rehearse(story: Story) {
  const themes = STORY_THEMES.filter(t => story.themes.includes(t.value))
  const pick = themes[Math.floor(Math.random() * themes.length)] ?? STORY_THEMES[1]!
  rehearsalPrompt.value = pick.prompt
  rehearsing.value = story
  showNotes.value = false
  draft.value = null
}

function finishRehearsal() {
  const story = rehearsing.value
  if (!story) return
  const today = todayISO()
  state.value.stories = stories.value.map(s =>
    s.id === story.id
      ? { ...s, rehearsals: [...new Set([...(s.rehearsals ?? []), today])] }
      : s
  )
  rehearsing.value = null
  toast.add({ title: 'Rehearsal logged', color: 'success', icon: 'i-lucide-mic' })
}

// Deep link from a behavioral question: /stories?theme=conflict
onMounted(() => {
  const theme = route.query.theme as StoryTheme | undefined
  if (theme && STORY_THEMES.some(t => t.value === theme) && !stories.value.some(s => s.themes.includes(theme))) {
    newStory(theme)
  }
})
</script>

<template>
  <div class="space-y-6">
    <section class="flex flex-wrap items-end justify-between gap-4 rounded-2xl border border-default/80 bg-elevated/35 p-5 sm:p-6">
      <div class="max-w-2xl space-y-2">
        <h1 class="text-2xl font-semibold tracking-tight text-highlighted sm:text-3xl">
          Your story bank
        </h1>
        <p class="text-sm text-muted sm:text-base">
          Behavioral interviews reuse the same 6–8 stories. Write yours once in the STAR format
          (Situation, Task, Action, Result), check them, and rehearse them out loud.
        </p>
      </div>
      <UButton
        icon="i-lucide-plus"
        @click="newStory()"
      >
        New story
      </UButton>
    </section>

    <!-- Which question types have a story ready -->
    <div class="flex flex-wrap gap-2">
      <button
        v-for="theme in coverage"
        :key="theme.value"
        type="button"
        class="inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-sm transition-colors"
        :class="theme.count
          ? 'border-success/40 bg-success/10 text-highlighted'
          : 'border-dashed border-default text-muted hover:border-primary/40 hover:text-highlighted'"
        :title="theme.prompt"
        @click="theme.count ? undefined : newStory(theme.value)"
      >
        <UIcon
          :name="theme.count ? 'i-lucide-check' : 'i-lucide-plus'"
          class="size-3.5"
        />
        {{ theme.label }}
        <span
          v-if="theme.count > 1"
          class="font-mono text-xs text-dimmed"
        >{{ theme.count }}</span>
      </button>
    </div>

    <!-- Editor -->
    <div
      v-if="draft"
      class="space-y-5 rounded-2xl border border-primary/25 p-5"
    >
      <UFormField label="Title">
        <UInput
          v-model="draft.title"
          class="w-full"
          placeholder="e.g. Cutting checkout load time by 40%"
        />
      </UFormField>

      <UFormField
        label="Answers these questions"
        description="Tag the question types this story works for."
      >
        <div class="flex flex-wrap gap-2">
          <UButton
            v-for="theme in STORY_THEMES"
            :key="theme.value"
            size="sm"
            :color="draft.themes.includes(theme.value) ? 'primary' : 'neutral'"
            :variant="draft.themes.includes(theme.value) ? 'solid' : 'soft'"
            :title="theme.prompt"
            @click="toggleTheme(theme.value)"
          >
            {{ theme.label }}
          </UButton>
        </div>
      </UFormField>

      <div class="grid gap-5 lg:grid-cols-[1fr_16rem]">
        <div class="space-y-4">
          <UFormField
            v-for="part in STAR_PARTS"
            :key="part.key"
            :label="part.label"
            :description="part.help"
          >
            <UTextarea
              v-model="draft[part.key]"
              class="w-full"
              autoresize
              :rows="part.key === 'action' ? 5 : 2"
            />
          </UFormField>
        </div>

        <div class="space-y-2 rounded-xl bg-elevated/50 p-4 text-sm lg:self-start">
          <p class="font-medium text-highlighted">
            Interview-ready?
          </p>
          <ul class="space-y-1.5">
            <li
              v-for="check in draftFeedback"
              :key="check.message"
              class="flex gap-2"
            >
              <UIcon
                :name="check.ok ? 'i-lucide-circle-check' : 'i-lucide-circle'"
                class="mt-0.5 size-4 shrink-0"
                :class="check.ok ? 'text-success' : 'text-dimmed'"
              />
              <span :class="check.ok ? 'text-highlighted' : 'text-muted'">{{ check.message }}</span>
            </li>
          </ul>
        </div>
      </div>

      <div class="flex flex-wrap items-center gap-2">
        <UButton
          icon="i-lucide-save"
          @click="save"
        >
          Save story
        </UButton>
        <UButton
          color="neutral"
          variant="ghost"
          @click="draft = null"
        >
          Cancel
        </UButton>
        <template v-if="!isNewDraft">
          <UButton
            v-if="!confirmDelete"
            color="error"
            variant="ghost"
            class="ml-auto"
            icon="i-lucide-trash-2"
            @click="confirmDelete = true"
          >
            Delete
          </UButton>
          <UButton
            v-else
            color="error"
            class="ml-auto"
            @click="remove"
          >
            Really delete this story?
          </UButton>
        </template>
      </div>
    </div>

    <!-- Rehearsal -->
    <div
      v-if="rehearsing"
      class="space-y-4 rounded-2xl border border-primary/25 p-5"
    >
      <p class="text-xs font-medium uppercase tracking-wide text-primary">
        Rehearsal · aim for under 2 minutes
      </p>
      <p class="text-xl font-semibold text-highlighted">
        “{{ rehearsalPrompt }}”
      </p>
      <p class="text-sm text-muted">
        Answer out loud with “{{ rehearsing.title }}”. Listen back: did you cover each STAR part, and say “I”?
      </p>
      <VoiceRecorder :max-seconds="150" />
      <UCollapsible v-model:open="showNotes">
        <UButton
          color="neutral"
          variant="ghost"
          size="sm"
          :trailing-icon="showNotes ? 'i-lucide-chevron-up' : 'i-lucide-chevron-down'"
        >
          Peek at your notes
        </UButton>
        <template #content>
          <dl class="mt-2 space-y-2 text-sm">
            <div
              v-for="part in STAR_PARTS"
              :key="part.key"
            >
              <dt class="font-medium text-highlighted">
                {{ part.label }}
              </dt>
              <dd class="whitespace-pre-wrap text-muted">
                {{ rehearsing[part.key] || '—' }}
              </dd>
            </div>
          </dl>
        </template>
      </UCollapsible>
      <div class="flex gap-2">
        <UButton
          icon="i-lucide-check"
          @click="finishRehearsal"
        >
          Done
        </UButton>
        <UButton
          color="neutral"
          variant="ghost"
          @click="rehearsing = null"
        >
          Cancel
        </UButton>
      </div>
    </div>

    <!-- List -->
    <div
      v-if="stories.length"
      class="grid gap-3 sm:grid-cols-2"
    >
      <div
        v-for="story in stories"
        :key="story.id"
        class="flex flex-col gap-3 rounded-2xl border border-default/80 bg-elevated/35 p-4"
      >
        <div class="flex items-start justify-between gap-3">
          <p class="font-medium text-highlighted">
            {{ story.title }}
          </p>
          <UBadge
            :color="storyScore(story) >= 80 ? 'success' : 'warning'"
            variant="subtle"
            size="sm"
          >
            {{ storyScore(story) }}% ready
          </UBadge>
        </div>
        <div class="flex flex-wrap gap-1">
          <UBadge
            v-for="theme in story.themes"
            :key="theme"
            color="neutral"
            variant="soft"
            size="sm"
          >
            {{ STORY_THEMES.find(t => t.value === theme)?.label }}
          </UBadge>
        </div>
        <p class="line-clamp-2 text-sm text-muted">
          {{ story.result || story.situation || 'No details yet.' }}
        </p>
        <div class="mt-auto flex items-center gap-2">
          <UButton
            size="sm"
            icon="i-lucide-mic"
            @click="rehearse(story)"
          >
            Rehearse
          </UButton>
          <UButton
            size="sm"
            color="neutral"
            variant="soft"
            icon="i-lucide-pencil"
            @click="edit(story)"
          >
            Edit
          </UButton>
          <span
            v-if="story.rehearsals?.length"
            class="ml-auto text-xs text-dimmed"
          >
            rehearsed {{ story.rehearsals.length }}×
          </span>
        </div>
      </div>
    </div>

    <div
      v-else-if="!draft"
      class="rounded-2xl border border-dashed border-default p-10 text-center"
    >
      <UIcon
        name="i-lucide-book-open-text"
        class="mx-auto size-8 text-muted"
      />
      <p class="mt-3 text-muted">
        No stories yet. Start with the project you're proudest of — it answers half the behavioral questions.
      </p>
      <UButton
        class="mt-4"
        icon="i-lucide-plus"
        @click="newStory('impact')"
      >
        Write my first story
      </UButton>
    </div>
  </div>
</template>
