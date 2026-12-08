import { Check, X } from 'lucide-react'
import { Link } from 'react-router-dom'
import Avatar from '../ui/Avatar.jsx'
import Button from '../ui/Button.jsx'
import { useUser } from '../../context/UserContext.jsx'
import { useEvents } from '../../context/EventsContext.jsx'

/*
  What a host sees for their own plan: people asking to join,
  and members asking to bring a guest. Each can be approved or declined.
*/
export default function HostRequests({ event }) {
  const { getUser } = useUser()
  const { respondToJoinRequest, respondToGuestRequest } = useEvents()

  const joinRequests = event.members.filter((member) => member.status === 'pending')
  const guestRequests = event.guestRequests.filter((request) => request.status === 'pending')

  if (joinRequests.length === 0 && guestRequests.length === 0) {
    return <p className="muted requests__none">No requests waiting on you.</p>
  }

  return (
    <ul className="requests">
      {joinRequests.map((member) => {
        const person = getUser(member.userId)
        return (
          <li key={member.userId} className="request">
            <Avatar user={person} size={36} />
            <p className="request__text">
              <Link to={`/profile/${person.id}`}>{person.name}</Link>
              <span className="label muted">wants to join</span>
            </p>
            <div className="request__actions">
              <Button size="sm" variant="lime" onClick={() => respondToJoinRequest(event.id, person.id, true)}>
                <Check /> Approve
              </Button>
              <Button
                size="sm"
                variant="line"
                aria-label={`Decline ${person.name}`}
                onClick={() => respondToJoinRequest(event.id, person.id, false)}
              >
                <X />
              </Button>
            </div>
          </li>
        )
      })}

      {guestRequests.map((request) => {
        const person = getUser(request.userId)
        return (
          <li key={request.id} className="request">
            <Avatar user={person} size={36} />
            <p className="request__text">
              <Link to={`/profile/${person.id}`}>{person.name}</Link>
              <span className="label muted">wants to bring +{request.count}</span>
              {request.note && <span className="request__note">“{request.note}”</span>}
            </p>
            <div className="request__actions">
              <Button size="sm" variant="lime" onClick={() => respondToGuestRequest(event.id, request.id, true)}>
                <Check /> Approve
              </Button>
              <Button
                size="sm"
                variant="line"
                aria-label="Decline guest"
                onClick={() => respondToGuestRequest(event.id, request.id, false)}
              >
                <X />
              </Button>
            </div>
          </li>
        )
      })}
    </ul>
  )
}
