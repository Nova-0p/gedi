import { lazy, Suspense, useEffect } from 'react'
import { Routes, Route, useLocation } from 'react-router-dom'
import AppLayout from './components/layout/AppLayout.jsx'
import RequireAuth from './components/layout/RequireAuth.jsx'

/*
  APP — the route table: which URL shows which page.

  The landing page and the login page stand alone (no app navigation).
  Every other page is nested inside <AppLayout>, which gives them the same
  navigation bar.

  Who can open what:
    - PUBLIC   the landing page, login, Discover and a plan's page.
               Anyone can browse without an account.
    - PRIVATE  everything nested inside <RequireAuth>. A visitor who is not
               logged in is sent to /login first, then back again.
  To change a page from public to private, move its <Route> line.

  lazy() makes each page its own small file that is only downloaded when
  someone visits it. For example the map library is only fetched on
  pages that show a map. <Suspense> shows a fallback while one loads.
*/
const Landing = lazy(() => import('./pages/Landing.jsx'))
const Login = lazy(() => import('./pages/Login.jsx'))
const Discover = lazy(() => import('./pages/Discover.jsx'))
const EventDetails = lazy(() => import('./pages/EventDetails.jsx'))
const CreateEvent = lazy(() => import('./pages/CreateEvent.jsx'))
const Dashboard = lazy(() => import('./pages/Dashboard.jsx'))
const Messages = lazy(() => import('./pages/Messages.jsx'))
const Profile = lazy(() => import('./pages/Profile.jsx'))
const Review = lazy(() => import('./pages/Review.jsx'))
const NotFound = lazy(() => import('./pages/NotFound.jsx'))

export default function App() {
  return (
    <>
      <ScrollToTop />
      <Suspense fallback={<p className="loading label">Loading…</p>}>
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route path="/login" element={<Login />} />

          <Route element={<AppLayout />}>
            {/* Public: open to everyone */}
            <Route path="/discover" element={<Discover />} />
            <Route path="/events/:eventId" element={<EventDetails />} />

            {/* Private: you must be logged in */}
            <Route element={<RequireAuth />}>
              <Route path="/create" element={<CreateEvent />} />
              <Route path="/dashboard" element={<Dashboard />} />
              <Route path="/messages" element={<Messages />} />
              <Route path="/messages/:conversationId" element={<Messages />} />
              <Route path="/profile" element={<Profile />} />
              <Route path="/profile/:userId" element={<Profile />} />
              <Route path="/review/:eventId" element={<Review />} />
            </Route>

            <Route path="*" element={<NotFound />} />
          </Route>
        </Routes>
      </Suspense>
    </>
  )
}

// A single-page app does not reload between pages, so the browser keeps the
// old scroll position. This puts every new page back at the top.
function ScrollToTop() {
  const { pathname } = useLocation()

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])

  return null
}
