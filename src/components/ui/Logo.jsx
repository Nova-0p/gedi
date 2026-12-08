/*
  The गedi wordmark, drawn by hand as SVG strokes (no font needed).

  The idea: in Devanagari, letters hang from a headline called the
  shirorekha. Here that line leaves the ग, runs on over the Latin "e",
  and lands on the stem of the "d" — one route joining two scripts.
  The dot of the "i" is the destination pin.

  It uses `currentColor`, so it takes the text colour of wherever it sits.
*/
export default function Logo({ height = 28, dotColor = 'var(--lime)', className = '', title = 'गedi' }) {
  return (
    <svg
      className={`logo ${className}`}
      viewBox="0 0 250 99"
      height={height}
      role="img"
      aria-label={title}
      fill="none"
      stroke="currentColor"
      strokeWidth="13"
    >
      {/* the headline (shirorekha) */}
      <path className="logo__line" d="M0 13H216.5" />
      {/* ग — the hook, then the stem */}
      <path d="M31 13V50C31 69 7 70 7 51" strokeLinecap="round" />
      <path d="M65 13V92.5" />
      {/* e */}
      <path d="M92 62H140A24 24 0 1 0 133 79" />
      {/* d — bowl, then a stem that reaches up to the headline */}
      <circle cx="186" cy="62" r="24" />
      <path d="M210 13V92.5" />
      {/* i */}
      <path d="M240 38V92.5" />
      <circle className="logo__dot" cx="240" cy="13" r="8.5" fill={dotColor} stroke="none" />
    </svg>
  )
}
