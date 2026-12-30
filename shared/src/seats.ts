import type { Cabin } from './fares'

const LAYOUT = {
  business: { firstRow: 1, rows: 4, letters: ['A', 'C', 'D', 'F'] },
  economy: { firstRow: 10, rows: 16, letters: ['A', 'B', 'C', 'D', 'E', 'F'] },
} as const

export function seatRows(cabin: Cabin) {
  const { firstRow, rows, letters } = LAYOUT[cabin]
  return Array.from({ length: rows }, (_, i) => ({
    row: firstRow + i,
    seats: letters.map((letter) => `${firstRow + i}${letter}`),
  }))
}

export const allSeats = (cabin: Cabin) => seatRows(cabin).flatMap((r) => r.seats)
