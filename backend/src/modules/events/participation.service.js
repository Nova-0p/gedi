import { Event } from './event.model.js'
import { firstName, notify } from '../notifications/notify.js'
import { removeFromChatRoom } from '../../socket.js'
import { httpError } from '../../utils/httpError.js'

/*
  Joining, leaving, approving and +1 guests: the rules that protect the seat count.

  THE ONE IDEA IN THIS FILE
  Checking "is there a seat?" in JavaScript and THEN saving is unsafe: two people
  can both see the last free seat, and both save. So every change that takes a
  seat puts its condition INTO the update itself:

    "Find this plan IF it is open, has not started, I am not in it AND
     seatsTaken < capacity; THEN add me and add 1 to seatsTaken."

  MongoDB checks and changes one document in a single step that nothing can
  interrupt. If two people ask for the last seat at once, one update matches and
  the other finds nothing (null), and that one gets 409 EVENT_FULL.

  Each function first reads the plan to give clear error messages
  ("you are the host", "not your plan"), then does the safe update.
  Every function returns the updated plan.
*/

// IDs are ObjectIds; compare them as strings (two ObjectIds are never === each other).
function sameId(a, b) {
  return String(a) === String(b)
}

function findMembership(event, userId) {
  return event.members.find((member) => sameId(member.userId, userId))
}

// Is the plan still open and in the future? Joining and approving need this.
function isUpcoming(event) {
  return event.status === 'open' && event.startAt > new Date()
}

async function findEventOrFail(eventId) {
  const event = await Event.findById(eventId)
  if (!event) throw httpError(404, 'NOT_FOUND', 'Plan not found.')
  return event
}

function requireHost(event, user) {
  if (!sameId(event.hostId, user._id)) {
    throw httpError(403, 'FORBIDDEN', 'Only the host can answer requests for this plan.')
  }
}

// ---------- Join (instant) or ask to join (approval) ----------

export async function joinEvent(eventId, user) {
  const event = await findEventOrFail(eventId)

  const isInstant = event.joinMode === 'instant'
  const membership = { userId: user._id, status: isInstant ? 'confirmed' : 'pending', guests: 0 }

  const updated = await Event.findOneAndUpdate(
    {
      _id: eventId,
      status: 'open',
      startAt: { $gt: new Date() },
      hostId: { $ne: user._id },
      'members.userId': { $ne: user._id },
      // A request does not hold a seat, but asking to join a full plan makes no sense either.
      $expr: { $lt: ['$seatsTaken', '$capacity'] },
    },
    isInstant
      ? { $push: { members: membership }, $inc: { seatsTaken: 1 } }
      : { $push: { members: membership } },
    { returnDocument: 'after' },
  )

  // No match: read the plan again and say which rule failed.
  if (!updated) throw await whyCannotJoin(eventId, user._id)

  if (isInstant) {
    await notify([event.hostId], `${firstName(user)} joined ${event.title}.`, `/events/${eventId}`)
  } else {
    await notify([event.hostId], `${firstName(user)} asked to join ${event.title}.`, '/dashboard')
  }
  return updated
}

// Works out why the join update matched nothing, checking the rules in order.
async function whyCannotJoin(eventId, userId) {
  const event = await Event.findById(eventId)
  if (!event) return httpError(404, 'NOT_FOUND', 'Plan not found.')
  if (!isUpcoming(event)) return httpError(409, 'NOT_JOINABLE', 'This plan has started or was cancelled.')
  if (sameId(event.hostId, userId)) return httpError(400, 'VALIDATION_ERROR', 'You are hosting this plan.')
  if (findMembership(event, userId)) return httpError(409, 'ALREADY_JOINED', 'You are already in this plan.')
  return httpError(409, 'EVENT_FULL', 'That plan just filled up.')
}

// ---------- The host approves or declines a join request ----------

export async function respondToJoinRequest(eventId, host, userId, accept) {
  const event = await findEventOrFail(eventId)
  requireHost(event, host)

  const request = findMembership(event, userId)
  if (!request || request.status !== 'pending') {
    throw httpError(404, 'NOT_FOUND', 'That request is no longer waiting.')
  }

  if (!accept) {
    // Declining removes the request, like the frontend always did.
    const updated = await Event.findOneAndUpdate(
      { _id: eventId, hostId: host._id },
      { $pull: { members: { userId: request.userId, status: 'pending' } } },
      { returnDocument: 'after' },
    )
    await notify([request.userId], `${firstName(host)} could not fit you into ${event.title}.`, `/events/${eventId}`)
    return updated
  }

  if (!isUpcoming(event)) {
    throw httpError(409, 'NOT_JOINABLE', 'This plan has started or was cancelled.')
  }

  // The same idea as joining: approve only if a seat is still free.
  // $elemMatch finds the pending member, and `members.$` updates exactly that array item.
  const updated = await Event.findOneAndUpdate(
    {
      _id: eventId,
      hostId: host._id,
      status: 'open',
      startAt: { $gt: new Date() },
      members: { $elemMatch: { userId: request.userId, status: 'pending' } },
      $expr: { $lt: ['$seatsTaken', '$capacity'] },
    },
    { $set: { 'members.$.status': 'confirmed' }, $inc: { seatsTaken: 1 } },
    { returnDocument: 'after' },
  )
  if (!updated) throw httpError(409, 'EVENT_FULL', 'No seats left. Free one up before approving.')

  await notify([request.userId], `${firstName(host)} approved your request for ${event.title}.`, `/events/${eventId}`)
  return updated
}

// ---------- A member leaves (or withdraws their request) ----------

export async function leaveEvent(eventId, user) {
  const event = await findEventOrFail(eventId)

  if (sameId(event.hostId, user._id)) {
    throw httpError(400, 'VALIDATION_ERROR', 'Hosts cannot leave their own plan. Cancel it instead.')
  }
  const membership = findMembership(event, user._id)
  if (!membership) {
    throw httpError(409, 'NOT_A_MEMBER', 'You are not part of this plan.')
  }
  if (!isUpcoming(event)) {
    throw httpError(409, 'NOT_JOINABLE', 'You can only leave a plan before it starts.')
  }

  // A confirmed member frees their own seat and their guests' seats.
  // A pending request never held a seat, so it frees nothing.
  const seatsFreed = membership.status === 'confirmed' ? 1 + membership.guests : 0

  const updated = await Event.findOneAndUpdate(
    {
      _id: eventId,
      // The membership must still be exactly as we read it. If a guest was approved
      // in between, `guests` no longer matches, nothing is updated, and we never free
      // the wrong number of seats.
      members: { $elemMatch: { userId: user._id, status: membership.status, guests: membership.guests } },
    },
    {
      $pull: { members: { userId: user._id }, guestRequests: { userId: user._id } },
      $inc: { seatsTaken: -seatsFreed },
    },
    { returnDocument: 'after' },
  )
  if (!updated) throw httpError(409, 'CONFLICT', 'Your seat changed just now. Please try again.')

  // Stop their open tabs from receiving this plan's chat.
  removeFromChatRoom(user._id, eventId)
  return updated
}

// ---------- A confirmed member asks to bring a +1 ----------

export async function requestGuest(eventId, user, note) {
  const event = await findEventOrFail(eventId)

  const membership = findMembership(event, user._id)
  if (!membership || membership.status !== 'confirmed') {
    throw httpError(403, 'FORBIDDEN', 'Only people with a confirmed seat can bring a +1.')
  }
  if (!event.guestsAllowed) {
    throw httpError(403, 'FORBIDDEN', 'This plan does not take +1s.')
  }
  if (!isUpcoming(event)) {
    throw httpError(409, 'NOT_JOINABLE', 'This plan has started or was cancelled.')
  }
  if (membership.guests > 0) {
    throw httpError(409, 'ALREADY_JOINED', 'You are already bringing a +1.')
  }
  const hasPendingRequest = event.guestRequests.some(
    (request) => sameId(request.userId, user._id) && request.status === 'pending',
  )
  if (hasPendingRequest) {
    throw httpError(409, 'ALREADY_JOINED', 'You already asked to bring a +1.')
  }

  // Asking does not hold a seat, so there is no seat condition here.
  // The filter repeats the membership and "no pending request" rules, so two
  // quick clicks cannot create two requests.
  const updated = await Event.findOneAndUpdate(
    {
      _id: eventId,
      members: { $elemMatch: { userId: user._id, status: 'confirmed', guests: 0 } },
      guestRequests: { $not: { $elemMatch: { userId: user._id, status: 'pending' } } },
    },
    { $push: { guestRequests: { userId: user._id, count: 1, note, status: 'pending' } } },
    { returnDocument: 'after' },
  )
  if (!updated) throw httpError(409, 'CONFLICT', 'Something changed just now. Please try again.')

  await notify([event.hostId], `${firstName(user)} asked to bring +1 to ${event.title}.`, '/dashboard')
  return updated
}

// ---------- The host approves or declines a +1 ----------

export async function respondToGuestRequest(eventId, host, requestId, accept) {
  const event = await findEventOrFail(eventId)
  requireHost(event, host)

  const request = event.guestRequests.find((item) => sameId(item._id, requestId))
  if (!request) throw httpError(404, 'NOT_FOUND', 'Guest request not found.')
  if (request.status !== 'pending') {
    throw httpError(409, 'CONFLICT', 'That guest request was already answered.')
  }

  if (!accept) {
    const updated = await Event.findOneAndUpdate(
      { _id: eventId, hostId: host._id, guestRequests: { $elemMatch: { _id: request._id, status: 'pending' } } },
      { $set: { 'guestRequests.$.status': 'declined' } },
      { returnDocument: 'after' },
    )
    if (!updated) throw httpError(409, 'CONFLICT', 'That guest request was already answered.')

    await notify(
      [request.userId],
      `${firstName(host)} could not fit your guest into ${event.title}.`,
      `/events/${eventId}`,
    )
    return updated
  }

  if (!isUpcoming(event)) {
    throw httpError(409, 'NOT_JOINABLE', 'This plan has started or was cancelled.')
  }

  // Two arrays change at once (the request and the member), so `arrayFilters`
  // names each item: `g` is the guest request, `m` is the member who asked.
  const updated = await Event.findOneAndUpdate(
    {
      _id: eventId,
      hostId: host._id,
      status: 'open',
      startAt: { $gt: new Date() },
      guestRequests: { $elemMatch: { _id: request._id, status: 'pending' } },
      // Only if the guest still fits: seatsTaken + count <= capacity.
      $expr: { $lte: [{ $add: ['$seatsTaken', request.count] }, '$capacity'] },
    },
    {
      $set: { 'guestRequests.$[g].status': 'approved' },
      $inc: { 'members.$[m].guests': request.count, seatsTaken: request.count },
    },
    {
      arrayFilters: [{ 'g._id': request._id }, { 'm.userId': request.userId, 'm.status': 'confirmed' }],
      returnDocument: 'after',
    },
  )
  if (!updated) throw httpError(409, 'EVENT_FULL', 'Not enough seats for that guest.')

  await notify([request.userId], `${firstName(host)} approved your +1 for ${event.title}.`, `/events/${eventId}`)
  return updated
}
