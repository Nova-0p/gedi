import Reveal from '../../animations/Reveal.jsx'

/*
  The five product rules, as a numbered list.
  Hovering a row floods it with lime (pure CSS — see .rule in landing.css).
*/
const RULES = [
  {
    title: 'Radius, not algorithm',
    text: 'You pick 1 to 50 km. What is inside the circle is the whole feed.',
  },
  {
    title: 'Small on purpose',
    text: 'Four to ten seats. Hosts approve who joins, and a full plan is full.',
  },
  {
    title: 'Chat without swapping numbers',
    text: 'The group chat opens when you get a seat. Nobody needs your phone number.',
  },
  {
    title: 'Check in, for real',
    text: 'A code at the venue proves you showed up. Joining is not the same as going.',
  },
  {
    title: 'Ratings from people who were there',
    text: 'Anonymous, hidden until both sides rate, and closed to no-shows.',
  },
]

export default function Rules() {
  return (
    <section id="rules" className="rules on-ink" data-nav="dark">
      <header className="rules__head">
        <p className="label">House rules</p>
        <Reveal
          as="h2"
          className="rules__title"
          lines={['Five small rules,', <>so it stays <span className="serif">nice.</span></>]}
        />
      </header>

      <ol className="rules__list">
        {RULES.map((rule, index) => (
          <li key={rule.title} className="rule">
            <span className="rule__number">{String(index + 1).padStart(2, '0')}</span>
            <h3 className="rule__title">{rule.title}</h3>
            <p className="rule__text">{rule.text}</p>
          </li>
        ))}
      </ol>
    </section>
  )
}
