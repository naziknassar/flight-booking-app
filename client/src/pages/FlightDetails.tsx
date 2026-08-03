import { useEffect, useState } from 'react'
import { useParams, useLocation, Link, useNavigate } from 'react-router-dom'
import { ArrowLeft, Plane, Clock, Users, ArrowRight } from 'lucide-react'
import { useForm, useFieldArray } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { getFlightById } from '@/services/api'
import { useBooking } from '@/hooks/useBooking'
import { Button, Input, Badge, Skeleton } from '@/components/ui'
import { formatPrice, formatDate, CABIN_LABELS } from '@/utils/formatters'
import type { Flight } from '@/types'

const passengerSchema = z.object({
  firstName: z.string().min(2, 'Required'),
  lastName: z.string().min(2, 'Required'),
  dateOfBirth: z.string().min(1, 'Required'),
  passportNumber: z.string().min(5, 'Required'),
  nationality: z.string().min(2, 'Required'),
  email: z.string().email('Invalid email'),
  phone: z.string().min(7, 'Required'),
})

const bookingSchema = z.object({ passengers: z.array(passengerSchema) })
type BookingForm = z.infer<typeof bookingSchema>

export default function FlightDetails() {
  const { id } = useParams<{ id: string }>()
  const location = useLocation()
  const navigate = useNavigate()
  const stateData = location.state as { flight?: Flight; searchDate?: string } | null

  const [flight, setFlight] = useState<Flight | null>(stateData?.flight ?? null)
  const [loadingFlight, setLoadingFlight] = useState(!stateData?.flight)
  const adults = 1

  const { book, loading: booking, error: bookingError } = useBooking()

  const { register, handleSubmit, control, formState: { errors } } = useForm<BookingForm>({
    resolver: zodResolver(bookingSchema),
    defaultValues: { passengers: Array.from({ length: adults }, () => ({
      firstName: '', lastName: '', dateOfBirth: '', passportNumber: '',
      nationality: '', email: '', phone: '',
    })) },
  })

  const { fields } = useFieldArray({ control, name: 'passengers' })

  useEffect(() => {
    if (!flight && id) {
      getFlightById(id)
        .then(setFlight)
        .catch(() => navigate('/'))
        .finally(() => setLoadingFlight(false))
    }
  }, [id, flight, navigate])

  const onSubmit = async (data: BookingForm) => {
    if (!flight) return
    const autoSeats = data.passengers.map((_, i) => `${Math.floor(i / 6) + 1}${String.fromCharCode(65 + (i % 6))}`)
    const result = await book(flight.id, data.passengers, autoSeats)
    if (result) navigate('/confirmation', { state: { booking: result } })
  }

  if (loadingFlight) return (
    <div className="mx-auto max-w-3xl px-4 py-8 space-y-4">
      <Skeleton className="h-8 w-48" />
      <Skeleton className="h-48 w-full" />
    </div>
  )

  if (!flight) return null

  return (
    <main className="mx-auto max-w-3xl px-4 py-8">
      <Link to={-1 as never} className="mb-6 inline-flex items-center gap-1 text-sm text-slate-500 hover:text-slate-800">
        <ArrowLeft className="h-4 w-4" /> Back to results
      </Link>

      {/* Flight summary card */}
      <section className="mb-6 rounded-2xl border border-slate-100 bg-white p-6 shadow-sm">
        <div className="flex items-center justify-between mb-4">
          <div>
            <p className="font-semibold text-slate-900">{flight.airline}</p>
            <p className="text-sm text-slate-500">{flight.flightNumber} · {flight.aircraft}</p>
          </div>
          <Badge variant={flight.cabinClass === 'BUSINESS' || flight.cabinClass === 'FIRST' ? 'blue' : 'slate'}>
            {CABIN_LABELS[flight.cabinClass]}
          </Badge>
        </div>

        <div className="flex items-center gap-6">
          <div>
            <p className="text-3xl font-bold text-slate-900">{flight.departureTime}</p>
            <p className="font-medium text-slate-600">{flight.from.code}</p>
            <p className="text-sm text-slate-400">{flight.from.city}</p>
          </div>
          <div className="flex flex-1 flex-col items-center gap-1">
            <p className="flex items-center gap-1 text-xs text-slate-400">
              <Clock className="h-3 w-3" />{flight.duration}
            </p>
            <div className="flex w-full items-center">
              <div className="h-px flex-1 bg-slate-200" />
              <Plane className="h-4 w-4 text-red-400" />
              <div className="h-px flex-1 bg-slate-200" />
            </div>
            <p className="text-xs text-slate-400">{flight.stops === 0 ? 'Direct' : `${flight.stops} stop`}</p>
          </div>
          <div className="text-right">
            <p className="text-3xl font-bold text-slate-900">{flight.arrivalTime}</p>
            <p className="font-medium text-slate-600">{flight.to.code}</p>
            <p className="text-sm text-slate-400">{flight.to.city}</p>
          </div>
        </div>

        {stateData?.searchDate && (
          <p className="mt-3 text-sm text-slate-500">{formatDate(stateData.searchDate)}</p>
        )}
      </section>

      {/* Price summary */}
      <section className="mb-6 rounded-2xl bg-slate-50 p-5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-slate-600">
            <Users className="h-4 w-4" />
            <span className="text-sm">{adults} passenger × {formatPrice(flight.price, flight.currency)}</span>
          </div>
          <p className="text-xl font-bold text-slate-900">{formatPrice(flight.price * adults, flight.currency)}</p>
        </div>
      </section>

      {/* Booking form */}
      <form onSubmit={handleSubmit(onSubmit)}>
        {fields.map((field, index) => (
          <section key={field.id} className="mb-6 rounded-2xl border border-slate-100 bg-white p-6 shadow-sm">
            <h2 className="mb-5 text-lg font-semibold text-slate-900">
              Passenger {index + 1}
            </h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <Input label="First Name" error={errors.passengers?.[index]?.firstName?.message} {...register(`passengers.${index}.firstName`)} />
              <Input label="Last Name" error={errors.passengers?.[index]?.lastName?.message} {...register(`passengers.${index}.lastName`)} />
              <Input label="Date of Birth" type="date" error={errors.passengers?.[index]?.dateOfBirth?.message} {...register(`passengers.${index}.dateOfBirth`)} />
              <Input label="Passport Number" placeholder="A12345678" error={errors.passengers?.[index]?.passportNumber?.message} {...register(`passengers.${index}.passportNumber`)} />
              <Input label="Nationality" placeholder="United Arab Emirates" error={errors.passengers?.[index]?.nationality?.message} {...register(`passengers.${index}.nationality`)} />
              <Input label="Email" type="email" placeholder="name@email.com" error={errors.passengers?.[index]?.email?.message} {...register(`passengers.${index}.email`)} />
              <Input label="Phone" placeholder="+971 50 000 0000" error={errors.passengers?.[index]?.phone?.message} {...register(`passengers.${index}.phone`)} className="sm:col-span-2" />
            </div>
          </section>
        ))}

        {bookingError && (
          <p className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-600">{bookingError}</p>
        )}

        <Button type="submit" size="lg" loading={booking} className="w-full">
          Confirm Booking · {formatPrice(flight.price * adults, flight.currency)}
          {!booking && <ArrowRight className="h-4 w-4" />}
        </Button>
      </form>
    </main>
  )
}
