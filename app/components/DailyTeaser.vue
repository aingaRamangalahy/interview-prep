<script setup lang="ts">
/** Small home-page entry point to the shared daily question. */
const { info, result, dailyStreak } = useDailyQuestion()
</script>

<template>
  <NuxtLink
    to="/daily"
    class="group flex items-center gap-3 rounded-2xl border border-default/80 bg-elevated/35 p-4 transition-colors hover:border-primary/35 hover:bg-elevated/60"
  >
    <span class="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
      <UIcon
        :name="result ? (result.correct ? 'i-lucide-check' : 'i-lucide-x') : 'i-lucide-terminal'"
        class="size-5"
      />
    </span>
    <span class="min-w-0 flex-1">
      <span class="block text-sm font-medium text-highlighted">
        Daily question{{ info ? ` #${info.number}` : '' }}
      </span>
      <span class="block text-xs text-muted">
        <template v-if="result">
          {{ result.correct ? 'Solved' : 'Missed' }} in {{ result.seconds }}s{{ dailyStreak > 1 ? ` · 🔥 ${dailyStreak} days` : '' }} — see how others did
        </template>
        <template v-else>
          Predict the output · same for everyone · 1 min
        </template>
      </span>
    </span>
    <UIcon
      name="i-lucide-arrow-right"
      class="size-4 text-muted transition-transform group-hover:translate-x-0.5"
    />
  </NuxtLink>
</template>
