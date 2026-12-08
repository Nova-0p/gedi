# गedi

**Nobody to go with? Go anyway.**

गedi (from *gedi* — a loop around town with no destination) is a location-based social app:
pick a radius, find a small plan near you, join it, chat inside the app, show up, and rate each
other anonymously afterwards.

This folder is the **frontend only**. There is no server yet: all data is mock data held in
React state, so it resets when you refresh. It is built to be read — the app code uses plain
React (components, props, state, context, a few custom hooks) with comments explaining the
decisions.

---

## Run it

```bash
./start.sh         # installs dependencies if needed, then opens http://localhost:5173
```

Or by hand:

```bash
npm install
npm run dev        # http://localhost:5173
```

```bash
npm run build      # production build into dist/
npm run preview    # serve that build locally
```

You need Node 20 or newer. The map tiles load from the internet (OpenFreeMap, free, no API
key); everything else works offline.

---

## A five-minute tour

| Go to | Try this |
| --- | --- |
| `/` | Scroll. The city, the radius ring, the pins and the camera are all driven by the scrollbar. Move the mouse over the city. |
| `/discover` | Drag the radius slider from 1 to 50 km and watch the list and the map change together. Hover a row; click a numbered pin. |
| `/events/evt-bowling` | Press **Ask to join**. The host "approves" after ~5 seconds, which unlocks the meeting point and the group chat. Then try **Bring a +1** and post a question. |
| `/events/evt-run` | This plan is happening right now. Check in with the code `LOOP42`. |
| `/review/evt-ramen` | A plan that ended yesterday. Rate the people who checked in. |
| `/dashboard` | Open the **Hosting** tab and approve or decline the people asking to join your plan. |
| `/messages` | Send a message — someone replies. Accept the message request at the top. |
| `/create` | Fill in the form and watch the preview update. Publishing takes you to the new plan. |
| `/profile` | Edit your own profile. Then visit `/profile/u-ishita` to see "Not enough reviews yet". |

Everyone in the app is made up. To log in, use the one demo account: username **Aditya**,
password **1234** (the **Log in** button is in the top bar of every page).

### Public and private pages

| Who | Can open |
| --- | --- |
| Anyone | `/` (landing), `/login`, `/discover`, `/events/:id` |
| Logged in only | `/create`, `/dashboard`, `/messages`, `/profile`, `/review/:id` |

A visitor who opens a private page is sent to `/login` and brought back afterwards. On a
plan's page a visitor sees the plan itself, but not who is going or the questions, and the
join button reads **Log in to join**. The rules live in two small places: the route table in
`App.jsx` and the gate in `components/layout/RequireAuth.jsx`.

---

## Folder structure

```
gedi/
├── index.html                 the single HTML page; React mounts into <div id="root">
├── vite.config.js
├── public/                    files served as-is (favicon)
└── src/
    ├── main.jsx               entry point: fonts, styles, router, context providers
    ├── App.jsx                the route table — which URL shows which page
    │
    ├── pages/                 one file per screen
    │   ├── Landing.jsx            the immersive landing page (just a table of contents)
    │   ├── Login.jsx              the split-screen login page
    │   ├── Discover.jsx           radius + list + map
    │   ├── EventDetails.jsx       one plan
    │   ├── CreateEvent.jsx        the "host a plan" form
    │   ├── Dashboard.jsx          my plans, requests, activity
    │   ├── Messages.jsx           conversation list + open thread
    │   ├── Profile.jsx            mine or someone else's
    │   ├── Review.jsx             anonymous ratings after a plan
    │   └── NotFound.jsx
    │
    ├── components/            reusable pieces, grouped by where they are used
    │   ├── ui/                    Button, Logo, Avatar, Tag, Stars, SeatMeter, CategoryArt…
    │   ├── layout/                AppLayout, AppNav, NotificationBell, RequireAuth (the login gate)
    │   ├── events/                EventCard, EventMap, RadiusControl, JoinPanel, CommentSection, HostRequests
    │   ├── chat/                  ChatThread
    │   └── landing/               Story, Definition, ThisWeek, Rules, FinalCta, Marquee, LandingNav
    │
    ├── context/               shared data (see "How the data flows")
    │   ├── UserContext.jsx
    │   ├── NotificationsContext.jsx
    │   ├── EventsContext.jsx
    │   └── ChatContext.jsx
    │
    ├── hooks/                 small reusable pieces of logic
    │   ├── useNearbyEvents.js     the radius search
    │   ├── useGeolocation.js
    │   ├── useInView.js
    │   ├── useMediaQuery.js
    │   └── useReducedMotion.js
    │
    ├── data/                  the mock database: users, events, messages, notifications…
    ├── utils/                 pure helper functions: distances, dates, seat counting
    ├── styles/                all CSS (tokens → base → ui → landing → auth → app)
    │
    ├── animations/            scroll and motion logic for the landing page
    └── three/                 the 3D scene — the only folder that imports three.js
```

**The rule that keeps this readable:** the difficult visual code lives in `three/` and
`animations/`. Everything else is ordinary React. You can understand the whole app without
opening those two folders, and you can delete them without breaking a single app screen.

---

## How the data flows

There is no state library. Four React contexts hold everything that more than one page needs:

| Context | Holds | Main functions |
| --- | --- | --- |
| `UserContext` | who is logged in (`currentUser`, or `null` for a visitor), everyone's public profile | `login`, `logout`, `getUser`, `updateProfile` |
| `NotificationsContext` | the bell's list, and short-lived toasts | `addNotification`, `showToast` |
| `EventsContext` | every plan, with its members, comments and guest requests | `joinEvent`, `leaveEvent`, `createEvent`, `respondToJoinRequest`, `requestGuest`, `addComment`, `checkIn`, `submitReviews` |
| `ChatContext` | messages per conversation, unread counts | `sendMessage`, `markRead` |

A page reads from a context with a hook (`const { events, joinEvent } = useEvents()`) and calls
its functions when something is clicked. Every function follows the same three steps:

1. look at the current data,
2. check the rule (is there a free seat? am I the host?),
3. save a changed **copy** — never edit an object in place, because React only re-renders when
   it receives a new object.

The rules themselves (how seats are counted, whether a plan is upcoming / live / past) are
small pure functions in `utils/events.js`, so every screen agrees on them.

**One search, two views.** On Discover, the settings (area, radius, category…) are plain
`useState`. `useNearbyEvents` turns them into a list, and that same list is handed to both the
list and the map. Neither one keeps its own copy.

**Things that are derived, not stored.** A plan's seat count, its phase, and which chats you can
see are all calculated on the spot from the event's members. Leaving a plan therefore removes
its group chat automatically — there is nothing to keep in sync.

### What is faked

Search the code for `DEMO ONLY`. With no server there is nobody on the other side, so:

- a host "approves" your join or guest request after a few seconds (`EventsContext`),
- someone "replies" when you send a chat message (`ChatContext`),
- the check-in code is shown as a hint under the input (`JoinPanel`),
- logging in checks one hard-coded account, `DEMO_ACCOUNT` in `data/users.js` (`UserContext`).

Each context function has a comment naming the API endpoint it stands in for
(`// POST /api/events/:id/join`). When the backend exists, those functions become `fetch` calls
and the pages do not need to change.

---

## How the landing page works

The landing page tells one story as you scroll: *a dark city → your radius grows → plans appear
→ one plan → people walk there.*

```
scrollbar ──► ScrollTrigger ──► story.progress (a number, 0 → 1) ──► the 3D scene reads it every frame
```

- `animations/story.js` holds `story.progress` and the small maths that gives it meaning
  (`radiusAt(progress)`, `seatsFilledAt(progress)`). It is a plain object rather than React
  state because it changes sixty times a second, and state would re-render React every time.
- `animations/useStoryScroll.js` writes to it as you scroll.
- Each file in `three/` reads it inside `useFrame` (a function React Three Fiber calls before
  every frame):

| File | What it does with the progress |
| --- | --- |
| `CameraRig.jsx` | blends the camera between four fixed shots |
| `City.jsx` | ~1,900 buildings in one instanced mesh; blocks inside your radius rise and turn ivory |
| `RadiusRing.jsx` | the lime ring on the ground (a small shader) |
| `PlanPins.jsx` | a pin appears when the radius reaches it; its HTML name tag is moved to match |
| `Wanderers.jsx` | people walk the streets to the plan, leaving a route behind |
| `sceneData.js` | where everything is: the city layout, the pins, the walkers |

The page layout is one CSS trick: the 3D stage is `position: sticky`, and the hero and chapters
are normal blocks that scroll over the top of it (`.story` in `styles/landing.css`).

---

## Design system

Everything visual starts in `styles/tokens.css`.

| | |
| --- | --- |
| **Forest Ink** `#182C25` | primary — text, dark sections |
| **Warm Ivory** `#EAE6DA` | secondary — the app's paper |
| **Electric Lime** `#E5FC53` | accent — one thing per screen, always with ink text on it |
| **Ember** `#D9502F` | signal only — "full", errors, destructive actions |

- **Type:** Bricolage Grotesque (headings and text, condensed for the big moments),
  Instrument Serif italic (the one soft word in a headline), DM Mono (labels and numbers),
  Anek Devanagari (गेड़ी).
- **Logo:** drawn as SVG strokes in `components/ui/Logo.jsx`. The Devanagari headline
  (*shirorekha*) leaves the ग and runs on over the Latin letters; the dot of the i is the
  destination.
- **Cover art:** `components/ui/CategoryArt.jsx` draws every activity from above, the way a map
  would — no stock photos anywhere.
- **Shape:** square corners, hairlines, no shadows, no gradients.

The landing page is the only experimental screen. The app screens are deliberately calm.

---

## Dependencies

| Package | Why it is here |
| --- | --- |
| `react`, `react-dom` | the UI library |
| `react-router-dom` | pages and URLs without reloading |
| `vite`, `@vitejs/plugin-react` | dev server and bundler |
| `three`, `@react-three/fiber` | the 3D scene, written as React components |
| `gsap` (+ ScrollTrigger) | links animation to the scroll position |
| `lenis` | smooth scrolling on the landing page |
| `motion` | toast enter/exit animation |
| `maplibre-gl` | the interactive map (tiles from OpenFreeMap) |
| `lucide-react` | icons |
| `@fontsource*/…` | fonts bundled with the app instead of fetched from Google |

---

## Performance and accessibility

- **Code splitting:** every page is loaded with `lazy()`. three.js is only downloaded on the
  landing page and MapLibre only on pages with a map (`App.jsx`, `Story.jsx`).
- **3D budget:** one instanced mesh for the city, pixel ratio capped at 1.75, rendering paused
  when the scene scrolls off screen, per-frame work skipped when nothing changed.
- **Fallback:** if WebGL is unavailable (or while the 3D code loads) a flat SVG of the same
  city is shown (`StoryFallback.jsx`). If the map tiles cannot load, the list still works.
- **Reduced motion:** with "reduce motion" switched on in the OS, smooth scrolling, parallax,
  looping animation and reveal transitions are turned off.
- **Keyboard and screen readers:** real `<button>`s and `<a>`s throughout (map pins included),
  visible focus rings, labelled form fields, a skip link, and `aria-live` for toasts and counts.
- **Responsive:** on phones the nav becomes a bottom tab bar, Discover switches between list
  and map, and Messages shows the list or the thread.

---

## Where to go next

The matching backend is described in `../Gedi_FullStack_Project_Blueprint.md`. The frontend
already mirrors its shapes, so a sensible order is:

1. Express + MongoDB, a `GET /api/events/nearby` endpoint → replace the body of
   `useNearbyEvents` with a `fetch`.
2. Real sign-up and login → `login()` in `UserContext` calls the server instead of checking
   the hard-coded `DEMO_ACCOUNT` in `data/users.js`, which is then deleted.
3. Move each `EventsContext` function to its endpoint. Seat checks must then happen on the
   server in a transaction — the comment above `approveIfSeatFree` explains why.
4. Socket.IO → replace the fake replies in `ChatContext`.

Not built yet on the frontend: the sign-up screen, the moderator dashboard, and the
host-side of check-in (opening a session and confirming the roster).
