import { useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { story, smoothstep } from '../animations/story.js'
import { FOCUS_PIN } from './sceneData.js'

/*
  THE CAMERA — moves through four fixed "shots" as you scroll.

  Each shot says where the camera stands (`position`) and what it looks at
  (`target`) at a certain point in the story (`at`, from 0 to 1).
  Between two shots we blend from one to the other.

      at 0.00  hero     low, three-quarter view across the city
      at 0.36  radius   straight above, like a map
      at 0.62  plan     close to the bowling pin
      at 0.96  show up  low, circling to the other side of the pin
*/

const pinX = FOCUS_PIN.x
const pinZ = FOCUS_PIN.z

const SHOTS = [
  { at: 0.0, position: [6.4, 5.4, 9.2], target: [-2.6, 0, 0.4] },
  { at: 0.36, position: [0, 33, 4], target: [0, 0, 0] },
  { at: 0.62, position: [pinX + 2.6, 3.3, pinZ + 4.2], target: [pinX - 1.2, 0.1, pinZ] },
  { at: 0.96, position: [pinX - 3.4, 3.1, pinZ + 3.6], target: [pinX + 1.0, 0.2, pinZ] },
]

// On a tall phone screen the same shots would crop the city, so each shot
// can be overridden with a framing that suits portrait.
const PORTRAIT_SHOTS = [
  { at: 0.0, position: [9, 9, 15], target: [0, 0, 3.4] },
  { at: 0.36, position: [0, 46, 5], target: [0, 0, 0] },
  { at: 0.62, position: [pinX + 3.6, 3.6, pinZ + 6], target: [pinX, 0, pinZ + 1.2] },
  { at: 0.96, position: [pinX - 3.8, 2.6, pinZ + 5], target: [pinX, -0.2, pinZ + 0.9] },
]

export default function CameraRig({ reducedMotion }) {
  // Reusable vectors (see the note in City.jsx).
  const wantedPosition = useMemo(() => new THREE.Vector3(), [])
  const wantedTarget = useMemo(() => new THREE.Vector3(), [])
  const currentTarget = useMemo(() => new THREE.Vector3(-2.4, 0, 0.6), [])
  const from = useMemo(() => new THREE.Vector3(), [])
  const to = useMemo(() => new THREE.Vector3(), [])

  useFrame((state, delta) => {
    const { camera, size, scene } = state
    const shots = size.width < size.height ? PORTRAIT_SHOTS : SHOTS
    const progress = story.progress

    // Find the two shots we are between.
    let next = shots.findIndex((shot) => shot.at > progress)
    if (next === -1) next = shots.length - 1
    const previous = Math.max(0, next - 1)
    const blend = smoothstep(shots[previous].at, shots[next].at, progress)

    wantedPosition.lerpVectors(from.fromArray(shots[previous].position), to.fromArray(shots[next].position), blend)
    wantedTarget.lerpVectors(from.fromArray(shots[previous].target), to.fromArray(shots[next].target), blend)

    // Cursor parallax: the camera shifts a little with the pointer.
    // Strongest in the hero, fading out as the story takes over.
    if (!reducedMotion) {
      const strength = 1 - smoothstep(0, 0.3, progress) * 0.7
      wantedPosition.x += story.pointerX * 0.7 * strength
      wantedPosition.y -= story.pointerY * 0.35 * strength
    }

    // Ease toward the wanted position instead of jumping there.
    // (Reduced motion: follow the scroll exactly, with no extra drift.)
    const ease = reducedMotion ? 1 : 1 - Math.exp(-delta * 4.5)
    camera.position.lerp(wantedPosition, ease)
    currentTarget.lerp(wantedTarget, ease)
    camera.lookAt(currentTarget)

    // Fog hides the far edge of the city. Keep it tied to how far away the
    // camera is, so the map view is not swallowed by it.
    const distance = camera.position.distanceTo(currentTarget)
    scene.fog.near = distance * 1.1
    scene.fog.far = distance * 1.1 + 24
  })

  return null
}
