<script setup lang="ts">
import { onMounted, onUnmounted, ref } from 'vue'

const emit = defineEmits<{
  complete: []
}>()

const canvasRef = ref<HTMLCanvasElement | null>(null)
const phase = ref<'solar' | 'warning' | 'blackhole' | 'explode'>('solar')
let rafId = 0

interface ExplosionParticle {
  x: number
  y: number
  vx: number
  vy: number
  r: number
  life: number
  color: string
}

const skillPlanets = [
  { label: 'HTML5', orbit: 54, speed: 1.6, r: 6.5, color: '#f8fafc', angle: 0.4 },
  { label: 'Python', orbit: 86, speed: -1.2, r: 8, color: '#c084fc', angle: 2.0 },
  { label: 'Three.js', orbit: 120, speed: 0.9, r: 8.5, color: '#a855f7', angle: 3.9 },
  { label: 'UI/UX', orbit: 154, speed: -0.7, r: 7, color: '#e879f9', angle: 5.3 },
]

const TILT_RAD = -0.14
const COS_TILT = Math.cos(TILT_RAD)
const SIN_TILT = Math.sin(TILT_RAD)

class RelativisticParticle {
  zone = 0
  r = 60
  angle = 0
  speed = 0.02
  turbPhase = 0
  turbSpeed = 0.03
  rawHOffset = 0
  size = 1.5
  twinklePhase = 0
  twinkleSpeed = 0.05
  rgb = '255, 255, 255'
  px = 0
  py = 0
  vx = 0
  vy = 0
  brightness = 1
  isForeground = false
  streakLen = 0

  constructor(rs: number) {
    const zRand = Math.random()
    this.zone = zRand < 0.62 ? 0 : zRand < 0.86 ? 1 : 2
    const rRatio = Math.pow(Math.random(), 0.55)
    this.r = rs * 1.08 + rRatio * (rs * 3.8)
    this.angle = Math.random() * Math.PI * 2
    this.speed = (0.028 / Math.sqrt(this.r / rs)) * (0.85 + Math.random() * 0.32)
    this.turbPhase = Math.random() * Math.PI * 2
    this.turbSpeed = Math.random() * 0.04 + 0.02
    const taper = Math.max(0.18, 1 - this.r / (rs * 4.6))
    this.rawHOffset = (Math.random() - 0.5) * 22 * taper
    this.size = Math.random() * 2.0 + 1.0
    this.twinklePhase = Math.random() * Math.PI * 2
    this.twinkleSpeed = Math.random() * 0.09 + 0.03

    const c = Math.random()
    this.rgb =
      c > 0.52
        ? '255, 255, 255'
        : c > 0.22
          ? '226, 232, 240'
          : c > 0.08
            ? '248, 250, 252'
            : '216, 180, 254'
  }

  update() {
    this.angle = (this.angle + this.speed) % (Math.PI * 2)
    this.twinklePhase += this.twinkleSpeed
    this.turbPhase += this.turbSpeed
  }

  compute(cx: number, cy: number, rs: number) {
    const cosA = Math.cos(this.angle)
    const sinA = Math.sin(this.angle)
    const turbR = this.r + Math.sin(this.turbPhase) * (rs * 0.05)

    let u = 0
    let v = 0
    if (this.zone === 0) {
      u = cosA * turbR
      const dopplerSpread = cosA < 0 ? 1.45 : 0.85
      v = sinA * (turbR * 0.26) + this.rawHOffset * dopplerSpread
      this.brightness = Math.min(2.2, Math.max(0.38, 1.0 - cosA * 0.52))
      this.isForeground = sinA >= -0.05
      this.streakLen = this.speed * turbR * 1.1
    } else if (this.zone === 1) {
      const archR = rs * 1.42 + (turbR - rs) * 0.68
      u = cosA * archR
      v = -Math.abs(sinA) * (archR * 0.84) + this.rawHOffset * 0.45
      this.isForeground = false
      this.brightness = Math.min(1.8, Math.sin(this.angle) * 0.75 + 0.45)
      this.streakLen = this.speed * archR * 0.8
    } else {
      const arcR = rs * 1.28 + (turbR - rs) * 0.38
      u = cosA * arcR
      v = Math.abs(sinA) * (arcR * 0.58) + this.rawHOffset * 0.35
      this.isForeground = false
      this.brightness = 0.85
      this.streakLen = this.speed * arcR * 0.65
    }

    this.px = cx + (u * COS_TILT - v * SIN_TILT)
    this.py = cy + (u * SIN_TILT + v * COS_TILT)
    const du = -sinA * turbR * this.speed
    const dv = cosA * turbR * 0.26 * this.speed
    this.vx = du * COS_TILT - dv * SIN_TILT
    this.vy = du * SIN_TILT + dv * COS_TILT
  }

  draw(ctx: CanvasRenderingContext2D, width: number, height: number, rs: number) {
    if (this.px < 0 || this.px > width || this.py < 0 || this.py > height) return
    const twinkle = Math.sin(this.twinklePhase) * 0.25 + 0.75
    const outerR = rs * 3.3
    const maxR = rs * 4.6
    const fade = this.r > outerR ? Math.max(0, 1.0 - (this.r - outerR) / (maxR - outerR)) : 1.0
    const alpha = Math.max(0, Math.min(1.0, this.brightness * twinkle * 0.9 * fade))
    if (alpha <= 0.02) return

    ctx.beginPath()
    ctx.arc(this.px, this.py, this.size, 0, Math.PI * 2)
    ctx.fillStyle = `rgba(${this.rgb}, ${alpha.toFixed(2)})`
    ctx.fill()

    if (this.streakLen > 1.2) {
      const streakScale = 4.2
      ctx.beginPath()
      ctx.moveTo(this.px, this.py)
      ctx.lineTo(this.px - this.vx * streakScale, this.py - this.vy * streakScale)
      ctx.strokeStyle = `rgba(${this.rgb}, ${(alpha * 0.75).toFixed(2)})`
      ctx.lineWidth = this.size * 0.85
      ctx.stroke()
    }
  }
}

onMounted(() => {
  const canvas = canvasRef.value
  if (!canvas) return
  const ctx = canvas.getContext('2d')
  if (!ctx) return

  const width = Math.max(320, window.innerWidth)
  const height = Math.max(320, window.innerHeight)
  const dpr = Math.min(window.devicePixelRatio || 1, 1.5)
  canvas.width = width * dpr
  canvas.height = height * dpr
  ctx.scale(dpr, dpr)

  const cx = width / 2
  const cy = height / 2
  const scaleFactor = Math.min(width / 680, height / 400) * 1.15
  const baseRs = Math.max(46, Math.min(76, Math.min(width, height) * 0.12))

  const bhParticles = Array.from(
    { length: width < 820 ? 280 : 420 },
    () => new RelativisticParticle(baseRs),
  )
  const explosionParticles: ExplosionParticle[] = []
  let exploded = false
  const startTime = performance.now()

  const drawGrid = () => {
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.055)'
    ctx.lineWidth = 1
    const step = 34
    for (let x = 0; x <= width; x += step) {
      ctx.beginPath()
      ctx.moveTo(x, 0)
      ctx.lineTo(x, height)
      ctx.stroke()
    }
    for (let y = 0; y <= height; y += step) {
      ctx.beginPath()
      ctx.moveTo(0, y)
      ctx.lineTo(width, y)
      ctx.stroke()
    }
  }

  const drawSolarSystem = (elapsedSec: number, absorbProgress = 0) => {
    const shrink = Math.max(0, 1 - absorbProgress)
    if (shrink <= 0.01) return

    const sunR = 36 * scaleFactor * shrink
    const sunGrad = ctx.createRadialGradient(cx, cy, 2, cx, cy, sunR)
    sunGrad.addColorStop(0, '#ffffff')
    sunGrad.addColorStop(0.45, '#c084fc')
    sunGrad.addColorStop(1, 'rgba(139, 92, 246, 0)')
    ctx.fillStyle = sunGrad
    ctx.beginPath()
    ctx.arc(cx, cy, sunR, 0, Math.PI * 2)
    ctx.fill()

    skillPlanets.forEach((p) => {
      const orbR = p.orbit * scaleFactor * shrink
      ctx.strokeStyle = `rgba(192, 132, 252, ${(0.28 * shrink).toFixed(2)})`
      ctx.lineWidth = 1.2
      ctx.beginPath()
      ctx.ellipse(cx, cy, orbR, orbR * 0.54, -0.1, 0, Math.PI * 2)
      ctx.stroke()

      // Saat tersedot, planet berputar makin cepat masuk ke pusat blackhole
      const spiralSpin = absorbProgress * 6.5 * (p.speed >= 0 ? 1 : -1)
      const ang = p.angle + elapsedSec * p.speed + spiralSpin
      const px = cx + Math.cos(ang) * orbR
      const py = cy + Math.sin(ang) * (orbR * 0.54)
      const pr = p.r * Math.max(0.4, scaleFactor * 0.85) * shrink

      ctx.fillStyle = p.color
      ctx.beginPath()
      ctx.arc(px, py, pr, 0, Math.PI * 2)
      ctx.fill()

      if (shrink > 0.35) {
        ctx.fillStyle = `rgba(248, 250, 252, ${(0.92 * shrink).toFixed(2)})`
        ctx.font = '600 12px monospace'
        ctx.textAlign = 'center'
        ctx.fillText(p.label, px, py - pr - 7)
      }
    })
  }

  const spawnExplosion = () => {
    if (exploded) return
    exploded = true
    for (let i = 0; i < 95; i++) {
      const a = Math.random() * Math.PI * 2
      const spd = (3.5 + Math.random() * 11) * scaleFactor
      explosionParticles.push({
        x: cx,
        y: cy,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        r: (2.5 + Math.random() * 6.5) * scaleFactor,
        life: 1,
        color: i % 3 === 0 ? '#ffffff' : i % 2 === 0 ? '#c084fc' : '#8b5cf6',
      })
    }
  }

  const drawHabibBlackHole = (progress: number) => {
    const s = Math.min(1, progress)
    const rs = baseRs * s
    if (rs <= 2) return

    // 1. Background Plasma Arches (dari hero-editorial.js)
    ctx.save()
    ctx.translate(cx, cy)
    ctx.rotate(TILT_RAD)

    const maxArchR = rs * 2.34
    const archGrad = ctx.createLinearGradient(-maxArchR, 0, maxArchR, 0)
    archGrad.addColorStop(0.0, 'transparent')
    archGrad.addColorStop(0.08, 'rgba(255, 255, 255, 0.45)')
    archGrad.addColorStop(0.3, 'rgba(255, 255, 255, 0.75)')
    archGrad.addColorStop(0.7, 'rgba(226, 232, 240, 0.6)')
    archGrad.addColorStop(0.92, 'rgba(168, 85, 247, 0.25)')
    archGrad.addColorStop(1.0, 'transparent')

    for (let k = 0; k < 6; k++) {
      const frac = k / 5
      const curR = rs * 1.16 + frac * (rs * 1.18)
      const strokeW = 4 + (1 - Math.abs(frac - 0.45) * 1.8) * 14
      ctx.beginPath()
      ctx.ellipse(0, 0, curR, curR * 0.86, 0, Math.PI, Math.PI * 2, false)
      ctx.strokeStyle = archGrad
      ctx.lineWidth = Math.max(2, strokeW)
      ctx.stroke()
    }

    for (let j = 0; j < 4; j++) {
      const frac = j / 3
      const diskR = rs * 1.25 + frac * (rs * 3.2)
      const strokeW = 5 + (1 - frac) * 12
      const alpha = 0.18 + (1 - frac) * 0.35
      ctx.beginPath()
      ctx.ellipse(0, 0, diskR, diskR * 0.24, 0, Math.PI, Math.PI * 2, false)
      ctx.strokeStyle = `rgba(226, 232, 240, ${alpha.toFixed(2)})`
      ctx.lineWidth = strokeW
      ctx.stroke()
    }
    ctx.restore()

    // 2. Update & Draw Background Particles
    for (const pt of bhParticles) {
      pt.update()
      pt.compute(cx, cy, rs)
      if (!pt.isForeground) pt.draw(ctx, width, height, rs)
    }

    // 3. Singularity Core (Event Horizon + Photon Ring)
    ctx.save()
    ctx.translate(cx, cy)
    ctx.rotate(TILT_RAD)
    for (let m = 0; m < 4; m++) {
      const frac = m / 3
      const arcR = rs * 1.22 + frac * (rs * 0.42)
      const strokeW = 4 + (1 - frac) * 8
      const alpha = 0.25 + (1 - frac) * 0.45
      ctx.beginPath()
      ctx.ellipse(0, 0, arcR, arcR * 0.54, 0, 0, Math.PI, false)
      ctx.strokeStyle = `rgba(255, 255, 255, ${alpha.toFixed(2)})`
      ctx.lineWidth = strokeW
      ctx.stroke()
    }
    ctx.restore()

    ctx.beginPath()
    ctx.arc(cx, cy, rs * 1.05, 0, Math.PI * 2)
    ctx.strokeStyle = '#ffffff'
    ctx.lineWidth = 2.4
    ctx.stroke()

    ctx.beginPath()
    ctx.arc(cx, cy, rs * 1.02, 0, Math.PI * 2)
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.7)'
    ctx.lineWidth = 1.2
    ctx.stroke()

    ctx.beginPath()
    ctx.arc(cx, cy, rs, 0, Math.PI * 2)
    ctx.fillStyle = '#000000'
    ctx.fill()

    // 4. Foreground Plasma Disk & Equatorial Beam
    ctx.save()
    ctx.translate(cx, cy)
    ctx.rotate(TILT_RAD)

    const maxDiskR = rs * 4.4
    const diskGrad = ctx.createLinearGradient(-maxDiskR, 0, maxDiskR, 0)
    diskGrad.addColorStop(0.0, 'transparent')
    diskGrad.addColorStop(0.06, 'rgba(255, 255, 255, 0.85)')
    diskGrad.addColorStop(0.25, 'rgba(255, 255, 255, 0.98)')
    diskGrad.addColorStop(0.5, 'rgba(255, 255, 255, 0.85)')
    diskGrad.addColorStop(0.85, 'rgba(203, 213, 225, 0.35)')
    diskGrad.addColorStop(1.0, 'transparent')

    for (let i = 0; i < 7; i++) {
      const frac = i / 6
      const curR = rs * 1.08 + frac * (maxDiskR - rs * 1.08)
      const strokeW = 4 + (1 - frac) * 16
      ctx.beginPath()
      ctx.ellipse(0, 0, curR, curR * 0.25, 0, 0, Math.PI, false)
      ctx.strokeStyle = diskGrad
      ctx.lineWidth = Math.max(1.8, strokeW)
      ctx.stroke()
    }

    ctx.beginPath()
    ctx.moveTo(-maxDiskR * 0.95, 0)
    ctx.quadraticCurveTo(-rs * 1.2, 10, 0, 8)
    ctx.quadraticCurveTo(rs * 1.2, 8, maxDiskR * 0.85, 0)
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.95)'
    ctx.lineWidth = 5
    ctx.stroke()
    ctx.restore()

    // 5. Foreground Particles
    for (const pt of bhParticles) {
      if (pt.isForeground) pt.draw(ctx, width, height, rs)
    }
  }

  const render = (now: number) => {
    const elapsedMs = now - startTime
    const elapsedSec = elapsedMs / 1000

    ctx.fillStyle = '#030306'
    ctx.fillRect(0, 0, width, height)
    drawGrid()

    if (elapsedMs < 1050) {
      phase.value = 'solar'
      drawSolarSystem(elapsedSec, 0)
    } else if (elapsedMs < 1750) {
      phase.value = 'warning'
      drawSolarSystem(elapsedSec, 0)
    } else if (elapsedMs < 3650) {
      phase.value = 'blackhole'
      const bhOpen = Math.min(1, (elapsedMs - 1750) / 480)
      // Tata surya tersedot masuk ke dalam blackhole setelah warning
      const absorbProgress = Math.min(1, (elapsedMs - 1750) / 1150)
      drawHabibBlackHole(bhOpen)
      drawSolarSystem(elapsedSec, absorbProgress * absorbProgress)
    } else if (elapsedMs < 4350) {
      phase.value = 'explode'
      const ep = (elapsedMs - 3650) / 700
      spawnExplosion()

      // Blackhole menyusut lalu meledak dengan shockwave + partikel supernova
      if (ep < 0.25) {
        drawHabibBlackHole(1 - ep * 3.5)
      }

      const waveR = ep * Math.max(width, height) * 0.72
      ctx.strokeStyle = `rgba(216, 180, 254, ${Math.max(0, 1 - ep).toFixed(2)})`
      ctx.lineWidth = Math.max(1.5, (1 - ep) * 10)
      ctx.beginPath()
      ctx.arc(cx, cy, waveR, 0, Math.PI * 2)
      ctx.stroke()

      explosionParticles.forEach((pt) => {
        pt.x += pt.vx
        pt.y += pt.vy
        pt.life = Math.max(0, pt.life - 0.022)
        ctx.globalAlpha = pt.life
        ctx.fillStyle = pt.color
        ctx.beginPath()
        ctx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2)
        ctx.fill()
      })
      ctx.globalAlpha = 1
    } else {
      emit('complete')
      return
    }

    rafId = requestAnimationFrame(render)
  }

  rafId = requestAnimationFrame(render)
})

onUnmounted(() => {
  cancelAnimationFrame(rafId)
})
</script>

<template>
  <div class="habib-intro-wrap" :class="`phase-${phase}`">
    <canvas ref="canvasRef" class="habib-intro-canvas"></canvas>

    <div v-if="phase === 'solar'" class="habib-overlay-tag">
      SKILL SOLAR SYSTEM INITIALIZED
    </div>

    <div v-else-if="phase === 'warning'" class="habib-warning-banner">
      <span class="warn-badge">WARNING</span>
      <strong>SYSTEM DESTABILIZED · COLLAPSING INTO BLACK HOLE</strong>
    </div>

    <div v-else-if="phase === 'blackhole'" class="habib-overlay-tag habib-overlay-bh">
      ABSORBING SOLAR SYSTEM · RELEASING BLACK HOLE
    </div>

    <div v-else class="habib-overlay-tag habib-overlay-bh">
      SINGULARITY SUPERNOVA!
    </div>
  </div>
</template>

<style scoped>
.habib-intro-wrap {
  position: relative;
  width: 100vw;
  height: 100vh;
  overflow: hidden;
  background: #030306;
}

.habib-intro-wrap.phase-warning {
  animation: habib-warn-shake 0.14s infinite;
}

@keyframes habib-warn-shake {
  0%,
  100% {
    transform: translate(0, 0);
  }
  25% {
    transform: translate(-3px, 2px);
  }
  75% {
    transform: translate(3px, -2px);
  }
}

.habib-intro-canvas {
  display: block;
  width: 100%;
  height: 100%;
}

.habib-overlay-tag {
  position: absolute;
  left: 50%;
  bottom: 20px;
  transform: translateX(-50%);
  padding: 0.36rem 0.95rem;
  border-radius: 999px;
  background: rgba(0, 0, 0, 0.78);
  border: 1px solid rgba(192, 132, 252, 0.45);
  font-family: var(--font-mono);
  font-size: 0.76rem;
  font-weight: 700;
  letter-spacing: 0.12em;
  color: #e9d5ff;
  white-space: nowrap;
}

.habib-overlay-bh {
  border-color: rgba(255, 255, 255, 0.45);
  color: #ffffff;
}

.habib-warning-banner {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 0.65rem;
  padding: 1rem;
  background: radial-gradient(circle, rgba(239, 68, 68, 0.22), rgba(0, 0, 0, 0.65));
  text-align: center;
}

.warn-badge {
  padding: 0.3rem 0.9rem;
  border-radius: 4px;
  background: #ef4444;
  color: #ffffff;
  font-family: var(--font-mono);
  font-size: 0.82rem;
  font-weight: 800;
  letter-spacing: 0.18em;
}

.habib-warning-banner strong {
  font-family: var(--font-mono);
  font-size: clamp(0.85rem, 2.2vw, 1.1rem);
  color: #fecaca;
  letter-spacing: 0.08em;
}
</style>
