<script setup lang="ts">
const props = defineProps<{
  points: string[]
  /** Points detected in the typed answer (shown as a hint, still editable). */
  detected?: boolean[]
}>()

const checked = defineModel<boolean[]>({ required: true })

function toggle(index: number) {
  const next = [...checked.value]
  next[index] = !next[index]
  checked.value = next
}

const coveredCount = computed(() => checked.value.filter(Boolean).length)
</script>

<template>
  <div class="space-y-3 rounded-2xl border border-default/80 bg-elevated/35 p-4 sm:p-5">
    <div class="flex items-center justify-between gap-3">
      <p class="text-sm font-medium text-highlighted">
        Did your answer cover these?
      </p>
      <span class="font-mono text-xs text-muted">{{ coveredCount }} / {{ props.points.length }}</span>
    </div>
    <ul class="space-y-1.5">
      <li
        v-for="(point, index) in props.points"
        :key="point"
      >
        <button
          type="button"
          class="flex w-full items-start gap-3 rounded-lg px-2 py-1.5 text-left text-sm transition-colors hover:bg-elevated"
          :aria-pressed="!!checked[index]"
          @click="toggle(index)"
        >
          <UIcon
            :name="checked[index] ? 'i-lucide-circle-check' : 'i-lucide-circle'"
            class="mt-0.5 size-4 shrink-0"
            :class="checked[index] ? 'text-success' : 'text-dimmed'"
          />
          <span
            class="flex-1"
            :class="checked[index] ? 'text-highlighted' : 'text-muted'"
          >{{ point }}</span>
          <UBadge
            v-if="props.detected?.[index]"
            size="sm"
            color="success"
            variant="subtle"
          >
            in your answer
          </UBadge>
        </button>
      </li>
    </ul>
  </div>
</template>
