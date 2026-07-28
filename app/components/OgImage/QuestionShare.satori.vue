<script setup lang="ts">
withDefaults(defineProps<{
  title?: string
  eyebrow?: string
  siteName?: string
  siteUrl?: string
}>(), {
  title: 'Interview question',
  eyebrow: 'JavaScript · Medium',
  siteName: 'javascriptinterview.dev',
  siteUrl: 'javascriptinterview.dev'
})
</script>

<template>
  <div
    style="display:flex;height:100%;width:100%;background:linear-gradient(145deg,#0a0a0a 0%,#171717 55%,#0f0f0f 100%);color:#ffffff;padding:48px;"
  >
    <div
      style="display:flex;flex-direction:column;justify-content:space-between;height:100%;width:100%;border:1px solid rgba(255,255,255,0.12);border-radius:32px;padding:48px 52px;background:linear-gradient(180deg,rgba(255,255,255,0.06) 0%,rgba(255,255,255,0.02) 100%);"
    >
      <div style="display:flex;align-items:center;justify-content:space-between;">
        <div style="display:flex;align-items:center;gap:16px;">
          <div
            style="display:flex;width:52px;height:52px;align-items:center;justify-content:center;border-radius:14px;background-color:#ffffff;"
          >
            <img
              src="/logo.svg"
              width="36"
              height="36"
              style="width:36px;height:36px;"
            >
          </div>
          <div style="display:flex;flex-direction:column;gap:2px;">
            <div style="font-size:24px;font-weight:600;color:#ffffff;">
              {{ siteName }}
            </div>
            <div style="font-size:16px;font-weight:500;color:rgba(255,255,255,0.45);">
              Interview practice
            </div>
          </div>
        </div>
        <div
          style="display:flex;align-items:center;border-radius:999px;border:1px solid rgba(255,255,255,0.14);padding:10px 18px;font-size:16px;font-weight:500;color:rgba(255,255,255,0.7);"
        >
          Question
        </div>
      </div>

      <div style="display:flex;flex-direction:column;gap:22px;max-width:980px;">
        <div
          v-if="eyebrow"
          style="font-size:20px;font-weight:500;letter-spacing:0.16em;text-transform:uppercase;color:rgba(255,255,255,0.5);"
        >
          {{ eyebrow }}
        </div>
        <div style="font-size:54px;font-weight:600;line-height:1.12;color:#ffffff;">
          {{ title }}
        </div>
      </div>

      <div style="display:flex;align-items:center;justify-content:space-between;">
        <div style="font-size:20px;font-weight:500;color:rgba(255,255,255,0.55);">
          {{ siteUrl }}
        </div>
        <div style="display:flex;align-items:center;gap:10px;font-size:18px;color:rgba(255,255,255,0.4);">
          <div style="width:8px;height:8px;border-radius:999px;background-color:#ffffff;" />
          Spaced repetition
        </div>
      </div>
    </div>
  </div>
</template>
