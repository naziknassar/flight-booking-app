import { Plane } from 'lucide-react'
import { SearchForm } from '@/components/SearchForm'

const POPULAR_ROUTES = [
  { from: 'DXB', to: 'LHR', label: 'Dubai → London' },
  { from: 'DXB', to: 'JFK', label: 'Dubai → New York' },
  { from: 'DXB', to: 'BOM', label: 'Dubai → Mumbai' },
  { from: 'DXB', to: 'SIN', label: 'Dubai → Singapore' },
]

export default function Home() {
  return (
    <main>
      {/* Hero */}
      <section className="relative overflow-hidden bg-gradient-to-br from-slate-900 via-slate-800 to-red-950 px-4 py-20 text-white">
        <div className="absolute inset-0 opacity-10">
          <div className="absolute left-1/4 top-10 h-64 w-64 rounded-full bg-red-500 blur-3xl" />
          <div className="absolute right-1/4 bottom-10 h-64 w-64 rounded-full bg-blue-500 blur-3xl" />
        </div>
        <div className="relative mx-auto max-w-4xl text-center">
          <div className="mb-4 inline-flex items-center gap-2 rounded-full bg-white/10 px-4 py-1.5 text-sm backdrop-blur-sm">
            <Plane className="h-4 w-4 text-red-400" />
            <span>Find the best flights from Dubai</span>
          </div>
          <h1 className="mb-4 text-4xl font-bold tracking-tight sm:text-5xl">
            Your next trip starts here
          </h1>
          <p className="mb-10 text-lg text-slate-300">
            Search flights across Emirates, Etihad, flydubai and more
          </p>
          <SearchForm />
        </div>
      </section>

      {/* Popular routes */}
      <section className="mx-auto max-w-4xl px-4 py-12">
        <h2 className="mb-6 text-xl font-semibold text-slate-900">Popular routes</h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {POPULAR_ROUTES.map((route) => (
            <a
              key={route.label}
              href={`/search?from=${route.from}&to=${route.to}&date=${new Date().toISOString().split('T')[0]}&adults=1&cabinClass=ECONOMY`}
              className="rounded-xl border border-slate-100 bg-white p-4 text-sm font-medium text-slate-700 shadow-sm transition-shadow hover:shadow-md hover:text-red-600"
            >
              <Plane className="mb-2 h-5 w-5 text-red-400" />
              {route.label}
            </a>
          ))}
        </div>
      </section>
    </main>
  )
}
