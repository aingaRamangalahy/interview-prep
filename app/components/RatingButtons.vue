<script setup lang="ts">
import type { Rating } from '~/types'
import { formatInterval, RATING_LABELS } from '~/utils/srs'

defineProps<{
  disabled?: boolean
  /** Days until next review for each rating, shown under the label. */
  intervals?: Record<Rating, number>
  /** Rating suggested by the key-points checklist. */
  suggested?: Rating | null
}>()

const emit = defineEmits<{
  rate: [rating: Rating]
}>()

const ratings: Rating[] = ['again', 'hard', 'good', 'easy']
</script>

<template>
  <div class="grid grid-cols-2 gap-2 sm:grid-cols-4">
    <UButton
      v-for="(rating, index) in ratings"
      :key="rating"
      :color="RATING_LABELS[rating].color"
      :variant="suggested === rating ? 'solid' : 'soft'"
      size="lg"
      class="justify-between"
      :class="suggested === rating ? 'ring-2 ring-offset-2 ring-offset-default ring-current' : ''"
      :disabled="disabled"
      :title="RATING_LABELS[rating].description"
      @click="emit('rate', rating)"
    >
      <span class="flex flex-col items-start leading-tight">
        <span class="font-medium">{{ RATING_LABELS[rating].label }}</span>
        <span
          class="text-xs"
          :class="suggested === rating ? 'opacity-80' : 'text-muted'"
        >
          {{ intervals ? `next in ${formatInterval(intervals[rating])}` : RATING_LABELS[rating].description }}
        </span>
      </span>
      <UKbd
        class="hidden sm:inline-flex"
        size="sm"
      >
        {{ index + 1 }}
      </UKbd>
    </UButton>
  </div>
</template>
