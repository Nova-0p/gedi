/*
  Cover art for a plan — drawn in code, so there are no stock photos.

  Every drawing shows the activity FROM ABOVE, the way a map would:
  a coffee cup is two circles, a bowling lane is ten dots and a ball.
  It ties the covers back to the map that गedi is built around.

  Colours come from three CSS variables set by the `tone` class
  (see .art--ink / .art--ivory / .art--lime in ui.css):
    --art-bg, --art-fg (lines), --art-pop (the one filled accent shape)
*/

const line = { fill: 'none', stroke: 'var(--art-fg)', strokeWidth: 2 }
const pop = { fill: 'var(--art-pop)', stroke: 'none' }
const solid = { fill: 'var(--art-fg)', stroke: 'none' }

// Each entry returns the SVG shapes for one activity, on a 120 × 120 canvas.
const DRAWINGS = {
  coffee: () => (
    <>
      <circle cx="56" cy="62" r="40" {...line} />
      <circle cx="56" cy="62" r="25" {...line} />
      <circle cx="56" cy="62" r="19" {...pop} />
      <path d="M81 54h9a8 8 0 0 1 0 16h-9" {...line} />
    </>
  ),
  food: () => (
    <>
      <circle cx="54" cy="60" r="40" {...line} />
      <circle cx="54" cy="60" r="29" {...line} />
      <circle cx="44" cy="52" r="8" {...pop} />
      <circle cx="62" cy="52" r="8" {...pop} />
      <circle cx="53" cy="68" r="8" {...pop} />
      <path d="M100 22 88 102M108 24 96 104" {...line} />
    </>
  ),
  sports: () => (
    <>
      <rect x="26" y="14" width="68" height="92" {...line} />
      <path d="M26 60h68M60 14v32M60 74v32M26 46h68M26 74h68M35 14v92M85 14v92" {...line} />
      <circle cx="72" cy="88" r="5" {...pop} />
    </>
  ),
  bowling: () => (
    <>
      {/* ten pins, seen from above: rows of 4, 3, 2 and 1 */}
      {[
        [39, 22], [53, 22], [67, 22], [81, 22],
        [46, 34], [60, 34], [74, 34],
        [53, 46], [67, 46],
        [60, 58],
      ].map(([x, y]) => (
        <circle key={`${x}-${y}`} cx={x} cy={y} r="4.5" {...line} />
      ))}
      <circle cx="60" cy="90" r="17" {...pop} />
      <circle cx="55" cy="85" r="2.4" fill="var(--art-bg)" />
      <circle cx="65" cy="85" r="2.4" fill="var(--art-bg)" />
      <circle cx="60" cy="93" r="2.4" fill="var(--art-bg)" />
      <path d="M26 10v100M94 10v100" {...line} />
    </>
  ),
  'table-tennis': () => (
    <>
      <rect x="28" y="16" width="64" height="88" {...line} />
      <path d="M60 16v88" {...line} strokeDasharray="3 4" />
      <path d="M20 60h80" {...line} strokeWidth="3.5" />
      <circle cx="76" cy="38" r="6" {...pop} />
    </>
  ),
  games: () => (
    <>
      {/* seven hexagon tiles */}
      {[
        [60, 60, true],
        [60, 30], [60, 90],
        [34, 45], [86, 45],
        [34, 75], [86, 75],
      ].map(([x, y, isCentre]) => (
        <path
          key={`${x}-${y}`}
          d={`M${x - 15} ${y}l7.5-13h15l7.5 13-7.5 13h-15z`}
          {...(isCentre ? pop : line)}
        />
      ))}
      <circle cx="60" cy="60" r="3.5" fill="var(--art-bg)" />
    </>
  ),
  cinema: () => (
    <>
      <rect x="22" y="16" width="76" height="7" {...pop} />
      {/* four rows of seats */}
      {[44, 60, 76, 92].map((y, row) =>
        [30, 42, 54, 66, 78, 90].map((x, seat) => (
          <rect
            key={`${x}-${y}`}
            x={x - 4}
            y={y - 4}
            width="8"
            height="8"
            {...(row === 2 && (seat === 2 || seat === 3) ? solid : line)}
          />
        )),
      )}
    </>
  ),
  music: () => (
    <>
      <circle cx="60" cy="60" r="44" {...line} />
      <circle cx="60" cy="60" r="36" {...line} strokeWidth="1" />
      <circle cx="60" cy="60" r="29" {...line} strokeWidth="1" />
      <circle cx="60" cy="60" r="22" {...line} strokeWidth="1" />
      <circle cx="60" cy="60" r="14" {...pop} />
      <circle cx="60" cy="60" r="2.5" fill="var(--art-bg)" />
    </>
  ),
  outdoors: () => (
    <>
      {/* contour lines around a summit */}
      <path d="M14 66c0-30 22-52 50-50s46 20 44 46-22 44-50 44-44-14-44-40z" {...line} />
      <path d="M28 64c0-22 16-38 36-36s32 14 30 32-16 32-34 32-32-10-32-28z" {...line} />
      <path d="M42 62c0-13 10-22 22-21s19 9 18 19-10 19-20 19-20-6-20-17z" {...line} />
      <circle cx="62" cy="60" r="6" {...pop} />
    </>
  ),
  nightlife: () => (
    <>
      <circle cx="60" cy="60" r="34" {...line} />
      {/* glasses around a table */}
      <circle cx="60" cy="34" r="8" {...line} />
      <circle cx="84" cy="52" r="8" {...pop} />
      <circle cx="75" cy="80" r="8" {...line} />
      <circle cx="45" cy="80" r="8" {...line} />
      <circle cx="36" cy="52" r="8" {...line} />
      <circle cx="60" cy="60" r="3" {...solid} />
    </>
  ),
  run: () => (
    <>
      <rect x="14" y="26" width="92" height="68" rx="34" {...line} />
      <rect x="24" y="36" width="72" height="48" rx="24" {...line} />
      <rect x="34" y="46" width="52" height="28" rx="14" {...line} />
      <circle cx="78" cy="31" r="6" {...pop} />
    </>
  ),
}

/**
 * `kind` is the event's `art` if it has one, otherwise its category.
 * `tone` is 'ink' | 'ivory' | 'lime'.
 */
export default function CategoryArt({ kind, tone = 'ink', className = '' }) {
  const draw = DRAWINGS[kind] || DRAWINGS.outdoors

  return (
    <svg
      className={`art art--${tone} ${className}`}
      viewBox="0 0 120 120"
      aria-hidden="true"
      preserveAspectRatio="xMidYMid slice"
    >
      <rect width="120" height="120" fill="var(--art-bg)" />
      {draw()}
    </svg>
  )
}

// Give each event a tone that stays the same every time it is drawn.
const TONES = ['ink', 'ivory', 'lime', 'ink', 'ivory']

export function toneFor(eventId) {
  let total = 0
  for (const character of eventId) total += character.charCodeAt(0)
  return TONES[total % TONES.length]
}
