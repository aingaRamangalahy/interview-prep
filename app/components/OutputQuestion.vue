<script setup lang="ts">
import type { Question } from '~/types'

/** "What does this log?" — pick an option, get graded instantly. */
const props = defineProps<{
  question: Question
  /** Hide the explanation (e.g. while a timed mock is still running). */
  hideExplanation?: boolean
  /** Show the solution even if nothing was picked (e.g. skipped in a mock). */
  locked?: boolean
}>()

const selected = defineModel<number | null>({ default: null })

const emit = defineEmits<{
  answered: [correct: boolean]
}>()

const answered = computed(() => selected.value !== null || !!props.locked)
const isCorrect = computed(() => selected.value === props.question.correctChoice)
const codeMarkdown = computed(() => `\`\`\`js\n${props.question.code ?? ''}\n\`\`\``)

function choose(index: number) {
  if (answered.value) return
  selected.value = index
  emit('answered', index === props.question.correctChoice)
}

defineExpose({ choose })

function choiceClass(index: number) {
  if (!answered.value) return 'border-default hover:border-primary/50 hover:bg-elevated/60'
  if (index === props.question.correctChoice) return 'border-success bg-success/10 text-highlighted'
  if (index === selected.value) return 'border-error bg-error/10 text-highlighted'
  return 'border-default opacity-60'
}
</script>

<template>
  <div class="space-y-4">
    <div class="prose dark:prose-invert max-w-none">
      <MarkdownContent :content="codeMarkdown" />
    </div>

    <div class="grid gap-2 sm:grid-cols-2">
      <button
        v-for="(choice, index) in props.question.choices"
        :key="choice"
        type="button"
        class="flex items-center gap-3 rounded-xl border px-4 py-3 text-left font-mono text-sm transition-colors"
        :class="choiceClass(index)"
        :disabled="answered"
        @click="choose(index)"
      >
        <UKbd size="sm">
          {{ index + 1 }}
        </UKbd>
        <span class="flex-1">{{ choice }}</span>
        <UIcon
          v-if="answered && index === props.question.correctChoice"
          name="i-lucide-check"
          class="size-4 text-success"
        />
        <UIcon
          v-else-if="answered && index === selected"
          name="i-lucide-x"
          class="size-4 text-error"
        />
      </button>
    </div>

    <UAlert
      v-if="answered && !props.hideExplanation"
      :color="isCorrect ? 'success' : 'error'"
      variant="subtle"
      :icon="isCorrect ? 'i-lucide-party-popper' : 'i-lucide-circle-x'"
      :title="isCorrect ? 'Correct' : selected === null ? 'Skipped' : 'Not quite'"
    >
      <template #description>
        <div class="prose prose-sm dark:prose-invert max-w-none">
          <MarkdownContent :content="props.question.answer" />
        </div>
      </template>
    </UAlert>
  </div>
</template>
