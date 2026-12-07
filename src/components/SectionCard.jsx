import { findStudent, seatsLeft } from '../logic.js'
import { useStore } from '../store.jsx'

// Class names are kept as complete strings so Tailwind can find them at build
// time instead of trying to construct utilities dynamically.
const SEAT_STYLES = {
  open: {
    label: 'Seats open',
    badge: 'border-emerald-200 bg-emerald-50 text-emerald-800',
    dot: 'bg-emerald-500',
    count: 'text-emerald-800',
    bar: 'bg-emerald-500',
    border: 'border-stone-200',
  },
  almost: {
    label: 'Almost full',
    badge: 'border-amber-200 bg-amber-50 text-amber-800',
    dot: 'bg-amber-500',
    count: 'text-amber-800',
    bar: 'bg-amber-500',
    border: 'border-amber-200',
  },
  full: {
    label: 'Full',
    badge: 'border-rose-200 bg-rose-50 text-rose-700',
    dot: 'bg-rose-500',
    count: 'text-rose-700',
    bar: 'bg-rose-500',
    border: 'border-rose-200',
  },
}

const BUTTON_STYLES = {
  pick: 'bg-emerald-900 text-white hover:bg-emerald-800',
  waitlist: 'bg-amber-400 text-emerald-950 hover:bg-amber-300',
  change:
    'border border-emerald-900/20 bg-emerald-50 text-emerald-950 hover:bg-emerald-100',
  current: 'cursor-not-allowed bg-stone-100 text-stone-500',
}

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

/**
 * The JSON stores one entry per day. Grouping matching times keeps a card
 * compact, e.g. "Mon, Wed, Fri · 7:30 AM - 8:30 AM".
 */
function groupSchedule(schedule) {
  const groups = new Map()

  for (const slot of schedule) {
    const key = `${slot.start}-${slot.end}`
    if (!groups.has(key)) {
      groups.set(key, { start: slot.start, end: slot.end, days: [] })
    }
    groups.get(key).days.push(slot.day)
  }

  return [...groups.values()].map((group) => ({
    ...group,
    days: [...new Set(group.days)].sort(
      (a, b) => DAYS.indexOf(a) - DAYS.indexOf(b),
    ),
  }))
}

function formatTime(value) {
  const [hourText, minute] = value.split(':')
  const hour = Number(hourText)
  const suffix = hour >= 12 ? 'PM' : 'AM'
  const displayHour = hour % 12 || 12
  return `${displayHour}:${minute} ${suffix}`
}

function getAction(spot, sectionId, isFull) {
  if (spot?.sectionId === sectionId) {
    return {
      type: 'current',
      label:
        spot.status === 'enrolled'
          ? 'You are enrolled here'
          : 'You are on this waitlist',
    }
  }

  if (spot) {
    return {
      type: 'change',
      // Be explicit that a full destination is a one-way move from a seat to
      // the back of its queue, not another guaranteed enrollment.
      label: isFull ? 'Change to waitlist' : 'Change to this section',
    }
  }

  if (isFull) {
    return { type: 'waitlist', label: 'Join waitlist' }
  }

  return { type: 'pick', label: 'Pick this section' }
}

export default function SectionCard({ section }) {
  const { sections, studentName, dispatch } = useStore()
  const remaining = seatsLeft(section)
  const isFull = remaining <= 0
  // Three or fewer seats is a simple, predictable warning rule for this demo.
  const isAlmostFull = !isFull && remaining <= 3
  const seatState = isFull ? 'full' : isAlmostFull ? 'almost' : 'open'
  const seatStyle = SEAT_STYLES[seatState]

  const mySpot = findStudent(sections, studentName)
  const action = getAction(mySpot, section.id, isFull)
  const scheduleGroups = groupSchedule(section.schedule)
  const occupiedPercent =
    section.capacity > 0
      ? Math.min(
          100,
          Math.round((section.enrolled.length / section.capacity) * 100),
        )
      : 100

  function handleAction() {
    if (action.type === 'current') return

    dispatch({
      type: action.type === 'change' ? 'CHANGE' : 'PICK',
      sectionId: section.id,
    })
  }

  return (
    <article
      aria-labelledby={`section-${section.id}-title`}
      className={`flex h-full flex-col rounded-3xl border bg-white p-5 shadow-sm transition-shadow hover:shadow-md ${seatStyle.border}`}
    >
      <div className="flex items-start justify-between gap-3">
        <span className="rounded-full bg-stone-100 px-2.5 py-1 text-[11px] font-bold tracking-wide text-stone-600 uppercase">
          Grade {section.gradeLevel}
        </span>
        <span
          className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-bold tracking-wide uppercase ${seatStyle.badge}`}
        >
          <span
            aria-hidden="true"
            className={`h-1.5 w-1.5 rounded-full ${seatStyle.dot}`}
          />
          {seatStyle.label}
        </span>
      </div>

      <h3
        id={`section-${section.id}-title`}
        className="mt-3 text-2xl font-bold tracking-tight text-emerald-950"
      >
        {section.name}
      </h3>

      <dl className="mt-4 grid grid-cols-2 gap-3 border-y border-stone-100 py-4">
        <div>
          <dt className="text-[11px] font-bold tracking-[0.14em] text-stone-500 uppercase">
            Adviser
          </dt>
          <dd className="mt-1 text-sm font-medium text-stone-700">
            {section.adviser}
          </dd>
        </div>
        <div>
          <dt className="text-[11px] font-bold tracking-[0.14em] text-stone-500 uppercase">
            Room
          </dt>
          <dd className="mt-1 text-sm font-medium text-stone-700">
            {section.room}
          </dd>
        </div>
      </dl>

      <div className="mt-4 rounded-2xl bg-stone-50 p-3.5">
        <p className="text-[11px] font-bold tracking-[0.14em] text-stone-500 uppercase">
          Weekly schedule
        </p>
        {scheduleGroups.length > 0 ? (
          <ul className="mt-2 space-y-1.5">
            {scheduleGroups.map((slot) => (
              <li
                key={`${slot.start}-${slot.end}`}
                className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5 text-xs"
              >
                <span className="font-semibold text-stone-700">
                  {slot.days.join(', ')}
                </span>
                <span className="tabular-nums text-stone-500">
                  {formatTime(slot.start)}–{formatTime(slot.end)}
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-2 text-xs text-stone-500">To be announced</p>
        )}
      </div>

      <div className="mt-auto pt-5">
        <div className="flex items-end justify-between gap-3">
          <p className={`text-sm font-bold ${seatStyle.count}`}>
            {remaining} of {section.capacity} seats left
          </p>
          {isFull && (
            <p className="text-right text-[11px] font-semibold text-stone-500">
              {section.waitlist.length}{' '}
              {section.waitlist.length === 1 ? 'student' : 'students'} waiting
            </p>
          )}
        </div>

        <div
          aria-hidden="true"
          className="mt-2 h-1.5 overflow-hidden rounded-full bg-stone-100"
        >
          <div
            className={`h-full rounded-full ${seatStyle.bar}`}
            style={{ width: `${occupiedPercent}%` }}
          />
        </div>

        <button
          type="button"
          onClick={handleAction}
          disabled={action.type === 'current'}
          aria-label={`${action.label}, ${section.name}`}
          className={`mt-4 flex min-h-11 w-full items-center justify-center rounded-xl px-4 py-3 text-sm font-bold transition-colors focus-visible:ring-2 focus-visible:ring-emerald-700 focus-visible:ring-offset-2 focus-visible:outline-none ${BUTTON_STYLES[action.type]}`}
        >
          {action.label}
        </button>
      </div>
    </article>
  )
}
