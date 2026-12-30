export const CURRENCY = 'USD'
/** Online check-in window, in hours before departure. */
export const CHECK_IN = { opens: 48, closes: 1 } as const
/** How long chosen seats are kept while the visitor finishes. */
export const SEAT_HOLD_MINUTES = 10
export const FARE_FAMILIES = ['saver', 'flex', 'business'] as const
export type FareFamily = (typeof FARE_FAMILIES)[number]

export const FARE_RULES = {
  saver: { cabin: 'economy', multiplier: 1, bagKg: 20, refundable: false },
  flex: { cabin: 'economy', multiplier: 1.35, bagKg: 30, refundable: true },
  business: { cabin: 'business', multiplier: 3.2, bagKg: 40, refundable: true },
} as const

export type Cabin = (typeof FARE_RULES)[FareFamily]['cabin']

const CHILD_SHARE = 0.75
const INFANT_SHARE = 0.1

export interface Party { adults: number; children: number; infants: number }

/** Total for one flight, in whole cents. Infants travel on an adult's lap. */
export function partyPrice(adultCents: number, party: Party): number {
  return (
    adultCents * party.adults +
    Math.round(adultCents * CHILD_SHARE) * party.children +
    Math.round(adultCents * INFANT_SHARE) * party.infants
  )
}

export const seatedCount = (party: Party) => party.adults + party.children
