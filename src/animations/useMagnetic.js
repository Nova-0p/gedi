import { useEffect, useRef } from 'react'
import gsap from 'gsap'

/**
 * Makes an element lean toward the cursor while it is hovered, and spring
 * back when the cursor leaves. A small touch for the main call-to-action.
 *
 *   const ref = useMagnetic()
 *   <span ref={ref}>…</span>
 */
export function useMagnetic(strength = 0.3) {
  const ref = useRef(null)

  useEffect(() => {
    const element = ref.current
    // Skip on touch screens and for reduced-motion users.
    const canHover = window.matchMedia('(hover: hover) and (pointer: fine)').matches
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (!element || !canHover || reduceMotion) return

    // quickTo creates a function that animates one property very cheaply.
    const moveX = gsap.quickTo(element, 'x', { duration: 0.5, ease: 'power3.out' })
    const moveY = gsap.quickTo(element, 'y', { duration: 0.5, ease: 'power3.out' })

    function onMove(event) {
      const box = element.getBoundingClientRect()
      moveX((event.clientX - (box.left + box.width / 2)) * strength)
      moveY((event.clientY - (box.top + box.height / 2)) * strength)
    }

    function onLeave() {
      moveX(0)
      moveY(0)
    }

    element.addEventListener('pointermove', onMove)
    element.addEventListener('pointerleave', onLeave)
    return () => {
      element.removeEventListener('pointermove', onMove)
      element.removeEventListener('pointerleave', onLeave)
    }
  }, [strength])

  return ref
}
