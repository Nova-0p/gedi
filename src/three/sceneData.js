/*
  SCENE DATA — where everything sits in the 3D city.

  Units: 1 unit = 1 km. "You" stand at the centre (0, 0).
  The x axis runs east, the z axis runs south.

  City blocks are 0.5 km apart, so streets fall on the lines
  0.25, 0.75, 1.25 … Pins sit on street corners, which lets people
  walk to them along the roads.
*/

export const BLOCK_PITCH = 0.5
export const CITY_RADIUS = 13

// Plans dotted around you. `distance` decides when the growing radius finds it.
export const PINS = [
  { id: 'tt', label: 'Table tennis', x: -0.75, z: 0.25 },
  { id: 'bowling', label: 'Bowling', x: 1.25, z: -0.25 },
  { id: 'badminton', label: 'Badminton', x: -1.75, z: -1.25 },
  { id: 'walk', label: 'Sunrise walk', x: 1.75, z: 1.75 },
  { id: 'coffee', label: 'Filter coffee', x: -0.75, z: 3.25 },
  { id: 'momo', label: 'Momo crawl', x: -3.25, z: 1.75 },
  { id: 'film', label: 'Late show', x: -4.25, z: -3.25 },
  { id: 'pickleball', label: 'Pickleball', x: 1.25, z: 5.75 },
  { id: 'vinyl', label: 'Vinyl session', x: 7.25, z: -3.75 },
  { id: 'quiz', label: 'Pub quiz', x: -4.75, z: 7.75 },
  { id: 'birding', label: 'Birding', x: 5.25, z: 7.25 },
].map((pin) => ({ ...pin, distance: Math.hypot(pin.x, pin.z) }))

// The plan the story zooms in on.
export const FOCUS_PIN = PINS.find((pin) => pin.id === 'bowling')

/** How many plans a radius of `radius` km can reach. */
export function plansWithin(radius) {
  return PINS.filter((pin) => pin.distance <= radius).length
}

// The four people who walk to the focus plan. Each starts on a street corner.
export const WALKERS = [
  { x: 3.75, z: 1.25 },
  { x: -1.25, z: -2.25 },
  { x: 2.75, z: -2.75 },
  { x: -0.75, z: 1.75 },
]

/*
  A tiny seeded random-number generator (mulberry32).
  Math.random() gives different numbers on every page load; this gives the
  SAME sequence every time, so the city always looks the same.
*/
export function createRandom(seed) {
  let state = seed
  return function random() {
    state += 0x6d2b79f5
    let t = state
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/**
 * Lay out the city: a list of blocks like { x, z, width, depth, height }.
 * Blocks are skipped to leave avenues, small parks, and a plaza at each pin.
 */
export function createCityBlocks() {
  const random = createRandom(7)
  const blocks = []
  const steps = Math.ceil(CITY_RADIUS / BLOCK_PITCH)

  // A few "downtowns" where buildings are taller.
  const downtowns = [
    { x: -2.5, z: -3.5 },
    { x: -4, z: 3 },
    { x: 6, z: 5 },
    { x: -6, z: -5 },
    { x: 5, z: -6 },
  ]

  for (let column = -steps; column <= steps; column++) {
    for (let row = -steps; row <= steps; row++) {
      const x = column * BLOCK_PITCH
      const z = row * BLOCK_PITCH
      const roll = random() // always take one number so the layout stays stable

      if (Math.hypot(x, z) > CITY_RADIUS) continue // round city edge
      if (column % 7 === 0 || row % 9 === 0) continue // wide avenues
      if (Math.abs(x * 0.7 + z - 2.6) < 0.36) continue // one diagonal boulevard
      if (roll < 0.07) continue // pocket parks
      if (Math.hypot(x, z) < 0.3) continue // the spot where "you" stand
      if (PINS.some((pin) => Math.hypot(pin.x - x, pin.z - z) < 0.4)) continue // plazas
      if (Math.hypot(FOCUS_PIN.x - x, FOCUS_PIN.z - z) < 0.62) continue // a bigger square for the main plan

      // Height: a low base, plus a boost near each downtown.
      let boost = 0
      for (const downtown of downtowns) {
        const distance = Math.hypot(downtown.x - x, downtown.z - z)
        boost += Math.exp(-(distance * distance) / 5)
      }
      let height = 0.1 + random() * 0.32 + boost * random() * 1.25

      // Keep the streets around the main plan low-rise, so the camera can
      // see people arriving there in the last chapter.
      const fromFocus = Math.hypot(FOCUS_PIN.x - x, FOCUS_PIN.z - z)
      if (fromFocus < 2.6) height = Math.min(height, 0.14 + fromFocus * 0.12)

      blocks.push({
        x,
        z,
        width: BLOCK_PITCH * (0.58 + random() * 0.2),
        depth: BLOCK_PITCH * (0.58 + random() * 0.2),
        height,
      })
    }
  }

  return blocks
}
