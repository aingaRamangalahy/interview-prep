<script setup lang="ts">
import { DIFFICULTY_COLORS, formatDifficulty, formatSubcategory, SUBCATEGORY_ICONS } from '~/utils/categories'

const route = useRoute()
const toast = useToast()
const { questions, pending, updateQuestion, setQuestionStatus } = useQuestions()
// Await the shared questions payload so SSR meta/OG see the question on first paint.
await useAsyncData('questions', fetchQuestions, { default: () => [] })
const { getQuestionStatus } = useStatistics()
const { isMuted, toggleMute } = useReviewState()
const { isAdmin, isVisitor } = useAuth()
const isEditing = ref(false)
const isSaving = ref(false)
const draftTitle = ref('')
const draftHint = ref('')
const draftAnswer = ref('')
const draftKeyPoints = ref('')
const draftFollowUps = ref('')
const isArchiving = ref(false)
const showArchiveConfirm = ref(false)
const isGeneratingImage = ref(false)

const questionId = computed(() => {
  const param = route.params.slug
  return Array.isArray(param) ? param.join('/') : String(param)
})

const question = computed(() =>
  questions.value?.find(q => q.id === questionId.value)
)

useQuestionSeo(question)

/** Bundled "predict the output" questions ship with the app and aren't editable here. */
const isBundled = computed(() => question.value?.kind === 'output')
const canManage = computed(() => isAdmin.value && !isBundled.value)
const outputCode = computed(() => `\`\`\`js\n${question.value?.code ?? ''}\n\`\`\``)

/** Follow-ups are edited as "Q: …" / "A: …" blocks separated by a blank line. */
function serializeFollowUps(items: { question: string, answer: string }[] = []) {
  return items.map(item => `Q: ${item.question}\nA: ${item.answer}`).join('\n\n')
}

function parseFollowUps(text: string) {
  return text
    .split(/\n\s*\n/)
    .map((block) => {
      const q = block.match(/^Q:\s*([\s\S]*?)(?:\nA:|$)/m)?.[1]?.trim() ?? ''
      const a = block.match(/^A:\s*([\s\S]*)$/m)?.[1]?.trim() ?? ''
      return { question: q, answer: a }
    })
    .filter(item => item.question && item.answer)
}

function loadDrafts() {
  if (!question.value) return
  draftTitle.value = question.value.title
  draftHint.value = question.value.hint ?? ''
  draftAnswer.value = question.value.answer ?? ''
  draftKeyPoints.value = (question.value.keyPoints ?? []).join('\n')
  draftFollowUps.value = serializeFollowUps(question.value.followUps)
}

watch(question, loadDrafts, { immediate: true })

function startEditing() {
  if (!question.value) return
  loadDrafts()
  isEditing.value = true
}

function cancelEditing() {
  isEditing.value = false
  loadDrafts()
}

async function saveEdits() {
  if (!question.value || isSaving.value) return

  const title = draftTitle.value.trim()
  const answer = draftAnswer.value.trim()
  const hint = draftHint.value.trim()

  if (!title) {
    toast.add({ title: 'Question title is required', color: 'warning' })
    return
  }

  if (!answer) {
    toast.add({ title: 'Answer is required', color: 'warning' })
    return
  }

  try {
    isSaving.value = true
    await updateQuestion(question.value.id, {
      title,
      hint: hint ? hint : null,
      answer,
      keyPoints: draftKeyPoints.value.split('\n').map(line => line.trim()).filter(Boolean),
      followUps: parseFollowUps(draftFollowUps.value)
    })
    isEditing.value = false
    toast.add({ title: 'Question updated', color: 'success' })
  } catch {
    toast.add({ title: 'Failed to update question', color: 'error' })
  } finally {
    isSaving.value = false
  }
}

async function toggleArchive() {
  if (!question.value || isArchiving.value) return

  const nextStatus = question.value.status === 'archived' ? 'active' : 'archived'

  try {
    isArchiving.value = true
    await setQuestionStatus(question.value.id, nextStatus)
    showArchiveConfirm.value = false
    toast.add({
      title: nextStatus === 'archived' ? 'Question archived for all users' : 'Question restored',
      color: nextStatus === 'archived' ? 'warning' : 'success'
    })
  } catch {
    toast.add({ title: 'Failed to update question status', color: 'error' })
  } finally {
    isArchiving.value = false
  }
}

async function generateQuestionImage() {
  if (!question.value || isGeneratingImage.value) return

  try {
    isGeneratingImage.value = true
    const response = await fetch(`/api/questions/image?${new URLSearchParams({ id: question.value.id })}`)
    if (!response.ok) {
      const payload = await response.json().catch(() => null) as { statusMessage?: string, message?: string } | null
      throw new Error(payload?.statusMessage || payload?.message || `Failed to generate image (${response.status})`)
    }

    const blob = await response.blob()
    const url = URL.createObjectURL(blob)
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = `${question.value.id.replace(/[/\\?%*:|"<>]/g, '-')}.png`
    anchor.click()
    URL.revokeObjectURL(url)

    toast.add({ title: 'Question image downloaded', color: 'success' })
  } catch (error) {
    toast.add({
      title: error instanceof Error ? error.message : 'Failed to generate question image',
      color: 'error'
    })
  } finally {
    isGeneratingImage.value = false
  }
}
</script>

<template>
  <div
    v-if="pending"
    class="space-y-4"
  >
    <USkeleton class="h-8 w-2/3" />
    <USkeleton class="h-32 w-full" />
  </div>

  <div
    v-else-if="!question"
    class="space-y-4 rounded-2xl border border-dashed border-default p-10 text-center"
  >
    <UIcon
      name="i-lucide-file-question"
      class="mx-auto size-6 text-muted"
    />
    <p class="text-muted">
      Question not found.
    </p>
    <UButton to="/questions">
      Back to library
    </UButton>
  </div>

  <div
    v-else
    class="space-y-6"
  >
    <UButton
      to="/questions"
      color="neutral"
      variant="ghost"
      icon="i-lucide-arrow-left"
      size="sm"
    >
      Back
    </UButton>

    <div class="space-y-3 rounded-2xl border border-default/80 bg-elevated/30 p-5 sm:p-6">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <div class="flex flex-wrap items-center gap-2">
          <UBadge
            color="neutral"
            variant="subtle"
            :icon="SUBCATEGORY_ICONS[question.subcategory]"
          >
            {{ formatSubcategory(question.subcategory) }}
          </UBadge>
          <UBadge
            :color="DIFFICULTY_COLORS[question.difficulty]"
            variant="subtle"
          >
            {{ formatDifficulty(question.difficulty) }}
          </UBadge>
          <!-- Progress lives in the browser for visitors, so the status renders client-side. -->
          <ClientOnly>
            <QuestionStatusBadge :status="getQuestionStatus(question.id)" />
          </ClientOnly>
          <UBadge
            v-if="isAdmin && question.status === 'archived'"
            color="neutral"
            variant="soft"
            icon="i-lucide-archive"
          >
            Archived
          </UBadge>
          <UBadge
            v-if="!isVisitor && isMuted(question.id)"
            color="neutral"
            variant="soft"
            icon="i-lucide-bell-off"
          >
            Muted
          </UBadge>
        </div>

        <div class="flex items-center gap-2">
          <UButton
            v-if="!isVisitor"
            color="neutral"
            variant="soft"
            :icon="isMuted(question.id) ? 'i-lucide-bell' : 'i-lucide-bell-off'"
            size="sm"
            @click="toggleMute(question.id)"
          >
            {{ isMuted(question.id) ? 'Unmute' : 'Mute' }}
          </UButton>
          <UButton
            v-if="canManage && question.status === 'archived'"
            color="success"
            variant="soft"
            icon="i-lucide-archive-restore"
            size="sm"
            :loading="isArchiving"
            @click="toggleArchive"
          >
            Restore
          </UButton>
          <UButton
            v-else-if="canManage"
            color="warning"
            variant="soft"
            icon="i-lucide-archive"
            size="sm"
            @click="showArchiveConfirm = true"
          >
            Archive
          </UButton>
          <UButton
            v-if="canManage"
            color="neutral"
            variant="soft"
            icon="i-lucide-image"
            size="sm"
            :loading="isGeneratingImage"
            @click="generateQuestionImage"
          >
            Generate image
          </UButton>
          <UButton
            v-if="canManage && !isEditing"
            color="neutral"
            variant="soft"
            icon="i-lucide-pencil"
            size="sm"
            @click="startEditing"
          >
            Edit
          </UButton>
          <template v-else-if="canManage">
            <UButton
              color="neutral"
              variant="ghost"
              size="sm"
              @click="cancelEditing"
            >
              Cancel
            </UButton>
            <UButton
              size="sm"
              :loading="isSaving"
              icon="i-lucide-save"
              @click="saveEdits"
            >
              Save
            </UButton>
          </template>
        </div>
      </div>

      <div v-if="!isEditing">
        <h1 class="text-2xl font-semibold text-highlighted">
          {{ question.title }}
        </h1>
      </div>
      <UInput
        v-else
        v-model="draftTitle"
        class="w-full"
        placeholder="Question title"
      />
    </div>

    <UCard v-if="isEditing">
      <UFormField
        label="Hint"
        hint="Optional"
        description="Shown before revealing the answer during practice."
      >
        <UTextarea
          v-model="draftHint"
          class="w-full"
          :rows="3"
          placeholder="Optional hint"
        />
      </UFormField>
    </UCard>
    <UAlert
      v-else-if="question.hint"
      color="warning"
      variant="subtle"
      icon="i-lucide-lightbulb"
      :description="question.hint"
    />

    <div
      v-if="isBundled"
      class="prose dark:prose-invert max-w-none"
    >
      <MarkdownContent :content="outputCode" />
      <ul>
        <li
          v-for="(choice, index) in question.choices"
          :key="choice"
          :class="index === question.correctChoice ? 'font-semibold text-success' : ''"
        >
          <code>{{ choice }}</code>
          <span v-if="index === question.correctChoice"> ✓</span>
        </li>
      </ul>
    </div>

    <UCard v-if="isEditing">
      <div class="space-y-5">
        <UFormField
          label="Key points"
          description="One per line. Shown as a checklist after answering — keep each short and specific."
        >
          <UTextarea
            v-model="draftKeyPoints"
            class="w-full"
            :rows="6"
            placeholder="Promise callbacks are microtasks"
          />
        </UFormField>
        <UFormField
          label="Follow-up questions"
          description="Blocks of 'Q: …' then 'A: …', separated by a blank line."
        >
          <UTextarea
            v-model="draftFollowUps"
            class="w-full"
            :rows="6"
            placeholder="Q: Can microtasks starve rendering?&#10;A: Yes — the queue drains completely…"
          />
        </UFormField>
      </div>
    </UCard>
    <template v-else>
      <UCard v-if="question.keyPoints?.length">
        <p class="mb-3 text-sm font-medium text-muted">
          Key points a strong answer covers
        </p>
        <ul class="space-y-1.5 text-sm">
          <li
            v-for="point in question.keyPoints"
            :key="point"
            class="flex gap-2"
          >
            <UIcon
              name="i-lucide-check"
              class="mt-0.5 size-4 shrink-0 text-success"
            />
            <span class="text-highlighted">{{ point }}</span>
          </li>
        </ul>
      </UCard>
    </template>

    <UCard>
      <UFormField
        v-if="isEditing"
        label="Answer"
        description="Markdown supported."
      >
        <UTextarea
          v-model="draftAnswer"
          class="w-full"
          :rows="14"
          placeholder="Write the ideal answer in markdown..."
        />
      </UFormField>
      <template v-else>
        <p class="mb-3 text-sm font-medium text-muted">
          Ideal Answer
        </p>
        <div class="prose dark:prose-invert max-w-none">
          <MarkdownContent
            v-if="question.answer"
            :content="question.answer"
          />
          <p
            v-else
            class="text-sm text-muted"
          >
            No answer content yet.
          </p>
        </div>
      </template>
    </UCard>

    <UCard v-if="!isEditing && question.followUps?.length">
      <p class="mb-3 text-sm font-medium text-muted">
        Likely follow-up questions
      </p>
      <div class="space-y-2">
        <UCollapsible
          v-for="followUp in question.followUps"
          :key="followUp.question"
        >
          <UButton
            color="neutral"
            variant="soft"
            block
            class="justify-between text-left"
            trailing-icon="i-lucide-chevron-down"
          >
            {{ followUp.question }}
          </UButton>
          <template #content>
            <p class="px-3 py-2 text-sm text-muted">
              {{ followUp.answer }}
            </p>
          </template>
        </UCollapsible>
      </div>
    </UCard>

    <UModal v-model:open="showArchiveConfirm">
      <template #content>
        <UCard>
          <p class="font-medium text-highlighted">
            Archive for all users?
          </p>
          <p class="mt-2 text-sm text-muted">
            This hides the question from everyone's library and practice sessions. It can be restored later, and
            existing progress/history is kept. This is different from Mute, which only affects you.
          </p>
          <div class="mt-4 flex justify-end gap-2">
            <UButton
              color="neutral"
              variant="ghost"
              @click="showArchiveConfirm = false"
            >
              Cancel
            </UButton>
            <UButton
              color="warning"
              :loading="isArchiving"
              @click="toggleArchive"
            >
              Archive
            </UButton>
          </div>
        </UCard>
      </template>
    </UModal>
  </div>
</template>
