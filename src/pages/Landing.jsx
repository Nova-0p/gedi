import LandingNav from '../components/landing/LandingNav.jsx'
import Story from '../components/landing/Story.jsx'
import Definition from '../components/landing/Definition.jsx'
import ThisWeek from '../components/landing/ThisWeek.jsx'
import Rules from '../components/landing/Rules.jsx'
import FinalCta from '../components/landing/FinalCta.jsx'
import { useSmoothScroll } from '../animations/useSmoothScroll.js'
import { usePointerParallax } from '../animations/useStoryScroll.js'
import { useReducedMotion } from '../hooks/useReducedMotion.js'

/*
  LANDING PAGE — the immersive one.

  This file is only the table of contents. Each section is its own
  component in src/components/landing, and all the motion lives in
  src/animations and src/three.
*/
export default function Landing() {
  const reducedMotion = useReducedMotion()

  // Smooth scrolling and cursor parallax are extras: both are switched off
  // for anyone who has asked their device for reduced motion.
  useSmoothScroll(!reducedMotion)
  usePointerParallax(!reducedMotion)

  return (
    <div className="landing">
      <LandingNav />
      <main>
        <Story reducedMotion={reducedMotion} />
        <Definition reducedMotion={reducedMotion} />
        <ThisWeek />
        <Rules />
        <FinalCta />
      </main>
    </div>
  )
}
