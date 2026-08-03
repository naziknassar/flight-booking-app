import { Duffel } from '@duffel/api'
import type { Flight, SearchParams } from '../types/index'

// In-memory cache so getFlightById can find Duffel offers after search
const offerCache = new Map<string, Flight>()

export function getCachedOffer(id: string): Flight | undefined {
  return offerCache.get(id)
}

// Lazy-initialize so missing token just triggers fallback
function getDuffelClient(): Duffel | null {
  const token = process.env['DUFFEL_ACCESS_TOKEN']
  if (!token) return null
  return new Duffel({ token })
}

function parseDuration(iso: string): string {
  const h = iso.match(/(\d+)H/)?.[1] ?? '0'
  const m = iso.match(/(\d+)M/)?.[1] ?? '0'
  return `${h}h ${m}m`
}

function durationToMinutes(iso: string): number {
  const h = parseInt(iso.match(/(\d+)H/)?.[1] ?? '0')
  const m = parseInt(iso.match(/(\d+)M/)?.[1] ?? '0')
  return h * 60 + m
}

function extractTime(iso: string): string {
  // "2025-12-01T08:00:00" → "08:00"
  return iso.substring(11, 16)
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function mapOfferToFlight(offer: any, params: SearchParams): Flight {
  const slice = offer.slices[0]
  const firstSeg = slice.segments[0]
  const lastSeg = slice.segments[slice.segments.length - 1]
  const carrier = firstSeg.operating_carrier

  return {
    id: offer.id,
    airline: carrier.name ?? 'Unknown Airline',
    airlineCode: carrier.iata_code ?? '??',
    flightNumber: `${carrier.iata_code} ${firstSeg.operating_carrier_flight_number}`,
    from: {
      code: firstSeg.origin.iata_code,
      name: firstSeg.origin.name ?? firstSeg.origin.iata_code,
      city: firstSeg.origin.city_name ?? firstSeg.origin.iata_code,
      country: firstSeg.origin.iata_country_code ?? '',
    },
    to: {
      code: lastSeg.destination.iata_code,
      name: lastSeg.destination.name ?? lastSeg.destination.iata_code,
      city: lastSeg.destination.city_name ?? lastSeg.destination.iata_code,
      country: lastSeg.destination.iata_country_code ?? '',
    },
    departureTime: extractTime(firstSeg.departing_at),
    arrivalTime: extractTime(lastSeg.arriving_at),
    duration: parseDuration(slice.duration ?? 'PT0H0M'),
    durationMinutes: durationToMinutes(slice.duration ?? 'PT0H0M'),
    stops: slice.segments.length - 1,
    price: Math.round(parseFloat(offer.total_amount)),
    currency: offer.total_currency,
    seatsAvailable: offer.available_services?.length ?? 9,
    cabinClass: params.cabinClass ?? 'ECONOMY',
    aircraft: firstSeg.aircraft?.name ?? firstSeg.aircraft?.iata_code ?? 'Unknown',
  }
}

export async function searchWithDuffel(params: SearchParams): Promise<Flight[]> {
  const duffel = getDuffelClient()
  if (!duffel) throw new Error('Duffel token not configured')

  const passengers = Array.from({ length: params.adults }, () => ({ type: 'adult' as const }))

  const cabinMap: Record<string, string> = {
    ECONOMY: 'economy',
    PREMIUM_ECONOMY: 'premium_economy',
    BUSINESS: 'business',
    FIRST: 'first',
  }

  const response = await duffel.offerRequests.create({
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    slices: [{ origin: params.from, destination: params.to, departure_date: params.date }] as any,
    passengers,
    cabin_class: (cabinMap[params.cabinClass ?? 'ECONOMY'] ?? 'economy') as 'economy' | 'premium_economy' | 'business' | 'first',
    return_offers: true,
  })

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const offers = (response.data as any).offers ?? []
  const flights = (offers as unknown[]).slice(0, 15).map((o) => mapOfferToFlight(o, params))
  // Cache so bookings endpoint can look them up by ID
  flights.forEach((f) => offerCache.set(f.id, f))
  return flights
}
