import { useEffect, useState } from 'react'
import MyStatus from './components/MyStatus.jsx'
import Registrar from './components/Registrar.jsx'
import SectionCard from './components/SectionCard.jsx'
import { MAX_NAME_LENGTH, findStudent, normalizeName } from './logic.js'
import { useStore } from './store.jsx'

const MESSAGE_TIMEOUT_MS = 4500

function App() {
  const {
    sections,
    studentName,
    setStudentName,
    lastMessage,
    dispatch,
  } = useStore()
  const [activeView, setActiveView] = useState('student')
  // The name field is also the demo's "who am I" switch. This reminder keeps a
  // spot from looking lost after an accidental edit; the data was never gone.
  const [savedSpot, setSavedSpot] = useState(null)

  // Messages are temporary feedback. The cleanup prevents an old timer from
  // clearing a newer message if actions happen quickly.
  useEffect(() => {
    if (!lastMessage) return undefined

    const timeoutId = window.setTimeout(() => {
      dispatch({ type: 'CLEAR_MESSAGE' })
    }, MESSAGE_TIMEOUT_MS)

    return () => window.clearTimeout(timeoutId)
  }, [lastMessage, dispatch])

  useEffect(() => {
    if (!savedSpot) return

    const savedSpotStillExists =
      findStudent(sections, savedSpot.name)?.sectionId === savedSpot.sectionId

    // Hide the reminder once this browser is viewing a spot again, or once the
    // remembered spot has been left, changed, or removed by a reset.
    if (findStudent(sections, studentName) || !savedSpotStillExists) {
      setSavedSpot(null)
    }
  }, [sections, savedSpot, studentName])

  function handleNameChange(nextName) {
    const currentSpot = findStudent(sections, studentName)
    const nextSpot = findStudent(sections, nextName)

    if (currentSpot && !nextSpot) {
      const currentSection = sections.find(
        (section) => section.id === currentSpot.sectionId,
      )

      setSavedSpot({
        name: normalizeName(studentName),
        sectionId: currentSpot.sectionId,
        sectionName: currentSection?.name ?? 'another section',
      })
    }

    setStudentName(nextName)
  }

  const isError = lastMessage?.type === 'error'

  return (
    <div className="flex min-h-screen flex-col bg-stone-100 text-stone-900 antialiased">
      <header className="border-b border-stone-200/80 bg-stone-50/90">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <span
              aria-hidden="true"
              className="flex h-10 w-10 items-center justify-center rounded-2xl bg-emerald-950 text-sm font-black text-amber-300"
            >
              SP
            </span>
            <div>
              <p className="font-bold tracking-tight text-emerald-950">
                Section Picker
              </p>
              <p className="text-xs text-stone-500">Bayanihan High School</p>
            </div>
          </div>

          <span className="hidden items-center gap-2 rounded-full border border-stone-200 bg-white px-3 py-1.5 text-[11px] font-bold tracking-wide text-stone-500 uppercase sm:inline-flex">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
            S.Y. 2026–2027
          </span>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 pb-12 sm:px-6 lg:px-8">
        <section className="pt-8 sm:pt-10">
          <div className="max-w-3xl">
            <p className="text-xs font-bold tracking-[0.2em] text-emerald-700 uppercase">
              Incoming students
            </p>
            <h1 className="mt-2 text-4xl font-black tracking-tight text-emerald-950 sm:text-5xl">
              Find your class. Claim your seat.
            </h1>
            <p className="mt-3 max-w-2xl text-base leading-7 text-stone-600">
              Compare advisers, rooms, schedules, and open seats. Pick one
              section, or join the waitlist when it is full.
            </p>
          </div>
        </section>

        <section className="mt-6 rounded-3xl border border-stone-200 bg-white p-4 shadow-sm sm:p-5">
          <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end">
            <div>
              <label
                htmlFor="student-name"
                className="text-[11px] font-bold tracking-[0.16em] text-stone-500 uppercase"
              >
                Your name
              </label>
              <input
                id="student-name"
                type="text"
                value={studentName}
                onChange={(event) => handleNameChange(event.target.value)}
                onBlur={() => {
                  const normalizedName = normalizeName(studentName)
                  if (normalizedName !== studentName) {
                    setStudentName(normalizedName)
                  }
                }}
                onKeyDown={(event) => {
                  if (event.key === 'Enter') event.currentTarget.blur()
                }}
                maxLength={MAX_NAME_LENGTH}
                placeholder="e.g. Maya Cruz"
                autoComplete="name"
                aria-describedby={
                  savedSpot
                    ? 'student-name-help saved-spot-note'
                    : 'student-name-help'
                }
                aria-invalid={
                  isError && studentName.trim().length === 0
                    ? true
                    : undefined
                }
                className="mt-2 h-12 w-full rounded-xl border border-stone-300 bg-stone-50 px-4 text-base font-medium text-stone-900 transition-colors placeholder:text-stone-500 focus:border-emerald-700 focus:bg-white focus:ring-2 focus:ring-emerald-700/20 focus:outline-none"
              />
              <p
                id="student-name-help"
                className="mt-2 text-xs leading-5 text-stone-500"
              >
                Your pick is saved under this name. Change it to switch to
                another student; changing back restores the original pick.
              </p>
              {savedSpot && (
                <div
                  id="saved-spot-note"
                  role="status"
                  className="mt-3 flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs leading-5 text-amber-900"
                >
                  <span
                    aria-hidden="true"
                    className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-amber-200 text-[11px] font-black text-amber-900"
                  >
                    i
                  </span>
                  <p className="min-w-0 break-words">
                    <span className="font-bold">{savedSpot.name}</span> still
                    holds a spot in{' '}
                    <span className="font-bold">{savedSpot.sectionName}</span>.
                    Type that name again to switch back.
                  </p>
                </div>
              )}
            </div>

            <div className="lg:self-start">
              <p className="text-[11px] font-bold tracking-[0.16em] text-stone-500 uppercase">
                View
              </p>
              <div
                aria-label="Choose a view"
                role="group"
                className="mt-2 flex rounded-xl bg-stone-200/70 p-1"
              >
                <button
                  type="button"
                  aria-pressed={activeView === 'student'}
                  onClick={() => setActiveView('student')}
                  className={`min-h-11 flex-1 rounded-lg px-4 py-2 text-sm font-bold transition-colors focus-visible:ring-2 focus-visible:ring-emerald-700 focus-visible:ring-offset-2 focus-visible:outline-none lg:min-w-32 ${
                    activeView === 'student'
                      ? 'bg-emerald-900 text-white shadow-sm'
                      : 'text-stone-600 hover:text-emerald-950'
                  }`}
                >
                  Student
                </button>
                <button
                  type="button"
                  aria-pressed={activeView === 'registrar'}
                  onClick={() => setActiveView('registrar')}
                  className={`min-h-11 flex-1 rounded-lg px-4 py-2 text-sm font-bold transition-colors focus-visible:ring-2 focus-visible:ring-emerald-700 focus-visible:ring-offset-2 focus-visible:outline-none lg:min-w-32 ${
                    activeView === 'registrar'
                      ? 'bg-emerald-900 text-white shadow-sm'
                      : 'text-stone-600 hover:text-emerald-950'
                  }`}
                >
                  Registrar
                </button>
              </div>
            </div>
          </div>
        </section>

        <div aria-atomic="true" aria-live="polite" className="mt-4">
          {lastMessage && (
            <div
              className={`flex flex-col gap-3 rounded-2xl border p-3.5 shadow-sm sm:flex-row sm:items-center sm:justify-between ${
                isError
                  ? 'border-rose-200 bg-rose-50 text-rose-900'
                  : 'border-emerald-200 bg-emerald-50 text-emerald-900'
              }`}
            >
              <div className="flex min-w-0 items-start gap-2.5">
                <span
                  aria-hidden="true"
                  className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-black ${
                    isError
                      ? 'bg-rose-200 text-rose-800'
                      : 'bg-emerald-200 text-emerald-800'
                  }`}
                >
                  {isError ? '!' : '✓'}
                </span>
                <p className="min-w-0 break-words text-sm font-medium leading-5">
                  {lastMessage.text}
                </p>
              </div>
              <button
                type="button"
                aria-label="Dismiss notification"
                onClick={() => dispatch({ type: 'CLEAR_MESSAGE' })}
                className={`min-h-11 shrink-0 self-end rounded-lg px-3 py-2 text-xs font-bold underline-offset-2 hover:underline focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none sm:self-auto ${
                  isError
                    ? 'focus-visible:ring-rose-700'
                    : 'focus-visible:ring-emerald-700'
                }`}
              >
                Dismiss
              </button>
            </div>
          )}
        </div>

        <div className="mt-6">
          {activeView === 'student' ? (
            <div>
              <MyStatus />

              <div className="mt-8 flex items-end justify-between gap-4">
                <div>
                  <h2 className="text-2xl font-bold tracking-tight text-emerald-950">
                    Class sections
                  </h2>
                  <p className="mt-1 text-sm text-stone-500">
                    Pick one section. You can change it any time.
                  </p>
                </div>
                <span className="shrink-0 rounded-full border border-stone-200 bg-white px-3 py-1.5 text-xs font-bold whitespace-nowrap text-stone-500">
                  {sections.length} sections
                </span>
              </div>

              <div className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {sections.map((section) => (
                  <SectionCard key={section.id} section={section} />
                ))}
              </div>
            </div>
          ) : (
            <Registrar />
          )}
        </div>
      </main>

      <footer className="border-t border-stone-200 bg-stone-50">
        <div className="mx-auto flex max-w-6xl flex-col gap-1 px-4 py-5 text-xs text-stone-500 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <p>Fake data only. No accounts, no backend.</p>
          <p>Your picks are saved in this browser.</p>
        </div>
      </footer>
    </div>
  )
}

export default App
