import { CURRENCY } from '@skybook/shared'
import Stripe from 'stripe'
import type { Config } from './config'

export interface Session { id: string; paid: boolean; paymentIntent: string }

/** The few things this app asks of Stripe, so tests can stand in for it. */
export interface Gateway {
  create(order: { email: string; items: { name: string; cents: number }[]; expiresAt: number; successUrl: string; cancelUrl: string }): Promise<{ id: string; url: string }>
  retrieve(id: string): Promise<Session>
  expire(id: string): Promise<void>
  /** The key makes a repeated refund request pay out once. */
  refund(paymentIntent: string, cents: number, key: string): Promise<void>
  /** Returns the paid session named by a signed webhook, or nothing for other events. */
  fromWebhook(body: Buffer, signature: string): Session | undefined
}

export const GATEWAY = Symbol('gateway')

const toSession = (s: Stripe.Checkout.Session): Session => ({ id: s.id, paid: s.payment_status === 'paid', paymentIntent: String(s.payment_intent ?? '') })

export function createGateway({ STRIPE_SECRET_KEY, STRIPE_WEBHOOK_SECRET }: Config): Gateway | null {
  if (!STRIPE_SECRET_KEY) return null
  const stripe = new Stripe(STRIPE_SECRET_KEY, { timeout: 10_000 })
  return {
    async create({ email, items, expiresAt, successUrl, cancelUrl }) {
      const session = await stripe.checkout.sessions.create({
        mode: 'payment',
        customer_email: email,
        expires_at: Math.floor(expiresAt / 1000),
        line_items: items.map(({ name, cents }) => ({ quantity: 1, price_data: { currency: CURRENCY.toLowerCase(), unit_amount: cents, product_data: { name } } })),
        success_url: successUrl,
        cancel_url: cancelUrl,
      })
      return { id: session.id, url: session.url! }
    },
    retrieve: async (id) => toSession(await stripe.checkout.sessions.retrieve(id)),
    expire: async (id) => { await stripe.checkout.sessions.expire(id) },
    refund: async (paymentIntent, cents, key) => { await stripe.refunds.create({ payment_intent: paymentIntent, amount: cents }, { idempotencyKey: key }) },
    fromWebhook(body, signature) {
      if (!STRIPE_WEBHOOK_SECRET) return
      const event = stripe.webhooks.constructEvent(body, signature, STRIPE_WEBHOOK_SECRET)
      if (event.type === 'checkout.session.completed') return toSession(event.data.object)
    },
  }
}
