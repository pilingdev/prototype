import { useEffect, useRef, useState } from 'react'
import { seatsLeft } from '../logic.js'
import { useStore } from '../store.jsx'

export default function Registrar() {
  const { sections, dispatch } = useStore()
  const [confirmingReset, setConfirmingReset] = useState(false)
  const resetButtonRef = useRef(null)
  const confirmButtonRef = useRef(null)
  const hasOpenedConfirmation = useRef(false)

  // The first reset button unmounts when confirmation opens. Move focus to the
  // safe confirmation button, then back to the reset button if it is cancelled.
  useEffect(() => {
    if (confirmingReset) {
      hasOpenedConfirmation.current = true
      confirmButtonRef.current?.focus()
    } else if (hasOpenedConfirmation.current) {
      resetButtonRef.current?.focus()
    }
  }, [confirmingReset])

  const totalEnrolled = sections.reduce(
    (total, section) => total + section.enrolled.length,
    0,
  )
  const totalWaitlisted = sections.reduce(
    (total, section) => total + section.waitlist.length,
    0,
  )

  function resetDemo() {
    dispatch({ type: 'RESET' })
    setConfirmingReset(false)
  }

  return (
    <div className="space-y-5">
      <section className="rounded-3xl border border-stone-200 bg-white p-5 shadow-sm sm:p-6">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <p className="text-[11px] font-bold tracking-[0.18em] text-emerald-700 uppercase">
              Registrar
            </p>
            <h2 className="mt-1 text-2xl font-bold tracking-tight text-emerald-950">
              Enrollment at a glance
            </h2>
            <p className="mt-2 text-sm text-stone-500">
              {sections.length} sections · {totalEnrolled} enrolled ·{' '}
              {totalWaitlisted} waitlisted
            </p>
          </div>

          {confirmingReset ? (
            <div
              role="group"
              aria-label="Confirm reset"
              className="w-full rounded-2xl border border-rose-200 bg-rose-50 p-4 lg:max-w-md"
            >
              <p className="text-sm font-bold text-rose-900">
                Reset all demo data?
              </p>
              <p className="mt-1 text-xs leading-5 text-rose-700">
                Picks, waitlists, and the current student name will return to
                the original seed state.
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                <button
                  ref={confirmButtonRef}
                  type="button"
                  onClick={resetDemo}
                  className="inline-flex min-h-11 items-center justify-center rounded-xl bg-rose-700 px-4 py-2 text-sm font-bold text-white transition-colors hover:bg-rose-800 focus-visible:ring-2 focus-visible:ring-rose-700 focus-visible:ring-offset-2 focus-visible:outline-none"
                >
                  Yes, reset
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmingReset(false)}
                  className="inline-flex min-h-11 items-center justify-center rounded-xl border border-rose-200 bg-white px-4 py-2 text-sm font-bold text-rose-800 transition-colors hover:bg-rose-100 focus-visible:ring-2 focus-visible:ring-rose-700 focus-visible:ring-offset-2 focus-visible:outline-none"
                >
                  Cancel
                </button>
              </div>
            </div>
          ) : (
            <button
              ref={resetButtonRef}
              type="button"
              onClick={() => setConfirmingReset(true)}
              className="inline-flex min-h-11 w-full items-center justify-center rounded-xl border border-rose-200 bg-white px-4 py-2.5 text-sm font-bold text-rose-700 transition-colors hover:bg-rose-50 focus-visible:ring-2 focus-visible:ring-rose-700 focus-visible:ring-offset-2 focus-visible:outline-none lg:w-auto"
            >
              Reset demo data
            </button>
          )}
        </div>
      </section>

      <div className="grid gap-5 xl:grid-cols-2">
        {sections.map((section) => {
          const remaining = seatsLeft(section)
          const isFull = remaining <= 0

          return (
            <article
              key={section.id}
              aria-labelledby={`registrar-${section.id}-title`}
              className="overflow-hidden rounded-3xl border border-stone-200 bg-white shadow-sm"
            >
              <header className="flex flex-col gap-4 border-b border-stone-100 p-5 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <p className="text-[11px] font-bold tracking-[0.16em] text-stone-500 uppercase">
                    Grade {section.gradeLevel}
                  </p>
                  <h3
                    id={`registrar-${section.id}-title`}
                    className="mt-1 text-xl font-bold tracking-tight text-emerald-950"
                  >
                    {section.name}
                  </h3>
                  <p className="mt-1 text-xs text-stone-500">
                    {section.adviser} · {section.room}
                  </p>
                </div>

                <div className="text-left sm:text-right">
                  <span
                    className={`inline-flex rounded-full px-2.5 py-1 text-[11px] font-bold ${
                      isFull
                        ? 'bg-rose-50 text-rose-700'
                        : 'bg-emerald-50 text-emerald-800'
                    }`}
                  >
                    {remaining} of {section.capacity} seats left
                  </span>
                  <p className="mt-2 text-[11px] text-stone-500">
                    Capacity {section.capacity}
                  </p>
                </div>
              </header>

              <div className="p-5">
                <div className="flex items-center justify-between gap-3">
                  <h4 className="text-sm font-bold text-stone-800">Enrolled</h4>
                  <span className="text-xs font-semibold text-stone-500">
                    {section.enrolled.length} / {section.capacity}
                  </span>
                </div>

                {section.enrolled.length > 0 ? (
                  <ul className="mt-3 grid gap-x-5 gap-y-2 sm:grid-cols-2">
                    {section.enrolled.map((name) => (
                      <li
                        key={name}
                        className="flex items-center gap-2 break-words text-sm text-stone-600"
                      >
                        <span
                          aria-hidden="true"
                          className="h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-500"
                        />
                        {name}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="mt-3 text-sm text-stone-500">
                    No students enrolled yet.
                  </p>
                )}

                <div className="mt-6 border-t border-stone-100 pt-5">
                  <div className="flex items-center justify-between gap-3">
                    <h4 className="text-sm font-bold text-stone-800">
                      Waitlist
                    </h4>
                    <span className="text-xs font-semibold text-stone-500">
                      In queue order
                    </span>
                  </div>

                  {section.waitlist.length > 0 ? (
                    <ol className="mt-3 space-y-2">
                      {section.waitlist.map((name, index) => (
                        <li
                          key={name}
                          className="flex items-center gap-2.5 text-sm text-stone-700"
                        >
                          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-amber-100 text-[11px] font-bold text-amber-800">
                            {index + 1}
                          </span>
                          <span className="break-words">{name}</span>
                        </li>
                      ))}
                    </ol>
                  ) : (
                    <p className="mt-3 text-sm text-stone-500">
                      No one is waiting.
                    </p>
                  )}
                </div>
              </div>
            </article>
          )
        })}
      </div>
    </div>
  )
}
