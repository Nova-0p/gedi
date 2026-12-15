// Fills the database with the frontend's demo data (run with: npm run seed).
//
// It reads the frontend's own mock files, so the demo data exists in one place only.
// The real work is in src/demo/resetDemoData.js, which the live site's demo mode uses too.
// WARNING: it deletes everything in the database first.

import { connectDatabase, disconnectDatabase } from '../src/config/db.js'
import { resetDemoData, DEMO_PASSWORD } from '../src/demo/resetDemoData.js'

if (process.env.NODE_ENV === 'production') {
  console.error('Refusing to seed a production database: seeding deletes all data.')
  process.exit(1)
}
if (!process.env.MONGODB_URI) {
  console.error('MONGODB_URI is missing. Copy backend/.env.example to backend/.env and fill it in.')
  process.exit(1)
}

try {
  await connectDatabase(process.env.MONGODB_URI)
  console.log('Connected. Replacing the data with the demo data…')

  const created = await resetDemoData()
  console.log(`Created ${created.users} users, ${created.plans} plans and ${created.messages} chat messages.`)
  console.log(`Log in as any demo user (aditya, kabir, tara…) with the password "${DEMO_PASSWORD}".`)
} catch (error) {
  console.error('Seeding failed:', error.message)
  process.exitCode = 1
} finally {
  await disconnectDatabase()
}
