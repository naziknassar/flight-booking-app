import { z } from 'zod'
import { AIRPORT_CODES } from './airports'
import { FARE_FAMILIES } from './fares'
import { passengerSchema } from './schemas'

export const flightSchema = z.object({
  carrier: z.string(),
  flightNumber: z.string(),
  from: z.enum(AIRPORT_CODES),
  to: z.enum(AIRPORT_CODES),
  /** Local time at each airport, "YYYY-MM-DDTHH:mm". */
  departAt: z.string(),
  arriveAt: z.string(),
  durationMinutes: z.number(),
  stops: z.number(),
  aircraft: z.string(),
})

const fareSchema = z.object({ family: z.enum(FARE_FAMILIES), adultCents: z.number() })
export const offerSchema = flightSchema.extend({ id: z.string(), fares: z.array(fareSchema), expiresAt: z.string() })
export const searchEventSchema = z.object({ source: z.string(), status: z.enum(['ok', 'unavailable']), offers: z.array(offerSchema) })
export const segmentSchema = flightSchema.extend({ family: z.enum(FARE_FAMILIES), seats: z.array(z.string()), priceCents: z.number() })

export const bookingViewSchema = z.object({
  reference: z.string(),
  status: z.enum(['confirmed', 'cancelled']),
  segments: z.array(segmentSchema),
  passengers: z.array(passengerSchema),
  totalCents: z.number(),
  checkedIn: z.boolean(),
  refundableCents: z.number(),
})
export const bookingAccessSchema = z.object({ booking: bookingViewSchema, accessToken: z.string() })

export const ERROR_CODES = [
  'invalid', 'offerExpired', 'priceChanged', 'seatTaken', 'seatsMismatch', 'paymentDeclined', 'paymentPending', 'paymentRefunded',
  'notFound', 'checkInClosed', 'alreadyCancelled', 'departed', 'rateLimited', 'server',
] as const

export type ErrorCode = (typeof ERROR_CODES)[number]
export type Flight = z.infer<typeof flightSchema>
export type Fare = z.infer<typeof fareSchema>
export type Offer = z.infer<typeof offerSchema>
export type SearchEvent = z.infer<typeof searchEventSchema>
export type Segment = z.infer<typeof segmentSchema>
export type Booking = z.infer<typeof bookingViewSchema>
export type BookingAccess = z.infer<typeof bookingAccessSchema>
