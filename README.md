# गedi

**Nobody to go with? Go anyway.**

[![Live demo](https://img.shields.io/badge/Live%20demo-gedi--lzop.onrender.com-E5FC53?style=for-the-badge&labelColor=182C25)](https://gedi-lzop.onrender.com)

**Try it live → [gedi-lzop.onrender.com](https://gedi-lzop.onrender.com)** (hosted on Render's free tier, so the first load can take up to a minute while the server wakes up)

गedi (from *gedi* — a loop around town with no destination) is a location-based social app:
pick a radius, find a small plan near you, join it, chat inside the app, show up, and rate each
other anonymously afterwards.

This folder holds the **React frontend**, and the **backend** in `backend/` (Node.js, Express,
MongoDB, Socket.IO — see [backend/README.md](backend/README.md)). Everything you do is saved on
the server. It is built to be read — the app code uses plain React (components, props, state,
context, a few custom hooks) with comments explaining the decisions.

---

## Run it

The app needs its backend. Set it up once (a MongoDB database, `backend/.env`, `npm run seed`)
as described in [backend/README.md](backend/README.md). Then, from this folder:

```bash
./start.sh           # starts MongoDB if needed, installs packages if needed, then runs
                     # the API (http://localhost:4000) and the frontend (opens
                     # http://localhost:5173 in your browser), both in this terminal
./start.sh build     # the same, but with a production build of the frontend
```

Press Ctrl+C once to stop both.

In VS Code you can also give each server its own terminal panel: **Terminal → Run Task… →
Start Gedi** (defined in `.vscode/tasks.json` of the `FullStack` folder).

Or by hand:

```bash
npm install
npm run dev        # http://localhost:5173 — forwards /api and /socket.io to the backend
```

```bash
npm run build      # production build into dist/ (in production the backend serves it)
npm run preview    # serve that build locally
```

You need Node 22 or newer. The map tiles load from the internet (OpenFreeMap, free, no API key).

---

## A five-minute tour

After `npm run seed` in `backend/`, every demo person is a real account with the password
**gedi1234** — log in as **aditya**, or kabir, tara, zoya, dev, mira, aryan, ishita, sam. You can
also create your own account on the login page. Plan IDs are created by the database, so reach the
plans below through Discover or the dashboard.

| Go to | Try this |
| --- | --- |
| `/` | Scroll. The city, the radius ring, the pins and the camera are all driven by the scrollbar. The "this week" strip shows real plans from the server. |
| `/discover` | Drag the radius slider from 1 to 50 km and watch the list and the map change together. Each change asks the server. |
| *Saturday Night Bowling* | Log in as someone else and press **Ask to join**. Then log in as **kabir** (in another browser) and approve it from the bell or the dashboard. That unlocks the meeting point and the group chat. |
| *5K loop + cold coffee* | Happening right now. As **aditya**, check in with the code `LOOP42`; as **tara**, the host, you see the code on the plan. |
| `/dashboard` | As **aditya**, open the **Past** tab and rate the people from *Ramen run*, or the **Hosting** tab to approve the people asking to join *Catan & chai*. |
| `/messages` | Open a group chat in two browsers as two members of the same plan: messages arrive live. |
| `/create` | Fill in the form and watch the preview update. Publishing saves the plan and opens it. |
| `/profile` | Edit your own profile; reload and it is still changed. |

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
├── vite.config.js             also forwards /api and /socket.io to the backend
├── public/                    files served as-is (favicon)
├── backend/                   the server: Express, MongoDB, Socket.IO (see backend/README.md)
└── src/
    ├── main.jsx               entry point: fonts, styles, router, context providers
    ├── App.jsx                the route table — which URL shows which page
    ├── api/client.js          the one helper every request to the backend goes through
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
    │   ├── useNearbyEvents.js     the radius search (asks the server)
    │   ├── useEvent.js            loads one plan when a page opens
    │   ├── useReport.js           the "Report" buttons
    │   ├── useGeolocation.js
    │   ├── useInView.js
    │   ├── useMediaQuery.js
    │   └── useReducedMotion.js
    │
    ├── data/                  fixed lists (areas, categories) and the demo data the backend seeds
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

The **backend is the source of truth**. Every request goes through one small helper,
`src/api/client.js`: `api('/events/mine')`. It sends the login cookie automatically and throws an
error carrying the server's friendly message when something is refused.

Four React contexts hold what more than one page needs:

| Context | Holds | Main functions |
| --- | --- | --- |
| `UserContext` | who is logged in (`currentUser`, from `GET /api/auth/me`), and a cache of the people we have seen | `login`, `register`, `logout`, `getUser`, `rememberPeople`, `updateProfile` |
| `NotificationsContext` | the bell's list (from the server), and short-lived toasts | `loadNotifications`, `markAllRead`, `showToast` |
| `EventsContext` | a cache of the plans we have fetched | `loadEvent`, `loadMyEvents`, `createEvent`, `joinEvent`, `leaveEvent`, `respondToJoinRequest`, `requestGuest`, `addComment`, `checkIn`, `submitReviews` |
| `ChatContext` | the messages of the group chats you opened, and the Socket.IO connection | `openConversation`, `sendMessage` |

Every action follows the same three steps:

1. call the API (`POST /api/events/:id/join`),
2. the server checks the rules (is there a free seat? am I the host?) and answers with the whole
   updated plan,
3. store that answer and show a toast — or show the server's message if it said no.

So the frontend never has to repeat a rule like "approving takes a seat". The small functions in
`utils/events.js` (seat counts, upcoming / live / past) are only used to decide what to *show*;
the server enforces the rules again.

Pages load their data when they open (`useEffect`) and show a loading, error or empty state:
`hooks/useEvent.js` loads one plan, `hooks/useNearbyEvents.js` runs the radius search (it waits
300 ms after the last slider change and ignores answers that arrive out of order).

**Things that are derived, not stored.** A plan's phase (upcoming, live, past) and which chats you
can see are calculated on the spot. Leaving a plan therefore removes its group chat automatically —
there is nothing to keep in sync.

**Live chat.** Loading and sending messages are normal requests. While you are logged in,
`ChatContext` keeps one Socket.IO connection open, and the server uses it to push each new message
to everyone who has that chat open.

`src/data/` still holds the demo people, plans and chats, but no screen reads them any more: the
backend's seed script loads them into MongoDB. `areas.js` and `categories.js` are fixed lists that
both sides use.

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
| `socket.io-client` | the live connection that delivers new chat messages |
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

The backend's [README](backend/README.md) explains how the server works, the full API, the tests and
how to deploy. Sensible next steps after v1, in order: unread chat counts, a proper Content Security
Policy, editing a plan, avatar upload, blocking, password reset by email, a small moderator page
for reports, CI that runs the tests on every push, and direct messages between people who shared a
plan.
