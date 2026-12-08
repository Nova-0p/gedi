import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { story, radiusAt, smoothstep } from '../animations/story.js'
import { FOCUS_PIN, PINS } from './sceneData.js'

/*
  PLAN PINS — each plan near you is a thin lime marker with a name tag.

  A pin stays hidden until your radius reaches it, then it rises out of
  the ground. That is the product in one gesture: widen the circle,
  find more to do.

  The name tags are ordinary HTML elements that sit on top of the canvas
  (they are created in WanderScene.jsx). `labelElements` is a ref holding
  them, keyed by pin id. Every frame we work out where each pin is on
  screen and move its tag there.
*/

const STEM_HEIGHT = 1.1
const TAG_HEIGHT = 1.42 // the tag floats just above the head of the pin

export default function PlanPins({ labelElements }) {
  return PINS.map((pin) => <Pin key={pin.id} pin={pin} labelElements={labelElements} />)
}

function Pin({ pin, labelElements }) {
  const groupRef = useRef()
  const isFocus = pin.id === FOCUS_PIN.id
  const point = useMemo(() => new THREE.Vector3(), [])

  useFrame((state) => {
    const radius = radiusAt(story.progress)
    // 0 while the radius has not reached the pin, 1 once it has passed it.
    const found = smoothstep(pin.distance - 0.15, pin.distance + 0.35, radius)

    // Grow from the ground up. (A scale of exactly 0 breaks the maths, so stop just above it.)
    groupRef.current.scale.set(1, Math.max(0.001, found), 1)
    groupRef.current.visible = found > 0.01

    // ----- the name tag -----
    const label = labelElements.current[pin.id]
    if (!label) return

    // project() turns a 3D point into "screen space": x and y from -1 to 1,
    // where (0, 0) is the middle of the canvas. z > 1 means behind the camera.
    point.set(pin.x, TAG_HEIGHT * found, pin.z).project(state.camera)
    const left = (point.x * 0.5 + 0.5) * state.size.width
    const top = (-point.y * 0.5 + 0.5) * state.size.height
    label.style.transform = `translate(-50%, -50%) translate(${left.toFixed(1)}px, ${top.toFixed(1)}px)`

    // Once the story dives in on one plan, the other name tags fade away.
    const diving = smoothstep(0.46, 0.58, story.progress)
    const opacity = isFocus ? found : found * (1 - diving)
    label.style.opacity = point.z > 1 ? 0 : opacity
  })

  return (
    <group position={[pin.x, 0, pin.z]}>
      <group ref={groupRef}>
        {/* the stem */}
        <mesh position-y={STEM_HEIGHT / 2}>
          <boxGeometry args={[0.022, STEM_HEIGHT, 0.022]} />
          <meshBasicMaterial color="#e5fc53" />
        </mesh>
        {/* the head */}
        <mesh position-y={STEM_HEIGHT + 0.08} rotation-y={Math.PI / 4}>
          <octahedronGeometry args={[isFocus ? 0.13 : 0.09]} />
          <meshBasicMaterial color="#e5fc53" />
        </mesh>
        {/* a flat ring on the ground, so the pin also reads from straight above */}
        <mesh rotation-x={-Math.PI / 2} position-y={0.02}>
          <ringGeometry args={[0.15, 0.19, 40]} />
          <meshBasicMaterial color="#e5fc53" />
        </mesh>
      </group>
    </group>
  )
}
