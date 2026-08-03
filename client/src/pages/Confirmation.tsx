import { useState } from 'react'
import { useLocation, Link, Navigate } from 'react-router-dom'
import { CheckCircle, Plane, Calendar, Users, Download } from 'lucide-react'
import { Button, Badge } from '@/components/ui'
import { formatPrice, formatDateTime } from '@/utils/formatters'
import type { Booking } from '@/types'

async function downloadTicketPdf(booking: Booking) {
  const apiUrl = import.meta.env.VITE_API_URL ?? 'http://localhost:3001'
  const response = await fetch(`${apiUrl}/api/tickets/${booking.id}`)
  if (!response.ok) throw new Error('Failed to generate ticket')
  const blob = await response.blob()
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `SkyBook-${booking.id}.pdf`
  a.click()
  URL.revokeObjectURL(url)
}

export default function Confirmation() {
  const location = useLocation()
  const state = location.state as { booking?: Booking } | null
  const [downloading, setDownloading] = useState(false)

  if (!state?.booking) return <Navigate to="/" replace />

  const { booking } = state

  const handleDownload = async () => {
    setDownloading(true)
    try {
      await downloadTicketPdf(booking)
    } catch {
      alert('Could not generate ticket. Please try again.')
    } finally {
      setDownloading(false)
    }
  }

  return (
    <main className="mx-auto max-w-2xl px-4 py-12">
      {/* Success header */}
      <div className="mb-8 text-center">
        <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-green-100">
          <CheckCircle className="h-9 w-9 text-green-600" />
        </div>
        <h1 className="text-2xl font-bold text-slate-900">Booking Confirmed!</h1>
        <p className="mt-1 text-slate-500">Your booking reference is</p>
        <p className="mt-1 text-2xl font-mono font-bold tracking-widest text-red-600">{booking.id}</p>
      </div>

      {/* Flight details */}
      <section className="mb-4 rounded-2xl border border-slate-100 bg-white p-6 shadow-sm">
        <h2 className="mb-4 flex items-center gap-2 font-semibold text-slate-900">
          <Plane className="h-4 w-4 text-red-500" /> Flight Details
        </h2>
        <div className="flex items-center justify-between">
          <div>
            <p className="font-semibold text-slate-800">{booking.flight.airline}</p>
            <p className="text-sm text-slate-500">{booking.flight.flightNumber}</p>
          </div>
          <Badge variant={booking.status === 'CONFIRMED' ? 'green' : 'slate'}>
            {booking.status}
          </Badge>
        </div>
        <div className="mt-4 flex items-center gap-6 rounded-xl bg-slate-50 p-4">
          <div>
            <p className="text-2xl font-bold text-slate-900">{booking.flight.departureTime}</p>
            <p className="text-sm font-medium text-slate-600">{booking.flight.from.code}</p>
            <p className="text-xs text-slate-400">{booking.flight.from.city}</p>
          </div>
          <div className="flex-1 border-t-2 border-dashed border-slate-300" />
          <div className="text-right">
            <p className="text-2xl font-bold text-slate-900">{booking.flight.arrivalTime}</p>
            <p className="text-sm font-medium text-slate-600">{booking.flight.to.code}</p>
            <p className="text-xs text-slate-400">{booking.flight.to.city}</p>
          </div>
        </div>
      </section>

      {/* Passengers */}
      <section className="mb-4 rounded-2xl border border-slate-100 bg-white p-6 shadow-sm">
        <h2 className="mb-4 flex items-center gap-2 font-semibold text-slate-900">
          <Users className="h-4 w-4 text-red-500" /> Passengers
        </h2>
        <div className="space-y-3">
          {booking.passengers.map((p, i) => (
            <div key={i} className="flex items-center justify-between rounded-lg bg-slate-50 px-4 py-3">
              <div>
                <p className="font-medium text-slate-800">{p.firstName} {p.lastName}</p>
                <p className="text-xs text-slate-500">{p.email}</p>
              </div>
              <Badge variant="slate">Seat {booking.seats[i]}</Badge>
            </div>
          ))}
        </div>
      </section>

      {/* Booking info */}
      <section className="mb-8 rounded-2xl border border-slate-100 bg-white p-6 shadow-sm">
        <h2 className="mb-4 flex items-center gap-2 font-semibold text-slate-900">
          <Calendar className="h-4 w-4 text-red-500" /> Booking Info
        </h2>
        <div className="space-y-2 text-sm">
          <div className="flex justify-between">
            <span className="text-slate-500">Booked on</span>
            <span className="font-medium text-slate-800">{formatDateTime(booking.createdAt)}</span>
          </div>
          <div className="flex justify-between border-t border-slate-100 pt-2">
            <span className="text-slate-500">Total paid</span>
            <span className="text-lg font-bold text-slate-900">{formatPrice(booking.totalPrice, booking.currency)}</span>
          </div>
        </div>
      </section>

      <div className="flex flex-col gap-3 sm:flex-row">
        <Button variant="secondary" className="flex-1 gap-2" loading={downloading} onClick={handleDownload}>
          <Download className="h-4 w-4" /> Download ticket
        </Button>
        <Link to="/" className="flex-1">
          <Button className="w-full">Book another flight</Button>
        </Link>
      </div>
    </main>
  )
}
