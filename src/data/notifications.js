import { inMinutes } from '../utils/dates.js'

// What is waiting in the bell when the demo starts.
// `link` is where clicking the notification takes you.
export const NOTIFICATIONS = [
  {
    id: 'ntf-1',
    text: 'Check-in is open for 5K loop + cold coffee.',
    link: '/events/evt-run',
    createdAt: inMinutes(-22),
    read: false,
  },
  {
    id: 'ntf-2',
    text: 'Ishita and Sam asked to join Catan & chai.',
    link: '/dashboard',
    createdAt: inMinutes(-60 * 2),
    read: false,
  },
  {
    id: 'ntf-3',
    text: 'Ramen run is over. You have 7 days to rate who you met.',
    link: '/review/evt-ramen',
    createdAt: inMinutes(-60 * 12),
    read: false,
  },
  {
    id: 'ntf-4',
    text: 'Tara confirmed your seat at Slow Sunday filter coffee.',
    link: '/events/evt-filter-coffee',
    createdAt: inMinutes(-60 * 28),
    read: true,
  },
]
