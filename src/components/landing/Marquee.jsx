/*
  A band of words that scrolls sideways forever.

  The trick: render the list twice, side by side, and slide the whole
  strip left by exactly half its width. When the animation loops, the
  second copy is where the first one started, so the jump is invisible.
  (The animation is in landing.css — search for "marquee".)
*/
const PLANS = [
  'bowling',
  'filter coffee',
  'badminton',
  'late shows',
  'momo crawls',
  'sunrise walks',
  'board games',
  'pub quizzes',
]

export default function Marquee() {
  const items = [...PLANS, ...PLANS]

  return (
    <div className="marquee" aria-hidden="true">
      <div className="marquee__track">
        {items.map((plan, index) => (
          <span key={index} className={index % 3 === 1 ? 'marquee__item serif' : 'marquee__item'}>
            {plan}
            <i className="marquee__dot" />
          </span>
        ))}
      </div>
    </div>
  )
}
