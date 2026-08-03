import axios from 'axios'
import type { ApiResponse, Airport, Flight, Booking, Passenger, SearchParams } from '@/types'

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL ?? 'http://localhost:3001',
  timeout: 10000,
})

export async function searchFlights(params: SearchParams): Promise<Flight[]> {
  const { data } = await api.get<ApiResponse<Flight[]>>('/api/flights/search', { params })
  if (!data.success) throw new Error(data.error ?? 'Search failed')
  return data.data
}

export async function getFlightById(id: string): Promise<Flight> {
  const { data } = await api.get<ApiResponse<Flight>>(`/api/flights/${id}`)
  if (!data.success) throw new Error(data.error ?? 'Flight not found')
  return data.data
}

export async function searchAirports(keyword: string): Promise<Airport[]> {
  const { data } = await api.get<ApiResponse<Airport[]>>('/api/airports', { params: { keyword } })
  if (!data.success) throw new Error(data.error ?? 'Airport search failed')
  return data.data
}

export async function createBooking(payload: {
  flightId: string
  passengers: Passenger[]
  seats: string[]
}): Promise<Booking> {
  const { data } = await api.post<ApiResponse<Booking>>('/api/bookings', payload)
  if (!data.success) throw new Error(data.error ?? 'Booking failed')
  return data.data
}
