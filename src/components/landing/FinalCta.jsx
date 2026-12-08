import { Link } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import Button from '../ui/Button.jsx'
import Logo from '../ui/Logo.jsx'
import Reveal from '../../animations/Reveal.jsx'
import Marquee from './Marquee.jsx'

/*
  The end of the landing page: a marquee of plans, then the one lime
  section on the site with the final call to action and the footer.
*/
export default function FinalCta() {
  return (
    <>
      <div className="on-ink" data-nav="dark">
        <Marquee />
      </div>

      <section className="cta" data-nav="lime">
        {/* three rings and a dot: the radius, one last time */}
        <div className="cta__rings" aria-hidden="true">
          <i />
          <i />
          <i />
        </div>
        <p className="label">Your city, inside a circle</p>
        <Reveal as="h2" className="cta__title" lines={['Chal,', <>gedi<span className="serif">?</span></>]} />
        <div className="cta__actions">
          <Button to="/discover" variant="ink" size="lg">
            Open the map <ArrowRight />
          </Button>
          <Button to="/create" variant="line" size="lg">
            Host a plan
          </Button>
        </div>

        <footer className="footer">
          <Logo height={34} dotColor="var(--ink)" />
          <nav className="footer__links label" aria-label="Footer">
            <Link to="/discover">Discover</Link>
            <Link to="/create">Host</Link>
            <Link to="/dashboard">Dashboard</Link>
            <Link to="/messages">Messages</Link>
          </nav>
          <p className="label">© 2026 गedi — plans, not profiles</p>
        </footer>
      </section>
    </>
  )
}
