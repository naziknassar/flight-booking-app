'use client'

import { lookupSchema, type BookingAccess } from '@skybook/shared'
import { useCallback, useState, type FormEvent } from 'react'
import { changeBooking, errorCode, findBooking } from '@/lib/api'
import { formatMoney } from '@/lib/format'
import { fill, messages as m } from '@/lib/i18n'
import { bookingStore } from '@/lib/storage'
import { TextField } from './fields'
import { FlightSummary } from './FlightSummary'
import { Logo } from './Icons'
import { Steps } from './Steps'
import { Toast } from './Toast'

export function ManageBooking() {
  const [access, setAccess] = useState(() => bookingStore.load())
  const [reference, setReference] = useState('')
  const [lastName, setLastName] = useState('')
  const [busy, setBusy] = useState(false)
  const [confirming, setConfirming] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const clearNotice = useCallback(() => setNotice(''), [])

  async function run(action: () => Promise<BookingAccess>, done = '') {
    setBusy(true)
    setError('')
    try {
      const next = await action()
      bookingStore.save(next)
      setAccess(next)
      setConfirming(false)
      setNotice(done)
    } catch (e) {
      const code = errorCode(e)
      // "Not found" on a booking already open means its access token has run out.
      if (access && code === 'notFound') {
        bookingStore.clear()
        setAccess(null)
        setError(m.booking.expired)
      } else setError(m.errors[code])
    } finally {
      setBusy(false)
    }
  }

  function find(event: FormEvent) {
    event.preventDefault()
    const parsed = lookupSchema.safeParse({ reference, lastName })
    if (!parsed.success) return setError(m.booking.referenceError)
    void run(() => findBooking(parsed.data))
  }

  if (!access)
    return (
      <form onSubmit={find} noValidate className="card mx-auto mt-10 grid w-[calc(100%-2rem)] max-w-md gap-4 sm:p-8">
        <Logo className="size-12" />
        <h1 className="text-2xl font-bold">{m.booking.manageTitle}</h1>
        <TextField label={m.booking.reference} value={reference} onChange={setReference} autoComplete="off" maxLength={6} />
        <TextField label={m.booking.lastName} value={lastName} onChange={setLastName} autoComplete="off" maxLength={40} />
        {error && <p role="alert" className="text-danger">{error}</p>}
        <button type="submit" className="btn-primary" disabled={busy} aria-busy={busy}>{busy ? m.booking.finding : m.booking.find}</button>
      </form>
    )

  const { booking } = access
  const active = booking.status === 'confirmed'
  return (
    <div className="wrap grid max-w-3xl gap-5 py-6">
      <Steps current={2} />
      <div className="sky flex flex-wrap items-center justify-between gap-3 rounded-3xl p-6">
        <h1 className="text-2xl font-bold sm:text-3xl">{fill(m.booking.heading, { reference: booking.reference })}</h1>
        <div role="status" className="flex flex-wrap gap-2">
          <span className={`pill ${active ? 'bg-accent text-on-accent' : 'border border-on-sky'}`}>{m.booking[booking.status]}</span>
          {booking.checkedIn && <span className="pill border border-on-sky">{m.booking.checkedIn}</span>}
        </div>
      </div>
      {booking.segments.map((segment) => (
        <div key={segment.flightNumber + segment.departAt} className="card grid gap-4">
          <FlightSummary flight={segment} />
          {/* The dashed line is the tear-off edge of a boarding pass. */}
          <p className="flex flex-wrap justify-between gap-2 border-t-2 border-dashed border-line pt-4 text-sm font-semibold">
            <span>{m.fare[segment.family]}</span><span>{fill(m.booking.seats, { seats: segment.seats.join(', ') })}</span><span className="tabular-nums">{formatMoney(segment.priceCents)}</span>
          </p>
        </div>
      ))}
      <div className="card">
        <h2 className="font-bold">{m.booking.passengers}</h2>
        <ul className="mt-2">{booking.passengers.map((p, i) => <li key={i}>{p.firstName} {p.lastName}</li>)}</ul>
        <p className="mt-4 flex items-baseline justify-between border-t border-line pt-4"><span className="eyebrow">{m.booking.total}</span><strong className="font-display text-2xl tabular-nums">{formatMoney(booking.totalCents)}</strong></p>
      </div>
      {error && <p role="alert" className="text-danger">{error}</p>}
      <div className="no-print flex flex-wrap gap-3">
        {active && !booking.checkedIn && <button type="button" className="btn-primary" disabled={busy} aria-busy={busy} onClick={() => run(() => changeBooking(access, 'check-in'), m.booking.checkInDone)}>{m.booking.checkIn}</button>}
        {booking.checkedIn && <button type="button" className="btn-primary" onClick={() => window.print()}>{m.booking.print}</button>}
        {active && !confirming && <button type="button" className="btn-quiet" onClick={() => setConfirming(true)}>{m.booking.cancel}</button>}
        <button type="button" className="btn-quiet" onClick={() => { bookingStore.clear(); setAccess(null); setError('') }}>{m.booking.another}</button>
      </div>
      <Toast message={notice} onDone={clearNotice} />
      {active && confirming && (
        <div role="group" aria-label={m.booking.cancel} className="card appear no-print grid gap-3">
          <p>{fill(m.booking.cancelConfirm, { amount: formatMoney(booking.refundableCents) })}</p>
          <div className="flex gap-3">
            <button type="button" className="btn-primary" disabled={busy} aria-busy={busy} onClick={() => run(() => changeBooking(access, 'cancel'), m.booking.cancelDone)}>{m.booking.confirmCancel}</button>
            <button type="button" className="btn-quiet" autoFocus onClick={() => setConfirming(false)}>{m.booking.keep}</button>
          </div>
        </div>
      )}
    </div>
  )
}
