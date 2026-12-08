import { Star } from 'lucide-react'

/*
  A 1–5 star rating.
  - Give it `onChange` and it becomes an input (five buttons).
  - Leave `onChange` out and it just displays a value.
*/
export default function Stars({ value, onChange, label = 'Rating', size = 22 }) {
  const stars = [1, 2, 3, 4, 5]

  if (!onChange) {
    return (
      <span className="stars" role="img" aria-label={`${value} out of 5`}>
        {stars.map((star) => (
          <Star key={star} size={size} className={star <= Math.round(value) ? 'is-on' : ''} />
        ))}
      </span>
    )
  }

  return (
    <span className="stars stars--input" role="radiogroup" aria-label={label}>
      {stars.map((star) => (
        <button
          key={star}
          type="button"
          role="radio"
          aria-checked={value === star}
          aria-label={`${star} ${star === 1 ? 'star' : 'stars'}`}
          onClick={() => onChange(star)}
        >
          <Star size={size} className={star <= value ? 'is-on' : ''} />
        </button>
      ))}
    </span>
  )
}
