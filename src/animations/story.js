/*
  THE STORY — shared between the page (DOM) and the 3D scene.

  The landing page tells one story as you scroll:

    0.00  hero        a dark city, a small lit circle around "you"
    0.08  radius      the camera lifts to a map view, your radius grows 2 → 10 km
    0.45  plan        the camera dives to one plan (Saturday bowling)
    0.68  show up     people walk the streets and gather at the pin
    1.00  done

  `story.progress` is a number from 0 to 1 that says how far along we are.
  ScrollTrigger WRITES it (see useStoryScroll.js) and the 3D scene READS it
  on every frame (see src/three).

  Why a plain object and not React state? It changes ~60 times a second.
  Putting it in state would re-render React components on every frame.
  A plain object can be read and written freely without re-rendering anything.
*/

export const story = {
  progress: 0,
  // Pointer position, from -1 (left/top) to 1 (right/bottom). Used for parallax.
  pointerX: 0,
  pointerY: 0,
  // False until the pointer first moves (and always false on touch screens).
  pointerActive: false,
}

// ---------- Tiny maths helpers ----------

export function clamp(value, min = 0, max = 1) {
  return Math.min(max, Math.max(min, value))
}

export function lerp(from, to, t) {
  return from + (to - from) * t
}

// 0 before `start`, 1 after `end`, and a smooth S-curve in between.
export function smoothstep(start, end, value) {
  const t = clamp((value - start) / (end - start))
  return t * t * (3 - 2 * t)
}

// ---------- What the story means at a given moment ----------

export const MIN_RADIUS = 2
export const MAX_RADIUS = 10

/** The search radius in km (1 scene unit = 1 km). */
export function radiusAt(progress) {
  return lerp(MIN_RADIUS, MAX_RADIUS, smoothstep(0.08, 0.42, progress))
}

/** 0 → 1 as people travel to the plan in the last chapter. */
export function gatherAt(progress) {
  return smoothstep(0.68, 0.94, progress)
}

// Five seats: the host is already there, four people arrive one by one.
export const SEATS = 5
const ARRIVAL_GAP = 0.14 // each person sets off a little after the last

/** How far along their walk person number `index` is (0 → 1). */
export function walkProgress(gather, index) {
  const delay = index * ARRIVAL_GAP
  return clamp((gather - delay) / (1 - ARRIVAL_GAP * (SEATS - 2)))
}

/** How many of the five seats are filled right now. */
export function seatsFilledAt(progress) {
  const gather = gatherAt(progress)
  let filled = 1 // the host
  for (let index = 0; index < SEATS - 1; index++) {
    if (walkProgress(gather, index) >= 1) filled++
  }
  return filled
}
