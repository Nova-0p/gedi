import { useInView } from '../hooks/useInView.js'

/**
 * Text that slides up line by line the first time it scrolls into view.
 *
 *   <Reveal as="h2" lines={['Draw your', 'circle.']} />
 *
 * Each line sits inside a "mask" with hidden overflow, so it appears to
 * rise out of nothing. The movement itself is a CSS transition
 * (see .reveal in landing.css) — this component only adds the class.
 */
export default function Reveal({ as: Tag = 'div', lines, className = '', delay = 0 }) {
  const [ref, inView] = useInView({ threshold: 0.3 })

  return (
    <Tag ref={ref} className={`reveal ${inView ? 'is-in' : ''} ${className}`}>
      {lines.map((line, index) => (
        <span className="reveal__mask" key={index}>
          <span className="reveal__line" style={{ transitionDelay: `${delay + index * 90}ms` }}>
            {line}
          </span>
        </span>
      ))}
    </Tag>
  )
}
