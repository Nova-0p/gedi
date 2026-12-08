import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { story, radiusAt, smoothstep, lerp } from '../animations/story.js'
import { createCityBlocks } from './sceneData.js'

/*
  THE CITY — about 1,900 buildings drawn as ONE instanced mesh.

  An instanced mesh draws the same box many times in a single draw call,
  each copy with its own position, size and colour. That is what keeps
  this fast.

  The idea the scene has to sell: your radius is your world.
  A block inside your radius stands tall and turns ivory.
  A block outside stays low and dark.
  As the radius grows on scroll, the city wakes up around you.

  The cursor also carries a small pool of light, so the city reacts
  wherever you point.
*/

const DARK = new THREE.Color('#223d32')
const LIT = new THREE.Color('#eae6da')
const GROUND = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0) // the plane y = 0

export default function City({ reducedMotion }) {
  const meshRef = useRef()
  const blocks = useMemo(() => createCityBlocks(), [])

  // One box, shared by every building. We paint its corners so each wall
  // fades from full colour at the roof to shadow at street level — it
  // makes the blocks read as solid forms instead of flat beige.
  const geometry = useMemo(() => {
    const box = new THREE.BoxGeometry(1, 1, 1)
    const corners = box.attributes.position
    const shades = []
    for (let i = 0; i < corners.count; i++) {
      const isRoofCorner = corners.getY(i) > 0
      shades.push(...(isRoofCorner ? [1, 1, 1] : [0.3, 0.4, 0.34]))
    }
    box.setAttribute('color', new THREE.Float32BufferAttribute(shades, 3))
    return box
  }, [])

  // Reusable objects — creating new ones every frame would waste memory.
  const helper = useMemo(() => new THREE.Object3D(), [])
  const colour = useMemo(() => new THREE.Color(), [])
  const cursorOnGround = useMemo(() => new THREE.Vector3(999, 0, 999), [])
  const last = useRef({ radius: -1, cursorX: 0, cursorZ: 0 })

  useFrame((state) => {
    const mesh = meshRef.current
    const radius = radiusAt(story.progress) + heroBreath(state.clock.elapsedTime, reducedMotion)

    // Where does the cursor point on the ground? (ray from camera → plane y=0)
    cursorOnGround.set(999, 0, 999) // far away = no cursor light
    if (story.pointerActive && !reducedMotion) {
      state.raycaster.setFromCamera(state.pointer, state.camera)
      if (!state.raycaster.ray.intersectPlane(GROUND, cursorOnGround)) {
        cursorOnGround.set(999, 0, 999)
      }
    }

    // Skip all the work if nothing changed since the last frame.
    const unchanged =
      Math.abs(radius - last.current.radius) < 0.002 &&
      Math.abs(cursorOnGround.x - last.current.cursorX) < 0.01 &&
      Math.abs(cursorOnGround.z - last.current.cursorZ) < 0.01
    if (unchanged) return
    last.current = { radius, cursorX: cursorOnGround.x, cursorZ: cursorOnGround.z }

    blocks.forEach((block, index) => {
      const fromYou = Math.hypot(block.x, block.z)
      const fromCursor = Math.hypot(block.x - cursorOnGround.x, block.z - cursorOnGround.z)

      // 1 = fully inside the radius, 0 = outside, with a soft edge between.
      const insideRadius = 1 - smoothstep(radius - 0.5, radius + 0.1, fromYou)
      const nearCursor = (1 - smoothstep(0, 1.3, fromCursor)) * 0.85
      const lit = Math.max(insideRadius, nearCursor)

      const height = block.height * lerp(0.4, 1, lit)
      helper.position.set(block.x, height / 2, block.z)
      helper.scale.set(block.width, height, block.depth)
      helper.updateMatrix()
      mesh.setMatrixAt(index, helper.matrix)

      colour.copy(DARK).lerp(LIT, lit)
      mesh.setColorAt(index, colour)
    })

    mesh.instanceMatrix.needsUpdate = true
    mesh.instanceColor.needsUpdate = true
  })

  return (
    <instancedMesh ref={meshRef} args={[geometry, null, blocks.length]} frustumCulled={false}>
      <meshStandardMaterial vertexColors roughness={0.9} metalness={0} />
    </instancedMesh>
  )
}

// In the hero the radius gently "breathes" so the scene never sits still.
function heroBreath(time, reducedMotion) {
  if (reducedMotion) return 0
  const inHero = 1 - smoothstep(0.02, 0.1, story.progress)
  return Math.sin(time * 0.9) * 0.12 * inHero
}
