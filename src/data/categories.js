// The kinds of plan people can make.
// `id` is what we store on an event; `label` is what we show.
export const CATEGORIES = [
  { id: 'coffee', label: 'Coffee' },
  { id: 'food', label: 'Food' },
  { id: 'sports', label: 'Sports' },
  { id: 'games', label: 'Board games' },
  { id: 'cinema', label: 'Cinema' },
  { id: 'music', label: 'Music' },
  { id: 'outdoors', label: 'Outdoors' },
  { id: 'nightlife', label: 'Nightlife' },
]

export function getCategoryLabel(id) {
  const category = CATEGORIES.find((item) => item.id === id)
  return category ? category.label : 'Plan'
}

// Tags people can pick when they rate someone after a plan.
export const REVIEW_TAGS = [
  'Friendly',
  'On time',
  'Respectful',
  'Good communicator',
  'Easy to talk to',
  'Great host',
  'Would plan again',
]

// Interests offered on the profile editor.
export const INTERESTS = [
  'Filter coffee',
  'Badminton',
  'Board games',
  'Indie gigs',
  'Running',
  'Street food',
  'Film',
  'Bouldering',
  'Vinyl',
  'Birding',
  'Pickleball',
  'Quizzing',
  'Photography',
  'Cycling',
]
