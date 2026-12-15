import { Link } from 'react-router-dom'

/*
  Button: the one button for the whole app.

  WHY HAVE A BUTTON COMPONENT AT ALL?
  Without it, every page would write <button className="btn btn--lime btn--lg">
  by hand, and sooner or later someone would forget a class or spell it wrong.
  With it, every page writes <Button variant="lime" size="lg"> and all buttons
  look and behave the same. To restyle every button, you edit one CSS file
  (src/styles/ui.css), not thirty pages.

  ─────────────────────────────────────────────────────────────────────────
  THE PROPS (the settings you pass in)
  ─────────────────────────────────────────────────────────────────────────

  variant: how important the button looks. Pick by meaning, not by colour:
    'lime'    The MAIN action on the screen: Join, "Publish plan", "Find a plan nearby".
              Bright green. Use one per screen, so the eye knows where to go.
    'ink'     A strong but secondary action: "Log in" in the nav. Black. (default)
    'line'    A quieter action: "Withdraw request", "Host a plan". Outline only.
    'ghost'   The quietest: "Leave this plan". It looks like underlined text.
    'danger'  Something that can't be undone: "Cancel this plan". Red outline.

  size: 'sm' (inside cards and lists) | 'md' (default) | 'lg' (big page actions)

  to: if you pass it, the button NAVIGATES to another page instead of doing an
      action. See "BUTTON OR LINK?" below.

  className: extra classes for one-off layout tweaks (like "auth__submit"),
             added after the standard ones.

  children: whatever goes between <Button> and </Button>: text, icons or both.
            An icon placed LAST (like <ArrowRight />) nudges right on hover.

  ...rest: EVERY other prop (onClick, type, disabled, aria-label…) is collected
           into `rest` and passed straight on to the real element. That's why
           Button doesn't need to list onClick or disabled itself.

  ─────────────────────────────────────────────────────────────────────────
  BUTTON OR LINK?
  ─────────────────────────────────────────────────────────────────────────
  HTML has two different things that both look like "a button":
    <button>  DOES something on this page   (join a plan, send a form)
    <a>/Link  GOES somewhere else           (open the Discover page)

  Screen readers, the keyboard and the browser treat them differently (a link
  can be opened in a new tab, a button can't), so using the right one matters.
  This component picks for you: give it `to` and you get a Link; leave `to`
  out and you get a <button>. Both get the same classes, so they look identical.

  ─────────────────────────────────────────────────────────────────────────
  EXAMPLES FROM GEDI (copied from the real files)
  ─────────────────────────────────────────────────────────────────────────
    // Goes to a page → renders <Link>                       (landing/Story.jsx)
    <Button to="/discover" variant="lime" size="lg">Find a plan nearby <ArrowRight /></Button>

    // Does an action → renders <button>; onClick passes through ...rest  (events/JoinPanel.jsx)
    <Button variant="ghost" onClick={() => leaveEvent(event.id)}>Leave this plan</Button>

    // Sends a form → type="submit" overrides the default "button" (see below)  (pages/CreateEvent.jsx)
    <Button type="submit" variant="lime" size="lg" disabled={isSending}>Publish plan <ArrowRight /></Button>
*/
export default function Button({ variant = 'ink', size = 'md', to, className = '', children, ...rest }) {
  // Build the class list. variant="lime", size="lg" gives:
  //   "btn btn--lime btn--lg "
  //   btn        → the shared look (font, padding, hover and press effects)
  //   btn--lime  → the colours for this variant
  //   btn--lg    → the padding for this size
  // All of these are defined in src/styles/ui.css.
  const classes = `btn btn--${variant} btn--${size} ${className}`

  // Case 1: `to` was given, so this button goes to another page.
  // React Router's <Link> changes the page WITHOUT reloading the whole site,
  // which keeps everything in context (the logged-in user, loaded plans) in memory.
  if (to) {
    return (
      <Link to={to} className={classes} {...rest}>
        {children}
      </Link>
    )
  }

  // Case 2: no `to`, so this is a real <button> that runs code when clicked.
  //
  // Why type="button"? A <button> inside a <form> is type="submit" by default,
  // so clicking ANY button in a form, even "Cancel", would send the form.
  // Making "button" the default stops that. Real submit buttons pass
  // type="submit", and because {...rest} comes AFTER type="button",
  // their value wins.
  //
  // `disabled` also arrives through {...rest}. The browser then ignores clicks,
  // and ui.css fades the button (.btn:disabled). Forms use it while saving,
  // so nobody can submit twice.
  return (
    <button type="button" className={classes} {...rest}>
      {children}
    </button>
  )
}
