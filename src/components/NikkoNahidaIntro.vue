<script setup lang="ts">
import { onMounted, onUnmounted, ref } from 'vue'
import nahidaWink from '@/assets/spesialCard/nahida_wink.png'

const emit = defineEmits<{
  complete: []
}>()

const phase = ref<'search' | 'found'>('search')
const worldX = ref(240)
const worldY = ref(120)
const worldZoom = ref(1)
const handsScale = ref(1)
let rafId = 0
let doneTimer = 0

onMounted(() => {
  const start = performance.now()
  const spanX = Math.max(220, window.innerWidth * 0.35)
  const spanY = Math.max(140, window.innerHeight * 0.25)

  const tick = (now: number) => {
    const elapsed = now - start

    if (elapsed < 1650) {
      phase.value = 'search'
      const p = elapsed / 1650
      // Kamera menyapu dunia penuh mencari Nahida sambil zoom in/out
      worldX.value = Math.cos(p * Math.PI * 2.2) * spanX * (1 - p * 0.45)
      worldY.value = Math.sin(p * Math.PI * 1.8) * spanY * (1 - p * 0.45)
      worldZoom.value = 1 + Math.sin(p * Math.PI * 2.5) * 0.14 + p * 0.16
      handsScale.value = 1 + Math.sin(p * Math.PI * 2.5) * 0.04
      rafId = requestAnimationFrame(tick)
    } else if (elapsed < 2750) {
      phase.value = 'found'
      const fp = (elapsed - 1650) / 1100
      const ease = 1 - Math.pow(1 - Math.min(1, fp * 2.4), 3)
      // Kamera mengunci ke Nahida di tengah lalu terus nge-zoom
      worldX.value = worldX.value * (1 - ease)
      worldY.value = worldY.value * (1 - ease)
      worldZoom.value = 1.16 + fp * 0.65
      handsScale.value = 1 + fp * 0.1
      rafId = requestAnimationFrame(tick)
    }
  }

  rafId = requestAnimationFrame(tick)
  doneTimer = window.setTimeout(() => {
    emit('complete')
  }, 2950)
})

onUnmounted(() => {
  cancelAnimationFrame(rafId)
  clearTimeout(doneTimer)
})
</script>

<template>
  <div class="nikko-intro-wrap" :class="`phase-${phase}`">
    <!-- Dunia Full-Page yang disapu oleh kamera saat mencari -->
    <div
      class="nikko-world-stage"
      :style="{
        transform: `translate3d(${worldX}px, ${worldY}px, 0) scale(${worldZoom})`,
      }"
    >
      <div class="sunbeam s-beam-1" aria-hidden="true"></div>
      <div class="sunbeam s-beam-2" aria-hidden="true"></div>

      <span class="firefly f1" aria-hidden="true"></span>
      <span class="firefly f2" aria-hidden="true"></span>
      <span class="firefly f3" aria-hidden="true"></span>
      <span class="firefly f4" aria-hidden="true"></span>
      <span class="firefly f5" aria-hidden="true"></span>
      <span class="firefly f6" aria-hidden="true"></span>

      <!-- Jamur / rumput siluet hutan -->
      <div class="forest-floor" aria-hidden="true"></div>

      <!-- Nahida Wink berada di dunia dan ikut ter-pan/ter-zoom kamera -->
      <div class="nahida-target-wrap" :class="{ visible: phase === 'found' }">
        <div class="nahida-shutter-flash" aria-hidden="true"></div>
        <img :src="nahidaWink" alt="Nahida Wink" class="nahida-wink-img" />
      </div>
    </div>

    <!-- Bingkai tangan L full-screen -->
    <div
      class="hands-viewfinder"
      :style="{
        transform: `scale(${handsScale})`,
      }"
    >
      <div class="viewfinder-box" :class="{ locked: phase === 'found' }"></div>

      <svg class="vf-hand vf-hand-tl" viewBox="0 0 220 150" fill="none" aria-hidden="true">
        <g transform="translate(0, 150) scale(1, -1)">
          <path
            d="M8 78 L66 72 C76 66, 84 52, 98 44 C112 36, 122 24, 126 12 C131 6, 139 8, 138 18 C137 32, 128 45, 114 55 L196 55 C208 55, 209 69, 197 71 L142 74 C147 80, 145 89, 137 91 C141 97, 138 105, 131 107 C134 113, 130 120, 122 122 C116 127, 94 128, 72 126 L8 134 Z"
            fill="#fde6d8"
            stroke="#3b2618"
            stroke-width="2.6"
            stroke-linecap="round"
            stroke-linejoin="round"
          />
          <ellipse cx="195" cy="61" rx="7" ry="3.4" fill="#fff5f0" stroke="#3b2618" stroke-width="1.6" />
          <ellipse cx="131" cy="14" rx="3.2" ry="6.2" transform="rotate(18 131 14)" fill="#fff5f0" stroke="#3b2618" stroke-width="1.6" />
          <path d="M164 58 V68 M168 58 V68 M122 36 L128 40 M131 74 C131 80, 131 86, 129 91 M127 91 C127 97, 126 102, 124 107 M74 84 V116" stroke="#8c5a3c" stroke-width="1.5" stroke-linecap="round" />
        </g>
      </svg>

      <svg class="vf-hand vf-hand-br" viewBox="0 0 220 150" fill="none" aria-hidden="true">
        <g transform="translate(220, 0) scale(-1, 1)">
          <path
            d="M8 78 L66 72 C76 66, 84 52, 98 44 C112 36, 122 24, 126 12 C131 6, 139 8, 138 18 C137 32, 128 45, 114 55 L196 55 C208 55, 209 69, 197 71 L142 74 C147 80, 145 89, 137 91 C141 97, 138 105, 131 107 C134 113, 130 120, 122 122 C116 127, 94 128, 72 126 L8 134 Z"
            fill="#fde6d8"
            stroke="#3b2618"
            stroke-width="2.6"
            stroke-linecap="round"
            stroke-linejoin="round"
          />
          <ellipse cx="195" cy="61" rx="7" ry="3.4" fill="#fff5f0" stroke="#3b2618" stroke-width="1.6" />
          <ellipse cx="131" cy="14" rx="3.2" ry="6.2" transform="rotate(18 131 14)" fill="#fff5f0" stroke="#3b2618" stroke-width="1.6" />
          <path d="M164 58 V68 M168 58 V68 M122 36 L128 40 M131 74 C131 80, 131 86, 129 91 M127 91 C127 97, 126 102, 124 107 M74 84 V116" stroke="#8c5a3c" stroke-width="1.5" stroke-linecap="round" />
        </g>
      </svg>
    </div>

    <div class="nikko-hud-tag" :class="{ locked: phase === 'found' }">
      {{ phase === 'search' ? 'MENCARI TARGET...' : 'TARGET DITEMUKAN!' }}
    </div>
  </div>
</template>

<style scoped>
.nikko-intro-wrap {
  position: relative;
  width: 100vw;
  height: 100vh;
  overflow: hidden;
  display: flex;
  align-items: center;
  justify-content: center;
  background: #06150f;
}

.nikko-world-stage {
  position: absolute;
  inset: -35vh -35vw;
  display: flex;
  align-items: center;
  justify-content: center;
  background: radial-gradient(circle at 50% 45%, #235941 0%, #0f2c20 48%, #05110c 100%);
  will-change: transform;
}

.sunbeam {
  position: absolute;
  top: -10%;
  width: 24vw;
  height: 130%;
  background: linear-gradient(180deg, rgba(167, 243, 208, 0.14), transparent 78%);
  transform: rotate(18deg);
  pointer-events: none;
}

.s-beam-1 { left: 26%; }
.s-beam-2 { right: 24%; transform: rotate(-12deg); opacity: 0.7; }

.forest-floor {
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  height: 36%;
  background: linear-gradient(180deg, transparent, rgba(5, 17, 12, 0.85));
  pointer-events: none;
}

.firefly {
  position: absolute;
  width: 11px;
  height: 11px;
  border-radius: 50%;
  background: #a7f3d0;
  animation: firefly-float 3s ease-in-out infinite alternate;
}

.f1 { top: 30%; left: 24%; }
.f2 { top: 36%; right: 26%; animation-delay: 0.4s; }
.f3 { bottom: 32%; left: 32%; animation-delay: 0.8s; }
.f4 { bottom: 28%; right: 30%; animation-delay: 1.1s; }
.f5 { top: 24%; left: 52%; animation-delay: 0.6s; }
.f6 { bottom: 36%; left: 60%; animation-delay: 1.4s; }

@keyframes firefly-float {
  from {
    transform: translateY(0) scale(0.8);
    opacity: 0.45;
  }
  to {
    transform: translateY(-22px) scale(1.25);
    opacity: 1;
  }
}

.nahida-target-wrap {
  position: relative;
  z-index: 2;
  opacity: 0.18;
  transform: scale(0.82);
  transition: opacity 0.25s ease, transform 0.35s cubic-bezier(0.22, 1, 0.36, 1);
}

.nahida-target-wrap.visible {
  opacity: 1;
  transform: scale(1);
}

.nahida-wink-img {
  width: clamp(190px, 24vw, 260px);
  height: auto;
  display: block;
}

.nahida-shutter-flash {
  position: absolute;
  inset: -40px;
  border-radius: 50%;
  background: radial-gradient(circle, rgba(167, 243, 208, 0.6), transparent 68%);
  opacity: 0;
  pointer-events: none;
}

.nahida-target-wrap.visible .nahida-shutter-flash {
  animation: shutter-pop 0.55s ease-out;
}

@keyframes shutter-pop {
  0% {
    opacity: 1;
    transform: scale(0.5);
  }
  100% {
    opacity: 0;
    transform: scale(1.6);
  }
}

.hands-viewfinder {
  position: absolute;
  inset: 0;
  z-index: 3;
  width: 100vw;
  height: 100vh;
  pointer-events: none;
  will-change: transform;
}

.viewfinder-box {
  position: absolute;
  inset: clamp(28px, 6vh, 56px) clamp(28px, 6vw, 72px);
  border: 2px dashed rgba(167, 243, 208, 0.45);
  border-radius: 18px;
  transition: border-color 0.2s ease;
}

.viewfinder-box.locked {
  border-style: solid;
  border-color: #6ee7b7;
}

.vf-hand {
  position: absolute;
  width: clamp(160px, 24vw, 240px);
  height: auto;
  filter: drop-shadow(0 10px 20px rgba(0, 0, 0, 0.4));
}

.vf-hand-tl {
  top: clamp(8px, 2.5vh, 24px);
  left: clamp(8px, 2.5vw, 24px);
}

.vf-hand-br {
  bottom: clamp(8px, 2.5vh, 24px);
  right: clamp(8px, 2.5vw, 24px);
}

.nikko-hud-tag {
  position: absolute;
  left: 50%;
  bottom: 24px;
  transform: translateX(-50%);
  z-index: 4;
  padding: 0.42rem 1.05rem;
  border-radius: 999px;
  background: rgba(5, 17, 12, 0.85);
  border: 1px solid rgba(110, 231, 183, 0.45);
  font-family: var(--font-mono);
  font-size: 0.8rem;
  font-weight: 700;
  letter-spacing: 0.14em;
  color: #a7f3d0;
  white-space: nowrap;
}

.nikko-hud-tag.locked {
  border-color: #34d399;
  color: #ffffff;
  background: rgba(16, 185, 129, 0.28);
}
</style>
