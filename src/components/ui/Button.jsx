import { Link } from 'react-router-dom'

/*
  One button for the whole app.

  variant: 'lime' (the main action) | 'ink' | 'line' (outlined) | 'ghost'
  size:    'md' | 'sm' | 'lg'

  Pass `to="/somewhere"` and it renders a router <Link> that looks the same.
  Any other props (onClick, type, disabled…) are passed straight through.
*/
export default function Button({ variant = 'ink', size = 'md', to, className = '', children, ...rest }) {
  const classes = `btn btn--${variant} btn--${size} ${className}`

  if (to) {
    return (
      <Link to={to} className={classes} {...rest}>
        {children}
      </Link>
    )
  }

  return (
    <button type="button" className={classes} {...rest}>
      {children}
    </button>
  )
}
