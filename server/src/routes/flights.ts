import { Router, type Request, type Response } from 'express'
import { query, validationResult } from 'express-validator'
import { searchFlights, getFlightById } from '../services/flightService'
import type { ApiResponse, Flight, SearchParams } from '../types/index'

const router = Router()

const searchValidation = [
  query('from').isString().isLength({ min: 3, max: 3 }).toUpperCase().withMessage('Invalid origin airport code'),
  query('to').isString().isLength({ min: 3, max: 3 }).toUpperCase().withMessage('Invalid destination airport code'),
  query('date').isDate().withMessage('Invalid date — use YYYY-MM-DD format'),
  query('adults').optional().isInt({ min: 1, max: 9 }).toInt().withMessage('Adults must be 1-9'),
  query('cabinClass').optional().isIn(['ECONOMY', 'PREMIUM_ECONOMY', 'BUSINESS', 'FIRST']),
]

router.get('/search', searchValidation, async (req: Request, res: Response) => {
  const errors = validationResult(req)
  if (!errors.isEmpty()) {
    const response: ApiResponse<null> = { success: false, data: null, error: errors.array()[0]?.msg as string }
    res.status(400).json(response)
    return
  }

  const params: SearchParams = {
    from: req.query['from'] as string,
    to: req.query['to'] as string,
    date: req.query['date'] as string,
    adults: parseInt(req.query['adults'] as string) || 1,
    cabinClass: req.query['cabinClass'] as SearchParams['cabinClass'],
  }

  const flights = await searchFlights(params)
  const response: ApiResponse<Flight[]> = { success: true, data: flights }
  res.json(response)
})

router.get('/:id', (req: Request, res: Response) => {
  const flight = getFlightById(String(req.params['id'] ?? ''))
  if (!flight) {
    const response: ApiResponse<null> = { success: false, data: null, error: 'Flight not found' }
    res.status(404).json(response)
    return
  }
  const response: ApiResponse<Flight> = { success: true, data: flight }
  res.json(response)
})

export default router
