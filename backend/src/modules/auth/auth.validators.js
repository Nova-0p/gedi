import { z } from 'zod'

// The shapes of the sign-up and login bodies. validate() checks a request
// against these before the controller runs, so the controller can trust its input.

export const registerSchema = z.object({
  name: z.string().trim().min(1, 'Enter your name.').max(50),
  username: z
    .string()
    .trim()
    .toLowerCase()
    .min(3, 'Usernames are at least 3 characters.')
    .max(20, 'Usernames are at most 20 characters.')
    .regex(/^[a-z0-9_]+$/, 'Use only letters, numbers and _ in a username.'),
  // 72 is the most bcrypt can hash. We reject longer passwords instead of
  // letting bcrypt silently ignore the end of them.
  password: z
    .string()
    .min(8, 'Passwords are at least 8 characters.')
    .max(72, 'Passwords are at most 72 characters.'),
})

export const loginSchema = z.object({
  username: z.string().trim().toLowerCase().min(1, 'Enter your username.'),
  password: z.string().min(1, 'Enter your password.').max(200),
})
