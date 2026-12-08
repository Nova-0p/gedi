import { Outlet } from 'react-router-dom'
import AppNav from './AppNav.jsx'
import ToastStack from '../ui/ToastStack.jsx'

/*
  The frame around every page of the actual app (everything except the
  landing page): navigation on top, the page in the middle, toasts on top
  of everything.

  <Outlet /> is where React Router renders whichever page matches the URL.
*/
export default function AppLayout() {
  return (
    <div className="app">
      <a href="#main" className="skip-link">
        Skip to content
      </a>
      <AppNav />
      <main id="main" className="app__main">
        <Outlet />
      </main>
      <ToastStack />
    </div>
  )
}
