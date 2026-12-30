import {
  bookingAccessSchema, ERROR_CODES, searchEventSchema,
  type BookingAccess, type BookingInput, type CheckoutInput, type ErrorCode, type FareFamily, type SearchEvent,
} from '@skybook/shared'
import { z } from 'zod'
import { API_URL } from './config'

export class ApiError extends Error {
  constructor(readonly code: ErrorCode, readonly totalCents?: number) {
    super(code)
  }
}

const failure = z.object({ code: z.enum(ERROR_CODES), totalCents: z.number().optional() })

async function request(path: string, init: RequestInit = {}): Promise<Response> {
  let response: Response
  try {
    response = await fetch(`${API_URL}/api${path}`, { ...init, headers: { 'Content-Type': 'application/json', ...init.headers } })
  } catch (error) {
    if (init.signal?.aborted) throw error
    throw new ApiError('server')
  }
  if (response.ok) return response
  const body = failure.safeParse(await response.json().catch(() => null))
  throw body.success ? new ApiError(body.data.code, body.data.totalCents) : new ApiError('server')
}

const post = async <T>(path: string, schema: z.ZodType<T>, body: unknown, token?: string) =>
  schema.parse(await (await request(path, {
    method: 'POST',
    body: JSON.stringify(body),
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  })).json())

/** Reads one JSON line per flight source, so results show as each one answers. */
export async function searchFlights(query: string, signal: AbortSignal, onEvent: (event: SearchEvent) => void) {
  const response = await request(`/search?${query}`, { signal })
  const reader = response.body!.pipeThrough(new TextDecoderStream()).getReader()
  let buffer = ''
  for (;;) {
    const { value, done } = await reader.read()
    if (done) return
    const lines = (buffer + value).split('\n')
    buffer = lines.pop()!
    for (const line of lines) onEvent(searchEventSchema.parse(JSON.parse(line)))
  }
}

export async function takenSeats(offerId: string, family: FareFamily, holdId: string, signal?: AbortSignal) {
  const response = await request(`/offers/${offerId}/seats`, { signal, headers: { 'X-Hold-Id': holdId, 'X-Fare-Family': family } })
  return z.object({ taken: z.array(z.string()) }).parse(await response.json()).taken
}

export const holdSeats = (body: { holdId: string; offerId: string; family: FareFamily; seats: string[] }) =>
  post('/holds', z.object({ expiresAt: z.string() }), body)
export const createBooking = (body: BookingInput) => post('/bookings', bookingAccessSchema, body)
export const paymentProvider = async (signal: AbortSignal) =>
  z.object({ provider: z.enum(['stripe', 'test']) }).parse(await (await request('/payments', { signal })).json()).provider
export const startCheckout = (body: CheckoutInput) => post('/payments/checkout', z.object({ url: z.url() }), body)
export const confirmPayment = (body: { sessionId: string; holdId: string }) => post('/payments/confirm', bookingAccessSchema, body)
export const findBooking = (body: { reference: string; lastName: string }) => post('/bookings/lookup', bookingAccessSchema, body)

export const changeBooking = async ({ booking, accessToken }: BookingAccess, action: 'cancel' | 'check-in'): Promise<BookingAccess> => ({
  accessToken,
  booking: await post(`/bookings/${booking.reference}/${action}`, bookingAccessSchema.shape.booking, {}, accessToken),
})

export const errorCode = (error: unknown): ErrorCode => (error instanceof ApiError ? error.code : 'server')
