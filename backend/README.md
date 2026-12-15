# गedi — backend (v1)

The server behind Gedi, a location-based app for small real-world plans: find a plan near you,
join or ask to join, talk in the plan's group chat, check in when you arrive, and rate each other
anonymously afterwards.

It is a small **Node.js + Express + MongoDB** API, with **Socket.IO** for live chat. The React
frontend lives one folder up (`gedi/src`). The backend is the source of truth: the frontend only
shows what the server sends back.

---

## Run it locally

You need **Node.js 22 or newer** and a **MongoDB** database. Either works:

- a free [MongoDB Atlas](https://www.mongodb.com/atlas) cluster, or
- MongoDB installed on your Mac (`brew install mongodb-community`, then
  `brew services start mongodb-community`), with the address `mongodb://127.0.0.1:27017/gedi-dev`.

**1. Settings.** Copy the example file and fill it in:

```bash
cd gedi/backend
cp .env.example .env
```

| Variable | What to put there |
| --- | --- |
| `MONGODB_URI` | your Atlas connection string, or `mongodb://127.0.0.1:27017/gedi-dev` |
| `JWT_SECRET` | a long random string: `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"` |
| `PORT` | `4000` (not 5000 on a Mac: AirPlay Receiver uses it) |

**2. Install and load the demo data:**

```bash
npm install
npm run seed      # deletes everything, then loads the frontend's demo users, plans and chats
```

**3. Start both servers**, each in its own terminal:

```bash
# terminal 1 — the API, on http://localhost:4000/api (restarts when you save a file)
cd gedi/backend
npm run dev

# terminal 2 — the React app, on http://localhost:5173
cd gedi
npm run dev
```

Open <http://localhost:5173> and log in as **`aditya`** with the password **`gedi1234`**. Every
seed user has that password: `kabir`, `tara`, `zoya`, `dev`, `mira`, `aryan`, `ishita`, `sam`.

The Vite dev server forwards every `/api` and `/socket.io` request to port 4000 (see
`gedi/vite.config.js`), so the browser only ever talks to one address. That is why there is no
CORS setup and why the login cookie just works.

### Things to try (the demo)

| Log in as | Try this |
| --- | --- |
| `kabir` + a new account | Sign up in a second browser. Find Kabir's **Saturday Night Bowling** on Discover and ask to join. As Kabir, open the bell, approve, post a comment. Back as the new user: the bell shows the approval, and the group chat now opens. Chat between the two windows; messages arrive live. |
| `aditya` | **5K loop + cold coffee** is happening right now. Check in with the code `LOOP42`. (As `tara`, its host, you see the code on the plan's page.) |
| `aditya` | **Ramen run** ended yesterday. Rate the people who checked in. Ishita joined but never checked in, so she is not on the list. Your ratings stay hidden until the other person rates you back. |
| `aditya` | Dashboard → **Hosting**: approve or decline the people asking to join *Catan & chai*. |
| `mira` | Try to open the chat of a plan you are not in: the server says no. |

---

## Folder structure

```text
backend/
├── src/
│   ├── server.js            starts everything: database → HTTP server → Socket.IO → listen
│   ├── app.js               builds the Express app (no listen, so the tests can use it)
│   ├── routes.js            collects every module's routes under /api
│   ├── socket.js            Socket.IO: pushes new chat messages to the people in a chat
│   ├── config/
│   │   ├── env.js           reads the environment variables; stops if one is missing
│   │   └── db.js            connects to MongoDB
│   ├── middleware/          steps that run before a controller
│   │   ├── auth.js          requireAuth / optionalAuth: who is logged in?
│   │   ├── validate.js      checks request input with zod schemas
│   │   ├── rateLimit.js     "at most N tries per M minutes"
│   │   └── errors.js        turns every error into { error: { code, message } }
│   ├── utils/               small helpers used by several modules
│   │   ├── httpError.js     httpError(404, 'NOT_FOUND', 'Plan not found.')
│   │   ├── readCookie.js    reads one cookie from a raw header (for sockets)
│   │   └── lists.js         categories, interests, review tags (shared with the frontend)
│   └── modules/             one folder per feature
│       ├── auth/            sign up, log in, log out, "who am I", the login cookie
│       ├── users/           the User model, profiles, short "people" summaries
│       ├── events/          plans: create, discover, join, approve, guests, comments, check-in
│       ├── chat/            the Message model and the group chat endpoints
│       ├── reviews/         anonymous reviews and reputation
│       ├── notifications/   the bell, and notify() which the other modules call
│       └── reports/         "report this" buttons
├── scripts/seed.js          fills the database with the frontend's demo data
├── tests/                   automated tests (npm test)
├── postman/                 Postman collection and two environments
└── .env.example             the settings to copy into .env
```

Inside a module the files always have the same jobs:

| File | Job |
| --- | --- |
| `*.routes.js` | maps a method + URL to a controller, with the middleware it needs |
| `*.validators.js` | zod schemas: what a valid request looks like (small modules keep these in the routes file) |
| `*.controller.js` | reads the request, does the work, sends the response |
| `*.service.js` | only where the rules are tricky: `participation.service.js` (seats) |
| `*.model.js` | the shape of the data in MongoDB |
| `event.serializer.js`, `people.js` | turn database documents into what the frontend may see |

### How a request travels

```text
browser ──/api/events/:id/join──► Express ──► requireAuth ──► validate ──► controller ──► service ──► MongoDB
                                                (who?)        (input ok?)    (HTTP)       (the rules)
```

Example: `POST /api/events/:eventId/join` goes `event.routes.js` → `requireAuth` → `join()` in
`event.controller.js` → `joinEvent()` in `participation.service.js` → one safe MongoDB update →
the whole updated plan is sent back.

---

## The ideas worth understanding

**1. Login with one cookie** (`modules/auth/token.js`, `middleware/auth.js`). On login the server
signs a token (a JWT) that says "this is user X" and puts it in an `HttpOnly` cookie. The browser
sends it with every request; page JavaScript cannot read it. On page load the frontend calls
`GET /api/auth/me` to learn who is logged in. Passwords are stored only as bcrypt hashes.

**2. No overbooking** (`modules/events/participation.service.js`). A plan's members and seat count
live in the same MongoDB document. Taking a seat is ONE update whose filter includes the rule:
*"find this plan if `seatsTaken < capacity` and I'm not in it, then add me and add 1"*. MongoDB
runs that as one step, so two people clicking for the last seat can never both get it. The race
test in `tests/events.test.js` proves it.

**3. Show each person only what they may see** (`modules/events/event.serializer.js`). Every plan
goes through `toEventResponse(event, viewerId)`. The meeting point is only sent to people with a
seat, the check-in code only to the host, pending requests only to the host and the person asking.
Visitors who are not logged in get the plan, the host and the number of questions, but not the
questions themselves or the names of who is going.
Raw database documents are never sent.

**4. Live chat, the simple way** (`socket.js`, `modules/chat`). Sending and loading messages are
normal HTTP requests, so they reuse the same login and permission checks. Socket.IO only pushes a
saved message out to the room `event:<id>`.

**5. Anonymous reviews** (`modules/reviews`). A review counts towards someone's reputation once
both people have rated each other, or 7 days after the plan. No endpoint ever returns who rated
whom, or the private note.

---

## API

Base URL: `http://localhost:4000/api` (Postman) or `/api` (the frontend). JSON in, JSON out.
Errors always look like `{ "error": { "code": "EVENT_FULL", "message": "That plan just filled up." } }`.

| Method and path | Who | Result |
| --- | --- | --- |
| `GET /health` | anyone | `{ status: 'ok' }` |
| `POST /auth/register` | anyone | 201 `{ user }`, sets the cookie |
| `POST /auth/login` | anyone | `{ user }`, sets the cookie |
| `POST /auth/logout` | anyone | 204, clears the cookie |
| `GET /auth/me` | logged in | `{ user }` |
| `GET /users/:userId` | logged in | `{ user, events, people }` — the profile and the upcoming plans they host |
| `PATCH /users/me` | logged in | `{ user }` — only `name, occupation, bio, interests, area, ageRange` |
| `POST /events` | logged in | 201 `{ event, people }` |
| `GET /events/mine` | logged in | `{ events, people }` — plans I host or joined |
| `GET /events/nearby?lat&lng&radiusKm&category&onlyOpen&sort` | anyone | `{ events, people }`, each with `distance` in km |
| `GET /events/:eventId` | anyone | `{ event, people }` |
| `POST /events/:eventId/cancel` | the host | `{ event, people }` |
| `POST /events/:eventId/join` | logged in | `{ event, people }` |
| `POST /events/:eventId/leave` | a member | `{ event, people }` |
| `PATCH /events/:eventId/requests/:userId` `{ accept }` | the host | `{ event, people }` |
| `POST /events/:eventId/guest-requests` `{ note }` | a confirmed member | `{ event, people }` |
| `PATCH /events/:eventId/guest-requests/:requestId` `{ accept }` | the host | `{ event, people }` |
| `POST /events/:eventId/comments` `{ body, parentId? }` | logged in | 201 `{ event, people }` |
| `DELETE /events/:eventId/comments/:commentId` | the author | `{ event, people }` |
| `POST /events/:eventId/check-in` `{ code }` | host or confirmed member | `{ event, people }` |
| `GET /events/:eventId/messages` | people with a seat | `{ messages }` (last 100) |
| `POST /events/:eventId/messages` `{ body }` | people with a seat | 201 `{ message }` |
| `POST /events/:eventId/reviews` `{ reviews: [...] }` | people who checked in | 201 `{ ok: true }` |
| `GET /reviews/mine` | logged in | `{ eventIds }` — plans I already rated |
| `GET /notifications` | logged in | `{ notifications }` (latest 50) |
| `PATCH /notifications/read-all` | logged in | 204 |
| `POST /reports` `{ targetType, targetId, eventId? }` | logged in | 201 `{ ok: true }` |

Socket.IO events: the browser sends `chat:join` (with a plan id; the reply is `{ ok }`) and
`chat:leave`; the server sends `message:new` `{ eventId, message }`.

Status codes: `400` bad input, `401` not logged in, `403` not allowed, `404` not found, `409`
conflicts with the current state (username taken, plan full, already joined…), `429` too many
tries, `500` a bug (the details go to the server log only).

Error codes: `VALIDATION_ERROR`, `UNAUTHENTICATED`, `FORBIDDEN`, `NOT_FOUND`, `USERNAME_TAKEN`,
`INVALID_CREDENTIALS`, `EVENT_FULL`, `ALREADY_JOINED`, `NOT_JOINABLE`, `NOT_A_MEMBER`,
`CHAT_READ_ONLY`, `WRONG_CODE`, `CHECK_IN_CLOSED`, `NOT_CHECKED_IN`, `REVIEW_WINDOW_CLOSED`,
`ALREADY_REVIEWED`, `TOO_MANY_REQUESTS`, `CONFLICT` (something changed at the same moment: try
again), `SERVER_ERROR`.

---

## Tests

```bash
npm test
```

The tests start an empty MongoDB in memory (the first run downloads it, which takes a minute),
call the app with Supertest and throw the database away afterwards. They never touch Atlas. They
cover: sign-up and login failures, password hashes never leaving the server, the **race for the
last seat**, approving when full, leaving with a +1, hidden fields, the radius search, comments,
chat permissions, live chat over a real socket, check-in, and every review rule.

## Postman

Import the three files in `postman/`. Pick the **Gedi Local** environment, set `password` to
`gedi1234`, and run *03 Auth → Login (seed user)* first. Postman keeps the login cookie for every
later request, and saves IDs (`eventId`, `commentId`…) into the environment as it goes.

To act as a second person, switch to **Gedi Local B** (it logs in as `tara`). It uses
`http://127.0.0.1:4000`, which is the same server under a different address, so Postman keeps a
separate cookie for it.

- Folders 01–06, 08, 09 and 11 run in one go as the first user. They include the failure cases:
  broken JSON, not logged in, bad input, check-in before the start, rating too early, replying to a
  reply, and sending in a cancelled chat.
- Folder 07 needs both users (join as B, answer as the host). Folder 10 needs a live or finished
  plan: use the seed plans *5K loop* and *Ramen run*.
- Folder 12 checks what the second user may NOT do (cancel, approve, delete someone else's comment,
  read a chat without a seat). Copy `eventId` and `commentId` from Gedi Local into Gedi Local B,
  then run it.

## Deploy

One Node.js service runs the API, Socket.IO, and also serves the built React app. Pick a host that
supports WebSockets.

- **Build command:** `npm ci && npm run build && cd backend && npm ci`
- **Start command:** `cd backend && npm start`
- **Environment variables:** `NODE_ENV=production`, `MONGODB_URI` (a **separate** production
  database), `JWT_SECRET` (a new random value, not the development one).
- **Atlas:** allow connections from the host. Free hosts often have no fixed IP, which means
  allowing `0.0.0.0/0`; then use a strong database password.

In production, `app.js` serves `gedi/dist`, trusts the host's proxy (needed for secure cookies and
rate limiting), sends the cookie over HTTPS only, and logs request paths without their query
string. After each deploy: sign up, log in, reload (still logged in), open a plan, and chat
between two browsers.

---

## Known v1 limitations

- **Not in v1, on purpose:** email and password reset, refresh tokens, direct messages, typing
  indicators and unread counts, private plans, editing a plan, image uploads, blocking users, a
  moderator screen (reports are read in MongoDB Compass), live notifications (the bell refreshes
  when it opens) and a Content Security Policy.
- **Anonymity in small groups:** reviews never name the reviewer, but in a plan of three people
  it can still be guessed who gave which score.
- **Search coordinates:** they are never stored, and production logs leave them out. In
  development the terminal log shows the full URL, coordinates included.
- **One +1 per member**, and a plan keeps at most 300 comments.

## Small additions to the implementation guide

- The `people` summaries also carry `occupation` and `hosted`, because the plan page shows both.
- `GET /users/:userId` also returns the upcoming plans that person hosts, for the profile's
  "Hosting next" list.
- An extra error code, `CONFLICT`, for "something changed at the same moment, try again".
- Visitors (not logged in) get `comments: []`, a `commentCount`, and only the host in `people`,
  because the plan page promises them it hides "who is going" and the questions.
- A login for an unknown username still runs bcrypt (against a dummy hash), so response times do
  not reveal which usernames exist.
- The seed keeps only interests from the official list, and keeps the mock check-in lists where
  they exist (so on *Ramen run*, Ishita stays a no-show you cannot rate).
