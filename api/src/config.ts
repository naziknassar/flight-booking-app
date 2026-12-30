import { randomBytes } from 'node:crypto'
import { z } from 'zod'

const schema = z.object({
  NODE_ENV: z.string().default('development'),
  PORT: z.coerce.number().default(3001),
  DATABASE_URL: z.string().optional(),
  // Folder for the embedded database. "memory://" keeps nothing.
  DATA_DIR: z.string().default('.data'),
  APP_SECRET: z.string().min(32).optional(),
  CORS_ORIGIN: z.string().default('http://localhost:3000'),
  CLIENT_IP_HEADER: z.string().optional(),
  DUFFEL_ACCESS_TOKEN: z.string().optional(),
  // Test keys only: this demo must never be able to take real money.
  STRIPE_SECRET_KEY: z.string().regex(/^(sk|rk)_test_/, 'only Stripe test keys are allowed').optional(),
  STRIPE_WEBHOOK_SECRET: z.string().optional(),
  // How long a slow flight source may take before the search goes on without it.
  SUPPLIER_TIMEOUT_MS: z.coerce.number().default(4000),
})

export function readConfig(env: NodeJS.ProcessEnv = process.env) {
  const values = schema.parse(Object.fromEntries(Object.entries(env).filter(([, v]) => v !== '')))
  if (values.NODE_ENV === 'production' && !(values.APP_SECRET && values.DATABASE_URL))
    throw new Error('APP_SECRET and DATABASE_URL are required in production')
  return {
    ...values,
    APP_SECRET: values.APP_SECRET ?? randomBytes(32).toString('hex'),
    corsOrigins: values.CORS_ORIGIN.split(',').map((o) => o.trim()),
  }
}

export type Config = ReturnType<typeof readConfig>
export const CONFIG = Symbol('config')
