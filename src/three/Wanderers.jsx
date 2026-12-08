import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { story, gatherAt, walkProgress, radiusAt, smoothstep, lerp } from '../animations/story.js'
import { BLOCK_PITCH, FOCUS_PIN, WALKERS, createRandom } from './sceneData.js'

/*
  WANDERERS — the people.

  Two groups share this file:

  1. Strollers: ~40 small dots drifting up and down the streets. They are
     only visible inside your radius — the people your circle can reach.

  2. Walkers: the four people who join the bowling plan. In the last
     chapter each walks the streets to the pin (east–west first, then
     north–south, like real blocks), leaving a lime route behind them.
     That route is the "gedi" — the loop you take to get somewhere.
*/

const STROLLER_COUNT = 40
const DOT_RADIUS = 0.055

export default function Wanderers({ reducedMotion }) {
  return (
    <>
      <Strollers reducedMotion={reducedMotion} />
      {WALKERS.map((walker, index) => (
        <Walker key={index} start={walker} index={index} />
      ))}
    </>
  )
}

// ---------- 1. Strollers ----------

function Strollers({ reducedMotion }) {
  const meshRef = useRef()
  const helper = useMemo(() => new THREE.Object3D(), [])

  // Decide once where each stroller walks.
  const strollers = useMemo(() => {
    const random = createRandom(21)
    return Array.from({ length: STROLLER_COUNT }, () => ({
      // which street: a line at 0.25, 0.75, 1.25 … km
      street: (Math.floor(random() * 36) - 18) * BLOCK_PITCH + BLOCK_PITCH / 2,
      alongX: random() > 0.5, // walks east–west, or north–south
      middle: (random() - 0.5) * 14,
      reach: 0.8 + random() * 2.2,
      speed: 0.12 + random() * 0.2,
      offset: random() * Math.PI * 2,
    }))
  }, [])

  useFrame((state) => {
    const time = reducedMotion ? 0 : state.clock.elapsedTime
    const radius = radiusAt(story.progress)

    strollers.forEach((stroller, index) => {
      const along = stroller.middle + Math.sin(time * stroller.speed + stroller.offset) * stroller.reach
      const x = stroller.alongX ? along : stroller.street
      const z = stroller.alongX ? stroller.street : along

      // Shrink to nothing outside the radius.
      const size = 1 - smoothstep(radius - 0.4, radius, Math.hypot(x, z))

      helper.position.set(x, DOT_RADIUS, z)
      helper.scale.setScalar(Math.max(0.001, size))
      helper.updateMatrix()
      meshRef.current.setMatrixAt(index, helper.matrix)
    })

    meshRef.current.instanceMatrix.needsUpdate = true
  })

  return (
    <instancedMesh ref={meshRef} args={[null, null, STROLLER_COUNT]} frustumCulled={false}>
      <sphereGeometry args={[DOT_RADIUS, 12, 12]} />
      <meshBasicMaterial color="#eae6da" />
    </instancedMesh>
  )
}

// ---------- 2. Walkers ----------

function Walker({ start, index }) {
  const dotRef = useRef()

  // The route line has three points: start → corner → where the walker is now.
  const route = useMemo(() => {
    const geometry = new THREE.BufferGeometry()
    geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(9), 3))
    const material = new THREE.LineBasicMaterial({ color: '#e5fc53' })
    const line = new THREE.Line(geometry, material)
    line.frustumCulled = false
    return line
  }, [])

  // Everyone ends up standing in a small circle around the pin.
  const seatAngle = (index / WALKERS.length) * Math.PI * 2 + 0.6
  const seat = {
    x: FOCUS_PIN.x + Math.cos(seatAngle) * 0.26,
    z: FOCUS_PIN.z + Math.sin(seatAngle) * 0.26,
  }

  useFrame(() => {
    const progress = walkProgress(gatherAt(story.progress), index)

    // The walk is two straight legs. Work out how long each one is…
    const legX = Math.abs(seat.x - start.x)
    const legZ = Math.abs(seat.z - start.z)
    const walked = progress * (legX + legZ)

    // …then how far along each leg we are (0 → 1).
    const alongX = legX === 0 ? 1 : Math.min(1, walked / legX)
    const alongZ = legZ === 0 ? 1 : Math.max(0, (walked - legX) / legZ)

    const x = lerp(start.x, seat.x, alongX)
    const z = lerp(start.z, seat.z, alongZ)
    dotRef.current.position.set(x, DOT_RADIUS * 1.6, z)

    // Walkers appear as the plan chapter begins.
    const visible = smoothstep(0.5, 0.62, story.progress)
    dotRef.current.scale.setScalar(Math.max(0.001, visible))
    route.visible = progress > 0

    // Redraw the route: start → corner → current position.
    const points = route.geometry.attributes.position
    const y = 0.03
    points.setXYZ(0, start.x, y, start.z)
    points.setXYZ(1, lerp(start.x, seat.x, alongX), y, start.z)
    points.setXYZ(2, x, y, z)
    points.needsUpdate = true
  })

  return (
    <>
      <mesh ref={dotRef}>
        <sphereGeometry args={[DOT_RADIUS * 1.6, 16, 16]} />
        <meshBasicMaterial color="#e5fc53" />
      </mesh>
      <primitive object={route} />
    </>
  )
}
