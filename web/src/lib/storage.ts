import { bookingAccessSchema, FARE_FAMILIES, offerSchema, partyPrice, type Party } from '@skybook/shared'
import { z } from 'zod'

const choice = z.object({ offer: offerSchema, family: z.enum(FARE_FAMILIES) })
const trip = z.object({
  choices: z.array(choice).min(1).max(2),
  party: z.object({ adults: z.number(), children: z.number(), infants: z.number() }),
  holdId: z.uuid(),
})

export type Choice = z.infer<typeof choice>
export type Trip = z.infer<typeof trip>

/** What one chosen flight costs the whole party. */
export const choicePrice = ({ offer, family }: Choice, party: Party) => partyPrice(offer.fares.find((f) => f.family === family)!.adultCents, party)

/** Kept for this browser tab only, and checked again when read. */
function store<T>(key: string, schema: z.ZodType<T>) {
  return {
    save: (value: T) => sessionStorage.setItem(key, JSON.stringify(value)),
    clear: () => sessionStorage.removeItem(key),
    load(): T | null {
      try {
        return schema.parse(JSON.parse(sessionStorage.getItem(key) ?? 'null'))
      } catch {
        return null
      }
    },
  }
}

export const tripStore = store('skybook.trip', trip)
export const bookingStore = store('skybook.booking', bookingAccessSchema)
