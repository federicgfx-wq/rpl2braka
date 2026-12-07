import { onUnmounted } from 'vue'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

gsap.registerPlugin(ScrollTrigger)

// Optimasi global GSAP untuk perangkat RAM rendah (1GB) & GPU terintegrasi
gsap.config({
  force3D: true,
  nullTargetWarn: false,
})
gsap.ticker.lagSmoothing(500, 33)
ScrollTrigger.config({
  limitCallbacks: true,
  ignoreMobileResize: true,
})

let cachedLowEnd: boolean | null = null

/**
 * Deteksi perangkat dengan RAM/CPU terbatas atau preferensi reduced-motion.
 */
export function isLowEndDevice(): boolean {
  if (cachedLowEnd !== null) return cachedLowEnd
  if (typeof window === 'undefined' || typeof navigator === 'undefined') return false

  const nav = navigator as Navigator & { deviceMemory?: number }
  const lowMemory = typeof nav.deviceMemory === 'number' && nav.deviceMemory <= 2
  const lowCores = typeof navigator.hardwareConcurrency === 'number' && navigator.hardwareConcurrency <= 2
  const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false

  cachedLowEnd = lowMemory || lowCores || reducedMotion
  if (cachedLowEnd && typeof document !== 'undefined') {
    document.documentElement.dataset.lowEnd = 'true'
  }
  return cachedLowEnd
}

/**
 * Composable helper untuk mengelola animasi GSAP di komponen Vue
 * dengan pembersihan otomatis (gsap.context) saat komponen di-unmount.
 */
export function useGsapContext(scopeRef?: () => HTMLElement | null) {
  let ctx: gsap.Context | null = null

  const initGsap = (callback: () => void) => {
    isLowEndDevice()
    const scope = scopeRef ? scopeRef() : undefined
    ctx = gsap.context(callback, scope ?? undefined)
  }

  onUnmounted(() => {
    ctx?.revert()
  })

  return {
    gsap,
    ScrollTrigger,
    initGsap,
  }
}

/**
 * Animasi masuk standar saat elemen di-scroll ke dalam viewport.
 */
export function animateOnScroll(
  targets: gsap.TweenTarget,
  trigger: gsap.DOMTarget,
  options?: {
    y?: number
    duration?: number
    stagger?: number
    delay?: number
  },
) {
  const lowEnd = isLowEndDevice()

  return gsap.from(targets, {
    y: lowEnd ? Math.min(16, options?.y ?? 20) : (options?.y ?? 36),
    opacity: 0,
    duration: lowEnd ? Math.min(0.35, options?.duration ?? 0.35) : (options?.duration ?? 0.75),
    stagger: lowEnd ? Math.min(0.04, options?.stagger ?? 0.04) : (options?.stagger ?? 0.12),
    delay: lowEnd ? 0 : (options?.delay ?? 0),
    ease: 'power2.out',
    force3D: true,
    clearProps: 'transform,opacity',
    scrollTrigger: {
      trigger,
      start: 'top 86%',
      once: true,
    },
  })
}
