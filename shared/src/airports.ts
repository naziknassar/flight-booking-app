/** Fictional SkyBook network. Offsets are standard time; daylight saving is ignored in this demo. */
export const AIRPORTS = [
  { code: 'DXB', city: 'Dubai', country: 'United Arab Emirates', utcOffset: 4, km: 0 },
  { code: 'LHR', city: 'London', country: 'United Kingdom', utcOffset: 0, km: 5500 },
  { code: 'CDG', city: 'Paris', country: 'France', utcOffset: 1, km: 5240 },
  { code: 'IST', city: 'Istanbul', country: 'Turkey', utcOffset: 3, km: 3000 },
  { code: 'CAI', city: 'Cairo', country: 'Egypt', utcOffset: 2, km: 2420 },
  { code: 'BOM', city: 'Mumbai', country: 'India', utcOffset: 5.5, km: 1930 },
  { code: 'CMB', city: 'Colombo', country: 'Sri Lanka', utcOffset: 5.5, km: 3300 },
  { code: 'BKK', city: 'Bangkok', country: 'Thailand', utcOffset: 7, km: 4900 },
  { code: 'SIN', city: 'Singapore', country: 'Singapore', utcOffset: 8, km: 5840 },
  { code: 'JFK', city: 'New York', country: 'United States', utcOffset: -5, km: 11000 },
] as const

export type AirportCode = (typeof AIRPORTS)[number]['code']
export const HUB: AirportCode = 'DXB'
export const AIRPORT_CODES = AIRPORTS.map((a) => a.code) as [AirportCode, ...AirportCode[]]
export const airport = (code: AirportCode) => AIRPORTS.find((a) => a.code === code)!

/** The moment a local airport time happens, in milliseconds. */
export const departureTime = (local: string, code: AirportCode) => Date.parse(`${local}Z`) - airport(code).utcOffset * 3_600_000
