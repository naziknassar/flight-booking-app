import { Controller, Get, Inject, Injectable, Logger, Query, Res } from '@nestjs/common'
import { Throttle } from '@nestjs/throttler'
import { departureTime, FARE_FAMILIES, searchSchema, type Offer, type SearchEvent, type SearchInput } from '@skybook/shared'
import { randomUUID } from 'node:crypto'
import type { Response } from 'express'
import { CONFIG, type Config } from './config'
import { DATABASE, type Database } from './db'
import { Validate } from './errors'
import { SUPPLIERS, type Quote, type Supplier } from './suppliers'

const OFFER_MINUTES = 20
const CACHE_MS = 60_000
const CACHE_LIMIT = 500

@Injectable()
export class SearchService {
  private readonly logger = new Logger('search')
  private readonly cache = new Map<string, { until: number; quotes: Promise<Quote[]> }>()

  constructor(
    @Inject(SUPPLIERS) private readonly suppliers: Supplier[],
    @Inject(DATABASE) private readonly db: Database,
    @Inject(CONFIG) private readonly config: Config,
  ) {}

  /** Asks every source at once and reports each as soon as it answers, or fails. */
  async search(input: SearchInput, onResult: (event: SearchEvent) => void): Promise<void> {
    await this.db.query('DELETE FROM offers WHERE expires_at < now() - interval \'1 day\'')
    await Promise.all(this.suppliers.map(async (supplier) => {
      try {
        const quotes = await this.quotes(supplier, input)
        const offers = await this.store(quotes.filter((q) => departureTime(q.departAt, q.from) > Date.now()))
        onResult({ source: supplier.name, status: 'ok', offers })
      } catch (error) {
        this.logger.warn(`${supplier.name} unavailable: ${error instanceof Error ? error.message : error}`)
        onResult({ source: supplier.name, status: 'unavailable', offers: [] })
      }
    }))
  }

  private quotes(supplier: Supplier, input: SearchInput): Promise<Quote[]> {
    const key = `${supplier.name}:${input.from}:${input.to}:${input.date}`
    const hit = this.cache.get(key)
    if (hit && hit.until > Date.now()) return hit.quotes
    const quotes = supplier.search(input, AbortSignal.timeout(this.config.SUPPLIER_TIMEOUT_MS))
    if (this.cache.size >= CACHE_LIMIT) this.cache.clear()
    this.cache.set(key, { until: Date.now() + CACHE_MS, quotes })
    quotes.catch(() => this.cache.delete(key))
    return quotes
  }

  /** Offers are kept on the server, so a price can never be changed by the browser. */
  private async store(quotes: Quote[]): Promise<Offer[]> {
    const expiresAt = new Date(Date.now() + OFFER_MINUTES * 60_000).toISOString()
    const offers = quotes.map(({ adultCents, ...flight }) => ({
      ...flight,
      id: randomUUID(),
      expiresAt,
      fares: FARE_FAMILIES.map((family) => ({ family, adultCents: adultCents[family] })),
    }))
    if (offers.length)
      await this.db.query(
        `INSERT INTO offers (id, data, expires_at)
         SELECT (o->>'id')::uuid, o, (o->>'expiresAt')::timestamptz FROM jsonb_array_elements($1::jsonb) AS o`,
        [JSON.stringify(offers)],
      )
    return offers
  }
}

@Controller('search')
export class SearchController {
  constructor(@Inject(SearchService) private readonly service: SearchService) {}

  @Get()
  @Throttle({ default: { limit: 30, ttl: 60_000 } })
  async search(@Query(new Validate(searchSchema)) input: SearchInput, @Res() response: Response) {
    response.setHeader('Content-Type', 'application/x-ndjson')
    response.setHeader('Cache-Control', 'no-store')
    await this.service.search(input, (event) => response.write(`${JSON.stringify(event)}\n`))
    response.end()
  }
}
