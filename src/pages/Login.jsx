import { useState } from 'react'
import { Link, Navigate, useLocation } from 'react-router-dom'
import { ArrowLeft, ArrowRight, Eye, EyeOff } from 'lucide-react'
import Button from '../components/ui/Button.jsx'
import Logo from '../components/ui/Logo.jsx'
import { useUser } from '../context/UserContext.jsx'
import { DEMO_ACCOUNT } from '../data/users.js'

/*
  LOGIN — a split screen.

    left   an ink panel with the brand: the radius rings from the landing
           page, drawn flat in CSS (no 3D here — that stays on the landing page)
    right  the form

  On a phone the ink panel shrinks to a short banner above the form
  (see styles/auth.css).

  The three inputs are "controlled": React state holds what is typed, and
  each input shows that state. That is what lets us check the values and
  show an error without reading anything from the page itself.
*/
export default function Login() {
  const { isLoggedIn, login } = useUser()
  const location = useLocation()

  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')

  // Where to go after logging in. <RequireAuth> and the "Log in" buttons
  // pass the page the visitor came from; without one we open Discover.
  const from = location.state?.from || '/discover'

  // Already logged in (or just logged in a moment ago)? Then this page has
  // nothing to show. Rendering <Navigate> moves on to the next page.
  if (isLoggedIn) {
    return <Navigate to={from} replace />
  }

  function handleSubmit(submitEvent) {
    submitEvent.preventDefault() // stop the browser reloading the page

    if (!username.trim() || !password) {
      setError('Enter your username and your password.')
      return
    }

    const worked = login(username, password)
    if (!worked) {
      // One message for both mistakes: never reveal which half was wrong.
      setError('That username and password do not match. Try again.')
    }
    // If it worked, `isLoggedIn` is now true, React renders this component
    // again, and the <Navigate> above takes over.
  }

  const hasError = error !== ''

  return (
    <div className="auth">
      {/* ---------- left: the brand panel ---------- */}
      <aside className="auth__brand on-ink">
        <Link to="/" className="auth__logo" aria-label="गedi home">
          <Logo height={30} />
        </Link>

        {/* Decoration only, so screen readers skip it (aria-hidden). */}
        <div className="auth__rings" aria-hidden="true">
          <i />
          <i />
          <i />
          <span className="auth__pin auth__pin--one label">
            Filter coffee <b>0.8 km</b>
          </span>
          <span className="auth__pin auth__pin--two label">
            Bowling <b>2.1 km</b>
          </span>
          <span className="auth__pin auth__pin--three label">
            5K loop <b>3.4 km</b>
          </span>
        </div>

        <div className="auth__pitch">
          <p className="label auth__kicker">Plans, not profiles</p>
          <p className="auth__headline">
            Three seats left. <span className="serif">One is yours.</span>
          </p>
          <p className="label auth__coords">28.4950° N, 77.0890° E — Gurugram</p>
        </div>
      </aside>

      {/* ---------- right: the form ---------- */}
      <main className="auth__main">
        <div className="auth__box">
          <header className="auth__head">
            <p className="label muted">Log in</p>
            <h1 className="auth__title">
              Welcome <span className="serif">back.</span>
            </h1>
            <p className="muted">Your plans, chats and seat requests are right where you left them.</p>
          </header>

          {/* noValidate: we show our own error message, not the browser's bubble */}
          <form className="auth__form" onSubmit={handleSubmit} noValidate>
            <div className="field">
              <label htmlFor="login-username">Username</label>
              <input
                id="login-username"
                className="input"
                value={username}
                onChange={(changeEvent) => setUsername(changeEvent.target.value)}
                autoComplete="username"
                autoCapitalize="none"
                spellCheck={false}
                autoFocus
                aria-invalid={hasError}
              />
            </div>

            <div className="field">
              <label htmlFor="login-password">Password</label>
              <div className="auth__password">
                <input
                  id="login-password"
                  className="input"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(changeEvent) => setPassword(changeEvent.target.value)}
                  autoComplete="current-password"
                  aria-invalid={hasError}
                />
                <button
                  type="button"
                  className="auth__eye"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            {/* role="alert" makes screen readers read the error straight away */}
            {hasError && (
              <p className="field__error" role="alert">
                {error}
              </p>
            )}

            <Button type="submit" variant="lime" size="lg" className="auth__submit">
              Log in <ArrowRight />
            </Button>
          </form>

          {/* Only here because this is a demo with one hard-coded account. */}
          <div className="auth__demo">
            <p className="label">Demo account</p>
            <p>
              Sign-up arrives with the backend. Until then, log in with{' '}
              <code>{DEMO_ACCOUNT.username}</code> and <code>{DEMO_ACCOUNT.password}</code>.
            </p>
          </div>

          <nav className="auth__links label" aria-label="Other places">
            <Link to="/">
              <ArrowLeft size={14} /> Home
            </Link>
            <Link to="/discover">
              Just browsing? Open the map <ArrowRight size={14} />
            </Link>
          </nav>
        </div>
      </main>
    </div>
  )
}
