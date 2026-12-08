import { Link, NavLink } from 'react-router-dom'
import { Compass, LayoutGrid, MessageCircle, Plus } from 'lucide-react'
import Logo from '../ui/Logo.jsx'
import Avatar from '../ui/Avatar.jsx'
import NotificationBell from './NotificationBell.jsx'
import { useUser } from '../../context/UserContext.jsx'
import { useChat } from '../../context/ChatContext.jsx'

/*
  App navigation.
  - On desktop: one bar across the top.
  - On phones: the links move to a tab bar at the bottom, within thumb reach.
  Both are the same list of links; CSS decides where it sits (see app.css).

  <NavLink> is a <Link> that knows when it is the current page and adds
  the class "active" to itself.
*/
const LINKS = [
  { to: '/discover', label: 'Discover', icon: Compass },
  { to: '/create', label: 'Host', icon: Plus },
  { to: '/dashboard', label: 'Dashboard', icon: LayoutGrid },
  { to: '/messages', label: 'Messages', icon: MessageCircle },
]

export default function AppNav() {
  const { currentUser } = useUser()
  const { totalUnread } = useChat()

  return (
    <header className="nav">
      <Link to="/" className="nav__logo" aria-label="गedi home">
        <Logo height={24} dotColor="var(--ink)" />
      </Link>

      <nav className="nav__links" aria-label="Main">
        {LINKS.map((link) => (
          <NavLink key={link.to} to={link.to} className="nav__link">
            <link.icon size={18} aria-hidden="true" />
            <span>{link.label}</span>
            {link.to === '/messages' && totalUnread > 0 && (
              <span className="nav__badge" aria-label={`${totalUnread} unread`}>
                {totalUnread}
              </span>
            )}
          </NavLink>
        ))}
      </nav>

      <div className="nav__right">
        <NotificationBell />
        <Link to="/profile" className="nav__me" aria-label="Your profile">
          <Avatar user={currentUser} size={34} />
        </Link>
      </div>
    </header>
  )
}
