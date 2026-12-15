// Demo mode: while the site is a prototype, it keeps itself filled with fresh
// demo plans and chats. Switch it on with DEMO_MODE=true (in Render's
// environment settings), and off by removing that setting once the site is real.
//
// Once a day the database is reset to the demo data. That brings back any demo
// plan someone deleted, and moves the dates along so the plans stay "this week".
// It also removes whatever visitors added (their accounts, plans and messages).

import mongoose from 'mongoose'
import { resetDemoData } from './resetDemoData.js'

const ONE_HOUR = 60 * 60 * 1000
const ONE_DAY = 24 * ONE_HOUR

// One small document remembers when the last reset happened, so a server that
// restarts often (Render's free plan sleeps when nobody visits) does not reset
// on every start, only when the data is more than a day old.
function resetInfo() {
  return mongoose.connection.collection('demoresets')
}

// Resets now, and writes down when.
export async function resetDemoNow() {
  const created = await resetDemoData()
  await resetInfo().updateOne({ _id: 'last' }, { $set: { at: new Date() } }, { upsert: true })
  console.log(`Demo mode: reset to ${created.plans} demo plans and ${created.messages} messages`)
}

// Resets only if the last reset was more than a day ago (or never happened).
async function resetIfOld() {
  const last = await resetInfo().findOne({ _id: 'last' })
  if (!last || Date.now() - last.at.getTime() > ONE_DAY) {
    await resetDemoNow()
  }
}

// Called once when the server starts.
export async function startDemoMode() {
  console.log('Demo mode is on: the database resets to the demo data once a day')
  await resetIfOld()

  // Check again every hour, for a server that stays awake for days.
  // .unref() means this timer alone does not keep Node running.
  setInterval(() => {
    resetIfOld().catch((error) => console.error('Demo mode: reset failed:', error.message))
  }, ONE_HOUR).unref()
}
