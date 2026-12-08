import { useEffect } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { story } from './story.js'

gsap.registerPlugin(ScrollTrigger)

/**
 * Connects scrolling to the story.
 *
 * While `sectionRef` is on screen, ScrollTrigger reports how far through it
 * we have scrolled (0 → 1). We store that in `story.progress` for the 3D
 * scene, and call `onProgress` so the page can update its live numbers.
 */
export function useStoryScroll(sectionRef, onProgress) {
  useEffect(() => {
    const trigger = ScrollTrigger.create({
      trigger: sectionRef.current,
      start: 'top top',
      end: 'bottom bottom',
      onUpdate: (self) => {
        story.progress = self.progress
        onProgress(self.progress)
      },
    })

    // Run once now so the numbers are right before the first scroll.
    onProgress(story.progress)

    return () => {
      trigger.kill()
      story.progress = 0
    }
    // sectionRef and onProgress are stable for the life of the page.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
}

/** Track the pointer for the hero's parallax. Values run from -1 to 1. */
export function usePointerParallax(enabled = true) {
  useEffect(() => {
    if (!enabled) return

    function onMove(event) {
      if (event.pointerType !== 'mouse') return // no hover on touch screens
      story.pointerActive = true
      story.pointerX = (event.clientX / window.innerWidth) * 2 - 1
      story.pointerY = (event.clientY / window.innerHeight) * 2 - 1
    }

    window.addEventListener('pointermove', onMove)
    return () => {
      window.removeEventListener('pointermove', onMove)
      story.pointerX = 0
      story.pointerY = 0
      story.pointerActive = false
    }
  }, [enabled])
}
