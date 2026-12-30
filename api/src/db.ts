import { PGlite } from '@electric-sql/pglite'
import pg from 'pg'

export interface Queryable {
  query<T>(sql: string, params?: unknown[]): Promise<T[]>
}

export interface Database extends Queryable {
  transaction<T>(work: (tx: Queryable) => Promise<T>): Promise<T>
  close(): Promise<void>
}

export const DATABASE = Symbol('database')

const SCHEMA = `
CREATE TABLE IF NOT EXISTS offers (
  id uuid PRIMARY KEY,
  data jsonb NOT NULL,
  expires_at timestamptz NOT NULL
);
-- One row per seat on one flight: the primary key is what stops a seat being sold twice.
CREATE TABLE IF NOT EXISTS seats (
  flight_key text NOT NULL,
  seat text NOT NULL,
  hold_id uuid NOT NULL,
  expires_at timestamptz,
  booking_reference text,
  PRIMARY KEY (flight_key, seat)
);
CREATE TABLE IF NOT EXISTS bookings (
  reference text PRIMARY KEY,
  hold_id uuid NOT NULL UNIQUE,
  last_name text NOT NULL,
  email text NOT NULL,
  data jsonb NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE bookings ADD COLUMN IF NOT EXISTS payment_intent text;
-- A booking waiting for Stripe to say it is paid.
-- Every payment page is kept, so money paid on an old one can still be booked or refunded.
CREATE TABLE IF NOT EXISTS pending_payments (
  session_id text PRIMARY KEY,
  hold_id uuid NOT NULL,
  data jsonb NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
`

export async function openDatabase(url: string | undefined, dataDir: string): Promise<Database> {
  if (url) {
    const pool = new pg.Pool({ connectionString: url })
    // A dropped idle connection (serverless databases sleep) must not stop the process.
    pool.on('error', (error) => console.error(`database connection: ${error.message}`))
    await pool.query(SCHEMA)
    return {
      query: async <T>(sql: string, params?: unknown[]) => (await pool.query(sql, params)).rows as T[],
      async transaction<T>(work: (tx: Queryable) => Promise<T>) {
        const client = await pool.connect()
        try {
          await client.query('BEGIN')
          const result = await work({ query: async <R>(sql: string, params?: unknown[]) => (await client.query(sql, params)).rows as R[] })
          await client.query('COMMIT')
          return result
        } catch (error) {
          await client.query('ROLLBACK')
          throw error
        } finally {
          client.release()
        }
      },
      close: () => pool.end(),
    }
  }
  const lite = new PGlite(dataDir)
  await lite.exec(SCHEMA)
  return {
    query: async <T>(sql: string, params?: unknown[]) => (await lite.query<T>(sql, params)).rows,
    transaction: <T>(work: (tx: Queryable) => Promise<T>) =>
      lite.transaction((tx) => work({ query: async <R>(sql: string, params?: unknown[]) => (await tx.query<R>(sql, params)).rows })),
    close: () => lite.close(),
  }
}
