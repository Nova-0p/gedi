/*
  A small label. `tone` changes the colour:
  'plain' | 'lime' | 'ink' | 'ember'
*/
export default function Tag({ tone = 'plain', children }) {
  return <span className={`tag tag--${tone}`}>{children}</span>
}
