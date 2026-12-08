import { useEffect, useRef, useState } from 'react'
// MapLibre exports each class by name (there is no default export).
import { Map as MapLibreMap, Marker, NavigationControl, setWorkerUrl } from 'maplibre-gl'
// MapLibre does its heavy lifting in a background thread (a "web worker"),
// which is a separate file. `?url` asks Vite for that file's address, and
// we hand it to MapLibre so it can find its worker in dev and in a build.
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?url'
import 'maplibre-gl/dist/maplibre-gl.css'
import { circlePolygon, radiusBounds } from '../../utils/geo.js'
import { applyBrandColours, MAP_STYLE_URL } from '../../utils/mapStyle.js'

setWorkerUrl(workerUrl)

/*
  EVENT MAP — an interactive MapLibre map.

  Props
    center      { lat, lng }  where "you" are
    centerIsVenue  boolean    the centre marks a venue instead (drawn as a pin)
    radiusKm    number        draws the search circle (leave out for no circle)
    events      array         each gets a numbered pin; needs `id` and `coords`
    activeId    string        the pin to highlight
    onSelect    function      called with an event id when a pin is clicked
    onPick      function      if given, clicking the map calls it with { lat, lng }
                              (the Create page uses this to place a venue)

  MapLibre is not a React library — it draws into a <div> and has its own
  methods. So the pattern here is:
    1. one effect CREATES the map when the component first appears
    2. further effects UPDATE the map when props change
  The map object lives in a ref, because changing it must not re-render React.
*/
export default function EventMap({ center, radiusKm, events = [], activeId, onSelect, onPick, centerIsVenue = false }) {
  const containerRef = useRef(null)
  const mapRef = useRef(null)
  const markersRef = useRef({}) // { eventId: marker }
  const youMarkerRef = useRef(null)

  const [isReady, setIsReady] = useState(false)
  const [hasFailed, setHasFailed] = useState(false)

  // Keep the newest callbacks in refs, so the effects below do not have to
  // tear down and rebuild the map every time the parent re-renders.
  const onSelectRef = useRef(onSelect)
  const onPickRef = useRef(onPick)
  onSelectRef.current = onSelect
  onPickRef.current = onPick

  // 1. Create the map once.
  useEffect(() => {
    const map = new MapLibreMap({
      container: containerRef.current,
      style: MAP_STYLE_URL,
      center: [center.lng, center.lat],
      zoom: 12,
      attributionControl: { compact: true },
    })
    mapRef.current = map
    map.addControl(new NavigationControl({ showCompass: false }), 'bottom-right')

    map.on('load', () => {
      applyBrandColours(map)

      // An empty shape for the radius circle; effect 2 fills it in.
      map.addSource('radius', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } })
      map.addLayer({
        id: 'radius-fill',
        type: 'fill',
        source: 'radius',
        paint: { 'fill-color': '#e5fc53', 'fill-opacity': 0.22 },
      })
      map.addLayer({
        id: 'radius-line',
        type: 'line',
        source: 'radius',
        paint: { 'line-color': '#182c25', 'line-width': 1.5, 'line-dasharray': [3, 2] },
      })

      setIsReady(true)
    })

    // If the style or tiles cannot be fetched (offline), show a message
    // instead of a blank box. The list beside the map keeps working.
    map.on('error', () => {
      if (!map.isStyleLoaded()) setHasFailed(true)
    })

    map.on('click', (event) => {
      if (onPickRef.current) onPickRef.current({ lat: event.lngLat.lat, lng: event.lngLat.lng })
    })

    return () => map.remove()
    // Run once: later changes to `center` are handled by effect 2.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // 2. Centre or radius changed → move the "you" dot, redraw the circle, re-zoom.
  useEffect(() => {
    if (!isReady) return
    const map = mapRef.current

    if (!youMarkerRef.current) {
      const dot = document.createElement('div')
      dot.className = centerIsVenue ? 'map-you map-you--venue' : 'map-you'
      youMarkerRef.current = new Marker({ element: dot }).setLngLat([center.lng, center.lat]).addTo(map)
    }
    youMarkerRef.current.setLngLat([center.lng, center.lat])

    if (radiusKm) {
      map.getSource('radius').setData(circlePolygon(center, radiusKm))
      map.fitBounds(radiusBounds(center, radiusKm), { padding: 36, duration: 900 })
    } else {
      map.easeTo({ center: [center.lng, center.lat], zoom: 14, duration: 600 })
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isReady, center.lat, center.lng, radiusKm])

  // 3. The list of events changed → throw away the old pins and add new ones.
  useEffect(() => {
    if (!isReady) return

    Object.values(markersRef.current).forEach((marker) => marker.remove())
    markersRef.current = {}

    events.forEach((event, index) => {
      // Each pin is a real <button>, so it works with the keyboard too.
      const pin = document.createElement('button')
      pin.type = 'button'
      pin.className = 'map-pin'
      pin.textContent = String(index + 1).padStart(2, '0')
      pin.setAttribute('aria-label', event.title)
      pin.addEventListener('click', (clickEvent) => {
        clickEvent.stopPropagation()
        if (onSelectRef.current) onSelectRef.current(event.id)
      })

      markersRef.current[event.id] = new Marker({ element: pin })
        .setLngLat([event.coords.lng, event.coords.lat])
        .addTo(mapRef.current)
    })
  }, [isReady, events])

  // 4. A different event became active → restyle the pins.
  useEffect(() => {
    Object.entries(markersRef.current).forEach(([eventId, marker]) => {
      marker.getElement().classList.toggle('is-active', eventId === activeId)
    })
  }, [activeId, events, isReady])

  return (
    <div className="map">
      <div ref={containerRef} className="map__canvas" />
      {hasFailed && (
        <p className="map__error label">
          The map could not load. Check your connection — the list still works.
        </p>
      )}
    </div>
  )
}
