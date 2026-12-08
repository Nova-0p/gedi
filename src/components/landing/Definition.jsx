import { useEffect, useRef } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import Reveal from '../../animations/Reveal.jsx'

gsap.registerPlugin(ScrollTrigger)

/*
  The dictionary entry: what "gedi" means, set very large.
  First section after the 3D story — the page turns from ink to ivory here.
*/
export default function Definition({ reducedMotion }) {
  const sectionRef = useRef(null)
  const wordRef = useRef(null)

  // The giant word drifts sideways as the section scrolls past.
  // `scrub` ties the animation to the scrollbar instead of to time.
  useEffect(() => {
    if (reducedMotion) return

    const tween = gsap.fromTo(
      wordRef.current,
      { xPercent: 6 },
      {
        xPercent: -10,
        ease: 'none',
        scrollTrigger: { trigger: sectionRef.current, start: 'top bottom', end: 'bottom top', scrub: true },
      },
    )
    return () => {
      tween.scrollTrigger.kill()
      tween.kill()
    }
  }, [reducedMotion])

  return (
    <section ref={sectionRef} className="definition" data-nav="light">
      <p ref={wordRef} className="definition__word deva" aria-hidden="true">
        गेड़ी
      </p>

      <div className="definition__entry">
        <p className="label">
          gedi <span className="muted">/ gay·ree /</span> noun, North Indian slang
        </p>
        <ol className="definition__meanings">
          <li>
            <span className="label">1</span>
            <Reveal as="p" lines={['A loop around town with', 'no destination, taken', 'with people you like.']} />
          </li>
          <li>
            <span className="label">2</span>
            <Reveal
              as="p"
              className="serif"
              lines={['The best plan', 'you never planned.']}
              delay={150}
            />
          </li>
        </ol>
        <p className="definition__usage muted">
          “Chal, gedi maarte hain.” — Come on, let’s take a round.
        </p>
      </div>
    </section>
  )
}
