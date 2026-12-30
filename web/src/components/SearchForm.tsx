'use client'

import { getLocalTimeZone, parseDate, today } from '@internationalized/date'
import { airport, AIRPORTS, HUB, MAX_DAYS_AHEAD, MAX_SEATED, searchSchema, type AirportCode, type Party } from '@skybook/shared'
import { useRouter } from 'next/navigation'
import { useState, useSyncExternalStore, type FormEvent } from 'react'
import { cityName } from '@/lib/format'
import { fill, messages as m } from '@/lib/i18n'
import { Counter, DateField, SearchField } from './fields'
import { SwapIcon } from './Icons'

const airportOptions = AIRPORTS.map((a) => ({ value: a.code, label: cityName(a.code), hint: a.country }))
const errorText = m.search.errors
const never = () => () => {}
// The page is built ahead of time, so only the browser knows what today is.
const useToday = () => useSyncExternalStore(never, () => today(getLocalTimeZone()).toString(), () => '')
const POPULAR: readonly AirportCode[] = ['LHR', 'IST', 'BKK', 'CMB']

export interface SearchValues { trip: 'oneWay' | 'return'; from: AirportCode; to: AirportCode; depart: string; back: string; party: Party }

const BLANK: SearchValues = { trip: 'return', from: HUB, to: 'LHR', depart: '', back: '', party: { adults: 1, children: 0, infants: 0 } }

/** The home page starts blank and suggests places; the results page passes the current search to change it. */
export function SearchForm({ initial, onSearched }: { initial?: SearchValues; onSearched?: () => void }) {
  const router = useRouter()
  const start = initial ?? BLANK
  const [trip, setTrip] = useState(start.trip)
  const [from, setFrom] = useState(start.from)
  const [to, setTo] = useState(start.to)
  const [pickedDepart, setDepart] = useState(start.depart)
  const [pickedBack, setBack] = useState(start.back)
  // Both dates start at today, and the return never sits before the departure.
  const todayDate = useToday()
  const depart = pickedDepart || todayDate
  const [party, setParty] = useState(start.party)
  const back = pickedBack > depart ? pickedBack : depart
  const [error, setError] = useState('')
  const min = today(getLocalTimeZone())
  const max = min.add({ days: MAX_DAYS_AHEAD })

  function submit(event: FormEvent) {
    event.preventDefault()
    const parsed = searchSchema.safeParse({ from, to, date: depart, ...party })
    if (!parsed.success) {
      const code = parsed.error.issues[0]?.message ?? 'date'
      setError(fill(errorText[(code in errorText ? code : 'date') as keyof typeof errorText], { max: MAX_SEATED }))
      return
    }
    const query = new URLSearchParams({ from, to, date: depart, ...(trip === 'return' && { back }), adults: String(party.adults), children: String(party.children), infants: String(party.infants) })
    router.push(`/search?${query}`)
    onSearched?.()
  }

  function pickDestination(code: AirportCode) {
    setFrom(HUB)
    setTo(code)
    document.getElementById('search')?.scrollIntoView({ block: 'center' })
  }

  return (
    <div className="grid gap-8">
      <form id="search" onSubmit={submit} noValidate className="card grid gap-5 sm:p-7 md:grid-cols-2">
        <div role="group" aria-label={m.search.trip} className="flex w-fit gap-1 rounded-full bg-canvas p-1 md:col-span-2">
          {(['return', 'oneWay'] as const).map((value) => (
            <button key={value} type="button" aria-pressed={trip === value} onClick={() => setTrip(value)}
              className="cursor-pointer rounded-full px-5 py-2 text-sm font-semibold aria-pressed:bg-brand aria-pressed:text-on-brand">{m.search[value]}</button>
          ))}
        </div>
        <div className="grid gap-3 sm:grid-cols-[1fr_auto_1fr] sm:items-end md:col-span-2">
          <SearchField label={m.search.from} value={from} options={airportOptions} onChange={setFrom} />
          <button type="button" aria-label={m.search.swap} title={m.search.swap} onClick={() => { setFrom(to); setTo(from) }} className="btn-quiet min-h-12 justify-self-center px-3">
            <SwapIcon />
          </button>
          <SearchField label={m.search.to} value={to} options={airportOptions} onChange={setTo} />
        </div>
        <DateField label={m.search.depart} value={depart} min={min} max={max} onChange={setDepart} />
        {trip === 'return' && <DateField label={m.search.back} value={back} min={depart ? parseDate(depart) : min} max={max} onChange={setBack} />}
        <div className="flex flex-wrap gap-6 md:col-span-2">
          {(['adults', 'children', 'infants'] as const).map((key) => (
            <Counter key={key} label={m.search[key]} value={party[key]} min={key === 'adults' ? 1 : 0} max={MAX_SEATED}
              onChange={(value) => setParty({ ...party, [key]: value })} />
          ))}
        </div>
        {error && <p role="alert" className="text-danger md:col-span-2">{error}</p>}
        <button type="submit" className="btn-primary min-h-14 text-lg md:col-span-2">{m.search.submit}</button>
      </form>

      {!initial && <section aria-labelledby="popular">
        <h2 id="popular" className="mb-3 text-xl font-bold">{m.hero.popular}</h2>
        <ul className="grid grid-cols-2 gap-3 md:grid-cols-4">
          {POPULAR.map((code) => (
            <li key={code}>
              <button type="button" onClick={() => pickDestination(code)} className="card w-full cursor-pointer p-4 text-left transition hover:-translate-y-0.5 hover:border-brand">
                <span className="block font-display text-3xl font-bold text-brand">{code}</span>
                <span className="block text-sm font-semibold">{fill(m.hero.flyTo, { city: airport(code).city })}</span>
                <span className="block text-xs text-muted">{airport(code).country}</span>
              </button>
            </li>
          ))}
        </ul>
      </section>}
    </div>
  )
}
