import { useEffect, useRef, useState } from 'react'
import { Canvas } from '@react-three/fiber'
import CameraRig from './CameraRig.jsx'
import City from './City.jsx'
import RadiusRing from './RadiusRing.jsx'
import PlanPins from './PlanPins.jsx'
import Wanderers from './Wanderers.jsx'
import { FOCUS_PIN, PINS } from './sceneData.js'

/*
  WANDER SCENE — the 3D world behind the landing page.

  Everything 3D lives in this folder (src/three) and nowhere else.
  The rest of the app never imports three.js, and this file is loaded
  lazily, so pages like Discover never download it.

  How it works with scrolling:
    scroll  →  story.progress (0 → 1)  →  each part below reads it per frame

    <CameraRig>   moves the camera between four shots
    <City>        lights up the blocks inside your radius
    <RadiusRing>  draws the lime circle
    <PlanPins>    plans appear as the radius reaches them (and their name tags follow)
    <Wanderers>   people walk the streets to the plan
*/

export default function WanderScene({ reducedMotion }) {
  const wrapperRef = useRef(null)
  // The pins' name tags, keyed by pin id: { bowling: <div>, coffee: <div>, … }
  const labelElements = useRef({})
  const [onScreen, setOnScreen] = useState(true)

  // Stop rendering when the scene scrolls out of view — saves battery.
  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => setOnScreen(entry.isIntersecting))
    observer.observe(wrapperRef.current)
    return () => observer.disconnect()
  }, [])

  return (
    <div ref={wrapperRef} className="scene">
      <Canvas
        flat // no tone mapping: colours come out exactly as the palette says
        dpr={[1, 1.75]} // cap the pixel density so phones do not overwork
        frameloop={onScreen ? 'always' : 'never'}
        camera={{ fov: 32, near: 0.1, far: 140, position: [6.4, 5.4, 9.2] }}
        gl={{ antialias: true, powerPreference: 'high-performance' }}
      >
        <color attach="background" args={['#182c25']} />
        <fog attach="fog" args={['#182c25', 12, 40]} />

        {/* soft light from the sky, plus one "sun" to give the blocks a lit side */}
        <hemisphereLight args={['#eae6da', '#182c25', 1.7]} />
        <directionalLight position={[-6, 10, 5]} intensity={1.7} color="#fffbe9" />

        {/* the ground */}
        <mesh rotation-x={-Math.PI / 2}>
          <planeGeometry args={[160, 160]} />
          <meshBasicMaterial color="#182c25" />
        </mesh>

        <CameraRig reducedMotion={reducedMotion} />
        <City reducedMotion={reducedMotion} />
        <RadiusRing reducedMotion={reducedMotion} />
        <PlanPins labelElements={labelElements} />
        <Wanderers reducedMotion={reducedMotion} />
      </Canvas>

      {/* Name tags for the pins. Plain HTML laid over the canvas — crisper
          than text drawn in 3D. <PlanPins> moves each one every frame. */}
      <div className="scene__labels">
        {PINS.map((pin) => (
          <div
            key={pin.id}
            ref={(element) => (labelElements.current[pin.id] = element)}
            className={pin.id === FOCUS_PIN.id ? 'pin-label is-focus' : 'pin-label'}
          >
            {pin.label}
            <span>{pin.distance.toFixed(1)} km</span>
          </div>
        ))}
      </div>
    </div>
  )
}
