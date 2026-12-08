import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useUser } from '../../context/UserContext.jsx'

/*
  A gate in front of the members-only pages.

  In App.jsx the private routes are nested inside <Route element={<RequireAuth />}>.
  - Logged in:  <Outlet /> renders the page that was asked for.
  - Logged out: <Navigate> sends the visitor to /login instead.

  We also tell the login page where the visitor was trying to go
  (`state.from`), so it can send them back there afterwards.
  `replace` swaps the history entry, so the Back button does not bounce
  them straight into this redirect again.
*/
export default function RequireAuth() {
  const { isLoggedIn } = useUser()
  const location = useLocation()

  if (!isLoggedIn) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />
  }

  return <Outlet />
}
