import { airport, CURRENCY, type AirportCode } from '@skybook/shared'
import { fill, LOCALE, messages } from './i18n'

const money = new Intl.NumberFormat(LOCALE, { style: 'currency', currency: CURRENCY })
const day = new Intl.DateTimeFormat(LOCALE, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })

export const formatMoney = (cents: number) => money.format(cents / 100)
/** Flight times are local to their airport, so they are shown exactly as written. */
export const formatDay = (local: string) => day.format(new Date(`${local.slice(0, 10)}T00:00:00Z`))
export const formatTime = (local: string) => local.slice(11, 16)
export const formatDuration = (minutes: number) => fill(messages.results.duration, { hours: Math.floor(minutes / 60), minutes: minutes % 60 })
export const cityName = (code: AirportCode) => `${airport(code).city} (${code})`

/** Calendar days between departure and arrival, each in its own local time. */
export const dayOffset = (from: string, to: string) => (Date.parse(to.slice(0, 10)) - Date.parse(from.slice(0, 10))) / 86_400_000
