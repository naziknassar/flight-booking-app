import { Router } from 'express'
import PDFDocument from 'pdfkit'
import { getBooking } from '../services/bookingService'

const router = Router()

const RED = '#dc2626'
const DARK = '#0f172a'
const GREY = '#64748b'
const LIGHT = '#f1f5f9'

router.get('/:bookingId', (req, res) => {
  const booking = getBooking(req.params['bookingId'] ?? '')
  if (!booking) {
    res.status(404).json({ success: false, data: null, error: 'Booking not found' })
    return
  }

  const doc = new PDFDocument({ size: 'A4', margin: 50 })

  res.setHeader('Content-Type', 'application/pdf')
  res.setHeader('Content-Disposition', `attachment; filename="SkyBook-${booking.id}.pdf"`)
  doc.pipe(res)

  // ── Header ──────────────────────────────────────────────
  doc.fontSize(28).fillColor(RED).font('Helvetica-Bold').text('SkyBook', 50, 50)
  doc.fontSize(10).fillColor(GREY).font('Helvetica').text('Electronic Ticket', 50, 85)

  // Booking ref
  doc.roundedRect(350, 45, 195, 50, 6).fill(LIGHT)
  doc.fontSize(9).fillColor(GREY).text('BOOKING REFERENCE', 360, 55)
  doc.fontSize(14).fillColor(RED).font('Helvetica-Bold').text(booking.id, 360, 69)

  doc.moveTo(50, 110).lineTo(545, 110).strokeColor('#e2e8f0').stroke()

  // ── Flight details ───────────────────────────────────────
  doc.fontSize(13).fillColor(DARK).font('Helvetica-Bold').text('Flight Details', 50, 125)

  doc.fontSize(10).fillColor(GREY).font('Helvetica')
  doc.text(booking.flight.airline, 50, 148)
  doc.text(`${booking.flight.flightNumber}  ·  ${booking.flight.aircraft}`, 50, 163)

  // Route row
  doc.fontSize(32).fillColor(DARK).font('Helvetica-Bold')
  doc.text(booking.flight.from.code, 50, 190)
  doc.text(booking.flight.to.code, 420, 190, { align: 'right', width: 125 })

  doc.fontSize(10).fillColor(GREY).font('Helvetica')
  doc.text(booking.flight.from.city, 50, 228)
  doc.text(booking.flight.to.city, 420, 228, { align: 'right', width: 125 })

  // Dep/Arr times
  doc.fontSize(18).fillColor(DARK).font('Helvetica-Bold')
  doc.text(booking.flight.departureTime, 50, 255)
  doc.text(booking.flight.arrivalTime, 420, 255, { align: 'right', width: 125 })

  // Divider line with plane
  doc.moveTo(160, 268).lineTo(370, 268).strokeColor('#cbd5e1').lineWidth(1).stroke()
  doc.fontSize(9).fillColor(GREY).font('Helvetica').text(`✈  ${booking.flight.duration}  ·  ${booking.flight.stops === 0 ? 'Direct' : `${booking.flight.stops} stop`}`, 170, 262)

  doc.moveTo(50, 295).lineTo(545, 295).strokeColor('#e2e8f0').stroke()

  // ── Passengers ───────────────────────────────────────────
  doc.fontSize(13).fillColor(DARK).font('Helvetica-Bold').text('Passengers', 50, 310)

  booking.passengers.forEach((p, i) => {
    const y = 335 + i * 55
    doc.roundedRect(50, y, 495, 44, 6).fill(LIGHT)
    doc.fontSize(11).fillColor(DARK).font('Helvetica-Bold').text(`${p.firstName} ${p.lastName}`, 62, y + 8)
    doc.fontSize(9).fillColor(GREY).font('Helvetica').text(`Passport: ${p.passportNumber}  ·  ${p.nationality}`, 62, y + 24)
    doc.fontSize(9).fillColor(GREY).font('Helvetica').text(`Seat: ${booking.seats[i] ?? 'TBA'}`, 470, y + 16)
  })

  const afterPassengers = 335 + booking.passengers.length * 55 + 15
  doc.moveTo(50, afterPassengers).lineTo(545, afterPassengers).strokeColor('#e2e8f0').stroke()

  // ── Booking info ─────────────────────────────────────────
  const infoY = afterPassengers + 15
  doc.fontSize(13).fillColor(DARK).font('Helvetica-Bold').text('Booking Info', 50, infoY)

  const details = [
    ['Status', booking.status],
    ['Booked on', new Date(booking.createdAt).toLocaleString('en-GB')],
    ['Cabin class', booking.flight.cabinClass.replace('_', ' ')],
    ['Total paid', `${booking.currency} ${booking.totalPrice.toLocaleString()}`],
  ]

  details.forEach(([label, value], i) => {
    const y = infoY + 25 + i * 20
    doc.fontSize(10).fillColor(GREY).font('Helvetica').text(label ?? '', 50, y)
    doc.fontSize(10).fillColor(DARK).font('Helvetica-Bold').text(value ?? '', 300, y)
  })

  // ── Footer ───────────────────────────────────────────────
  doc.fontSize(8).fillColor(GREY).font('Helvetica')
    .text('Please present this e-ticket along with a valid photo ID at check-in.', 50, 730, { align: 'center', width: 495 })
    .text('SkyBook — nacodez.dev', 50, 744, { align: 'center', width: 495 })

  doc.end()
})

export default router
