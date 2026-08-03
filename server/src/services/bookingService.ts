import type { Booking } from '../types/index'

// In-memory store — swap for a DB in production
const bookings: Booking[] = []

export function saveBooking(booking: Booking): void {
  bookings.push(booking)
}

export function getBooking(id: string): Booking | undefined {
  return bookings.find((b) => b.id === id)
}
