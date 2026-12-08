import { seatsTaken } from '../../utils/events.js'

/*
  Shows capacity as a row of little seats: filled = taken, outlined = free.
  Much quicker to read than "3 of 5".
*/
export default function SeatMeter({ event, showLabel = true }) {
  const taken = seatsTaken(event)
  const free = event.capacity - taken
  const seats = Array.from({ length: event.capacity }, (_, index) => index < taken)

  return (
    <span className="seats">
      <span className="seats__row" aria-hidden="true">
        {seats.map((isTaken, index) => (
          <span key={index} className={isTaken ? 'seats__seat is-taken' : 'seats__seat'} />
        ))}
      </span>
      {showLabel && (
        <span className={free === 0 ? 'label seats__label is-full' : 'label seats__label'}>
          {free === 0 ? 'Full' : `${free} ${free === 1 ? 'spot' : 'spots'} left`}
        </span>
      )}
      <span className="sr-only">
        {taken} of {event.capacity} seats taken
      </span>
    </span>
  )
}
