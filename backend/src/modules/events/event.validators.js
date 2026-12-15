import { z } from 'zod'
import { objectId } from '../../middleware/validate.js'
import { CATEGORY_IDS } from '../../utils/lists.js'

const TWELVE_HOURS_MS = 12 * 60 * 60 * 1000

// POST /api/events — the same rules as the form in CreateEvent.jsx.
export const createEventSchema = z
  .object({
    title: z.string().trim().min(4, 'Give your plan a name (at least 4 letters).').max(60),
    category: z.enum(CATEGORY_IDS),
    art: z.string().trim().max(40).optional(),
    description: z.string().trim().min(10, 'Say a little about what will happen.').max(1000),
    guidelines: z.string().trim().max(500).default(''),
    // z.coerce.date() turns the ISO text the frontend sends into a Date.
    startAt: z.coerce.date(),
    endAt: z.coerce.date(),
    venue: z.string().trim().min(1, 'Name a public place to meet.').max(100),
    area: z.string().trim().max(100).default(''),
    coords: z.object({
      lat: z.number().min(-90).max(90),
      lng: z.number().min(-180).max(180),
    }),
    meetingNote: z.string().trim().max(300).default(''),
    capacity: z.number().int().min(2).max(12),
    cost: z.number().min(0).max(100000).default(0),
    joinMode: z.enum(['instant', 'approval']),
    guestsAllowed: z.boolean().default(false),
  })
  // Rules that compare fields with each other (or with the clock) go in refine().
  .refine((plan) => plan.startAt > new Date(), {
    message: 'Pick a time in the future.',
    path: ['startAt'],
  })
  .refine((plan) => plan.endAt > plan.startAt, {
    message: 'The plan must end after it starts.',
    path: ['endAt'],
  })
  .refine((plan) => plan.endAt - plan.startAt <= TWELVE_HOURS_MS, {
    message: 'A plan can last at most 12 hours.',
    path: ['endAt'],
  })

// A latitude or longitude in the URL. Everything in a URL arrives as text:
// we require some text first (an empty "?lat=" would otherwise become 0),
// then z.coerce turns "28.495" into the number 28.495.
function coordinate(min, max) {
  return z.string().trim().min(1, 'Required.').pipe(z.coerce.number().min(min).max(max))
}

// GET /api/events/nearby?lat=28.495&lng=77.089&radiusKm=5&category=coffee&onlyOpen=true&sort=distance
export const nearbyQuerySchema = z.object({
  lat: coordinate(-90, 90),
  lng: coordinate(-180, 180),
  radiusKm: z.coerce.number().min(1).max(50).default(5),
  category: z.enum(CATEGORY_IDS).optional(),
  // Not z.coerce.boolean(): that would turn the text "false" into true.
  onlyOpen: z
    .enum(['true', 'false'])
    .default('false')
    .transform((value) => value === 'true'),
  sort: z.enum(['distance', 'soonest']).default('distance'),
})

// PATCH .../requests/:userId and .../guest-requests/:requestId
export const respondSchema = z.object({
  accept: z.boolean(),
})

// POST .../guest-requests
export const guestRequestSchema = z.object({
  note: z.string().trim().max(140).default(''),
})

// POST .../comments
export const commentSchema = z.object({
  body: z.string().trim().min(1, 'Write something first.').max(280),
  parentId: objectId.nullable().optional(),
})

// POST .../check-in
export const checkInSchema = z.object({
  code: z.string().trim().min(1, 'Enter the code.').max(20),
})
