import { useMemo } from 'react'
import { PINS, createCityBlocks } from '../../three/sceneData.js'

/*
  A flat, top-down SVG of the same city the 3D scene shows.

  It appears in two situations:
    1. for a moment, while the 3D code is still downloading
    2. permanently, if the browser cannot run WebGL

  It is built from the same block and pin data as the 3D scene,
  so the two always match.
*/
const RADIUS = 5 // show a 5 km radius

export default function StoryFallback() {
  const blocks = useMemo(() => createCityBlocks(), [])

  return (
    <svg className="scene scene--flat" viewBox="-13 -8 26 16" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      {blocks.map((block, index) => (
        <rect
          key={index}
          x={block.x - block.width / 2}
          y={block.z - block.depth / 2}
          width={block.width}
          height={block.depth}
          fill={Math.hypot(block.x, block.z) < RADIUS ? '#eae6da' : '#223d32'}
        />
      ))}
      <circle r={RADIUS} fill="rgba(229, 252, 83, 0.06)" stroke="#e5fc53" strokeWidth="0.05" />
      <circle r="0.12" fill="#e5fc53" />
      {PINS.filter((pin) => pin.distance < RADIUS).map((pin) => (
        <circle key={pin.id} cx={pin.x} cy={pin.z} r="0.17" fill="#182c25" stroke="#e5fc53" strokeWidth="0.06" />
      ))}
    </svg>
  )
}
