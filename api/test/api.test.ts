import 'reflect-metadata'
import assert from 'node:assert/strict'
import { after, before, test } from 'node:test'
import { randomUUID } from 'node:crypto'
import { allSeats, partyPrice, type BookingAccess, type Offer, type SearchEvent } from '@skybook/shared'
import { createApp } from '../src/app'
import { readConfig } from '../src/config'
import { openDatabase, type Database } from '../src/db'
import type { Gateway } from '../src/gateway'
import { createSuppliers } from '../src/suppliers'

let base = ''
let db: Database
let app: Awaited<ReturnType<typeof createApp>>
const DATE = new Date(Date.now() + 60 * 86_400_000).toISOString().slice(0, 10)
const PARTY = { adults: 1, children: 0, infants: 0 }

before(async () => {
  const config = readConfig({ NODE_ENV: 'test', SUPPLIER_TIMEOUT_MS: '2000', CLIENT_IP_HEADER: 'x-test-ip' })
  db = await openDatabase(undefined, 'memory://')
  const broken = { name: 'Broken', search: () => Promise.reject(new Error('down')) }
  app = await createApp({ config, db, suppliers: [...createSuppliers(config), broken], gateway: null })
  await app.listen(0)
  base = `${(await app.getUrl()).replace('[::1]', 'localhost')}/api`
})
after(async () => { await app.close(); await db.close() })

async function call(path: string, body?: unknown, headers: Record<string, string> = {}) {
  const response = await fetch(base + path, {
    method: body === undefined ? 'GET' : 'POST',
    headers: { 'content-type': 'application/json', 'x-test-ip': randomUUID(), ...headers },
    body: body === undefined ? undefined : JSON.stringify(body),
  })
  return { status: response.status, body: await response.text() }
}
const json = <T>(r: { body: string }) => JSON.parse(r.body) as T

async function search() {
  const result = await call(`/search?from=DXB&to=LHR&date=${DATE}`)
  return result.body.trim().split('\n').map((line) => JSON.parse(line) as SearchEvent)
}

async function freeSeat(offer: Offer, holdId: string) {
  const taken = json<{ taken: string[] }>(await call(`/offers/${offer.id}/seats`, undefined, { 'x-hold-id': holdId, 'x-fare-family': 'saver' })).taken
  return allSeats('economy').find((s) => !taken.includes(s))!
}

function bookingBody(offer: Offer, holdId: string, seat: string, extra: object = {}) {
  return {
    holdId,
    segments: [{ offerId: offer.id, family: 'saver', seats: [seat] }],
    passengers: [{ type: 'adult', firstName: 'Amira', lastName: 'Haddad' }],
    email: 'amira@example.com',
    expectedTotalCents: partyPrice(offer.fares[0]!.adultCents, PARTY),
    paymentOutcome: 'approve',
    ...extra,
  }
}

test('a failing source does not stop the others', async () => {
  const events = await search()
  assert.equal(events.find((e) => e.source === 'Broken')!.status, 'unavailable')
  assert.ok(events.find((e) => e.source === 'SkyBook')!.offers.length > 0)
})

test('only one of two visitors can hold a seat', async () => {
  const offer = (await search()).flatMap((e) => e.offers)[0]!
  const seat = await freeSeat(offer, randomUUID())
  const results = await Promise.all([1, 2].map(() => call('/holds', { holdId: randomUUID(), offerId: offer.id, family: 'saver', seats: [seat] })))
  assert.deepEqual(results.map((r) => r.status).sort(), [200, 409])
})

test('booking: price checked, decline keeps the hold, retry never books twice, lookup needs the last name', async () => {
  const offer = (await search()).flatMap((e) => e.offers)[1]!
  const holdId = randomUUID()
  const seat = await freeSeat(offer, holdId)
  assert.equal((await call('/holds', { holdId, offerId: offer.id, family: 'saver', seats: [seat] })).status, 200)

  assert.equal((await call('/bookings', bookingBody(offer, holdId, seat, { expectedTotalCents: 1 }))).status, 409)
  assert.equal((await call('/bookings', bookingBody(offer, holdId, seat, { paymentOutcome: 'decline' }))).status, 402)

  const first = json<BookingAccess>(await call('/bookings', bookingBody(offer, holdId, seat)))
  const again = json<BookingAccess>(await call('/bookings', bookingBody(offer, holdId, seat)))
  assert.equal(again.booking.reference, first.booking.reference)

  const { reference } = first.booking
  assert.equal((await call('/bookings/lookup', { reference, lastName: 'Wrong' })).status, 404)
  assert.equal((await call(`/bookings/${reference}`)).status, 404)
  assert.equal((await call(`/bookings/${reference}/cancel`, {}, { authorization: 'Bearer forged.1.x' })).status, 404)

  const found = json<BookingAccess>(await call('/bookings/lookup', { reference, lastName: 'haddad' }))
  const auth = { authorization: `Bearer ${found.accessToken}` }
  assert.equal((await call(`/bookings/${reference}/check-in`, {}, auth)).status, 409)
  assert.equal((await call(`/bookings/${reference}/cancel`, {}, auth)).status, 200)
  assert.equal((await call(`/bookings/${reference}/cancel`, {}, auth)).status, 409)
})

test('bad input is refused and lookups are rate limited', async () => {
  assert.equal((await call('/search?from=DXB&to=DXB&date=2027-01-01')).status, 422)
  const ip = { 'x-test-ip': 'guesser' }
  let status = 0
  for (let i = 0; i < 10; i++) status = (await call('/bookings/lookup', { reference: 'ABCDEF', lastName: 'Guess' }, ip)).status
  assert.equal(status, 429)
})

test('a seat from a cheaper cabin cannot be booked at another fare, and two copies of a request book once', async () => {
  const offer = (await search()).flatMap((e) => e.offers)[2]!
  const holdId = randomUUID()
  const seat = await freeSeat(offer, holdId)
  await call('/holds', { holdId, offerId: offer.id, family: 'saver', seats: [seat] })
  const business = bookingBody(offer, holdId, seat, {
    segments: [{ offerId: offer.id, family: 'business', seats: [seat] }],
    expectedTotalCents: partyPrice(offer.fares[2]!.adultCents, PARTY),
  })
  assert.equal((await call('/bookings', business)).status, 422)

  const [a, b] = await Promise.all([1, 2].map(() => call('/bookings', bookingBody(offer, holdId, seat))))
  assert.equal(json<BookingAccess>(a!).booking.reference, json<BookingAccess>(b!).booking.reference)
})

test('past dates and broken JSON are refused with a client error', async () => {
  assert.equal((await call('/search?from=DXB&to=LHR&date=2020-01-01')).status, 422)
  const broken = await fetch(`${base}/holds`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{' })
  assert.equal(broken.status, 400)
})

test('card payment: nothing is booked until paid, the unpaid route closes, cancelling refunds once', async () => {
  const paid = new Set<string>()
  const refunds: number[] = []
  const gateway: Gateway = {
    create: async () => ({ id: 'cs_test_abcdefgh1234', url: 'https://checkout.stripe.test/pay' }),
    retrieve: async (id) => ({ id, paid: paid.has(id), paymentIntent: 'pi_1' }),
    expire: async () => {},
    refund: async (_intent, cents) => { refunds.push(cents) },
    fromWebhook: (_body, signature) => {
      if (signature !== 'signed') throw new Error('bad signature')
      // A second, different payment for seats that are already booked.
      return { id: 'cs_test_abcdefgh1234', paid: true, paymentIntent: 'pi_2' }
    },
  }
  const config = readConfig({ NODE_ENV: 'test' })
  const card = await createApp({ config, db, gateway })
  await card.listen(0)
  const free = base
  base = `${(await card.getUrl()).replace('[::1]', 'localhost')}/api`
  try {
    const offer = (await search()).flatMap((e) => e.offers)[3]!
    const holdId = randomUUID()
    const seat = await freeSeat(offer, holdId)
    await call('/holds', { holdId, offerId: offer.id, family: 'saver', seats: [seat] })
    const { paymentOutcome: _outcome, ...order } = bookingBody(offer, holdId, seat, {
      segments: [{ offerId: offer.id, family: 'flex', seats: [seat] }],
      expectedTotalCents: partyPrice(offer.fares[1]!.adultCents, PARTY),
    }) as ReturnType<typeof bookingBody> & { paymentOutcome: string }

    assert.equal((await call('/bookings', { ...order, paymentOutcome: 'approve' })).status, 404)
    assert.equal((await call('/payments/checkout', { ...order, expectedTotalCents: 1 })).status, 409)
    assert.equal((await call('/payments/checkout', order)).status, 200)
    const confirm = { sessionId: 'cs_test_abcdefgh1234', holdId }
    assert.equal((await call('/payments/confirm', confirm)).status, 409)
    assert.equal((await call('/payments/webhook', {})).status, 400)
    assert.equal((await call('/payments/confirm', { ...confirm, holdId: randomUUID() })).status, 404)

    paid.add(confirm.sessionId)
    const booked = json<BookingAccess>(await call('/payments/confirm', confirm))
    assert.equal(json<BookingAccess>(await call('/payments/confirm', confirm)).booking.reference, booked.booking.reference)

    assert.equal((await call('/payments/webhook', {}, { 'stripe-signature': 'signed' })).status, 200)
    assert.deepEqual(refunds.splice(0), [booked.booking.totalCents], 'the second payment is returned')

    const auth = { authorization: `Bearer ${booked.accessToken}` }
    assert.equal((await call(`/bookings/${booked.booking.reference}/cancel`, {}, auth)).status, 200)
    assert.deepEqual(refunds, [booked.booking.totalCents])
  } finally {
    base = free
    await card.close()
  }
})

test('a live Stripe key is refused', () => {
  assert.throws(() => readConfig({ STRIPE_SECRET_KEY: 'sk_live_not_a_real_key' }))
})
