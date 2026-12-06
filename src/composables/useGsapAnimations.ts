import { onUnmounted } from 'vue'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

gsap.registerPlugin(ScrollTrigger)

/**
 * Composable helper untuk mengelola animasi GSAP di komponen Vue
 * dengan pembersihan otomatis (gsap.context) saat komponen di-unmount.
 */
export function useGsapContext(scopeRef?: () => HTMLElement | null) {
  let ctx: gsap.Context | null = null

  const initGsap = (callback: () => void) => {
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
  return gsap.from(targets, {
    y: options?.y ?? 36,
    opacity: 0,
    duration: options?.duration ?? 0.75,
    stagger: options?.stagger ?? 0.12,
    delay: options?.delay ?? 0,
    ease: 'power3.out',
    clearProps: 'transform,opacity',
    scrollTrigger: {
      trigger,
      start: 'top 84%',
      once: true,
    },
  })
}
