import { AnimatePresence, motion } from 'motion/react'
import { useNotifications } from '../../context/NotificationsContext.jsx'

/*
  Renders the short-lived messages from NotificationsContext.
  AnimatePresence lets a toast animate OUT before React removes it.
  aria-live makes screen readers announce each new message.
*/
export default function ToastStack() {
  const { toasts } = useNotifications()

  return (
    <div className="toasts" aria-live="polite">
      <AnimatePresence>
        {toasts.map((toast) => (
          <motion.div
            key={toast.id}
            className="toast"
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
            transition={{ duration: 0.25 }}
          >
            {toast.text}
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  )
}
