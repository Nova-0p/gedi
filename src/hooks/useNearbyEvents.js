import { useMemo } from 'react'
import { distanceKm } from '../utils/geo.js'
import { getPhase, spotsLeft } from '../utils/events.js'

/**
 * The heart of Discover: which plans are inside my radius?
 *
 * Takes every event plus the search settings, and returns the matching
 * events with a `distance` (km) added to each one.
 *
 * On the backend this becomes one MongoDB `$geoNear` query. Here we simply
 * measure the distance to every event — fine for a few dozen items.
 *
 * useMemo means the list is only recalculated when one of the inputs
 * changes, not on every render.
 */
export function useNearbyEvents({ events, center, radiusKm, category, onlyOpen, sortBy }) {
  return useMemo(() => {
    const nearby = events
      .map((event) => ({ ...event, distance: distanceKm(center, event.coords) }))
      .filter((event) => event.distance <= radiusKm)
      // Finished and cancelled plans never show up in discovery.
      .filter((event) => ['upcoming', 'live'].includes(getPhase(event)))
      .filter((event) => category === 'all' || event.category === category)
      .filter((event) => !onlyOpen || spotsLeft(event) > 0)

    if (sortBy === 'soonest') {
      nearby.sort((a, b) => new Date(a.startAt) - new Date(b.startAt))
    } else {
      nearby.sort((a, b) => a.distance - b.distance)
    }

    return nearby
  }, [events, center, radiusKm, category, onlyOpen, sortBy])
}
