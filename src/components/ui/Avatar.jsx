/*
  A generated avatar: the person's initial on one of four brand colourways.
  The colourway is picked from their id, so the same person always gets
  the same one. No photos are needed (or stored).
*/
const COLOURWAYS = ['avatar--ink', 'avatar--lime', 'avatar--moss', 'avatar--sand']

// Add up the character codes of the id to get a stable number.
function hash(text) {
  let total = 0
  for (const character of text) total += character.charCodeAt(0)
  return total
}

export default function Avatar({ user, size = 40 }) {
  const colourway = COLOURWAYS[hash(user.id) % COLOURWAYS.length]

  return (
    <span
      className={`avatar ${colourway}`}
      style={{ width: size, height: size, fontSize: size * 0.44 }}
      aria-hidden="true"
    >
      {user.name[0]}
    </span>
  )
}
