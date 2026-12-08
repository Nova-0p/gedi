import { lazy, Suspense, useRef } from 'react'
import { ArrowDown, ArrowRight } from 'lucide-react'
import Button from '../ui/Button.jsx'
import Reveal from '../../animations/Reveal.jsx'
import StoryFallback from './StoryFallback.jsx'
import { useStoryScroll } from '../../animations/useStoryScroll.js'
import { useMagnetic } from '../../animations/useMagnetic.js'
import { radiusAt, seatsFilledAt, SEATS } from '../../animations/story.js'
import { plansWithin } from '../../three/sceneData.js'
import { hasWebGL } from '../../utils/webgl.js'

// lazy() splits the 3D scene (and three.js) into its own file that is only
// downloaded when this component renders. Until it arrives, <Suspense>
// shows the flat SVG fallback.
const WanderScene = lazy(() => import('../../three/WanderScene.jsx'))

const canRender3D = hasWebGL()

/*
  THE STORY — the hero and three chapters, told over one 3D scene.

  Layout trick (see .story in landing.css):
    - the stage is `position: sticky`, so it stays pinned to the screen
    - the chapters are normal blocks that scroll over the top of it
  When the last chapter ends, the sticky stage scrolls away naturally.
*/
export default function Story({ reducedMotion }) {
  const sectionRef = useRef(null)
  const ctaRef = useMagnetic(0.25)

  // The live numbers. We write to these elements directly instead of using
  // state, because they change on every scroll frame.
  const radiusRef = useRef(null)
  const plansRef = useRef(null)
  const seatsRef = useRef(null)
  const seatRowRef = useRef(null)

  useStoryScroll(sectionRef, (progress) => {
    const radius = radiusAt(progress)
    const filled = seatsFilledAt(progress)

    radiusRef.current.textContent = radius.toFixed(1).padStart(4, '0')
    plansRef.current.textContent = String(plansWithin(radius)).padStart(2, '0')
    seatsRef.current.textContent = filled
    seatRowRef.current.dataset.filled = filled
  })

  return (
    <section ref={sectionRef} className="story on-ink" data-nav="dark">
      <div className="story__stage" aria-hidden="true">
        {canRender3D ? (
          <Suspense fallback={<StoryFallback />}>
            <WanderScene reducedMotion={reducedMotion} />
          </Suspense>
        ) : (
          <StoryFallback />
        )}
      </div>

      <div className="story__chapters">
        {/* ---------- Hero ---------- */}
        <header className="chapter hero">
          <p className="hero__coords label">
            28.4950° N, 77.0890° E<span> — Gurugram, right now</span>
          </p>

          <div className="hero__copy">
            <Reveal as="p" className="hero__ask serif" lines={['Nobody to go with?']} delay={200} />
            <Reveal as="h1" className="hero__title" lines={['Go', 'anyway.']} delay={350} />
          </div>

          <div className="hero__foot">
            <p className="hero__lede">
              <span className="deva">गedi</span> finds the small plans happening near you — bowling,
              filter coffee, a 6 am walk — and the people already going.
            </p>
            <div className="hero__actions">
              <span ref={ctaRef} className="magnetic">
                <Button to="/discover" variant="lime" size="lg">
                  Find a plan nearby <ArrowRight />
                </Button>
              </span>
              <a href="#radius" className="hero__scroll label">
                <ArrowDown size={14} /> Scroll to wander
              </a>
            </div>
          </div>
        </header>

        {/* ---------- 01 Radius ---------- */}
        <article id="radius" className="chapter chapter--right">
          <div className="chapter__panel">
            <p className="label chapter__step">01 — Radius</p>
            <Reveal as="h2" className="chapter__title" lines={['Draw your', 'circle.']} />
            <p className="chapter__text">
              One kilometre or fifty. Everything inside it is a plan you could actually make it to.
            </p>
            <dl className="readout">
              <div>
                <dt className="label">Radius</dt>
                <dd>
                  <span ref={radiusRef}>02.0</span>
                  <small>km</small>
                </dd>
              </div>
              <div>
                <dt className="label">Plans in reach</dt>
                <dd ref={plansRef}>01</dd>
              </div>
            </dl>
          </div>
        </article>

        {/* ---------- 02 Plan ---------- */}
        <article className="chapter chapter--left">
          <div className="chapter__panel">
            <p className="label chapter__step">02 — Plan</p>
            <Reveal as="h2" className="chapter__title" lines={['Pick something', 'small.']} />
            <p className="chapter__text">
              Five seats, not five hundred. See who is hosting, what it costs and how many spots
              are left before you ask to join.
            </p>
            <div className="ticket">
              <p className="ticket__title">Saturday Night Bowling</p>
              <p className="label">Sat · 6:00 pm · Ambience Mall</p>
              <p className="label ticket__row">
                <span>1.3 km away</span>
                <span>₹500</span>
                <span>Hosted by Kabir</span>
              </p>
            </div>
          </div>
        </article>

        {/* ---------- 03 Show up ---------- */}
        <article className="chapter chapter--right chapter--last">
          <div className="chapter__panel">
            <p className="label chapter__step">03 — Show up</p>
            <Reveal as="h2" className="chapter__title" lines={['Then', 'actually go.']} />
            <p className="chapter__text">
              The chat stays in the app and your number stays yours. Check in at the venue, then
              rate each other — anonymously — once it is over.
            </p>
            <div className="headcount">
              <div ref={seatRowRef} className="headcount__seats" data-filled="1">
                {Array.from({ length: SEATS }, (_, index) => (
                  <i key={index} />
                ))}
              </div>
              <p className="label">
                <span ref={seatsRef}>1</span> / {SEATS} seats taken
              </p>
            </div>
          </div>
        </article>
      </div>
    </section>
  )
}
