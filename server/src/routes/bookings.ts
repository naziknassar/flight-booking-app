import { Router, type Request, type Response } from 'express'
import { body, validationResult } from 'express-validator'
import { getFlightById } from '../services/flightService'
import { saveBooking, getBooking } from '../services/bookingService'
import type { Booking, Passenger, ApiResponse } from '../types/index'

const router = Router()

const passengerValidation = [
  body('passengers').isArray({ min: 1 }),
  body('passengers.*.firstName').isString().isLength({ min: 2 }),
  body('passengers.*.lastName').isString().isLength({ min: 2 }),
  body('passengers.*.dateOfBirth').isDate(),
  body('passengers.*.passportNumber').isString().isLength({ min: 5 }),
  body('passengers.*.nationality').isString().isLength({ min: 2 }),
  body('passengers.*.email').isEmail(),
  body('passengers.*.phone').isString().isLength({ min: 7 }),
  body('flightId').isString().isLength({ min: 1 }),
  body('seats').isArray({ min: 1 }),
]

router.post('/', passengerValidation, (req: Request, res: Response) => {
  const errors = validationResult(req)
  if (!errors.isEmpty()) {
    const response: ApiResponse<null> = { success: false, data: null, error: errors.array()[0]?.msg as string }
    res.status(400).json(response)
    return
  }

  const { flightId, passengers, seats } = req.body as {
    flightId: string
    passengers: Passenger[]
    seats: string[]
  }

  const flight = getFlightById(flightId)
  if (!flight) {
    const response: ApiResponse<null> = { success: false, data: null, error: 'Flight not found' }
    res.status(404).json(response)
    return
  }

  const booking: Booking = {
    id: `BK${Date.now()}`,
    flight,
    passengers,
    seats,
    totalPrice: flight.price * passengers.length,
    currency: flight.currency,
    status: 'CONFIRMED',
    createdAt: new Date().toISOString(),
  }

  saveBooking(booking)

  const response: ApiResponse<Booking> = { success: true, data: booking }
  res.status(201).json(response)
})

router.get('/:id', (req: Request, res: Response) => {
  const booking = getBooking(String(req.params['id'] ?? ''))
  if (!booking) {
    const response: ApiResponse<null> = { success: false, data: null, error: 'Booking not found' }
    res.status(404).json(response)
    return
  }
  const response: ApiResponse<Booking> = { success: true, data: booking }
  res.json(response)
})

export default router
