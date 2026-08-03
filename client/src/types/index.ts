export type CabinClass = 'ECONOMY' | 'PREMIUM_ECONOMY' | 'BUSINESS' | 'FIRST'
export type BookingStatus = 'CONFIRMED' | 'PENDING' | 'CANCELLED'

export interface Airport {
  code: string
  name: string
  city: string
  country: string
}

export interface Flight {
  id: string
  airline: string
  airlineCode: string
  flightNumber: string
  from: Airport
  to: Airport
  departureTime: string
  arrivalTime: string
  duration: string
  durationMinutes: number
  stops: number
  price: number
  currency: string
  seatsAvailable: number
  cabinClass: CabinClass
  aircraft: string
}

export interface Passenger {
  firstName: string
  lastName: string
  dateOfBirth: string
  passportNumber: string
  nationality: string
  email: string
  phone: string
}

export interface Booking {
  id: string
  flight: Flight
  passengers: Passenger[]
  seats: string[]
  totalPrice: number
  currency: string
  status: BookingStatus
  createdAt: string
}

export interface SearchParams {
  from: string
  to: string
  date: string
  adults: number
  cabinClass?: CabinClass
}

export interface ApiResponse<T> {
  success: boolean
  data: T
  error?: string
}
