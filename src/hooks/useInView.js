import { useEffect, useRef, useState } from 'react'

/**
 * Reports when an element scrolls into view. Used for reveal animations.
 *
 *   const [ref, inView] = useInView()
 *   <div ref={ref} className={inView ? 'is-visible' : ''} />
 *
 * It flips to true once and stays true, so things do not re-animate
 * every time you scroll past them.
 */
export function useInView(options = { threshold: 0.2 }) {
  const ref = useRef(null)
  const [inView, setInView] = useState(false)

  useEffect(() => {
    const element = ref.current
    if (!element) return

    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        setInView(true)
        observer.disconnect()
      }
    }, options)

    observer.observe(element)
    return () => observer.disconnect()
    // The options object is created once per component, so we run this once.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return [ref, inView]
}
