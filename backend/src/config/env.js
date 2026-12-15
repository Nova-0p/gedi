// Reads the settings the server needs from environment variables.
//
// Locally they come from the .env file (npm run dev starts Node with --env-file=.env).
// In production the hosting service provides them instead.
//
// Every other file imports `env` from here, rather than reading process.env itself,
// so all the settings and their checks live in one place.

const REQUIRED = ['MONGODB_URI', 'JWT_SECRET']

const missing = REQUIRED.filter((name) => !process.env[name])

if (missing.length > 0) {
  // Stop straight away with a clear message, instead of failing later in a confusing way.
  console.error(`Missing environment variable(s): ${missing.join(', ')}`)
  console.error('Copy backend/.env.example to backend/.env and fill in the values.')
  process.exit(1)
}

export const env = {
  NODE_ENV: process.env.NODE_ENV || 'development',
  PORT: Number(process.env.PORT) || 4000,
  MONGODB_URI: process.env.MONGODB_URI,
  JWT_SECRET: process.env.JWT_SECRET,
  // true while the site is a prototype: it keeps itself filled with demo data (src/demo/demoMode.js)
  DEMO_MODE: process.env.DEMO_MODE === 'true',
}
