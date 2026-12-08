import { useState } from 'react'

/**
 * Asks the browser for the device's location — but only when `locate()` is
 * called (after a button press), never on page load.
 *
 * status is one of: 'idle' | 'loading' | 'ready' | 'denied'
 */
export function useGeolocation() {
  const [status, setStatus] = useState('idle')
  const [position, setPosition] = useState(null)

  function locate() {
    if (!navigator.geolocation) {
      setStatus('denied')
      return
    }

    setStatus('loading')
    navigator.geolocation.getCurrentPosition(
      (result) => {
        setPosition({ lat: result.coords.latitude, lng: result.coords.longitude })
        setStatus('ready')
      },
      () => setStatus('denied'),
      { timeout: 8000 },
    )
  }

  return { status, position, locate }
}
