import { Router, type Request, type Response } from 'express'
import { query, validationResult } from 'express-validator'
import airportsData from '../data/airports.json'
import type { Airport, ApiResponse } from '../types/index'

const router = Router()

router.get(
  '/',
  [query('keyword').isString().isLength({ min: 1 }).withMessage('keyword is required')],
  (req: Request, res: Response) => {
    const errors = validationResult(req)
    if (!errors.isEmpty()) {
      const response: ApiResponse<null> = { success: false, data: null, error: errors.array()[0]?.msg as string }
      res.status(400).json(response)
      return
    }

    const keyword = (req.query['keyword'] as string).toLowerCase()
    const airports = airportsData as Airport[]

    const results = airports.filter(
      (a) =>
        a.code.toLowerCase().includes(keyword) ||
        a.city.toLowerCase().includes(keyword) ||
        a.name.toLowerCase().includes(keyword) ||
        a.country.toLowerCase().includes(keyword)
    )

    const response: ApiResponse<Airport[]> = { success: true, data: results.slice(0, 10) }
    res.json(response)
  }
)

export default router
