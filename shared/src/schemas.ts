import { z } from 'zod'
import { AIRPORT_CODES } from './airports'
import { FARE_FAMILIES } from './fares'

export const MAX_SEATED = 6
export const MAX_DAYS_AHEAD = 330

const DAY_MS = 86_400_000
const dayFromNow = (days: number) => new Date(Date.now() + days * DAY_MS).toISOString().slice(0, 10)
// A day of slack at each end, because the visitor's date can differ from the server's.
const date = z.iso.date().refine((d) => d >= dayFromNow(-1) && d <= dayFromNow(MAX_DAYS_AHEAD + 2), 'date')
export const emailSchema = z.email().max(120)
const count = z.coerce.number().int().min(0).max(MAX_SEATED)

export const searchSchema = z
  .object({
    from: z.enum(AIRPORT_CODES),
    to: z.enum(AIRPORT_CODES),
    date,
    adults: count.default(1),
    children: count.default(0),
    infants: count.default(0),
  })
  .refine((s) => s.from !== s.to, { path: ['to'], message: 'sameAirport' })
  .refine((s) => s.adults >= 1, { path: ['adults'], message: 'adultRequired' })
  .refine((s) => s.adults + s.children <= MAX_SEATED, { path: ['children'], message: 'partyTooLarge' })
  .refine((s) => s.infants <= s.adults, { path: ['infants'], message: 'tooManyInfants' })

const name = z.string().trim().min(2).max(40).regex(/^[\p{L}][\p{L} '-]*$/u, 'invalidName')

export const PASSENGER_TYPES = ['adult', 'child', 'infant'] as const

export const passengerSchema = z.strictObject({
  type: z.enum(PASSENGER_TYPES),
  firstName: name,
  lastName: name,
})

const segmentChoice = z.strictObject({
  offerId: z.uuid(),
  family: z.enum(FARE_FAMILIES),
})

const seat = z.string().regex(/^\d{1,2}[A-F]$/)

export const holdSchema = segmentChoice.extend({
  holdId: z.uuid(),
  seats: z.array(seat).max(MAX_SEATED),
})

export const bookingSchema = z.strictObject({
  holdId: z.uuid(),
  segments: z.array(segmentChoice.extend({ seats: z.array(seat).min(1).max(MAX_SEATED) })).min(1).max(2),
  passengers: z.array(passengerSchema).min(1).max(MAX_SEATED * 2),
  email: emailSchema,
  expectedTotalCents: z.number().int().positive(),
  paymentOutcome: z.enum(['approve', 'decline']),
})

/** Card payment through Stripe's own page: the same booking, paid there. */
export const checkoutSchema = bookingSchema.omit({ paymentOutcome: true })
export const confirmSchema = z.strictObject({ sessionId: z.string().regex(/^cs_test_[A-Za-z0-9]{8,200}$/), holdId: z.uuid() })

export const lookupSchema = z.strictObject({
  reference: z.string().trim().toUpperCase().regex(/^[A-Z0-9]{6}$/),
  lastName: name,
})

export type SearchInput = z.infer<typeof searchSchema>
export type Passenger = z.infer<typeof passengerSchema>
export type BookingInput = z.infer<typeof bookingSchema>
export type CheckoutInput = z.infer<typeof checkoutSchema>
