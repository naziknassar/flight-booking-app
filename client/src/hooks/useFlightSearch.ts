import { useState } from 'react'
import { searchFlights } from '@/services/api'
import type { Flight, SearchParams } from '@/types'

export function useFlightSearch() {
  const [flights, setFlights] = useState<Flight[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [searched, setSearched] = useState(false)

  const search = async (params: SearchParams) => {
    setLoading(true)
    setError(null)
    setSearched(true)
    try {
      const results = await searchFlights(params)
      setFlights(results)
    } catch {
      setError('Failed to search flights. Please try again.')
      setFlights([])
    } finally {
      setLoading(false)
    }
  }

  return { flights, loading, error, searched, search }
}
