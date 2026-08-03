import { useState, useCallback, useRef } from 'react'
import { searchAirports } from '@/services/api'
import type { Airport } from '@/types'

export function useAirportSearch() {
  const [results, setResults] = useState<Airport[]>([])
  const [loading, setLoading] = useState(false)
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const search = useCallback((keyword: string) => {
    if (debounceRef.current) clearTimeout(debounceRef.current)
    if (keyword.length < 2) { setResults([]); return }

    debounceRef.current = setTimeout(async () => {
      setLoading(true)
      try {
        const airports = await searchAirports(keyword)
        setResults(airports)
      } catch {
        setResults([])
      } finally {
        setLoading(false)
      }
    }, 300)
  }, [])

  const clear = useCallback(() => setResults([]), [])

  return { results, loading, search, clear }
}
