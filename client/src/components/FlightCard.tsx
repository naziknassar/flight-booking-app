import { useNavigate } from 'react-router-dom'
import { ArrowRight, Clock, Plane } from 'lucide-react'
import { Button, Badge } from '@/components/ui'
import { formatPrice, CABIN_LABELS } from '@/utils/formatters'
import type { Flight } from '@/types'

interface FlightCardProps {
  flight: Flight
  searchDate: string
}

const AIRLINE_COLORS: Record<string, string> = {
  EK: 'bg-red-600',
  EY: 'bg-[#B8933F]',
  FZ: 'bg-blue-600',
  G9: 'bg-orange-500',
}

export function FlightCard({ flight, searchDate }: FlightCardProps) {
  const navigate = useNavigate()
  const bgColor = AIRLINE_COLORS[flight.airlineCode] ?? 'bg-slate-600'

  return (
    <article className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm transition-shadow hover:shadow-md">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className={`flex h-10 w-10 items-center justify-center rounded-xl ${bgColor}`}>
            <Plane className="h-5 w-5 text-white" />
          </div>
          <div>
            <p className="font-semibold text-slate-900">{flight.airline}</p>
            <p className="text-xs text-slate-500">{flight.flightNumber} · {flight.aircraft}</p>
          </div>
        </div>
        <Badge variant={flight.cabinClass === 'BUSINESS' || flight.cabinClass === 'FIRST' ? 'blue' : 'slate'}>
          {CABIN_LABELS[flight.cabinClass]}
        </Badge>
      </div>

      <div className="mt-5 flex items-center gap-4">
        <div className="text-center">
          <p className="text-2xl font-bold text-slate-900">{flight.departureTime}</p>
          <p className="text-sm font-medium text-slate-500">{flight.from.code}</p>
          <p className="text-xs text-slate-400">{flight.from.city}</p>
        </div>

        <div className="flex flex-1 flex-col items-center gap-1">
          <p className="flex items-center gap-1 text-xs text-slate-400">
            <Clock className="h-3 w-3" />
            {flight.duration}
          </p>
          <div className="relative flex w-full items-center">
            <div className="h-px flex-1 bg-slate-200" />
            <ArrowRight className="h-4 w-4 shrink-0 text-slate-300" />
          </div>
          <p className="text-xs text-slate-400">
            {flight.stops === 0 ? 'Direct' : `${flight.stops} stop`}
          </p>
        </div>

        <div className="text-center">
          <p className="text-2xl font-bold text-slate-900">{flight.arrivalTime}</p>
          <p className="text-sm font-medium text-slate-500">{flight.to.code}</p>
          <p className="text-xs text-slate-400">{flight.to.city}</p>
        </div>
      </div>

      <div className="mt-5 flex items-center justify-between border-t border-slate-50 pt-4">
        <div>
          <p className="text-xl font-bold text-slate-900">{formatPrice(flight.price, flight.currency)}</p>
          <p className="text-xs text-slate-400">per person</p>
          {flight.seatsAvailable < 10 && (
            <Badge variant="amber">{flight.seatsAvailable} seats left</Badge>
          )}
        </div>
        <Button onClick={() => navigate(`/flights/${flight.id}`, { state: { flight, searchDate } })}>
          Select
        </Button>
      </div>
    </article>
  )
}
