// Geography helpers. No libraries needed — just a little trigonometry.

const EARTH_RADIUS_KM = 6371

function toRadians(degrees) {
  return (degrees * Math.PI) / 180
}

/**
 * Straight-line ("as the crow flies") distance between two points, in km.
 * This is the haversine formula. Both arguments look like { lat, lng }.
 */
export function distanceKm(from, to) {
  const dLat = toRadians(to.lat - from.lat)
  const dLng = toRadians(to.lng - from.lng)
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRadians(from.lat)) * Math.cos(toRadians(to.lat)) * Math.sin(dLng / 2) ** 2
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.sqrt(a))
}

/** "850 m" for short hops, "3.2 km" for the rest. */
export function formatDistance(km) {
  if (km < 1) return `${Math.round(km * 100) * 10} m`
  if (km < 10) return `${km.toFixed(1)} km`
  return `${Math.round(km)} km`
}

/**
 * Build a circle as a GeoJSON polygon so the map can draw the search radius.
 * Maps have no "circle of N km" shape, so we plot 72 points around the centre.
 */
export function circlePolygon(center, radiusKm, steps = 72) {
  const points = []
  const latRadius = radiusKm / 111.32 // 1° of latitude is ~111 km
  const lngRadius = radiusKm / (111.32 * Math.cos(toRadians(center.lat)))

  for (let i = 0; i <= steps; i++) {
    const angle = (i / steps) * Math.PI * 2
    points.push([
      center.lng + lngRadius * Math.cos(angle),
      center.lat + latRadius * Math.sin(angle),
    ])
  }

  return {
    type: 'Feature',
    geometry: { type: 'Polygon', coordinates: [points] },
    properties: {},
  }
}

/** The corners of a box that fits the whole radius — used to zoom the map. */
export function radiusBounds(center, radiusKm) {
  const latRadius = radiusKm / 111.32
  const lngRadius = radiusKm / (111.32 * Math.cos(toRadians(center.lat)))
  return [
    [center.lng - lngRadius, center.lat - latRadius],
    [center.lng + lngRadius, center.lat + latRadius],
  ]
}
