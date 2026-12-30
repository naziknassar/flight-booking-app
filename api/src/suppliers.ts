import { airport, FARE_FAMILIES, FARE_RULES, HUB, type AirportCode, type Flight, type SearchInput } from '@skybook/shared'
import { z } from 'zod'
import type { Config } from './config'

export interface Quote extends Flight { adultCents: Record<(typeof FARE_FAMILIES)[number], number> }

export interface Supplier {
  name: string
  search(input: SearchInput, signal: AbortSignal): Promise<Quote[]>
}

/** Small stable number from text, so the same flight always looks the same. */
export function hash(text: string): number {
  let value = 2166136261
  for (const char of text) value = Math.imul(value ^ char.charCodeAt(0), 16777619)
  return value >>> 0
}

const MINUTE = 60_000
const local = (ms: number) => new Date(ms).toISOString().slice(0, 16)

function fares(baseCents: number) {
  return Object.fromEntries(
    FARE_FAMILIES.map((family) => [family, Math.round(baseCents * FARE_RULES[family].multiplier)]),
  ) as Quote['adultCents']
}

function schedule(carrier: string, prefix: string, input: SearchInput, departures: number[], priceFactor: number): Quote[] {
  const from = airport(input.from)
  const to = airport(input.to)
  const viaHub = input.from !== HUB && input.to !== HUB
  // Distances are from the hub, so a connecting trip is the two legs added together.
  const km = from.km + to.km
  const minutes = Math.round(40 + (km / 800) * 60) + (viaHub ? 120 : 0)
  return departures.map((hour, index) => {
    const flightNumber = `${prefix}${100 + (hash(`${input.from}${input.to}${carrier}`) % 800) + index}`
    const departs = Date.parse(`${input.date}T00:00:00Z`) + hour * 60 * MINUTE + (hash(flightNumber) % 12) * 5 * MINUTE
    const demand = 0.85 + (hash(`${flightNumber}${input.date}`) % 40) / 100
    return {
      carrier,
      flightNumber,
      from: input.from as AirportCode,
      to: input.to as AirportCode,
      departAt: local(departs),
      arriveAt: local(departs + (minutes + (to.utcOffset - from.utcOffset) * 60) * MINUTE),
      durationMinutes: minutes,
      stops: viaHub ? 1 : 0,
      aircraft: km > 4000 ? 'Airbus A350' : 'Airbus A321neo',
      adultCents: fares(Math.round((6000 + km * 7) * demand * priceFactor)),
    }
  })
}

const network: Supplier = {
  name: 'SkyBook',
  search: async (input) => schedule('SkyBook', 'SB', input, [2, 8, 14, 21], 1),
}

// A simulated partner airline that answers late, to show results arriving as each source replies.
const partner: Supplier = {
  name: 'Dune Air',
  async search(input, signal) {
    await new Promise<void>((resolve, reject) => {
      const timer = setTimeout(resolve, 900)
      signal.addEventListener('abort', () => { clearTimeout(timer); reject(new Error('aborted')) }, { once: true })
    })
    return schedule('Dune Air', 'DN', input, [6, 17], 0.92)
  },
}

const duffelOffer = z.object({
  total_amount: z.string(),
  total_currency: z.string(),
  slices: z.array(z.object({
    duration: z.string().nullable(),
    segments: z.array(z.object({
      departing_at: z.string(),
      arriving_at: z.string(),
      operating_carrier: z.object({ name: z.string() }),
      operating_carrier_flight_number: z.string().nullable(),
      marketing_carrier: z.object({ iata_code: z.string().nullable() }),
      aircraft: z.object({ name: z.string() }).nullable(),
    })).min(1),
  })).min(1),
})

/** Duffel sandbox: test airlines and test prices, never a real ticket. */
function duffel(token: string): Supplier {
  return {
    name: 'Duffel sandbox',
    async search(input, signal) {
      const response = await fetch('https://api.duffel.com/air/offer_requests?return_offers=true', {
        method: 'POST',
        signal,
        headers: { Authorization: `Bearer ${token}`, 'Duffel-Version': 'v2', 'Content-Type': 'application/json' },
        body: JSON.stringify({ data: { slices: [{ origin: input.from, destination: input.to, departure_date: input.date }], passengers: [{ type: 'adult' }], cabin_class: 'economy' } }),
      })
      if (!response.ok) throw new Error(`Duffel ${response.status}`)
      const body = z.object({ data: z.object({ offers: z.array(z.unknown()) }) }).parse(await response.json())
      return body.data.offers.slice(0, 5).flatMap((raw) => {
        const parsed = duffelOffer.safeParse(raw)
        if (!parsed.success || parsed.data.total_currency !== 'USD') return []
        const [slice] = parsed.data.slices
        const first = slice!.segments[0]!
        const last = slice!.segments.at(-1)!
        const duration = slice!.duration?.match(/(?:(\d+)D)?T?(?:(\d+)H)?(?:(\d+)M)?/)
        return [{
          carrier: first.operating_carrier.name,
          flightNumber: `${first.marketing_carrier.iata_code ?? 'ZZ'}${first.operating_carrier_flight_number ?? ''}`,
          from: input.from,
          to: input.to,
          departAt: first.departing_at.slice(0, 16),
          arriveAt: last.arriving_at.slice(0, 16),
          durationMinutes: Number(duration?.[1] ?? 0) * 1440 + Number(duration?.[2] ?? 0) * 60 + Number(duration?.[3] ?? 0),
          stops: slice!.segments.length - 1,
          aircraft: first.aircraft?.name ?? '',
          adultCents: fares(Math.round(Number(parsed.data.total_amount) * 100)),
        }]
      })
    },
  }
}

export const SUPPLIERS = Symbol('suppliers')

export const createSuppliers = (config: Config): Supplier[] => [
  network,
  partner,
  ...(config.DUFFEL_ACCESS_TOKEN ? [duffel(config.DUFFEL_ACCESS_TOKEN)] : []),
]
