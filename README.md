# Section Picker

A small, self-contained demo of the section-picking step in a school
enrollment flow. Students compare class sections, claim one seat, or join a
waitlist when a section is full. A registrar view shows rosters and ordered
waitlists.

- **Live demo:** <https://assessmentproject-silk.vercel.app> _(replace if the deployment URL changes)_
- **Source:** <https://github.com/pilingdev/prototype>

All sections, advisers, rooms, schedules, and student names are fictional.

## What it is and who it is for

This is for incoming students choosing a class section and for the registrar's
office that needs to see who is enrolled and who is waiting. It was built as a
three-hour hiring assessment, so it favors readable rules, clear status
messages, and a complete student/registrar flow over production integrations.

The app has two views:

- **Student** — enter a name, compare sections, pick one, join a waitlist, see
  your current spot, leave it, or change sections.
- **Registrar** — see every section's capacity, enrolled students, and ordered
  waitlist; reset the demo to its original fake data.

## Features

- Section cards with grade level, adviser, room, weekly schedule, capacity,
  seats left, and waitlist length.
- Three seat states: seats open, almost full (1–3 left), and full.
- Pick a seat when one is open; join the back of the queue when it is full.
- One spot per student. Names are matched case-insensitively and surrounding or
  repeated whitespace is normalized.
- Automatic promotion: leaving an enrolled seat moves the first waitlisted
  student into it and shifts everyone else up.
- Section changes: move from a full section to an open one, or from an open
  section to a full section's waitlist. The old spot is always released, and a
  failed change rolls back cleanly.
- "My status" panel with enrolled/waitlisted state, queue position, and a leave
  action.
- Editing the name while holding a spot shows a reminder naming the spot that is
  still saved, so a typo does not look like lost data.
- Friendly empty states for no name, no pick, empty rosters, and empty queues.
- Success/error banner that can be dismissed or clears itself after 4.5 seconds.
- Responsive 1 / 2 / 3-column layout with touch-friendly controls; no horizontal
  scrolling at phone width.
- Accessible labels, descriptive button names, visible keyboard focus rings, and
  an `aria-live` status banner.
- Demo data and the current name persist in `localStorage`, with a safe fallback
  to the seed data if storage is missing, blocked, or corrupted.

## Tech stack

| Layer | Choice |
| --- | --- |
| UI | React 19 (JavaScript) |
| Build | Vite 8 |
| Styling | Tailwind CSS 4 through `@tailwindcss/vite` |
| State | `useReducer` + React Context |
| Persistence | Browser `localStorage` |
| Tests | Plain Node test script (`node src/logic.test.js`) |
| Hosting | Vercel |

There is no backend, database, login, or router. No runtime dependencies were
added beyond React; Tailwind and Vite are development/build tools.

## How the waitlist and promotion logic works

### Seats

A section has a fixed `capacity` and an `enrolled` array. Seats left is always
calculated:

```text
seats left = capacity - enrolled.length
```

The count is never stored separately, so it cannot drift out of sync with the
list.

### One spot per student

A student is identified by their name for this demo. Names are trimmed,
repeated whitespace is collapsed, and comparisons ignore capitalization. A
student may hold only one spot across all sections, either enrolled or
waitlisted. Trying to pick while already holding a spot is rejected; the UI
offers an explicit change action instead.

### Changing the active name

The name field is the demo's identity switch, not a separate profile setting. It
updates live so you can type another student's name and see that student's
status. Spots are saved against the normalized name, not against a hidden
session, so switching back to the old spelling restores the same spot.

If you edit the name while it holds a spot, a reminder under the input names the
spot that is still saved. That is deliberate: it makes the switch visible and
reassures you that an accidental keypress did not delete a pick. A production
version would use an authenticated student ID instead of a name.

### Waitlist and positions

When a student picks a section with an open seat, they join `enrolled`. When the
section is full, they are appended to `waitlist`. Queue positions are derived
from array order, so the first person in the array is position 1. Nobody's
position is stored as a separate number.

Example with a 20-seat section:

1. 19 students are enrolled. Maya picks it and fills the last seat.
2. Nina picks it and joins the waitlist at position 1.
3. Marco picks it and joins at position 2.
4. Maya leaves. Nina is promoted automatically into the open seat, and Marco
   moves up to position 1.

Only the first waitlisted student is promoted. Leaving a waitlist spot does not
open a seat; it simply removes that person and shifts the people behind them up
one position.

### Changing sections

A change is a leave followed by a pick. The old seat is released first, which
may promote the first person on that section's waitlist. If the destination is
open, the student is enrolled there. If it is full, the student joins the back
of its waitlist; the button says **Change to waitlist** so the trade-off is
visible.

If the new choice fails (for example, the section no longer exists), the
original section data is returned untouched, so the student keeps their old
spot and any promotion made during the attempt is undone.

### Reset

**Reset demo data** restores a fresh copy of the seed JSON, clears the current
name, and shows a success message. The confirmation is an inline two-button
step rather than a browser `confirm()` dialog.

## How to run locally

Use a current Node LTS release (Vite 8 requires Node 20.19+ or 22.12+).

```bash
git clone https://github.com/pilingdev/prototype.git
cd prototype
npm install
npm run dev
```

Open the local URL printed by Vite (usually port 5173).

```bash
npm test        # run the business-rule tests with plain Node
npm run build   # create the production build in dist/
npm run preview # serve the production build locally
```

The live demo is a static Vercel deployment. Use `npm run build`, publish
`dist`, and set no environment variables.

The test suite covers picking a seat, joining a full waitlist, duplicate picks,
blank and overlong names, whitespace/case normalization, leaving an enrolled
spot with promotion, leaving a waitlist, both directions of a section change, a
rejected same-section change, and rollback after a failed change.

### Try the main flow (about two minutes)

1. Open the Registrar view, click **Reset demo data**, then **Yes, reset**.
2. In Student, type `Maya Cruz` and pick Sampaguita. It should go from 4 to 3
   seats left.
3. Type `Marco Lim` and pick Rizal. It should become full at 0 of 20 seats.
4. Type `Nina Reyes`; Rizal offers **Join waitlist**. Join at position 1.
5. Type `Marco Lim` again and click **Leave section**. The banner should say
   Nina was promoted.
6. Type `Nina Reyes`; she is now enrolled in Rizal. Click **Change to this
   section** on Bonifacio, then reload. Her name and new section should persist.
7. Reset again from the Registrar view to restore the seed data.

The banner clears after 4.5 seconds or when **Dismiss** is clicked.

## Project structure

```text
src/
  data/sections.json   fake seed sections
  logic.js             pure business rules, no React or storage
  logic.test.js        plain Node tests for those rules
  store.jsx            useReducer, Context, validation, localStorage
  App.jsx              header, name input, view toggle, banner, layout
  components/
    SectionCard.jsx    section details and context-aware action
    MyStatus.jsx       current enrolled/waitlisted state and leave action
    Registrar.jsx      rosters, waitlists, totals, confirmed reset
```

`logic.js` never mutates its arguments. Every action returns
`{ sections, ok, message }`, which keeps the rules testable and lets the reducer
decide what to do with the result.

## State and persistence

`StoreProvider` lazily reads `section-picker:state` before the first render.

- Missing data, blocked storage, invalid JSON, duplicate IDs, duplicate normalized
  names, over-capacity sections, or a queue attached to a section with open
  seats all fall back to the seed.
- All reads and writes are inside `try/catch`.
- A failed write leaves the current session usable; only refresh persistence is
  lost.
- An effect saves `{ sections, studentName }` after relevant changes.
- `RESET` uses a deep copy of the imported seed so the module object cannot be
  mutated by later actions.

## Known limits

- **No backend or login.** This is a browser demo, not a real enrollment system.
- **Picks are local to one browser.** Students on other devices or browsers do
  not see each other's picks, and there is no real-time synchronization.
- **The name is the identity.** Two real students with the same name would be
  treated as one person. There is no student ID or admissions record link.
- **Clearing site data removes changes.** Reset restores the fake seed; there is
  no server-side history or undo.
- **Sections and capacity are fixed** in `src/data/sections.json`. The registrar
  view can inspect and reset, but not edit sections or capacity.
- **No schedule conflict checking** across a full class load. The app displays
  each section's schedule, but there is no grade filter or overlap warning.
- **No email, SMS, or automatic expiry** for waitlist offers.
- **Not production-ready:** no authentication, authorization, audit trail,
  privacy controls, rate limiting, or protection from someone editing their own
  browser storage. Stored state is validated against invariants, but it is still
  local demo data.

## What I would build next

First, I would add a backend and database so every student sees the same seats
in real time, instead of storing picks in one browser. Students would sign in
with accounts linked to admissions records, so names and enrollment details are
trustworthy. When a waitlisted student reached the front, the system would send
an email or SMS so they do not miss the opening. I would also build a registrar
dashboard for creating sections, changing capacity, and managing rosters without
editing code. Finally, I would check a student's full class load for schedule
conflicts before confirming a section, so two classes cannot overlap.

## AI tools used

> **TODO — fill this in honestly before submitting.** The assessment asks which
> AI tools were used and what they were used for. Replace the placeholders below
> with your actual tools and tasks; do not claim work you cannot explain.

| Tool | What I used it for |
| --- | --- |
| _[tool name]_ | _[e.g. drafting components, reviewing edge cases, writing tests]_ |
| _[tool name]_ | _[e.g. README structure, accessibility review]_ |

I reviewed the final code, ran the tests and manual flows, and can explain every
part of the implementation.
