import { CHECK_IN, SEAT_HOLD_MINUTES, type ErrorCode } from '@skybook/shared'

export const LOCALE = 'en-GB'

const errors: Record<ErrorCode, string> = {
  invalid: 'Please check the details and try again.',
  offerExpired: 'This fare has expired. Search again for current prices.',
  priceChanged: 'The price has changed. Check the new total, then pay again.',
  seatTaken: 'Someone else just took one of those seats. Please choose again.',
  seatsMismatch: 'Choose one seat for every adult and child on each flight.',
  paymentDeclined: 'The test payment was declined. Your seats are still held.',
  notFound: 'We could not find a booking with those details.',
  checkInClosed: `Online check-in opens ${CHECK_IN.opens} hours before departure and closes ${CHECK_IN.closes} hour before.`,
  departed: 'This flight has already left.',
  alreadyCancelled: 'This booking is already cancelled.',
  rateLimited: 'Too many attempts. Wait a minute and try again.',
  paymentPending: 'The payment has not been completed yet.',
  paymentRefunded: 'We could not hold your seats, so the test payment was refunded. Please search again.',
  server: 'Something went wrong on our side. Please try again.',
}

const en = {
  brand: 'SkyBook',
  tagline: 'Flights from Dubai, booked in a minute.',
  hero: {
    eyebrow: 'Departing from the desert',
    popular: 'Popular from Dubai', flyTo: 'Fly to {city}',
    promises: [
      { title: 'Your seat is held', text: `Pick a seat and it stays yours for ${SEAT_HOLD_MINUTES} minutes while you finish.` },
      { title: 'The price you see', text: 'Totals are checked again before payment, so nothing changes quietly.' },
      { title: 'Plans can change', text: 'Flex and Business fares are refunded when you cancel before departure.' },
    ],
  },
  steps: { label: 'Booking progress', items: ['Flights', 'Passengers and seats', 'Confirmation'] },
  description: 'SkyBook is a portfolio demo of an airline booking engine: search, fares, seats and manage booking.',
  skip: 'Skip to content',
  demo: 'Portfolio demo by Nazik Nassar. SkyBook is not a real airline: no tickets are sold, no money is taken. Never enter a real card or password.',
  demoLink: 'About the developer',
  nav: { search: 'Book', manage: 'Manage booking' },
  theme: { label: 'Colour theme', system: 'Auto', light: 'Light', dark: 'Dark' },
  search: {
    title: 'Where to next?', swap: 'Swap airports',
    trip: 'Trip type', oneWay: 'One way', return: 'Return',
    from: 'From', to: 'To', depart: 'Departure date', back: 'Return date',
    adults: 'Adults', children: 'Children (2-11)', infants: 'Infants (under 2)',
    fewer: 'Fewer {label}', more: 'More {label}',
    previousMonth: 'Previous month', nextMonth: 'Next month', openCalendar: 'Open calendar',
    showList: 'Show airports', chooseDate: 'Choose a date', noMatch: 'No airport matches.',
    submit: 'Search flights',
    errors: { sameAirport: 'Choose two different airports.', adultRequired: 'At least one adult must travel.', partyTooLarge: 'Up to {max} seats per booking.', tooManyInfants: 'Each infant needs their own adult.', date: 'Choose your dates, with the return after the departure.' },
  },
  results: {
    outbound: 'Outbound: {from} to {to}', inbound: 'Return: {from} to {to}',
    searching: 'Searching airlines…', found: 'Flights found: {count}', none: 'No flights for this date. Try another day.',
    unavailable: '{source} did not answer in time, so its flights are not shown.',
    duration: '{hours}h {minutes}m', direct: 'Direct', oneStop: '1 stop', stops: '{count} stops', via: 'via Dubai',
    chosen: 'Selected', perAdult: 'per adult',
    total: 'Total for everyone', sort: 'Sort by', sortDepart: 'Departure time', sortPrice: 'Lowest price', sortFast: 'Shortest trip',
    cheapest: 'Cheapest', fastest: 'Fastest', travellers: 'Travellers: {count}', nextDay: 'Days later on arrival: {days}', continue: 'Continue', edit: 'Change search', close: 'Close', retry: 'Try again',
  },
  fare: {
    saver: 'Saver', flex: 'Flex', business: 'Business',
    bag: '{kg} kg bag', seatChoice: 'Choose your seat', refundable: 'Refundable', nonRefundable: 'No refund',
  },
  processing: {
    confirmTitle: 'Confirming your booking', confirmText: 'Checking your payment and reserving your seats.',
    payTitle: 'Opening secure payment', payText: 'Taking you to Stripe.',
    wait: 'This can take up to a minute. Please keep this page open.',
  },
  book: {
    title: 'Complete your booking', empty: 'Choose a flight first.',
    passengers: 'Passengers', adult: 'Adult {n}', child: 'Child {n}', infant: 'Infant {n}',
    firstName: 'First name', lastName: 'Last name', email: 'Email', emailHint: 'Use a made-up one. Nothing is sent.',
    sample: 'Fill with sample details',
    nameError: 'Enter at least 2 letters.', emailError: 'Enter a valid email address.',
    summary: 'Your trip', seats: 'Seats', front: 'Front of the cabin', available: 'Available', yours: 'Yours', unavailable: 'Taken', seatsFor: 'Seats on {flight}', picked: 'Chosen: {seats}', needed: 'Choose {count}.',
    seatLabel: 'Seat {seat}', seatTaken: 'Seat {seat}, taken', held: 'Your seats are held until {time}.',
    payment: 'Test payment', paymentHint: 'No card is needed. Pick the result you want to see.',
    approve: 'Approve the payment', decline: 'Decline the payment',
    pay: 'Pay {price}', paying: 'Booking…',
    stripeHint: 'You pay on Stripe\'s test page. Use card 4242 4242 4242 4242, any future date and any CVC. Never a real card.',
    payStripe: 'Pay {price} with Stripe', backToBooking: 'Back to your booking',
  },
  booking: {
    manageTitle: 'Manage your booking', reference: 'Booking reference', lastName: 'Lead passenger last name', find: 'Find booking', finding: 'Looking…',
    referenceError: 'Enter your 6-character reference and last name.',
    expired: 'For your safety this page timed out. Find your booking again.',
    confirmed: 'Confirmed', cancelled: 'Cancelled', heading: 'Booking {reference}',
    seats: 'Seats {seats}', total: 'Paid (test)', passengers: 'Passengers',
    checkIn: 'Check in', checkedIn: 'You are checked in.', checkInDone: 'Check-in complete.', cancelDone: 'Booking cancelled.', print: 'Print itinerary',
    cancel: 'Cancel booking', cancelConfirm: 'Cancel this booking? Refund: {amount}.', keep: 'Keep booking', confirmCancel: 'Yes, cancel it',
    another: 'Find another booking',
  },
  errors,
  notFoundTitle: 'Page not found', home: 'Back to search',
}

export const messages = en

/** Fills {name} placeholders. */
export const fill = (text: string, values: Record<string, string | number>) =>
  text.replace(/\{(\w+)\}/g, (_, key: string) => String(values[key] ?? ''))
