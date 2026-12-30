import { Body, Controller, Get, Headers, HttpCode, Inject, Injectable, Param, Post } from '@nestjs/common'
import { Throttle } from '@nestjs/throttler'
import {
  allSeats, bookingSchema, CHECK_IN, departureTime, FARE_FAMILIES, FARE_RULES, holdSchema, lookupSchema, partyPrice, SEAT_HOLD_MINUTES, seatedCount,
  type Booking, type BookingAccess, type BookingInput, type FareFamily, type Flight, type Offer, type Party, type Segment,
} from '@skybook/shared'
import { createHmac, randomInt, timingSafeEqual } from 'node:crypto'
import { z } from 'zod'
import { CONFIG, type Config } from './config'
import { DATABASE, type Database, type Queryable } from './db'
import { AppError, Validate } from './errors'
import { GATEWAY, type Gateway } from './gateway'
import { hash } from './suppliers'

const TOKEN_MS = 60 * 60_000
// No 0/O or 1/I, so a reference can be read over the phone.
const REFERENCE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'

const flightKey = (flight: Flight) => `${flight.flightNumber}:${flight.departAt.slice(0, 10)}`
const inCabin = (family: FareFamily, seats: string[]) => {
  const cabin = new Set(allSeats(FARE_RULES[family].cabin))
  return seats.every((seat) => cabin.has(seat))
}
/** A few seats are always taken, so the seat map looks like a real flight. */
const soldElsewhere = (key: string, seat: string) => hash(`${key}:${seat}`) % 5 === 0

@Injectable()
export class BookingService {
  constructor(
    @Inject(DATABASE) private readonly db: Database,
    @Inject(CONFIG) private readonly config: Config,
    @Inject(GATEWAY) private readonly gateway: Gateway | null,
  ) {}

  /** Keeps a visitor's fares and seats alive while they are away paying. */
  async keep(holdId: string, offerIds: string[], minutes: number) {
    const until = new Date(Date.now() + minutes * 60_000).toISOString()
    await this.db.query('UPDATE offers SET expires_at = $2 WHERE id = ANY($1::uuid[])', [offerIds, until])
    await this.db.query('UPDATE seats SET expires_at = $2 WHERE hold_id = $1 AND booking_reference IS NULL', [holdId, until])
  }

  /** Runs every booking rule without booking anything. */
  async check(input: BookingInput): Promise<Segment[]> {
    let segments: Segment[] = []
    const undo = new Error('check only')
    await this.create(input, undefined, (booking) => { segments = booking.segments; throw undo }).catch((error: unknown) => {
      if (error !== undo) throw error
    })
    return segments
  }

  private async offer(id: string, db: Queryable = this.db): Promise<Offer> {
    const [row] = await db.query<{ data: Offer }>('SELECT data FROM offers WHERE id = $1 AND expires_at > now()', [id])
    if (!row) throw new AppError('offerExpired', 410)
    return row.data
  }

  async takenSeats(offerId: string, family: FareFamily, holdId: string): Promise<string[]> {
    const key = flightKey(await this.offer(offerId))
    const rows = await this.db.query<{ seat: string }>(
      'SELECT seat FROM seats WHERE flight_key = $1 AND hold_id <> $2 AND (expires_at IS NULL OR expires_at > now())',
      [key, holdId],
    )
    const others = new Set(rows.map((r) => r.seat))
    return allSeats(FARE_RULES[family].cabin).filter((seat) => others.has(seat) || soldElsewhere(key, seat))
  }

  /** Replaces this visitor's seats on one flight. The table's primary key decides who got a seat first. */
  async hold({ holdId, offerId, family, seats }: z.infer<typeof holdSchema>) {
    const expiresAt = new Date(Date.now() + SEAT_HOLD_MINUTES * 60_000).toISOString()
    await this.db.transaction(async (tx) => {
      const key = flightKey(await this.offer(offerId, tx))
      if (!inCabin(family, seats) || new Set(seats).size !== seats.length) throw new AppError('seatsMismatch', 422)
      await tx.query('DELETE FROM seats WHERE flight_key = $1 AND booking_reference IS NULL AND (hold_id = $2 OR expires_at <= now())', [key, holdId])
      for (const seat of seats) {
        if (soldElsewhere(key, seat)) throw new AppError('seatTaken', 409, { seat })
        const inserted = await tx.query(
          'INSERT INTO seats (flight_key, seat, hold_id, expires_at) VALUES ($1, $2, $3, $4) ON CONFLICT DO NOTHING RETURNING seat',
          [key, seat, holdId, expiresAt],
        )
        if (!inserted.length) throw new AppError('seatTaken', 409, { seat })
      }
    })
    return { expiresAt }
  }

  /** Sending the same request again (double click, lost connection) returns the first booking. */
  async book(input: BookingInput, paymentIntent?: string): Promise<BookingAccess> {
    const existing = await this.booked(input, paymentIntent)
    if (existing) return existing
    try {
      return await this.create(input, paymentIntent)
    } catch (error) {
      // Two copies sent at once: the loser finds the winner's booking.
      const winner = await this.booked(input, paymentIntent)
      if (winner) return winner
      throw error
    }
  }

  private async booked({ holdId, email }: BookingInput, paymentIntent?: string): Promise<BookingAccess | undefined> {
    const [row] = await this.db.query<{ data: Booking; email: string; payment_intent: string | null }>(
      'SELECT data, email, payment_intent FROM bookings WHERE hold_id = $1', [holdId],
    )
    if (!row) return
    // A second payment for the same seats is not the same request: refusing it gets it refunded.
    if (row.email !== email || (paymentIntent && row.payment_intent !== paymentIntent)) throw new AppError('invalid', 422)
    return this.access(row.data)
  }

  private async create(input: BookingInput, paymentIntent?: string, beforeSave?: (booking: Booking) => void): Promise<BookingAccess> {
    const count = (type: string) => input.passengers.filter((p) => p.type === type).length
    const party: Party = { adults: count('adult'), children: count('child'), infants: count('infant') }
    if (party.adults < 1 || party.infants > party.adults) throw new AppError('invalid', 422)

    const booking = await this.db.transaction(async (tx) => {
      const reference = Array.from({ length: 6 }, () => REFERENCE_CHARS[randomInt(REFERENCE_CHARS.length)]).join('')
      const segments: Segment[] = []
      for (const choice of input.segments) {
        const { id: _id, fares, expiresAt: _expiresAt, ...flight } = await this.offer(choice.offerId, tx)
        const fare = fares.find((f) => f.family === choice.family)!
        // The seats must be in the cabin being paid for.
        if (choice.seats.length !== seatedCount(party) || !inCabin(choice.family, choice.seats)) throw new AppError('seatsMismatch', 422)
        const sold = await tx.query(
          `UPDATE seats SET booking_reference = $1, expires_at = NULL
           WHERE flight_key = $2 AND hold_id = $3 AND booking_reference IS NULL AND expires_at > now() AND seat = ANY($4) RETURNING seat`,
          [reference, flightKey(flight), input.holdId, choice.seats],
        )
        if (sold.length !== choice.seats.length) throw new AppError('seatTaken', 409)
        segments.push({ ...flight, family: choice.family, seats: choice.seats, priceCents: partyPrice(fare.adultCents, party) })
      }
      const [outbound, back] = segments
      if (back && (back.from !== outbound!.to || back.to !== outbound!.from || back.departAt <= outbound!.arriveAt))
        throw new AppError('invalid', 422)

      const totalCents = segments.reduce((sum, s) => sum + s.priceCents, 0)
      if (totalCents !== input.expectedTotalCents) throw new AppError('priceChanged', 409, { totalCents })
      // Stands in for a payment provider. Declining rolls back, so the seats stay held, not sold.
      if (input.paymentOutcome === 'decline') throw new AppError('paymentDeclined', 402)

      const booking: Booking = { reference, status: 'confirmed', segments, passengers: input.passengers, totalCents, checkedIn: false, refundableCents: refundable(segments) }
      beforeSave?.(booking)
      await tx.query('INSERT INTO bookings (reference, hold_id, last_name, email, data, payment_intent) VALUES ($1, $2, $3, $4, $5, $6)', [
        reference, input.holdId, input.passengers[0]!.lastName.toLowerCase(), input.email, JSON.stringify(booking), paymentIntent ?? null,
      ])
      return booking
    })
    return this.access(booking)
  }

  async lookup({ reference, lastName }: z.infer<typeof lookupSchema>): Promise<BookingAccess> {
    const [row] = await this.db.query<{ data: Booking }>('SELECT data FROM bookings WHERE reference = $1 AND last_name = $2', [reference, lastName.toLowerCase()])
    // The same answer for a wrong reference and a wrong name, so neither can be guessed.
    if (!row) throw new AppError('notFound', 404)
    return this.access(row.data)
  }

  private sign(value: string) {
    return createHmac('sha256', this.config.APP_SECRET).update(value).digest('base64url')
  }

  private access(booking: Booking): BookingAccess {
    const payload = `${booking.reference}.${Date.now() + TOKEN_MS}`
    return { booking, accessToken: `${payload}.${this.sign(payload)}` }
  }

  private async change(reference: string, header: string | undefined, edit: (booking: Booking, tx: Queryable, paymentIntent: string | null) => Promise<Booking>) {
    const [ref, until, signature = ''] = header?.replace(/^Bearer /, '').split('.') ?? []
    const expected = Buffer.from(this.sign(`${ref}.${until}`))
    const given = Buffer.from(signature)
    const valid = ref === reference && Number(until) > Date.now() && given.length === expected.length && timingSafeEqual(given, expected)
    if (!valid) throw new AppError('notFound', 404)
    return this.db.transaction(async (tx) => {
      const [row] = await tx.query<{ data: Booking; payment_intent: string | null }>('SELECT data, payment_intent FROM bookings WHERE reference = $1 FOR UPDATE', [reference])
      if (!row) throw new AppError('notFound', 404)
      if (row.data.status === 'cancelled') throw new AppError('alreadyCancelled', 409)
      const booking = await edit(row.data, tx, row.payment_intent)
      await tx.query('UPDATE bookings SET data = $2 WHERE reference = $1', [reference, JSON.stringify(booking)])
      return booking
    })
  }

  cancel(reference: string, header?: string) {
    return this.change(reference, header, async (booking, tx, paymentIntent) => {
      const first = booking.segments[0]!
      if (departureTime(first.departAt, first.from) <= Date.now()) throw new AppError('departed', 409)
      await tx.query('DELETE FROM seats WHERE booking_reference = $1', [reference])
      if (paymentIntent && booking.refundableCents > 0) await this.gateway?.refund(paymentIntent, booking.refundableCents, `cancel-${reference}`)
      return { ...booking, status: 'cancelled', checkedIn: false }
    })
  }

  checkIn(reference: string, header?: string) {
    return this.change(reference, header, async (booking) => {
      const first = booking.segments[0]!
      const hours = (departureTime(first.departAt, first.from) - Date.now()) / 3_600_000
      if (hours > CHECK_IN.opens || hours < CHECK_IN.closes) throw new AppError('checkInClosed', 409)
      return { ...booking, checkedIn: true }
    })
  }
}

const refundable = (segments: Segment[]) =>
  segments.reduce((sum, s) => sum + (FARE_RULES[s.family].refundable ? s.priceCents : 0), 0)

const seatQuery = z.object({ family: z.enum(FARE_FAMILIES), holdId: z.uuid() })

@Controller()
export class BookingController {
  constructor(
    @Inject(BookingService) private readonly service: BookingService,
    @Inject(GATEWAY) private readonly gateway: Gateway | null,
  ) {}

  @Get('offers/:offerId/seats')
  async seats(@Param('offerId', new Validate(z.uuid())) offerId: string, @Headers('x-hold-id') holdId: string, @Headers('x-fare-family') family: string) {
    const query = new Validate(seatQuery).transform({ family, holdId })
    return { taken: await this.service.takenSeats(offerId, query.family, query.holdId) }
  }

  @Post('holds')
  @HttpCode(200)
  @Throttle({ default: { limit: 40, ttl: 60_000 } })
  hold(@Body(new Validate(holdSchema)) body: z.infer<typeof holdSchema>) {
    return this.service.hold(body)
  }

  @Post('bookings')
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  book(@Body(new Validate(bookingSchema)) body: BookingInput) {
    // With Stripe set up, this unpaid route is closed.
    if (this.gateway) throw new AppError('notFound', 404)
    return this.service.book(body)
  }

  @Post('bookings/lookup')
  @HttpCode(200)
  @Throttle({ default: { limit: 8, ttl: 60_000 } })
  lookup(@Body(new Validate(lookupSchema)) body: z.infer<typeof lookupSchema>) {
    return this.service.lookup(body)
  }

  @Post('bookings/:reference/cancel')
  @HttpCode(200)
  cancel(@Param('reference') reference: string, @Headers('authorization') auth?: string) {
    return this.service.cancel(reference, auth)
  }

  @Post('bookings/:reference/check-in')
  @HttpCode(200)
  checkIn(@Param('reference') reference: string, @Headers('authorization') auth?: string) {
    return this.service.checkIn(reference, auth)
  }
}
