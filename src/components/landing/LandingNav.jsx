import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowUpRight } from 'lucide-react'
import Logo from '../ui/Logo.jsx'

/*
  The landing page's top bar. It floats over every section, so it has to
  change colour: ivory text over dark sections, ink text over light ones.

  Each section declares its own background with a `data-nav` attribute
  ("dark", "light" or "lime"). We watch which section is under the bar
  and copy its value onto the bar as a class.
*/
export default function LandingNav() {
  const [theme, setTheme] = useState('dark')

  useEffect(() => {
    const sections = document.querySelectorAll('[data-nav]')

    // rootMargin shrinks the "viewport" to a thin strip at the very top,
    // so a section only counts once it is underneath the nav bar.
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) setTheme(entry.target.dataset.nav)
        })
      },
      { rootMargin: '0px 0px -95% 0px' },
    )

    sections.forEach((section) => observer.observe(section))
    return () => observer.disconnect()
  }, [])

  return (
    <header className={`lnav lnav--${theme}`}>
      <Link to="/" aria-label="गedi home">
        <Logo height={26} dotColor={theme === 'dark' ? 'var(--lime)' : 'var(--ink)'} />
      </Link>

      <nav className="lnav__links label" aria-label="Sections">
        <a href="#this-week">This week</a>
        <a href="#rules">House rules</a>
      </nav>

      <Link to="/discover" className="lnav__cta label">
        Open the map <ArrowUpRight size={15} />
      </Link>
    </header>
  )
}
