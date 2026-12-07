# Section Picker

A Vite + React + Tailwind app for browsing school sections, enrolling in one,
or joining its waitlist. This checkpoint contains the deployment setup, fake
seed data, and the pure business logic. The full UI comes next.

- Live URL: <https://assessmentproject-silk.vercel.app>
- GitHub: <https://github.com/pilingdev/prototype>
- Data: `src/data/sections.json`
- Rules: `src/logic.js`
- Tests: `src/logic.test.js`

## Run it

```bash
npm install
npm run dev
```

Open the local URL printed by Vite (normally <http://localhost:5173>).

```bash
npm test        # plain Node, no test library
npm run build   # production build in dist/
npm run preview # inspect the production build locally
```

## Setup used (from an empty folder)

```bash
npm create vite@latest section-picker -- --template react
cd section-picker
npm install
npm install -D tailwindcss @tailwindcss/vite
npm run dev
```

Tailwind v4 needs the official Vite integration package. That was added with
permission; no other runtime packages were added beyond React, Vite, and
Tailwind.

### Tailwind configuration

`vite.config.js`:

```js
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
})
```

`src/index.css`:

```css
@import "tailwindcss";
```

No `tailwind.config.js` and no PostCSS file are needed with Tailwind v4.

## Seed data

Five fake sections live in `src/data/sections.json`.

| Section   | Grade | Capacity | Enrolled | Waitlist | Seats left |
| --------- | ----: | -------: | -------: | -------: | ---------: |
| Sampaguita | 7    | 20       | 16       | 0        | 4          |
| Rizal      | 7    | 20       | 19       | 0        | **1**      |
| Mabini     | 8    | 18       | 18       | **2**    | **0**      |
| Del Pilar  | 9    | 22       | 17       | 0        | 5          |
| Bonifacio  | 10   | 24       | 21       | 0        | 3          |

Mabini is already full and shows the waitlist path. Rizal has exactly one seat
left. Advisers, rooms, students, and schedules are invented.

## Rules and logic

`src/logic.js` has no React imports, does not mutate its inputs, and every action
returns:

```js
{ sections, ok, message }
```

| Function | Behavior |
| --- | --- |
| `findStudent(sections, name)` | Returns `{ sectionId, status, position }` or `null`. `position` is the 1-based waitlist position and is `null` for an enrolled student. |
| `pickSection(sections, name, sectionId)` | Enrolls if there is a seat; otherwise appends to the waitlist. Rejects an existing spot anywhere. |
| `leaveSection(sections, name)` | Removes an enrolled or waitlisted spot. If an enrolled seat is freed, the first waitlisted student is promoted automatically. |
| `changeSection(sections, name, newSectionId)` | Leaves, then picks. If the new pick fails, the original sections are returned untouched, including any waitlist promotion made during the attempt. |

Names are trimmed and compared case-insensitively. New names are stored trimmed
as typed. Empty or whitespace-only names are rejected. Seat counts are always
derived as `capacity - enrolled.length`; they are never stored separately.

## Tests

```bash
npm test
```

The eight test groups cover picking a seat, joining a full waitlist, duplicate
picks, blank names, case-insensitive identity, leave-and-promote, a successful
change (plus rejecting the same section), and rollback after a failed change.

## Push to GitHub

The repository in this workspace already has an `origin`. To publish a fresh
copy, first create a new **public** repository at
<https://github.com/new> (do not add a README), then run:

```bash
git init
git add .
git commit -m "Build Section Picker setup and core logic"
git branch -M main
git remote add origin https://github.com/YOUR-USERNAME/section-picker.git
git push -u origin main
```

If `origin` already exists, replace the remote instead:

```bash
git remote set-url origin https://github.com/YOUR-USERNAME/section-picker.git
git push -u origin main
```

Confirm the repository is public under **Settings -> General -> Danger Zone ->
Change repository visibility**.

## Deploy on Vercel

### Recommended: connect the GitHub repo

1. Push the public repo to GitHub.
2. Open <https://vercel.com/new> and import the repository.
3. Vercel detects **Vite**. Confirm:
   - Build command: `npm run build`
   - Output directory: `dist`
   - Install command: `npm install`
4. Click **Deploy**. Every push to `main` becomes a new production deployment.

### CLI option

```bash
npm install -g vercel
vercel login
vercel --prod --yes
```

The CLI deploy above produced the live URL at the top of this file. CLI deploys
do not set up push-to-deploy by themselves. To attach GitHub auto-deploys, connect
your GitHub account under Vercel **Account Settings -> Authentication -> Login
Connections**, then run:

```bash
vercel git connect https://github.com/YOUR-USERNAME/section-picker.git
```

No environment variables or secrets are needed. `.vercel/` is ignored because it
contains local project-link metadata that should not be committed.
