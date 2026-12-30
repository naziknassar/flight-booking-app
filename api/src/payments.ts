import { Body, Controller, Get, Headers, HttpCode, Inject, Injectable, Post, Req, type RawBodyRequest } from '@nestjs/common'
import { SkipThrottle, Throttle } from '@nestjs/throttler'
import { checkoutSchema, confirmSchema, type BookingAccess, type CheckoutInput } from '@skybook/shared'
import type { Request } from 'express'
import type { z } from 'zod'
import { BookingService } from './bookings'
import { CONFIG, type Config } from './config'
import { DATABASE, type Database } from './db'
import { AppError, Validate } from './errors'
import { GATEWAY, type Gateway, type Session } from './gateway'

// Stripe's shortest payment page lifetime is 30 minutes. Seats and fares are kept a little longer.
const PAGE_MINUTES = 31
const PAYMENT_HOLD_MINUTES = 40

@Injectable()
export class PaymentService {
  constructor(
    @Inject(GATEWAY) private readonly gateway: Gateway | null,
    @Inject(BookingService) private readonly bookings: BookingService,
    @Inject(DATABASE) private readonly db: Database,
    @Inject(CONFIG) private readonly config: Config,
  ) {}

  get provider() {
    return this.gateway ? 'stripe' : 'test'
  }

  private get stripe(): Gateway {
    if (!this.gateway) throw new AppError('notFound', 404)
    return this.gateway
  }

  async start(input: CheckoutInput): Promise<{ url: string }> {
    const stripe = this.stripe
    // Every booking rule and the price are checked before anyone is asked to pay.
    const segments = await this.bookings.check({ ...input, paymentOutcome: 'approve' })
    await this.bookings.keep(input.holdId, input.segments.map((s) => s.offerId), PAYMENT_HOLD_MINUTES)

    // Earlier payment pages for these seats must not stay payable. One already paid cannot expire.
    const old = await this.db.query<{ session_id: string }>('SELECT session_id FROM pending_payments WHERE hold_id = $1', [input.holdId])
    await Promise.all(old.map((row) => stripe.expire(row.session_id).catch(() => undefined)))

    // Unfinished payments hold names and an email, so they are not kept.
    await this.db.query("DELETE FROM pending_payments WHERE created_at < now() - interval '2 days'")

    const web = this.config.corsOrigins[0]!
    const session = await stripe.create({
      email: input.email,
      items: segments.map((s) => ({ name: `SkyBook ${s.flightNumber} ${s.from} to ${s.to} (test)`, cents: s.priceCents })),
      expiresAt: Date.now() + PAGE_MINUTES * 60_000,
      successUrl: `${web}/book/paid?session_id={CHECKOUT_SESSION_ID}`,
      cancelUrl: `${web}/book`,
    })
    await this.db.query('INSERT INTO pending_payments (session_id, hold_id, data) VALUES ($1, $2, $3)', [session.id, input.holdId, JSON.stringify(input)])
    return { url: session.url }
  }

  async confirm({ sessionId, holdId }: z.infer<typeof confirmSchema>): Promise<BookingAccess> {
    const input = await this.pending(sessionId)
    // The session id is in the address bar, so the browser must also know its own hold.
    if (input.holdId !== holdId) throw new AppError('notFound', 404)
    return this.complete(await this.stripe.retrieve(sessionId), input)
  }

  async webhook(body: Buffer, signature: string) {
    let session: Session | undefined
    try {
      session = this.stripe.fromWebhook(body, signature)
    } catch {
      throw new AppError('invalid', 400)
    }
    if (session?.paid) {
      try {
        await this.complete(session, await this.pending(session.id))
      } catch (error) {
        // Refunded or unknown is final: an error answer would only make Stripe send it again.
        if (!(error instanceof AppError)) throw error
      }
    }
    return { received: true }
  }

  private async pending(sessionId: string): Promise<CheckoutInput> {
    const [row] = await this.db.query<{ data: CheckoutInput }>('SELECT data FROM pending_payments WHERE session_id = $1', [sessionId])
    if (!row) throw new AppError('notFound', 404)
    return row.data
  }

  /** Safe to call from the browser and the webhook together: a hold is only ever booked once. */
  private async complete(session: Session, input: CheckoutInput): Promise<BookingAccess> {
    if (!session.paid) throw new AppError('paymentPending', 409)
    try {
      return await this.bookings.book({ ...input, paymentOutcome: 'approve' }, session.paymentIntent)
    } catch (error) {
      // Paid but impossible to book: give the money back rather than keep it.
      if (!(error instanceof AppError)) throw error
      await this.stripe.refund(session.paymentIntent, input.expectedTotalCents, `unbooked-${session.id}`)
      throw new AppError('paymentRefunded', 409)
    }
  }
}

@Controller('payments')
export class PaymentController {
  constructor(@Inject(PaymentService) private readonly service: PaymentService) {}

  @Get()
  provider() {
    return { provider: this.service.provider }
  }

  @Post('checkout')
  @HttpCode(200)
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  start(@Body(new Validate(checkoutSchema)) body: CheckoutInput) {
    return this.service.start(body)
  }

  @Post('confirm')
  @HttpCode(200)
  confirm(@Body(new Validate(confirmSchema)) body: z.infer<typeof confirmSchema>) {
    return this.service.confirm(body)
  }

  @Post('webhook')
  @HttpCode(200)
  @SkipThrottle()
  webhook(@Req() request: RawBodyRequest<Request>, @Headers('stripe-signature') signature = '') {
    return this.service.webhook(request.rawBody ?? Buffer.alloc(0), signature)
  }
}
