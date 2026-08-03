import { useState } from 'react'
import { createBooking } from '@/services/api'
import type { Booking, Passenger } from '@/types'

export function useBooking() {
  const [booking, setBooking] = useState<Booking | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const book = async (flightId: string, passengers: Passenger[], seats: string[]) => {
    setLoading(true)
    setError(null)
    try {
      const result = await createBooking({ flightId, passengers, seats })
      setBooking(result)
      return result
    } catch {
      setError('Booking failed. Please try again.')
      return null
    } finally {
      setLoading(false)
    }
  }

  return { booking, loading, error, book }
}
