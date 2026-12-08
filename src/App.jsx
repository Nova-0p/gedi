import { lazy, Suspense, useEffect } from 'react'
import { Routes, Route, useLocation } from 'react-router-dom'
import AppLayout from './components/layout/AppLayout.jsx'

/*
  APP — the route table: which URL shows which page.

  The landing page stands alone (no app navigation). Every other page is nested inside
  <AppLayout>, which gives them the same navigation bar.

  lazy() makes each page its own small file that is only downloaded when
  someone visits it. For example the map library is only fetched on
  pages that show a map. <Suspense> shows a fallback while one loads.
*/
const Landing = lazy(() => import('./pages/Landing.jsx'))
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

          <Route element={<AppLayout />}>
            <Route path="/discover" element={<Discover />} />
            <Route path="/events/:eventId" element={<EventDetails />} />
            <Route path="/create" element={<CreateEvent />} />
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/messages" element={<Messages />} />
            <Route path="/messages/:conversationId" element={<Messages />} />
            <Route path="/profile" element={<Profile />} />
            <Route path="/profile/:userId" element={<Profile />} />
            <Route path="/review/:eventId" element={<Review />} />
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
