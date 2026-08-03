import type { Flight, SearchParams } from '../types/index'
import flightsData from '../data/flights.json'
import { searchWithDuffel, getCachedOffer } from './duffelService'

const mockFlights = flightsData as Flight[]

function searchMock(params: SearchParams): Flight[] {
  const { from, to, cabinClass } = params
  return mockFlights.filter((f) => {
    const matchesRoute =
      f.from.code.toUpperCase() === from.toUpperCase() &&
      f.to.code.toUpperCase() === to.toUpperCase()
    return matchesRoute && (cabinClass ? f.cabinClass === cabinClass : true)
  })
}

export async function searchFlights(params: SearchParams): Promise<Flight[]> {
  try {
    const results = await searchWithDuffel(params)
    if (results.length > 0) {
      console.log(`Duffel: ${results.length} offers for ${params.from}→${params.to}`)
      return results
    }
    // Duffel returned 0 results — fall through to mock
    console.log('Duffel returned 0 results, using mock data')
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Unknown error'
    console.warn(`Duffel unavailable (${msg}), using mock data`)
  }
  return searchMock(params)
}

export function getFlightById(id: string): Flight | undefined {
  return mockFlights.find((f) => f.id === id) ?? getCachedOffer(id)
}
