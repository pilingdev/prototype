function App() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-950 px-6 py-16 text-slate-100">
      <section className="w-full max-w-2xl rounded-3xl border border-slate-800 bg-slate-900 p-8 shadow-2xl sm:p-12">
        <div className="mb-8 flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-400 font-bold text-slate-950">
            SP
          </span>
          <p className="text-sm font-semibold tracking-[0.2em] text-amber-300 uppercase">
            Section Picker
          </p>
        </div>

        <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">
          Hello, world.
        </h1>
        <p className="mt-4 max-w-xl text-lg leading-relaxed text-slate-300">
          The deployment pipeline is ready. Next up: browsing class sections,
          joining waitlists, and the registrar view.
        </p>

        <ul className="mt-8 flex flex-wrap gap-2 text-sm">
          {['React + Vite', 'Tailwind CSS', 'localStorage'].map((item) => (
            <li
              key={item}
              className="rounded-full border border-slate-700 bg-slate-800 px-3 py-1 text-slate-300"
            >
              {item}
            </li>
          ))}
        </ul>
      </section>
    </main>
  )
}

export default App
