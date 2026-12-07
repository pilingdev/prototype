import { findStudent } from '../logic.js'
import { useStore } from '../store.jsx'

export default function MyStatus() {
  const { sections, studentName, dispatch } = useStore()
  const spot = findStudent(sections, studentName)
  const currentSection = spot
    ? sections.find((section) => section.id === spot.sectionId)
    : null
  const hasSpot = Boolean(spot && currentSection)
  const isEnrolled = spot?.status === 'enrolled'
  const safeName = studentName.trim()

  let badge = 'No section yet'
  let badgeStyles = 'bg-white/10 text-white'
  let heading = 'Not picked yet'
  let detail = safeName
    ? `${safeName}, choose a section below to save your spot.`
    : 'Enter your name above, then choose a section.'

  if (hasSpot && isEnrolled) {
    badge = 'Enrolled'
    badgeStyles = 'bg-lime-300 text-emerald-950'
    heading = `Enrolled in ${currentSection.name}`
    detail = `Grade ${currentSection.gradeLevel} · ${currentSection.room} · ${currentSection.adviser}`
  }

  if (hasSpot && !isEnrolled) {
    badge = `Waitlist #${spot.position}`
    badgeStyles = 'bg-amber-300 text-emerald-950'
    heading = `Waitlisted in ${currentSection.name}`
    detail = `You are at position ${spot.position} in the queue. If a seat opens, you move up automatically.`
  }

  return (
    <section
      aria-labelledby="my-status-heading"
      className="relative overflow-hidden rounded-3xl bg-emerald-950 p-5 text-white shadow-lg sm:p-6"
    >
      {/* Decorative circles add depth without adding another dependency. */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-16 -right-12 h-44 w-44 rounded-full border border-white/10"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-6 -right-4 h-24 w-24 rounded-full bg-amber-300/10"
      />

      <div className="relative flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0 max-w-2xl">
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-[11px] font-bold tracking-[0.18em] text-amber-300 uppercase">
              My status
            </p>
            <span
              className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${badgeStyles}`}
            >
              {badge}
            </span>
          </div>

          <h2
            id="my-status-heading"
            className="mt-3 text-2xl font-bold tracking-tight sm:text-3xl"
          >
            {heading}
          </h2>
          <p className="mt-2 break-words text-sm leading-6 text-emerald-100">
            {detail}
          </p>
        </div>

        {hasSpot && (
          <button
            type="button"
            aria-label={`${
              isEnrolled ? 'Leave section' : 'Leave waitlist'
            }, ${currentSection.name}`}
            onClick={() => dispatch({ type: 'LEAVE' })}
            className="inline-flex min-h-11 shrink-0 items-center justify-center rounded-xl border border-white/25 bg-white/5 px-4 py-2.5 text-sm font-bold text-white transition-colors hover:bg-white/10 focus-visible:ring-2 focus-visible:ring-amber-300 focus-visible:ring-offset-2 focus-visible:ring-offset-emerald-950 focus-visible:outline-none"
          >
            {isEnrolled ? 'Leave section' : 'Leave waitlist'}
          </button>
        )}
      </div>
    </section>
  )
}
