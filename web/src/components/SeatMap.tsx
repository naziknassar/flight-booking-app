'use client'

import { seatRows, type Cabin } from '@skybook/shared'
import { fill, messages as m } from '@/lib/i18n'
import { CheckIcon } from './Icons'

const SEAT = 'grid size-8 shrink-0 place-items-center sm:size-9 rounded-t-xl rounded-b-md border-2'
const FREE = 'border-brand bg-surface'
const CHOSEN = 'border-brand bg-brand text-on-brand'
const TAKEN = 'border-line bg-line'

export function SeatMap({ cabin, taken, selected, max, onChange }: {
  cabin: Cabin; taken: string[]; selected: string[]; max: number; onChange: (seats: string[]) => void
}) {
  function toggle(seat: string) {
    if (selected.includes(seat)) onChange(selected.filter((s) => s !== seat))
    // Once everyone has a seat, choosing another moves the earliest choice.
    else onChange([...selected, seat].slice(-max))
  }
  const rows = seatRows(cabin)
  const gap = (index: number, seats: number) => (index === seats / 2 ? 'ml-3 sm:ml-6' : '')
  return (
    <div className="grid gap-3">
      <ul className="flex flex-wrap gap-4 text-xs text-muted">
        {([[FREE, m.book.available], [CHOSEN, m.book.yours], [TAKEN, m.book.unavailable]] as const).map(([style, label]) => (
          <li key={label} className="flex items-center gap-1.5"><span aria-hidden="true" className={`size-4 rounded-sm border-2 ${style}`} />{label}</li>
        ))}
      </ul>
      {/* The rounded top is the nose of the aircraft. */}
      <div className="mx-auto w-fit max-w-full rounded-t-[6rem] rounded-b-3xl border-2 border-line bg-canvas px-1.5 pt-10 sm:px-3 pb-4">
        <p className="eyebrow mb-3 text-center">{m.book.front}</p>
        <div className="max-h-96 overflow-auto px-1 py-1">
          <div aria-hidden="true" className="mb-1 flex justify-center gap-1 pr-5 sm:gap-1.5 sm:pr-6 text-xs font-semibold text-muted">
            {rows[0]!.seats.map((seat, index, all) => <span key={seat} className={`w-8 text-center sm:w-9 ${gap(index, all.length)}`}>{seat.slice(-1)}</span>)}
          </div>
          {rows.map(({ row, seats }) => (
            <div key={row} className="mb-1.5 flex items-center justify-center gap-1 sm:gap-1.5">
              {seats.map((seat, index) => {
                const unavailable = taken.includes(seat)
                const chosen = selected.includes(seat)
                return (
                  <button key={seat} type="button" disabled={unavailable} aria-pressed={chosen} onClick={() => toggle(seat)}
                    aria-label={fill(unavailable ? m.book.seatTaken : m.book.seatLabel, { seat })}
                    className={`${SEAT} ${unavailable ? `${TAKEN} cursor-not-allowed` : `cursor-pointer ${chosen ? CHOSEN : `${FREE} hover:bg-soft`}`} ${gap(index, seats.length)}`}>
                    {chosen && <CheckIcon className="size-4" />}
                  </button>
                )
              })}
              <span aria-hidden="true" className="w-4 sm:w-5 text-right text-xs text-muted">{row}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
