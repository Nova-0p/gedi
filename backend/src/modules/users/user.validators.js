import { z } from 'zod'
import { INTERESTS } from '../../utils/lists.js'

// PATCH /api/users/me. Every field is optional: send only what changed.
// Fields not listed here (username, passwordHash…) are dropped by zod.
export const updateProfileSchema = z.object({
  name: z.string().trim().min(1, 'Enter your name.').max(50).optional(),
  occupation: z.string().trim().max(60).optional(),
  bio: z.string().trim().max(300).optional(),
  interests: z.array(z.enum(INTERESTS)).max(10, 'Pick at most 10 interests.').optional(),
  area: z.string().trim().max(60).optional(),
  ageRange: z.string().trim().max(20).optional(),
})
