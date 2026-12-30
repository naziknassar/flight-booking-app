'use client'

import { emailSchema, FARE_RULES, PASSENGER_TYPES, passengerSchema, seatedCount, type BookingInput, type Passenger } from '@skybook/shared'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { ApiError, createBooking, errorCode, holdSeats, paymentProvider, startCheckout, takenSeats } from '@/lib/api'
import { formatMoney } from '@/lib/format'
import { fill, LOCALE, messages as m } from '@/lib/i18n'
import { bookingStore, choicePrice, tripStore, type Trip } from '@/lib/storage'
import { TextField } from './fields'
import { FlightSummary } from './FlightSummary'
import { Processing } from './Processing'
import { SeatMap } from './SeatMap'
import { Steps } from './Steps'

const SAMPLE_NAMES = ['Amira', 'Omar', 'Layla', 'Yusuf', 'Noor', 'Adam', 'Sara', 'Zain', 'Maya', 'Ali', 'Hana', 'Sami']

const PARTY_KEY = { adult: 'adults', child: 'children', infant: 'infants' } as const
const blankPassengers = ({ party }: Trip): Passenger[] =>
  PASSENGER_TYPES.flatMap((type) => Array.from({ length: party[PARTY_KEY[type]] }, () => ({ type, firstName: '', lastName: '' })))

export function Checkout() {
  const [trip] = useState(() => tripStore.load())
  if (!trip) return <div className="wrap card mt-8"><p>{m.book.empty}</p><Link href="/" className="btn-primary mt-4">{m.home}</Link></div>
  return <CheckoutForm trip={trip} />
}

function CheckoutForm({ trip }: { trip: Trip }) {
  const router = useRouter()
  const seatsNeeded = seatedCount(trip.party)
  const [passengers, setPassengers] = useState(() => blankPassengers(trip))
  const [email, setEmail] = useState('')
  const [seats, setSeats] = useState<string[][]>(trip.choices.map(() => []))
  const [taken, setTaken] = useState<string[][]>(trip.choices.map(() => []))
  const [heldUntil, setHeldUntil] = useState('')
  const [outcome, setOutcome] = useState<BookingInput['paymentOutcome']>('approve')
  const [submitted, setSubmitted] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [mapVersion, setMapVersion] = useState(0)
  // Unknown until the API says whether card payment is switched on.
  const [provider, setProvider] = useState<'stripe' | 'test'>()
  // Seat holds are sent one at a time, so the server ends up with the latest choice.
  const holds = useRef(Promise.resolve())

  const prices = trip.choices.map((c) => choicePrice(c, trip.party))
  const total = prices.reduce((sum, price) => sum + price, 0)
  const [expectedTotal, setExpectedTotal] = useState(total)

  useEffect(() => {
    const controller = new AbortController()
    Promise.all(trip.choices.map((c) => takenSeats(c.offer.id, c.family, trip.holdId, controller.signal)))
      .then(setTaken)
      .catch((e: unknown) => { if (!controller.signal.aborted) setError(m.errors[errorCode(e)]) })
    return () => controller.abort()
  }, [trip, mapVersion])

  useEffect(() => {
    const controller = new AbortController()
    paymentProvider(controller.signal)
      .then(setProvider)
      .catch((e: unknown) => { if (!controller.signal.aborted) setError(m.errors[errorCode(e)]) })
    return () => controller.abort()
  }, [mapVersion])

  // Coming back from Stripe with the browser's back button restores the page mid-payment.
  useEffect(() => {
    const restore = (event: PageTransitionEvent) => { if (event.persisted) setBusy(false) }
    window.addEventListener('pageshow', restore)
    return () => window.removeEventListener('pageshow', restore)
  }, [])

  const update = (index: number, change: Partial<Passenger>) =>
    setPassengers((list) => list.map((p, i) => (i === index ? { ...p, ...change } : p)))

  function fillSample() {
    setPassengers((list) => list.map((p, i) => ({ ...p, firstName: SAMPLE_NAMES[i % SAMPLE_NAMES.length]!, lastName: 'Haddad' })))
    setEmail('amira@example.com')
  }

  function chooseSeats(leg: number, chosen: string[]) {
    setSeats((all) => all.map((s, i) => (i === leg ? chosen : s)))
    setError('')
    const { offer, family } = trip.choices[leg]!
    holds.current = holds.current.then(async () => {
      try {
        const { expiresAt } = await holdSeats({ holdId: trip.holdId, offerId: offer.id, family, seats: chosen })
        setHeldUntil(new Date(expiresAt).toLocaleTimeString(LOCALE, { hour: '2-digit', minute: '2-digit' }))
      } catch (e) {
        setError(m.errors[errorCode(e)])
        setSeats((all) => all.map((s, i) => (i === leg ? [] : s)))
        setMapVersion((v) => v + 1)
      }
    })
  }

  async function pay(event: FormEvent) {
    event.preventDefault()
    setSubmitted(true)
    setError('')
    if (passengers.some((p) => !passengerSchema.safeParse(p).success) || !emailSchema.safeParse(email).success) return setError(m.errors.invalid)
    if (seats.some((s) => s.length !== seatsNeeded)) return setError(m.errors.seatsMismatch)
    setBusy(true)
    await holds.current
    try {
      const order = {
        holdId: trip.holdId,
        segments: trip.choices.map((c, i) => ({ offerId: c.offer.id, family: c.family, seats: seats[i]! })),
        passengers, email, expectedTotalCents: expectedTotal,
      }
      if (provider === 'stripe') return window.location.assign((await startCheckout(order)).url)
      bookingStore.save(await createBooking({ ...order, paymentOutcome: outcome }))
      tripStore.clear()
      router.push('/manage')
    } catch (e) {
      if (e instanceof ApiError && e.totalCents) setExpectedTotal(e.totalCents)
      setError(m.errors[errorCode(e)])
      setBusy(false)
    }
  }

  return (
    <form onSubmit={pay} noValidate className="wrap grid gap-6 py-6 lg:grid-cols-[1fr_20rem] lg:items-start">
      <div className="grid gap-4 lg:col-span-2">
        <Steps current={1} />
        <h1 className="text-3xl font-bold">{m.book.title}</h1>
      </div>
      <aside aria-label={m.book.summary} className="card grid gap-4 lg:sticky lg:top-4 lg:col-start-2 lg:row-start-2">
        <h2 className="text-lg font-bold">{m.book.summary}</h2>
        {trip.choices.map((c, i) => (
          <div key={c.offer.id} className="grid gap-2 border-b border-line pb-4">
            <FlightSummary flight={c.offer} />
            <p className="flex justify-between text-sm"><span>{m.fare[c.family]}</span><span className="tabular-nums">{formatMoney(prices[i]!)}</span></p>
          </div>
        ))}
        <p className="flex items-baseline justify-between"><span className="eyebrow">{m.results.total}</span><strong className="font-display text-2xl tabular-nums">{formatMoney(expectedTotal)}</strong></p>
        {heldUntil && <p className="pill justify-center bg-soft">{fill(m.book.held, { time: heldUntil })}</p>}
      </aside>

      <div className="grid min-w-0 gap-6 lg:col-start-1 lg:row-start-2">
      <section aria-label={m.book.passengers} className="card grid gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-xl font-bold">{m.book.passengers}</h2>
          <button type="button" className="btn-quiet" onClick={fillSample}>{m.book.sample}</button>
        </div>
        {passengers.map((p, index) => {
          const n = passengers.slice(0, index + 1).filter((q) => q.type === p.type).length
          const invalid = (value: string) => (submitted && !passengerSchema.shape.firstName.safeParse(value).success ? m.book.nameError : undefined)
          return (
            <fieldset key={index} className="grid gap-3 sm:grid-cols-2">
              <legend className="mb-2 font-semibold">{fill(m.book[p.type], { n })}</legend>
              <TextField label={m.book.firstName} value={p.firstName} error={invalid(p.firstName)} onChange={(firstName) => update(index, { firstName })} autoComplete="off" maxLength={40} />
              <TextField label={m.book.lastName} value={p.lastName} error={invalid(p.lastName)} onChange={(lastName) => update(index, { lastName })} autoComplete="off" maxLength={40} />
            </fieldset>
          )
        })}
        <TextField label={m.book.email} type="email" value={email} onChange={setEmail} hint={m.book.emailHint} autoComplete="off"
          error={submitted && !emailSchema.safeParse(email).success ? m.book.emailError : undefined} />
      </section>

      <section aria-label={m.book.seats} className="card grid gap-4">
        <h2 className="text-xl font-bold">{m.book.seats}</h2>
        {trip.choices.map((c, leg) => (
          <div key={c.offer.id} role="group" aria-label={fill(m.book.seatsFor, { flight: c.offer.flightNumber })} className="grid gap-2">
            <h3 className="font-semibold">{fill(m.book.seatsFor, { flight: c.offer.flightNumber })}</h3>
            <p role="status" className="text-sm text-muted">{seats[leg]!.length ? fill(m.book.picked, { seats: seats[leg]!.join(', ') }) : fill(m.book.needed, { count: seatsNeeded })}</p>
            <SeatMap cabin={FARE_RULES[c.family].cabin} taken={taken[leg]!} selected={seats[leg]!} max={seatsNeeded} onChange={(chosen) => chooseSeats(leg, chosen)} />
          </div>
        ))}
      </section>

      <section aria-label={m.book.payment} className="card grid gap-3">
        <h2 className="text-xl font-bold">{m.book.payment}</h2>
        <p className="text-sm text-muted">{provider === 'stripe' ? m.book.stripeHint : m.book.paymentHint}</p>
        {provider === 'test' && (['approve', 'decline'] as const).map((value) => (
          <label key={value} className="flex items-center gap-2">
            <input type="radio" name="outcome" checked={outcome === value} onChange={() => setOutcome(value)} className="size-4 accent-brand" />
            {m.book[value]}
          </label>
        ))}
        {error && <p role="alert" className="text-danger">{error}</p>}
        {error && !provider && <button type="button" className="btn-quiet" onClick={() => { setError(''); setMapVersion((v) => v + 1) }}>{m.results.retry}</button>}
        <button type="submit" className="btn-primary" disabled={busy || !provider} aria-busy={busy}>{busy ? m.book.paying : fill(provider === 'stripe' ? m.book.payStripe : m.book.pay, { price: formatMoney(expectedTotal) })}</button>
      </section>
      </div>
      {busy && <Processing {...(provider === 'stripe'
        ? { title: m.processing.payTitle, text: m.processing.payText }
        : { title: m.processing.confirmTitle, text: m.processing.confirmText })} />}
    </form>
  )
}
