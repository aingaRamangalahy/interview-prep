<script setup lang="ts">
import type { TableColumn } from '@nuxt/ui'
import type { Difficulty, Question, QuestionStatus, Subcategory } from '~/types'
import { ALL_SUBCATEGORIES, DIFFICULTY_COLORS, formatDifficulty, formatSubcategory, SUBCATEGORY_ICONS } from '~/utils/categories'

useSiteSeo({
  title: 'Interview Question Library',
  description: 'Browse JavaScript, TypeScript, Vue, Node.js, and behavioral interview questions with detailed ideal answers.',
  path: '/questions',
  og: {
    title: 'Interview Question Library',
    description: 'Searchable library of interview questions with ideal answers for JavaScript and frontend roles.',
    eyebrow: 'Question Library'
  }
})

const toast = useToast()
const search = ref('')
const subcategory = ref<Subcategory | 'all'>('all')
const difficulty = ref<'all' | 'easy' | 'medium' | 'hard'>('all')
const status = ref<QuestionStatus | 'all'>('all')
const showCreateModal = ref(false)
const createMode = ref<'single' | 'json'>('single')

const newTitle = ref('')
const newSubcategory = ref<Subcategory>('javascript')
const newDifficulty = ref<Difficulty>('medium')
const newHint = ref('')
const newAnswer = ref('')
const newTags = ref('')
const isCreating = ref(false)
const importJson = ref('')
const isImporting = ref(false)

const { pending, createQuestions } = useQuestions()
const { filterQuestions, getQuestionStatus } = useStatistics()
const { isMuted, toggleMute } = useReviewState()
const { isAdmin, isVisitor } = useAuth()

const filteredQuestions = computed(() =>
  filterQuestions(search.value, subcategory.value, difficulty.value, status.value)
)

const hasActiveFilters = computed(() =>
  search.value.trim() !== '' || subcategory.value !== 'all' || difficulty.value !== 'all' || status.value !== 'all'
)

const columns: TableColumn<Question>[] = [
  {
    accessorKey: 'title',
    header: 'Question',
    meta: {
      class: {
        td: 'w-full max-w-0 whitespace-normal'
      }
    }
  },
  {
    accessorKey: 'subcategory',
    header: 'Topic'
  },
  {
    accessorKey: 'difficulty',
    header: 'Difficulty'
  },
  {
    id: 'status',
    header: 'Status'
  },
  {
    id: 'actions',
    header: ''
  }
]

function clearFilters() {
  search.value = ''
  subcategory.value = 'all'
  difficulty.value = 'all'
  status.value = 'all'
}

function onRowSelect(_event: Event, row: { original: Question }) {
  navigateTo(`/questions/${row.original.id}`)
}

const jsonExample = `[
  {
    "title": "Explain closures in JavaScript",
    "subcategory": "javascript",
    "difficulty": "medium",
    "hint": "Think about lexical scope and returned functions",
    "answer": "A closure is created when an inner function keeps access to variables from its outer scope...",
    "tags": ["javascript", "core-concepts"]
  },
  {
    "slug": "behavioral-conflict-resolution",
    "title": "Tell me about a conflict you resolved",
    "subcategory": "behavioral",
    "difficulty": "easy",
    "answer": "Use STAR: Situation, Task, Action, Result..."
  }
]`

function resetSingleForm() {
  newTitle.value = ''
  newSubcategory.value = 'javascript'
  newDifficulty.value = 'medium'
  newHint.value = ''
  newAnswer.value = ''
  newTags.value = ''
}

async function handleCreateSingle() {
  if (isCreating.value) return
  if (!newTitle.value.trim() || !newAnswer.value.trim()) {
    toast.add({ title: 'Title and answer are required', color: 'warning' })
    return
  }

  try {
    isCreating.value = true
    const response = await createQuestions({
      title: newTitle.value.trim(),
      subcategory: newSubcategory.value,
      difficulty: newDifficulty.value,
      hint: newHint.value.trim() || undefined,
      answer: newAnswer.value.trim(),
      tags: newTags.value
        .split(',')
        .map(tag => tag.trim())
        .filter(Boolean)
    })
    resetSingleForm()
    showCreateModal.value = false
    toast.add({
      title: response.created > 0 ? 'Question added' : 'Question updated',
      color: 'success'
    })
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Failed to save question'
    toast.add({ title: message, color: 'error' })
  } finally {
    isCreating.value = false
  }
}

async function handleImportJson() {
  if (isImporting.value) return
  if (!importJson.value.trim()) {
    toast.add({ title: 'Paste JSON first', color: 'warning' })
    return
  }

  let parsed: unknown
  try {
    parsed = JSON.parse(importJson.value)
  } catch {
    toast.add({ title: 'Invalid JSON format', color: 'error' })
    return
  }

  try {
    isImporting.value = true
    const response = await createQuestions(parsed as never)
    importJson.value = ''
    showCreateModal.value = false
    toast.add({
      title: `Imported ${response.created} new, updated ${response.updated}`,
      color: 'success'
    })
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Failed to import questions'
    toast.add({ title: message, color: 'error' })
  } finally {
    isImporting.value = false
  }
}
</script>

<template>
  <div class="space-y-6">
    <section class="rounded-2xl border border-default/80 bg-elevated/35 p-5 sm:p-6">
      <div class="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div class="space-y-2">
          <h1 class="text-2xl font-semibold tracking-tight text-highlighted sm:text-3xl">
            Questions
          </h1>
          <p class="text-sm text-muted sm:text-base">
            Browse JavaScript, TypeScript, Vue, React, and behavioral interview questions with ideal answers.
          </p>
        </div>

        <UButton
          v-if="isAdmin"
          icon="i-lucide-plus"
          @click="showCreateModal = true"
        >
          Add Questions
        </UButton>
      </div>
    </section>

    <UCard :ui="{ body: 'space-y-4' }">
      <div class="flex items-center justify-between gap-3">
        <p class="text-sm font-medium text-highlighted">
          Filter library
        </p>
        <div class="flex items-center gap-2">
          <UButton
            v-if="hasActiveFilters"
            color="neutral"
            variant="ghost"
            size="xs"
            icon="i-lucide-x"
            @click="clearFilters"
          >
            Clear
          </UButton>
          <UBadge
            color="neutral"
            variant="soft"
          >
            {{ filteredQuestions.length }} result{{ filteredQuestions.length === 1 ? '' : 's' }}
          </UBadge>
        </div>
      </div>

      <div class="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <UInput
          v-model="search"
          icon="i-lucide-search"
          placeholder="Search questions..."
        />
        <USelect
          v-model="subcategory"
          :items="[
            { label: 'All topics', value: 'all' },
            ...ALL_SUBCATEGORIES.map(s => ({ label: formatSubcategory(s), value: s }))
          ]"
        />
        <USelect
          v-model="difficulty"
          :items="[
            { label: 'All difficulties', value: 'all' },
            { label: 'Easy', value: 'easy' },
            { label: 'Medium', value: 'medium' },
            { label: 'Hard', value: 'hard' }
          ]"
        />
        <USelect
          v-model="status"
          :items="[
            { label: 'All statuses', value: 'all' },
            { label: 'New', value: 'new' },
            { label: 'Due today', value: 'due' },
            { label: 'Mastered', value: 'mastered' },
            { label: 'Scheduled', value: 'scheduled' }
          ]"
        />
      </div>
    </UCard>

    <div class="overflow-hidden rounded-2xl border border-default/80 bg-default">
      <UTable
        :data="filteredQuestions"
        :columns="columns"
        :loading="pending"
        loading-color="neutral"
        sticky
        :virtualize="filteredQuestions.length > 40 ? { estimateSize: 64, overscan: 8 } : false"
        :get-row-id="(row: Question) => row.id"
        class="max-h-[min(70dvh,52rem)]"
        :ui="{
          base: 'table-fixed',
          th: 'bg-elevated/60',
          td: 'align-middle'
        }"
        @select="onRowSelect"
      >
        <template #title-cell="{ row }">
          <div class="min-w-0 space-y-1.5 py-0.5">
            <p class="truncate font-medium text-highlighted">
              {{ row.original.title }}
            </p>
            <div
              v-if="(isAdmin && row.original.status === 'archived') || (!isVisitor && isMuted(row.original.id))"
              class="flex flex-wrap items-center gap-1.5"
            >
              <UBadge
                v-if="isAdmin && row.original.status === 'archived'"
                color="neutral"
                variant="soft"
                size="sm"
                icon="i-lucide-archive"
              >
                Archived
              </UBadge>
              <UBadge
                v-if="!isVisitor && isMuted(row.original.id)"
                color="neutral"
                variant="soft"
                size="sm"
                icon="i-lucide-bell-off"
              >
                Muted
              </UBadge>
            </div>
          </div>
        </template>

        <template #subcategory-cell="{ row }">
          <UBadge
            color="neutral"
            variant="subtle"
            size="sm"
            :icon="SUBCATEGORY_ICONS[row.original.subcategory]"
          >
            {{ formatSubcategory(row.original.subcategory) }}
          </UBadge>
        </template>

        <template #difficulty-cell="{ row }">
          <UBadge
            :color="DIFFICULTY_COLORS[row.original.difficulty]"
            variant="subtle"
            size="sm"
          >
            {{ formatDifficulty(row.original.difficulty) }}
          </UBadge>
        </template>

        <template #status-cell="{ row }">
          <QuestionStatusBadge :status="getQuestionStatus(row.original.id)" />
        </template>

        <template #actions-cell="{ row }">
          <div class="flex items-center justify-end gap-1">
            <UButton
              v-if="!isVisitor"
              :icon="isMuted(row.original.id) ? 'i-lucide-bell' : 'i-lucide-bell-off'"
              color="neutral"
              variant="ghost"
              size="sm"
              square
              :aria-label="isMuted(row.original.id) ? 'Unmute question' : 'Mute question'"
              @click.stop="toggleMute(row.original.id)"
            />
            <UIcon
              name="i-lucide-chevron-right"
              class="size-4 text-muted"
            />
          </div>
        </template>

        <template #empty>
          <div class="py-8">
            <UEmpty
              icon="i-lucide-search-x"
              title="No questions match"
              description="Try clearing filters or searching for a different topic."
              :actions="hasActiveFilters
                ? [{ label: 'Clear filters', color: 'neutral', variant: 'soft', onClick: clearFilters }]
                : undefined"
            />
          </div>
        </template>
      </UTable>
    </div>

    <UModal v-model:open="showCreateModal">
      <template #content>
        <UCard class="w-full max-w-3xl">
          <div class="space-y-4">
            <div class="flex flex-wrap items-center justify-between gap-3">
              <h2 class="text-lg font-semibold text-highlighted">
                Add Questions
              </h2>
              <div class="flex gap-2">
                <UButton
                  size="sm"
                  :variant="createMode === 'single' ? 'solid' : 'soft'"
                  color="neutral"
                  @click="createMode = 'single'"
                >
                  One by one
                </UButton>
                <UButton
                  size="sm"
                  :variant="createMode === 'json' ? 'solid' : 'soft'"
                  color="neutral"
                  @click="createMode = 'json'"
                >
                  Import JSON
                </UButton>
              </div>
            </div>

            <div
              v-if="createMode === 'single'"
              class="space-y-4"
            >
              <UFormField label="Title">
                <UInput
                  v-model="newTitle"
                  class="w-full"
                  placeholder="Question title"
                />
              </UFormField>
              <div class="grid gap-3 sm:grid-cols-2">
                <UFormField label="Topic">
                  <USelect
                    v-model="newSubcategory"
                    class="w-full"
                    :items="ALL_SUBCATEGORIES.map(s => ({ label: formatSubcategory(s), value: s }))"
                  />
                </UFormField>
                <UFormField label="Difficulty">
                  <USelect
                    v-model="newDifficulty"
                    class="w-full"
                    :items="[
                      { label: 'Easy', value: 'easy' },
                      { label: 'Medium', value: 'medium' },
                      { label: 'Hard', value: 'hard' }
                    ]"
                  />
                </UFormField>
              </div>
              <UFormField
                label="Tags"
                hint="Optional"
              >
                <UInput
                  v-model="newTags"
                  class="w-full"
                  placeholder="Comma separated, e.g. closures, core-concepts"
                />
              </UFormField>
              <UFormField
                label="Hint"
                hint="Optional"
                description="Shown before revealing the answer during practice."
              >
                <UTextarea
                  v-model="newHint"
                  class="w-full"
                  :rows="3"
                  placeholder="Optional hint"
                />
              </UFormField>
              <UFormField
                label="Answer"
                description="Markdown supported."
              >
                <UTextarea
                  v-model="newAnswer"
                  class="w-full"
                  :rows="10"
                  placeholder="Ideal answer (markdown supported)"
                />
              </UFormField>
              <div class="flex justify-end gap-2">
                <UButton
                  color="neutral"
                  variant="ghost"
                  @click="showCreateModal = false"
                >
                  Cancel
                </UButton>
                <UButton
                  :loading="isCreating"
                  icon="i-lucide-save"
                  @click="handleCreateSingle"
                >
                  Save Question
                </UButton>
              </div>
            </div>

            <div
              v-else
              class="space-y-4"
            >
              <p class="text-sm text-muted">
                Paste a JSON array of questions. Existing slugs will update; missing slugs are auto-generated.
              </p>

              <UCard class="bg-elevated/35">
                <p class="mb-2 text-xs font-medium uppercase tracking-wide text-muted">
                  JSON Format Example
                </p>
                <pre class="overflow-x-auto rounded-lg border border-default/70 bg-default/70 p-3 text-xs text-toned">{{ jsonExample }}</pre>
              </UCard>

              <UTextarea
                v-model="importJson"
                class="w-full"
                :rows="14"
                placeholder="Paste your JSON here..."
              />

              <div class="flex justify-end gap-2">
                <UButton
                  color="neutral"
                  variant="ghost"
                  @click="showCreateModal = false"
                >
                  Cancel
                </UButton>
                <UButton
                  :loading="isImporting"
                  icon="i-lucide-upload"
                  @click="handleImportJson"
                >
                  Import Questions
                </UButton>
              </div>
            </div>
          </div>
        </UCard>
      </template>
    </UModal>
  </div>
</template>
