import { RADIUS_STEPS } from '../../data/areas.js'

/*
  The radius slider — the main control on Discover.

  A normal range input moves in even steps, but our radii are not even
  (1, 2, 5, 10, 20, 50). So the slider actually picks a POSITION in the
  RADIUS_STEPS list (0–5), and we look up the km value from that.
*/
export default function RadiusControl({ radiusKm, onChange }) {
  const position = RADIUS_STEPS.indexOf(radiusKm)

  return (
    <div className="radius">
      <p className="radius__value" aria-hidden="true">
        {String(radiusKm).padStart(2, '0')}
        <span className="label">km radius</span>
      </p>

      <input
        className="radius__slider"
        type="range"
        min="0"
        max={RADIUS_STEPS.length - 1}
        step="1"
        value={position}
        onChange={(event) => onChange(RADIUS_STEPS[Number(event.target.value)])}
        aria-label="Search radius"
        aria-valuetext={`${radiusKm} kilometres`}
        // tells the CSS how much of the track to fill with ink
        style={{ '--fill': `${(position / (RADIUS_STEPS.length - 1)) * 100}%` }}
      />

      <div className="radius__steps label" aria-hidden="true">
        {RADIUS_STEPS.map((step) => (
          <button
            key={step}
            type="button"
            tabIndex={-1}
            className={step === radiusKm ? 'is-active' : ''}
            onClick={() => onChange(step)}
          >
            {step}
          </button>
        ))}
      </div>
    </div>
  )
}
