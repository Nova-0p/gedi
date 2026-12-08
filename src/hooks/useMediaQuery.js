import { useEffect, useState } from 'react'

/**
 * Tells you whether a CSS media query currently matches, and re-renders
 * the component when that changes (for example when the window is resized).
 *
 *   const isMobile = useMediaQuery('(max-width: 800px)')
 */
export function useMediaQuery(query) {
  const [matches, setMatches] = useState(() => window.matchMedia(query).matches)

  useEffect(() => {
    const media = window.matchMedia(query)
    const onChange = () => setMatches(media.matches)

    onChange()
    media.addEventListener('change', onChange)
    // The function returned from an effect is its clean-up.
    return () => media.removeEventListener('change', onChange)
  }, [query])

  return matches
}
