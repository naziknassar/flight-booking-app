import type { ReactNode } from 'react'

const icon = (paths: ReactNode) =>
  function Icon({ className = 'size-5' }: { className?: string }) {
    return (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={className}>
        {paths}
      </svg>
    )
  }

export const PlaneIcon = icon(<path d="M10.5 13.5 3 11l1.5-1.5L12 10l4.5-4.5a2.1 2.1 0 0 1 3 3L15 13l.5 7.5L14 22l-2.5-7.5L8 18v2.5L6.5 22l-1-3.5L2 17.5 3.5 16H6z" />)
export const SwapIcon = icon(<path d="M7 7h13l-4-4M17 17H4l4 4" />)
export const CheckIcon = icon(<path d="m5 12.5 4.5 4.5L19 7" />)
export const CalendarIcon = icon(<><rect x="3.5" y="5" width="17" height="15.5" rx="3" /><path d="M3.5 10h17M8 3v4M16 3v4" /></>)
export const ChevronIcon = icon(<path d="m6 9 6 6 6-6" />)
export const SunIcon = icon(<><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5 19 19M19 5l-1.5 1.5M6.5 17.5 5 19" /></>)
export const MoonIcon = icon(<path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z" />)
export const AutoIcon = icon(<><rect x="3" y="4" width="18" height="13" rx="2" /><path d="M8 21h8M12 17v4" /></>)

/** The SkyBook mark: a plane climbing over the sunrise. */
export function Logo({ className = 'size-9' }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden="true" className={className}>
      <rect width="32" height="32" rx="10" className="fill-brand" />
      <path d="M5 24a11 11 0 0 1 22 0z" className="fill-accent" />
      <path d="m7 15 18-8-5 14-4-5.5z" className="fill-on-brand" />
    </svg>
  )
}
