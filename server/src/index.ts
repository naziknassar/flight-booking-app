import express from 'express'
import cors from 'cors'
import helmet from 'helmet'
import dotenv from 'dotenv'
import flightRoutes from './routes/flights'
import airportRoutes from './routes/airports'
import bookingRoutes from './routes/bookings'
import ticketRoutes from './routes/tickets'

dotenv.config()

const app = express()
const PORT = process.env['PORT'] ?? 3001

app.use(helmet())
app.use(cors({ origin: process.env['CLIENT_URL'] ?? 'http://localhost:5173' }))
app.use(express.json())

app.use('/api/flights', flightRoutes)
app.use('/api/airports', airportRoutes)
app.use('/api/bookings', bookingRoutes)
app.use('/api/tickets', ticketRoutes)

app.get('/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() })
})

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`)
})
