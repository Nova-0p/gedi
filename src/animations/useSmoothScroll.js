import { useEffect } from 'react'
import Lenis from 'lenis'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

gsap.registerPlugin(ScrollTrigger)

/**
 * Smooth, weighty scrolling for the landing page (Lenis).
 *
 * Lenis eases the scroll position; ScrollTrigger needs to hear about every
 * step so the scroll-linked animations stay in sync. We also let GSAP's
 * ticker drive Lenis, so both libraries update in the same frame.
 *
 * Pass `false` to switch it off (we do for reduced-motion users).
 */
export function useSmoothScroll(enabled = true) {
  useEffect(() => {
    if (!enabled) return

    const lenis = new Lenis({ duration: 1.15, anchors: true })
    lenis.on('scroll', ScrollTrigger.update)

    const onTick = (time) => lenis.raf(time * 1000) // GSAP gives seconds, Lenis wants ms
    gsap.ticker.add(onTick)
    gsap.ticker.lagSmoothing(0)

    return () => {
      gsap.ticker.remove(onTick)
      lenis.destroy()
    }
  }, [enabled])
}
