import { Notification } from './notification.model.js'

// Creates one notification per user. Called AFTER the main change has been saved.
// A failed notification must not turn a successful join into an error, so we only log it.
export async function notify(userIds, text, link) {
  try {
    const docs = userIds.map((userId) => ({ userId, text, link }))
    if (docs.length > 0) await Notification.insertMany(docs)
  } catch (error) {
    console.error('Could not create notifications', error)
  }
}

// "Tara Menon" → "Tara". Notifications use first names, like the rest of the app.
export function firstName(user) {
  return user.name.split(' ')[0]
}
