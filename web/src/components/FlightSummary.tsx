import { airport, HUB, type AirportCode, type Flight } from '@skybook/shared'
import { dayOffset, formatDay, formatDuration, formatTime } from '@/lib/format'
import { fill, messages as m } from '@/lib/i18n'
import { PlaneIcon } from './Icons'

function End({ time, code, later = 0, align = '' }: { time: string; code: AirportCode; later?: number; align?: string }) {
  return (
    <p className={align}>
      <span className="block font-display text-2xl font-bold tabular-nums">
        {formatTime(time)}
        {later > 0 && <sup className="ml-0.5 text-xs text-accent-ink"><span aria-hidden="true">+{later}</span><span className="sr-only">{fill(m.results.nextDay, { days: later })}</span></sup>}
      </span>
      <span className="block text-sm font-semibold">{code}</span>
      <span className="block text-xs text-muted">{airport(code).city}</span>
    </p>
  )
}

export function FlightSummary({ flight }: { flight: Flight }) {
  const stops = flight.stops === 0 ? m.results.direct : flight.stops === 1 ? m.results.oneStop : fill(m.results.stops, { count: flight.stops })
  const viaHub = flight.stops === 1 && flight.from !== HUB && flight.to !== HUB && flight.carrier === m.brand
  return (
    <div className="grid gap-3">
      <p className="text-xs font-medium text-muted">{flight.carrier} {flight.flightNumber} · {flight.aircraft} · {formatDay(flight.departAt)}</p>
      <div className="grid grid-cols-[auto_1fr_auto] items-start gap-3 sm:gap-6">
        <End time={flight.departAt} code={flight.from} />
        <div className="pt-1 text-center text-xs text-muted">
          <p>{formatDuration(flight.durationMinutes)}</p>
          <div className="my-1 flex items-center gap-1 text-brand" aria-hidden="true">
            <span className="size-1.5 rounded-full bg-brand" />
            <span className="h-px flex-1 border-t border-dashed border-brand" />
            <PlaneIcon className="size-4 rotate-45" />
            <span className="h-px flex-1 border-t border-dashed border-brand" />
            <span className="size-1.5 rounded-full border border-brand" />
          </div>
          <p>{stops}{viaHub && ` ${m.results.via}`}</p>
        </div>
        <End time={flight.arriveAt} code={flight.to} later={dayOffset(flight.departAt, flight.arriveAt)} align="text-right" />
      </div>
    </div>
  )
}
