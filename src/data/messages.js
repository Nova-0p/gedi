import { inMinutes } from '../utils/dates.js'

/*
  Chat history, keyed by conversation id.

  - A group chat uses its event's id as the conversation id ("evt-run"),
    so we never have to keep the two in sync.
  - A direct chat has its own id ("dm-tara").
*/
export const MESSAGES = {
  'evt-run': [
    { id: 'm-1', senderId: 'u-tara', body: 'At the main gate. Coconut cart is our landmark.', sentAt: inMinutes(-40) },
    { id: 'm-2', senderId: 'u-dev', body: 'Two minutes away, do not start the warm-up without me', sentAt: inMinutes(-34) },
    { id: 'm-3', senderId: 'u-aryan', body: 'Parking was a mess, walking in now', sentAt: inMinutes(-28) },
    { id: 'm-4', senderId: 'u-tara', body: "Check-in code is on my phone, grab it when you're here. Aditya, you close?", sentAt: inMinutes(-24) },
  ],
  'evt-filter-coffee': [
    { id: 'm-5', senderId: 'u-tara', body: 'Table is booked for 10:30. They hold it for fifteen minutes.', sentAt: inMinutes(-60 * 20) },
    { id: 'm-6', senderId: 'u-zoya', body: 'Coming straight from a run so please ignore the state of me', sentAt: inMinutes(-60 * 19) },
    { id: 'm-7', senderId: 'u-aditya', body: 'Bringing a book I have been carrying around since March', sentAt: inMinutes(-60 * 18) },
    { id: 'm-8', senderId: 'u-tara', body: 'That is exactly the spirit.', sentAt: inMinutes(-60 * 18 + 2) },
  ],
  'evt-catan': [
    { id: 'm-9', senderId: 'u-aditya', body: 'Board is booked. Come hungry, the cover goes toward food.', sentAt: inMinutes(-60 * 7) },
    { id: 'm-10', senderId: 'u-aryan', body: 'I have played once and I was robbed, for the record', sentAt: inMinutes(-60 * 6) },
    { id: 'm-11', senderId: 'u-mira', body: 'I sent a +1 request for my flatmate, no pressure!', sentAt: inMinutes(-60 * 3) },
  ],
  'evt-ramen': [
    { id: 'm-12', senderId: 'u-kabir', body: 'Good group. Same counter next month?', sentAt: inMinutes(-60 * 14) },
    { id: 'm-13', senderId: 'u-zoya', body: 'In. That tsukemen was unreasonable.', sentAt: inMinutes(-60 * 13) },
    { id: 'm-14', senderId: 'u-dev', body: 'Still full', sentAt: inMinutes(-60 * 12) },
  ],
  'dm-tara': [
    { id: 'm-15', senderId: 'u-tara', body: 'You mentioned that bookshop near Galleria. What was it called?', sentAt: inMinutes(-60 * 30) },
    { id: 'm-16', senderId: 'u-aditya', body: 'Quill & Co, first floor above the bakery', sentAt: inMinutes(-60 * 29) },
    { id: 'm-17', senderId: 'u-tara', body: 'Going Sunday after coffee if you want to come along', sentAt: inMinutes(-60 * 2) },
  ],
}

/*
  Direct chats only exist between people who have shared a plan,
  and only after the other person accepts. `status` is:
    'accepted' -> a normal conversation
    'request'  -> someone asked to message you; you can accept or ignore
*/
export const DIRECT_CHATS = [
  { id: 'dm-tara', withUserId: 'u-tara', status: 'accepted', sharedEvent: 'Slow Sunday filter coffee' },
  { id: 'dm-kabir', withUserId: 'u-kabir', status: 'request', sharedEvent: 'Ramen run, Golf Course Road' },
]

// Conversations with messages the demo user has not opened yet.
export const INITIAL_UNREAD = { 'evt-run': 2, 'dm-tara': 1 }

// Lines the "other people" say back, so the chat feels alive without a server.
export const CANNED_REPLIES = [
  'Sounds good to me',
  'Ha, noted',
  'See you there!',
  'Works for me',
  'On my way soon',
  'Perfect, thanks',
  'Running five minutes late, save me a spot',
  'Count me in',
]
