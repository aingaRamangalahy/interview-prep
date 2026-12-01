<script setup lang="ts">
/**
 * Record yourself answering out loud and play it back. Audio stays in memory
 * in this tab — nothing is uploaded.
 */
const props = defineProps<{
  /** Stop automatically after this many seconds. */
  maxSeconds?: number
}>()

const emit = defineEmits<{
  recorded: [durationSeconds: number]
}>()

const supported = ref(false)
const recording = ref(false)
const seconds = ref(0)
const audioUrl = ref<string | null>(null)
const error = ref<string | null>(null)

let recorder: MediaRecorder | null = null
let stream: MediaStream | null = null
let timer: ReturnType<typeof setInterval> | null = null
let chunks: Blob[] = []

onMounted(() => {
  supported.value = typeof MediaRecorder !== 'undefined' && !!navigator.mediaDevices?.getUserMedia
})

function formatTime(total: number) {
  const m = Math.floor(total / 60)
  const s = total % 60
  return `${m}:${String(s).padStart(2, '0')}`
}

async function start() {
  error.value = null
  try {
    stream = await navigator.mediaDevices.getUserMedia({ audio: true })
  } catch {
    error.value = 'Microphone access was blocked.'
    return
  }

  if (audioUrl.value) URL.revokeObjectURL(audioUrl.value)
  audioUrl.value = null
  chunks = []
  seconds.value = 0

  recorder = new MediaRecorder(stream)
  recorder.ondataavailable = (event) => {
    if (event.data.size) chunks.push(event.data)
  }
  recorder.onstop = () => {
    audioUrl.value = URL.createObjectURL(new Blob(chunks, { type: recorder?.mimeType || 'audio/webm' }))
    stream?.getTracks().forEach(track => track.stop())
    emit('recorded', seconds.value)
  }
  recorder.start()
  recording.value = true

  timer = setInterval(() => {
    seconds.value += 1
    if (props.maxSeconds && seconds.value >= props.maxSeconds) stop()
  }, 1000)
}

function stop() {
  if (timer) clearInterval(timer)
  timer = null
  if (recorder && recorder.state !== 'inactive') recorder.stop()
  recording.value = false
}

function toggle() {
  if (recording.value) stop()
  else start()
}

onBeforeUnmount(() => {
  stop()
  stream?.getTracks().forEach(track => track.stop())
  if (audioUrl.value) URL.revokeObjectURL(audioUrl.value)
})

defineExpose({ stop, recording })
</script>

<template>
  <div
    v-if="supported"
    class="flex flex-wrap items-center gap-3"
  >
    <UButton
      :color="recording ? 'error' : 'neutral'"
      :variant="recording ? 'solid' : 'soft'"
      :icon="recording ? 'i-lucide-square' : 'i-lucide-mic'"
      @click="toggle"
    >
      {{ recording ? `Stop · ${formatTime(seconds)}` : audioUrl ? 'Record again' : 'Answer out loud' }}
    </UButton>
    <audio
      v-if="audioUrl && !recording"
      :src="audioUrl"
      controls
      class="h-9 max-w-full"
    />
    <span
      v-if="error"
      class="text-sm text-error"
    >{{ error }}</span>
  </div>
</template>
