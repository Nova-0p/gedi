/*
  What we show when a list has nothing in it.
  `children` is where the caller puts a button or two.
*/
export default function EmptyState({ title, text, children }) {
  return (
    <div className="empty">
      <p className="empty__title">{title}</p>
      {text && <p className="muted">{text}</p>}
      {children && <div className="empty__actions">{children}</div>}
    </div>
  )
}
