// Demo history: a few plans that finished a while ago, plus the anonymous ratings
// people gave each other afterwards. Used by resetDemoData.js.
//
// Why: without past ratings, every profile shows "no reviews yet" and the
// reputation (stars + top tags) never appears in a demo.
//
// These plans ended 10+ days ago, so:
//   - their ratings already count (the "7 days" rule in reputation.js)
//   - nobody can rate them again (the 7-day window is closed)
// Yesterday's "Ramen run" (in the frontend's mock data) stays unrated,
// so the rating flow can still be shown live.

// A date `days` ago, at a given hour.
function daysAgo(days, hour, minute = 0) {
  const date = new Date()
  date.setDate(date.getDate() - days)
  date.setHours(hour, minute, 0, 0)
  return date
}

export const PAST_PLANS = [
  {
    hostId: 'u-tara',
    title: 'Karaoke night, zero judging',
    category: 'music',
    description: 'Private room for two hours. Everyone sings at least one song, bad singers especially welcome.',
    startAt: daysAgo(10, 20),
    endAt: daysAgo(10, 22, 30),
    venue: 'Echo Box Karaoke',
    area: 'Cyber Hub',
    coords: { lat: 28.4952, lng: 77.0891 },
    capacity: 5,
    cost: 500,
    people: ['u-aditya', 'u-mira', 'u-aryan', 'u-sam'],
  },
  {
    hostId: 'u-dev',
    title: 'Early ride to Damdama Lake',
    category: 'outdoors',
    description: 'Easy 40 km round trip, breakfast stop at the lake.',
    startAt: daysAgo(14, 6),
    endAt: daysAgo(14, 10),
    venue: 'Rajiv Chowk petrol pump',
    area: 'Sohna Road',
    coords: { lat: 28.4135, lng: 77.0425 },
    capacity: 6,
    cost: 150,
    people: ['u-kabir', 'u-zoya', 'u-aditya'],
  },
  {
    hostId: 'u-zoya',
    title: 'Filter coffee tasting',
    category: 'coffee',
    description: 'Three roasts, side by side. No coffee knowledge needed.',
    startAt: daysAgo(18, 11),
    endAt: daysAgo(18, 12, 30),
    venue: 'Third Wave Corner',
    area: 'Galleria Market',
    coords: { lat: 28.4675, lng: 77.0815 },
    capacity: 5,
    cost: 300,
    people: ['u-tara', 'u-ishita', 'u-mira'],
  },
  {
    hostId: 'u-aryan',
    title: 'Badminton doubles, mixed levels',
    category: 'sports',
    description: 'Two courts booked. Rackets available for anyone without one.',
    startAt: daysAgo(24, 19),
    endAt: daysAgo(24, 21),
    venue: 'Sector 29 Sports Complex',
    area: 'Sector 29',
    coords: { lat: 28.4688, lng: 77.0638 },
    capacity: 6,
    cost: 200,
    people: ['u-kabir', 'u-dev', 'u-sam', 'u-ishita'],
  },
]

// How each person tends to come across. Everyone who rates them uses this:
// `score` is their usual rating out of 5, `tags` the tags people pick for them.
const IMPRESSIONS = {
  'u-aditya': { score: 5, tags: ['Friendly', 'On time', 'Would plan again'] },
  'u-kabir': { score: 5, tags: ['Great host', 'Friendly', 'Would plan again'] },
  'u-tara': { score: 5, tags: ['Great host', 'Good communicator', 'On time'] },
  'u-zoya': { score: 5, tags: ['Easy to talk to', 'Respectful', 'Great host'] },
  'u-dev': { score: 4, tags: ['Friendly', 'Would plan again'] },
  'u-mira': { score: 4, tags: ['Easy to talk to', 'Respectful'] },
  'u-aryan': { score: 4, tags: ['Good communicator', 'Great host'] },
  'u-ishita': { score: 5, tags: ['Respectful', 'On time'] },
  'u-sam': { score: 4, tags: ['Friendly', 'Easy to talk to'] },
}

// Everyone at a plan rates everyone else who was there.
// Returns plain objects that still use mock IDs ('u-kabir'); seed.js swaps in ObjectIds.
export function makeRatings(plan) {
  const everyone = [plan.hostId, ...plan.people]
  const ratings = []

  everyone.forEach((reviewerId, i) => {
    everyone.forEach((revieweeId, j) => {
      if (reviewerId === revieweeId) return

      const impression = IMPRESSIONS[revieweeId]
      // A little variety: every third rating is a 4 for a "5" person, and a 5 for a "4" person.
      let overall = impression.score
      if ((i + j) % 3 === 0) {
        overall = impression.score === 5 ? 4 : 5
      }

      ratings.push({
        reviewerId,
        revieweeId,
        overall,
        reliability: impression.score,
        respect: 5,
        // Not everyone picks every tag: the first one always, the rest sometimes.
        tags: impression.tags.filter((tag, k) => k === 0 || (i + k) % 2 === 0),
      })
    })
  })

  return ratings
}
