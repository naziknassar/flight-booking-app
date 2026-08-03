import { useState, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { Search, MapPin, Calendar, Users } from 'lucide-react'
import { Button, Input } from '@/components/ui'
import { useAirportSearch } from '@/hooks/useAirportSearch'
import { todayISO } from '@/utils/formatters'
import type { Airport, CabinClass } from '@/types'

interface SearchFormValues {
  from: string
  fromDisplay: string
  to: string
  toDisplay: string
  date: string
  adults: number
  cabinClass: CabinClass
}

export function SearchForm() {
  const navigate = useNavigate()
  const fromSearch = useAirportSearch()
  const toSearch = useAirportSearch()
  const [showFromDropdown, setShowFromDropdown] = useState(false)
  const [showToDropdown, setShowToDropdown] = useState(false)
  const fromRef = useRef<HTMLDivElement>(null)
  const toRef = useRef<HTMLDivElement>(null)

  const [values, setValues] = useState<SearchFormValues>({
    from: '', fromDisplay: '',
    to: '', toDisplay: '',
    date: todayISO(),
    adults: 1,
    cabinClass: 'ECONOMY',
  })
  const [errors, setErrors] = useState<Partial<Record<keyof SearchFormValues, string>>>({})

  const selectAirport = (field: 'from' | 'to', airport: Airport) => {
    setValues((v) => ({
      ...v,
      [field]: airport.code,
      [`${field}Display`]: `${airport.city} (${airport.code})`,
    }))
    setErrors((e) => ({ ...e, [field]: undefined }))
    if (field === 'from') { setShowFromDropdown(false); fromSearch.clear() }
    else { setShowToDropdown(false); toSearch.clear() }
  }

  const validate = () => {
    const e: typeof errors = {}
    if (!values.from) e.from = 'Select origin airport'
    if (!values.to) e.to = 'Select destination airport'
    if (values.from && values.to && values.from === values.to) e.to = 'Destination must differ from origin'
    if (!values.date) e.date = 'Select a date'
    setErrors(e)
    return Object.keys(e).length === 0
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!validate()) return
    const params = new URLSearchParams({
      from: values.from, to: values.to,
      date: values.date, adults: String(values.adults),
      cabinClass: values.cabinClass,
    })
    navigate(`/search?${params.toString()}`)
  }

  return (
    <form onSubmit={handleSubmit} className="rounded-2xl bg-white p-6 shadow-lg">
      <div className="grid gap-4 md:grid-cols-2">
        {/* From */}
        <div ref={fromRef} className="relative">
          <Input
            label="From"
            placeholder="City or airport"
            value={values.fromDisplay}
            error={errors.from}
            onChange={(e) => {
              setValues((v) => ({ ...v, from: '', fromDisplay: e.target.value }))
              fromSearch.search(e.target.value)
              setShowFromDropdown(true)
            }}
            onFocus={() => setShowFromDropdown(true)}
            onBlur={() => setTimeout(() => setShowFromDropdown(false), 150)}
          />
          {showFromDropdown && fromSearch.results.length > 0 && (
            <AirportDropdown airports={fromSearch.results} onSelect={(a) => selectAirport('from', a)} />
          )}
        </div>

        {/* To */}
        <div ref={toRef} className="relative">
          <Input
            label="To"
            placeholder="City or airport"
            value={values.toDisplay}
            error={errors.to}
            onChange={(e) => {
              setValues((v) => ({ ...v, to: '', toDisplay: e.target.value }))
              toSearch.search(e.target.value)
              setShowToDropdown(true)
            }}
            onFocus={() => setShowToDropdown(true)}
            onBlur={() => setTimeout(() => setShowToDropdown(false), 150)}
          />
          {showToDropdown && toSearch.results.length > 0 && (
            <AirportDropdown airports={toSearch.results} onSelect={(a) => selectAirport('to', a)} />
          )}
        </div>

        {/* Date */}
        <div>
          <Input
            label="Departure Date"
            type="date"
            min={todayISO()}
            value={values.date}
            error={errors.date}
            onChange={(e) => setValues((v) => ({ ...v, date: e.target.value }))}
          />
        </div>

        {/* Passengers + Cabin */}
        <div className="flex gap-3">
          <div className="flex flex-col gap-1 w-24">
            <label className="text-sm font-medium text-slate-700">Adults</label>
            <select
              value={values.adults}
              onChange={(e) => setValues((v) => ({ ...v, adults: Number(e.target.value) }))}
              className="rounded-lg border border-slate-200 px-3 py-2.5 text-sm text-slate-900 focus:border-red-400 focus:outline-none focus:ring-2 focus:ring-red-100"
            >
              {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => (
                <option key={n} value={n}>{n}</option>
              ))}
            </select>
          </div>
          <div className="flex flex-col gap-1 flex-1">
            <label className="text-sm font-medium text-slate-700">Cabin</label>
            <select
              value={values.cabinClass}
              onChange={(e) => setValues((v) => ({ ...v, cabinClass: e.target.value as CabinClass }))}
              className="rounded-lg border border-slate-200 px-3 py-2.5 text-sm text-slate-900 focus:border-red-400 focus:outline-none focus:ring-2 focus:ring-red-100"
            >
              <option value="ECONOMY">Economy</option>
              <option value="PREMIUM_ECONOMY">Premium Economy</option>
              <option value="BUSINESS">Business</option>
              <option value="FIRST">First Class</option>
            </select>
          </div>
        </div>
      </div>

      <Button type="submit" size="lg" className="mt-5 w-full gap-2">
        <Search className="h-4 w-4" />
        Search Flights
      </Button>
    </form>
  )
}

function AirportDropdown({ airports, onSelect }: { airports: Airport[]; onSelect: (a: Airport) => void }) {
  return (
    <ul className="absolute top-full left-0 right-0 z-50 mt-1 max-h-56 overflow-auto rounded-xl border border-slate-100 bg-white shadow-lg">
      {airports.map((airport) => (
        <li key={airport.code}>
          <button
            type="button"
            onMouseDown={() => onSelect(airport)}
            className="flex w-full items-start gap-3 px-4 py-3 text-left hover:bg-slate-50 transition-colors"
          >
            <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-red-400" />
            <div>
              <p className="text-sm font-semibold text-slate-900">{airport.city} <span className="text-slate-400">({airport.code})</span></p>
              <p className="text-xs text-slate-500">{airport.name}</p>
            </div>
          </button>
        </li>
      ))}
    </ul>
  )
}
