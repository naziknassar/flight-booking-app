import { SearchForm } from '@/components/SearchForm'
import { messages as m } from '@/lib/i18n'

export default function Home() {
  return (
    <>
      <div className="sky sky-photo relative overflow-hidden pb-28 pt-12 sm:pt-16">
        {/* A flight path, drawn once across the sky. */}
        <svg viewBox="0 0 1200 300" preserveAspectRatio="none" aria-hidden="true" className="absolute inset-0 size-full">
          <path d="M-20 280C260 90 720 30 1220 110" fill="none" stroke="currentColor" strokeOpacity="0.25" strokeWidth="2" strokeDasharray="4 10" />
        </svg>
        <div className="wrap relative">
          <p className="text-xs font-semibold uppercase tracking-widest">{m.hero.eyebrow}</p>
          <h1 className="mt-3 text-4xl font-bold sm:text-6xl">{m.search.title}</h1>
          <p className="mt-3 text-lg">{m.tagline}</p>
        </div>
      </div>
      <div className="wrap relative -mt-20 grid gap-10">
        <SearchForm />
        <ul className="grid gap-4 sm:grid-cols-3">
          {m.hero.promises.map((promise) => (
            <li key={promise.title} className="border-t-2 border-accent pt-3">
              <h2 className="font-bold">{promise.title}</h2>
              <p className="mt-1 text-sm text-muted">{promise.text}</p>
            </li>
          ))}
        </ul>
      </div>
    </>
  )
}
