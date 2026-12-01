<script setup lang="ts">
/** Where you commit to an answer before seeing the ideal one. */
const text = defineModel<string>({ default: '' })

defineProps<{
  maxSeconds?: number
}>()

const emit = defineEmits<{
  recorded: [durationSeconds: number]
}>()

const textarea = ref<{ textareaRef?: HTMLTextAreaElement } | null>(null)

defineExpose({
  focus: () => textarea.value?.textareaRef?.focus()
})
</script>

<template>
  <div class="space-y-3 rounded-2xl border border-dashed border-default p-4 sm:p-5">
    <div class="flex flex-wrap items-center justify-between gap-2">
      <p class="text-sm font-medium text-highlighted">
        Your answer
      </p>
      <p class="text-xs text-dimmed">
        Type keywords or say it out loud — just commit before you look.
      </p>
    </div>
    <UTextarea
      ref="textarea"
      v-model="text"
      :rows="4"
      autoresize
      :maxrows="12"
      class="w-full"
      placeholder="e.g. single thread, call stack, microtasks drain before the next macrotask…"
    />
    <VoiceRecorder
      :max-seconds="maxSeconds"
      @recorded="emit('recorded', $event)"
    />
  </div>
</template>
