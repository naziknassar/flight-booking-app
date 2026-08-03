import { useEffect, useState } from 'react'
import { useSearchParams, Link } from 'react-router-dom'
import { ArrowLeft, SlidersHorizontal } from 'lucide-react'
import { FlightCard } from '@/components/FlightCard'
import { FlightCardSkeleton } from '@/components/ui'
import { useFlightSearch } from '@/hooks/useFlightSearch'
import { CABIN_LABELS } from '@/utils/formatters'
import type { Flight } from '@/types'

type SortBy = 'price' | 'duration'

export default function SearchResults() {
  const [searchParams] = useSearchParams()
  const { flights, loading, error, searched, search } = useFlightSearch()
  const [sortBy, setSortBy] = useState<SortBy>('price')

  const from = searchParams.get('from') ?? ''
  const to = searchParams.get('to') ?? ''
  const date = searchParams.get('date') ?? ''
  const adults = Number(searchParams.get('adults') ?? 1)
  const cabinClass = searchParams.get('cabinClass') as Flight['cabinClass'] | undefined

  useEffect(() => {
    if (from && to && date) search({ from, to, date, adults, cabinClass })
  }, [from, to, date, adults, cabinClass])

  const sorted = [...flights].sort((a, b) =>
    sortBy === 'price' ? a.price - b.price : a.durationMinutes - b.durationMinutes
  )

  return (
    <main className="mx-auto max-w-4xl px-4 py-8">
      {/* Header */}
      <div className="mb-6 flex items-center justify-between">
        <div>
          <Link to="/" className="mb-2 inline-flex items-center gap-1 text-sm text-slate-500 hover:text-slate-800 transition-colors">
            <ArrowLeft className="h-4 w-4" /> Back to search
          </Link>
          <h1 className="text-2xl font-bold text-slate-900">
            {from} → {to}
          </h1>
          <p className="text-sm text-slate-500">
            {date} · {adults} adult{adults > 1 ? 's' : ''} · {cabinClass ? CABIN_LABELS[cabinClass] : 'All cabins'}
          </p>
        </div>

        {/* Sort */}
        {flights.length > 0 && (
          <div className="flex items-center gap-2">
            <SlidersHorizontal className="h-4 w-4 text-slate-400" />
            <span className="text-sm text-slate-500">Sort:</span>
            {(['price', 'duration'] as SortBy[]).map((s) => (
              <button
                key={s}
                onClick={() => setSortBy(s)}
                className={`rounded-lg px-3 py-1.5 text-sm font-medium capitalize transition-colors ${
                  sortBy === s ? 'bg-red-600 text-white' : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
                }`}
              >
                {s}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Results */}
      {loading && (
        <div className="space-y-4">
          {Array.from({ length: 4 }).map((_, i) => <FlightCardSkeleton key={i} />)}
        </div>
      )}

      {error && (
        <div className="rounded-xl bg-red-50 p-6 text-center text-red-700">
          <p className="font-medium">{error}</p>
          <Link to="/" className="mt-2 inline-block text-sm underline">Try a new search</Link>
        </div>
      )}

      {searched && !loading && !error && flights.length === 0 && (
        <div className="rounded-xl bg-slate-50 p-12 text-center">
          <p className="text-lg font-semibold text-slate-700">No flights found</p>
          <p className="mt-1 text-sm text-slate-500">Try different dates or airports</p>
          <Link to="/" className="mt-4 inline-block rounded-lg bg-red-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-red-700">
            New search
          </Link>
        </div>
      )}

      {!loading && sorted.length > 0 && (
        <>
          <p className="mb-4 text-sm text-slate-500">{sorted.length} flight{sorted.length !== 1 ? 's' : ''} found</p>
          <div className="space-y-4">
            {sorted.map((flight) => (
              <FlightCard key={flight.id} flight={flight} searchDate={date} />
            ))}
          </div>
        </>
      )}
    </main>
  )
}
