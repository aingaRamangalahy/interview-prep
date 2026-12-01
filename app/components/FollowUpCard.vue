<script setup lang="ts">
import type { FollowUp } from '~/types'

/** "The interviewer asks next…" — think, then reveal. */
const props = defineProps<{
  followUp: FollowUp
  index?: number
}>()

const revealed = ref(false)

watch(() => props.followUp, () => {
  revealed.value = false
})
</script>

<template>
  <div class="space-y-2 rounded-2xl border border-primary/25 bg-primary/5 p-4">
    <p class="flex items-center gap-2 text-xs font-medium uppercase tracking-wide text-primary">
      <UIcon
        name="i-lucide-message-circle-question"
        class="size-4"
      />
      The interviewer follows up{{ props.index ? ` (${props.index})` : '' }}
    </p>
    <p class="font-medium text-highlighted">
      {{ props.followUp.question }}
    </p>
    <p
      v-if="revealed"
      class="text-sm text-muted"
    >
      {{ props.followUp.answer }}
    </p>
    <UButton
      v-else
      size="sm"
      color="neutral"
      variant="soft"
      icon="i-lucide-eye"
      @click="revealed = true"
    >
      Answer it in your head, then reveal
    </UButton>
  </div>
</template>
