import Button from '../components/ui/Button.jsx'

// Shown for any URL that does not match a route.
export default function NotFound() {
  return (
    <div className="page page--narrow notfound">
      <p className="label">404 — off the map</p>
      <h1 className="page__title">
        You wandered <span className="serif">a bit too far.</span>
      </h1>
      <p className="muted">That page is outside every radius we know of.</p>
      <Button to="/discover" variant="lime" size="lg">
        Back to the map
      </Button>
    </div>
  )
}
