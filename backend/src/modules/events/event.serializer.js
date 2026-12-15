import { hasSeat } from './event.model.js'
import { getPeople } from '../users/people.js'

// Turns a plan from the database into what the frontend expects,
// showing private parts only to the people allowed to see them.
// Works on Mongoose documents and on plain objects from aggregate().
//
// We copy the allowed fields one by one instead of sending the database
// document, so a field we forgot about can never leak by accident.
export function toEventResponse(event, viewerId) {
  const viewer = viewerId ? String(viewerId) : null
  const hostId = String(event.hostId)
  const isHost = viewer === hostId
  const viewerHasSeat = hasSeat(event, viewer)

  return {
    id: String(event._id),
    hostId,
    title: event.title,
    category: event.category,
    art: event.art,
    description: event.description,
    guidelines: event.guidelines,
    startAt: event.startAt,
    endAt: event.endAt,
    venue: event.venue,
    area: event.area,
    coords: { lat: event.location.coordinates[1], lng: event.location.coordinates[0] },
    meetingNote: viewerHasSeat ? event.meetingNote : null,
    capacity: event.capacity,
    joinMode: event.joinMode,
    guestsAllowed: event.guestsAllowed,
    cost: event.cost,
    status: event.status,
    // Everyone sees confirmed members ("Who is going").
    // Pending requests are visible only to the host and to the person asking.
    members: event.members
      .filter((member) => member.status === 'confirmed' || isHost || String(member.userId) === viewer)
      .map((member) => ({ userId: String(member.userId), status: member.status, guests: member.guests })),
    // Guest requests: only the host and the member who asked.
    guestRequests: event.guestRequests
      .filter((request) => isHost || String(request.userId) === viewer)
      .map((request) => ({
        id: String(request._id),
        userId: String(request.userId),
        count: request.count,
        note: request.note,
        status: request.status,
      })),
    // The questions are for people with an account. Visitors only see how many there are.
    commentCount: event.comments.length,
    comments: (viewer ? event.comments : []).map((comment) => ({
      id: String(comment._id),
      authorId: String(comment.authorId),
      body: comment.body,
      createdAt: comment.createdAt,
      parentId: comment.parentId ? String(comment.parentId) : null,
    })),
    checkInCode: isHost ? event.checkInCode : undefined, // JSON leaves out undefined fields
    checkedIn: event.checkedIn.map(String),
    // Only the radius search adds `distanceMeters`. The frontend shows km.
    ...(event.distanceMeters !== undefined && {
      distance: Math.round(event.distanceMeters / 100) / 10,
    }),
  }
}

// { event, people } for one plan. `people` holds a short summary of everyone
// the plan mentions, so the frontend can show their names.
export async function eventPayload(event, viewerId) {
  const response = toEventResponse(event, viewerId)
  const people = await getPeople(mentionedUserIds(response, viewerId))
  return { event: response, people }
}

// { events, people } for a list of plans, with one people lookup for all of them.
export async function eventsPayload(events, viewerId) {
  const responses = events.map((event) => toEventResponse(event, viewerId))
  const people = await getPeople(responses.flatMap((response) => mentionedUserIds(response, viewerId)))
  return { events: responses, people }
}

// Everyone a plan response mentions. We read the response (not the database
// document), so people hidden from this viewer are not looked up either.
// A visitor who is not logged in only learns who the host is, not who is going.
function mentionedUserIds(response, viewerId) {
  if (!viewerId) return [response.hostId]
  return [
    response.hostId,
    ...response.members.map((member) => member.userId),
    ...response.guestRequests.map((request) => request.userId),
    ...response.comments.map((comment) => comment.authorId),
    ...response.checkedIn,
  ]
}
