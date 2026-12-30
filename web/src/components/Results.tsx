'use client'

import { FARE_RULES, searchSchema, type Offer, type Party, type SearchInput } from '@skybook/shared'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { useEffect, useState } from 'react'
import { errorCode, searchFlights } from '@/lib/api'
import { cityName, formatDay, formatMoney } from '@/lib/format'
import { fill, messages as m } from '@/lib/i18n'
import { choicePrice, tripStore, type Choice } from '@/lib/storage'
import { SelectField } from './fields'
import { FlightSummary } from './FlightSummary'
import { CheckIcon } from './Icons'
import { SearchForm } from './SearchForm'
import { Steps } from './Steps'

/** Starts empty: a new search or a retry mounts a new list. */
function useFlights(query: string) {
  const [state, setState] = useState<{ offers: Offer[]; missed: string[]; done: boolean; error: string }>({ offers: [], missed: [], done: false, error: '' })

  useEffect(() => {
    const controller = new AbortController()
    searchFlights(query, controller.signal, (event) => setState((s) => ({
      ...s,
      offers: [...s.offers, ...event.offers],
      missed: event.status === 'unavailable' ? [...s.missed, event.source] : s.missed,
    })))
      .then(() => setState((s) => ({ ...s, done: true })))
      .catch((error: unknown) => {
        if (!controller.signal.aborted) setState((s) => ({ ...s, done: true, error: m.errors[errorCode(error)] }))
      })
    return () => controller.abort()
  }, [query])

  return state
}

const lowest = (offer: Offer) => Math.min(...offer.fares.map((f) => f.adultCents))

const SORTS = {
  depart: (a: Offer, b: Offer) => a.departAt.localeCompare(b.departAt),
  price: (a: Offer, b: Offer) => lowest(a) - lowest(b),
  fast: (a: Offer, b: Offer) => a.durationMinutes - b.durationMinutes,
}
type Sort = keyof typeof SORTS

const sortOptions = [
  { value: 'depart', label: m.results.sortDepart },
  { value: 'price', label: m.results.sortPrice },
  { value: 'fast', label: m.results.sortFast },
] as const

function FareButton({ offer, fare, selected, onChoose }: { offer: Offer; fare: Offer['fares'][number]; selected: boolean; onChoose: (choice: Choice) => void }) {
  const rules = FARE_RULES[fare.family]
  const features = [fill(m.fare.bag, { kg: rules.bagKg }), m.fare.seatChoice, rules.refundable ? m.fare.refundable : m.fare.nonRefundable]
  return (
    <button type="button" aria-pressed={selected} onClick={() => onChoose({ offer, family: fare.family })}
      className="flex cursor-pointer flex-col gap-2 rounded-2xl border border-line p-4 text-left transition hover:-translate-y-0.5 hover:border-brand hover:shadow-card aria-pressed:border-brand aria-pressed:bg-soft aria-pressed:ring-1 aria-pressed:ring-brand">
      <span className="flex items-center justify-between gap-2">
        <span className="text-xs font-semibold uppercase tracking-widest">{m.fare[fare.family]}</span>
        {selected && <span className="pill bg-brand text-on-brand"><CheckIcon className="size-3" />{m.results.chosen}</span>}
      </span>
      <span><span className="font-display text-xl font-bold tabular-nums">{formatMoney(fare.adultCents)}</span> <span className="text-xs text-muted">{m.results.perAdult}</span></span>
      <span className="grid gap-1 text-xs text-muted">{features.map((feature) => <span key={feature}>· {feature}</span>)}</span>
      <span className="sr-only">, {offer.flightNumber}</span>
    </button>
  )
}

interface LegProps { title: string; query: string; sort: Sort; onSort: (sort: Sort) => void; after?: string; choice?: Choice; onChoose: (choice: Choice) => void }

function Leg(props: LegProps) {
  const [attempt, setAttempt] = useState(0)
  return <LegFlights key={`${props.query}:${attempt}`} {...props} onRetry={() => setAttempt((a) => a + 1)} />
}

function LegFlights({ title, query, sort, onSort, after, choice, onChoose, onRetry }: LegProps & { onRetry: () => void }) {
  const { offers: found, missed, done, error } = useFlights(query)
  // A return cannot leave before the outbound flight has landed (both are that airport's local time).
  const offers = after ? found.filter((o) => o.departAt > after) : found
  const sorted = [...offers].sort(SORTS[sort])
  const cheapest = [...offers].sort(SORTS.price)[0]?.id
  // Only worth saying when trips actually differ in length.
  const fastest = new Set(offers.map((o) => o.durationMinutes)).size > 1 ? [...offers].sort(SORTS.fast)[0]?.id : undefined
  return (
    <section aria-label={title} aria-busy={!done} className="grid gap-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold">{title}</h2>
          <p role="status" className="text-sm text-muted">{!done ? m.results.searching : offers.length ? fill(m.results.found, { count: offers.length }) : !error && m.results.none}</p>
        </div>
        {offers.length > 1 && <div className="w-48"><SelectField label={m.results.sort} value={sort} options={sortOptions} onChange={onSort} /></div>}
      </div>
      {missed.map((source) => <p key={source} className="text-sm text-muted">{fill(m.results.unavailable, { source })}</p>)}
      {error && <div role="alert" className="card"><p className="text-danger">{error}</p><button type="button" onClick={onRetry} className="btn-quiet mt-3">{m.results.retry}</button></div>}
      {!done && !offers.length && [1, 2].map((key) => <div key={key} aria-hidden="true" className="card skeleton h-56" />)}
      <ul className="grid gap-4">
        {sorted.map((offer) => (
          <li key={offer.id} className="card appear grid gap-4">
            {(offer.id === cheapest || offer.id === fastest) && (
              <p className="flex gap-2">
                {offer.id === cheapest && <span className="pill bg-accent text-on-accent">{m.results.cheapest}</span>}
                {offer.id === fastest && <span className="pill bg-soft text-ink">{m.results.fastest}</span>}
              </p>
            )}
            <FlightSummary flight={offer} />
            <div className="grid gap-3 border-t border-line pt-4 sm:grid-cols-3">
              {offer.fares.map((fare) => (
                <FareButton key={fare.family} offer={offer} fare={fare} onChoose={onChoose} selected={choice?.offer.id === offer.id && choice.family === fare.family} />
              ))}
            </div>
          </li>
        ))}
      </ul>
    </section>
  )
}

const legQuery = ({ from, to, date }: SearchInput) => new URLSearchParams({ from, to, date }).toString()

const isSort = (value: string | null): value is Sort => !!value && Object.hasOwn(SORTS, value)

/** A different search starts over, so a flight picked for one route never carries to another. Sorting is not a new search. */
export function Results() {
  const params = useSearchParams()
  const search = new URLSearchParams(params)
  search.delete('sort')
  return <SearchResults key={search.toString()} params={params} />
}

function SearchResults({ params }: { params: URLSearchParams }) {
  const router = useRouter()
  const [outbound, setOutbound] = useState<Choice>()
  const [inbound, setInbound] = useState<Choice>()
  const [editing, setEditing] = useState(false)
  const chosenSort = params.get('sort')
  const sort: Sort = isSort(chosenSort) ? chosenSort : 'depart'
  const parsed = searchSchema.safeParse(Object.fromEntries(params))
  const back = params.get('back')

  if (!parsed.success) return <p role="alert" className="wrap card mt-8">{m.errors.invalid} <Link href="/" className="underline">{m.results.edit}</Link></p>

  const out = parsed.data
  const reverse = searchSchema.safeParse({ ...out, from: out.to, to: out.from, date: back })
  const returning = back && reverse.success && reverse.data.date >= out.date ? reverse.data : null
  const party: Party = { adults: out.adults, children: out.children, infants: out.infants }
  const fits = !inbound || !outbound || inbound.offer.departAt > outbound.offer.arriveAt
  const choices = [outbound, returning && fits ? inbound : undefined].filter((c): c is Choice => !!c)
  const total = choices.reduce((sum, c) => sum + choicePrice(c, party), 0)
  const complete = choices.length === (returning ? 2 : 1)

  // Kept in the address, so a refresh or a shared link shows the same order.
  function changeSort(next: Sort) {
    const query = new URLSearchParams(params)
    query.set('sort', next)
    window.history.replaceState(null, '', `?${query}`)
  }

  function toggleEdit() {
    // The form opens at the top of the page, under the bar.
    if (!editing) window.scrollTo({ top: 0 })
    setEditing(!editing)
  }

  function proceed() {
    tripStore.save({ choices, party, holdId: crypto.randomUUID() })
    router.push('/book')
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="sky sticky top-0 z-10 py-3 shadow-card">
        <div className="wrap flex items-center justify-between gap-3">
          <div className="min-w-0">
            <h1 className="text-xl font-bold sm:text-2xl">{out.from} → {out.to}</h1>
            <p className="truncate text-xs sm:text-sm">
              {cityName(out.from)} · {cityName(out.to)} · {formatDay(out.date)}{returning && ` – ${formatDay(returning.date)}`} · {fill(m.results.travellers, { count: out.adults + out.children + out.infants })}
            </p>
          </div>
          <button type="button" aria-expanded={editing} onClick={toggleEdit} className="btn shrink-0 border border-on-sky px-4 text-sm">{editing ? m.results.close : m.results.edit}</button>
        </div>
      </div>
      {editing && (
        <div className="wrap appear">
          <SearchForm onSearched={() => setEditing(false)}
            initial={{ trip: returning ? 'return' : 'oneWay', from: out.from, to: out.to, depart: out.date, back: returning?.date ?? '', party }} />
        </div>
      )}
      <div className="wrap grid gap-8">
        <Steps current={0} />
        <Leg title={fill(m.results.outbound, { from: cityName(out.from), to: cityName(out.to) })} query={legQuery(out)} sort={sort} onSort={changeSort} choice={outbound} onChoose={setOutbound} />
        {returning && <Leg title={fill(m.results.inbound, { from: cityName(returning.from), to: cityName(returning.to) })} query={legQuery(returning)} after={outbound?.offer.arriveAt} sort={sort} onSort={changeSort} choice={inbound} onChoose={setInbound} />}
        <div className="card sticky bottom-3 flex flex-wrap items-center justify-between gap-3 p-4">
          <p><span className="eyebrow block">{m.results.total}</span><strong className="font-display text-2xl tabular-nums">{formatMoney(total)}</strong></p>
          <button type="button" className="btn-primary" disabled={!complete} onClick={proceed}>{m.results.continue}</button>
        </div>
      </div>
    </div>
  )
}
