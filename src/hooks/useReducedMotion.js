import { useMediaQuery } from './useMediaQuery.js'

/**
 * True when the person has asked their device for less motion.
 * We use it to switch off smooth scrolling, parallax and looping animation.
 */
export function useReducedMotion() {
  return useMediaQuery('(prefers-reduced-motion: reduce)')
}
