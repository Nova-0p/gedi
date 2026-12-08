import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { story, radiusAt, smoothstep } from '../animations/story.js'

/*
  THE RADIUS — a lime circle on the ground, centred on you.

  It is one flat square with a small custom shader. For every pixel the
  shader asks "how far am I from the centre?" and from that draws:
    - the ring itself, right at the radius
    - a faint fill inside it
    - a hairline every kilometre (like a ruler)
    - a sonar pulse that travels outward
*/

const vertexShader = /* glsl */ `
  varying vec2 vPosition;

  void main() {
    // The square is 60 × 60 units, so uv (0→1) maps to (-30→30) km.
    vPosition = (uv - 0.5) * 60.0;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`

const fragmentShader = /* glsl */ `
  uniform float uRadius;
  uniform float uTime;
  uniform vec3 uColor;
  varying vec2 vPosition;

  void main() {
    float d = length(vPosition);       // distance from "you", in km
    float inside = step(d, uRadius);   // 1 inside the radius, 0 outside
    float px = fwidth(d);              // the size of one screen pixel, in km

    // The ring: a crisp line about 2px wide, whatever the zoom.
    float ring = 1.0 - smoothstep(px * 0.5, px * 2.0 + 0.012, abs(d - uRadius));

    // A soft band just inside the ring, and a very faint fill.
    float band = (1.0 - smoothstep(0.0, 0.9, uRadius - d)) * inside * 0.16;
    float fill = inside * 0.045;

    // A hairline at every whole kilometre.
    float toNearestKm = abs(fract(d + 0.5) - 0.5);
    float ticks = (1.0 - smoothstep(px * 0.3, px * 1.2, toNearestKm)) * inside * 0.22;

    // A pulse that starts at the centre and fades as it reaches the ring.
    float phase = fract(uTime * 0.22);
    float pulse = (1.0 - smoothstep(0.0, 0.22, abs(d - phase * uRadius)));
    pulse *= (1.0 - phase) * inside * 0.3;

    float alpha = ring + band + fill + ticks + pulse;
    gl_FragColor = vec4(uColor, alpha);
  }
`

export default function RadiusRing({ reducedMotion }) {
  const materialRef = useRef()
  const youRef = useRef()

  const uniforms = useMemo(
    () => ({
      uRadius: { value: 1 },
      uTime: { value: 0 },
      uColor: { value: new THREE.Color('#e5fc53') },
    }),
    [],
  )

  useFrame((state) => {
    const time = state.clock.elapsedTime
    const inHero = 1 - smoothstep(0.02, 0.1, story.progress)
    const breath = reducedMotion ? 0 : Math.sin(time * 0.9) * 0.12 * inHero

    materialRef.current.uniforms.uRadius.value = radiusAt(story.progress) + breath
    materialRef.current.uniforms.uTime.value = reducedMotion ? 0 : time

    // The "you are here" dot pulses a little.
    const beat = reducedMotion ? 1 : 1 + Math.sin(time * 3) * 0.12
    youRef.current.scale.setScalar(beat)
  })

  return (
    <group>
      {/* the ring, lying flat just above the ground */}
      <mesh rotation-x={-Math.PI / 2} position-y={0.012}>
        <planeGeometry args={[60, 60]} />
        <shaderMaterial
          ref={materialRef}
          vertexShader={vertexShader}
          fragmentShader={fragmentShader}
          uniforms={uniforms}
          transparent
          depthWrite={false}
        />
      </mesh>

      {/* you */}
      <mesh ref={youRef} rotation-x={-Math.PI / 2} position-y={0.02}>
        <circleGeometry args={[0.11, 32]} />
        <meshBasicMaterial color="#e5fc53" />
      </mesh>
    </group>
  )
}
