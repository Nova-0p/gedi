import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'

// Fonts are installed from npm (@fontsource) and bundled with the app,
// so nothing is fetched from Google at runtime.
import '@fontsource-variable/bricolage-grotesque/standard.css'
import '@fontsource/anek-devanagari/700.css' // one weight only: Devanagari fonts are large
import '@fontsource/instrument-serif/400-italic.css'
import '@fontsource/dm-mono/400.css'

import './styles/index.css'
import App from './App.jsx'
import { UserProvider } from './context/UserContext.jsx'
import { NotificationsProvider } from './context/NotificationsContext.jsx'
import { EventsProvider } from './context/EventsContext.jsx'
import { ChatProvider } from './context/ChatContext.jsx'

/*
  The entry point. It wraps <App> in:
    - BrowserRouter: lets the URL decide which page to show
    - four Providers: each makes one slice of shared data available to
      every component beneath it (see src/context)

  The order matters only where one provider uses another:
  EventsProvider needs the user and the notifications, so it sits inside both.
*/
createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <UserProvider>
        <NotificationsProvider>
          <EventsProvider>
            <ChatProvider>
              <App />
            </ChatProvider>
          </EventsProvider>
        </NotificationsProvider>
      </UserProvider>
    </BrowserRouter>
  </StrictMode>,
)
