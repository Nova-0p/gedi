import { api } from '../api/client.js'
import { useNotifications } from '../context/NotificationsContext.jsx'

/**
 * The Report buttons (on a plan, a comment and a profile) all use this.
 *
 *   const report = useReport()
 *   report('comment', comment.id, event.id)
 *
 * It saves the report on the server (POST /api/reports), then shows a toast.
 * targetType is 'user', 'event' or 'comment'; a comment also needs its plan's id.
 */
export function useReport() {
  const { showToast } = useNotifications()

  return async function report(targetType, targetId, eventId) {
    try {
      await api('/reports', { method: 'POST', body: { targetType, targetId, eventId } })
      showToast('Reported. A moderator will take a look.')
    } catch (error) {
      showToast(error.message)
    }
  }
}
