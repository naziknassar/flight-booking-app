import { ConsoleLogger, Controller, Get, Module, type DynamicModule } from '@nestjs/common'
import { APP_FILTER, APP_GUARD, NestFactory } from '@nestjs/core'
import type { NestExpressApplication } from '@nestjs/platform-express'
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler'
import helmet from 'helmet'
import { BookingController, BookingService } from './bookings'
import { CONFIG, type Config } from './config'
import { DATABASE, type Database } from './db'
import { ErrorFilter } from './errors'
import { createGateway, GATEWAY, type Gateway } from './gateway'
import { PaymentController, PaymentService } from './payments'
import { SearchController, SearchService } from './search'
import { createSuppliers, SUPPLIERS, type Supplier } from './suppliers'

@Controller('health')
class HealthController {
  @Get()
  health() {
    return { ok: true }
  }
}

export interface AppOptions { config: Config; db: Database; suppliers?: Supplier[]; gateway?: Gateway | null }

@Module({})
class AppModule {
  static with({ config, db, suppliers, gateway = createGateway(config) }: AppOptions): DynamicModule {
    return {
      module: AppModule,
      imports: [ThrottlerModule.forRoot({
        throttlers: [{ ttl: 60_000, limit: 120 }],
        // Behind a proxy every visitor shares its address, so read the real one from the header.
        getTracker: (req) => String((config.CLIENT_IP_HEADER && req['headers'][config.CLIENT_IP_HEADER]) || req['ip']),
      })],
      controllers: [HealthController, SearchController, BookingController, PaymentController],
      providers: [
        { provide: CONFIG, useValue: config },
        { provide: DATABASE, useValue: db },
        { provide: SUPPLIERS, useValue: suppliers ?? createSuppliers(config) },
        { provide: APP_GUARD, useClass: ThrottlerGuard },
        { provide: APP_FILTER, useClass: ErrorFilter },
        SearchService,
        { provide: GATEWAY, useValue: gateway },
        BookingService,
        PaymentService,
      ],
    }
  }
}

export async function createApp(options: AppOptions) {
  // One JSON object per line in production, so logs can be searched.
  const logger = new ConsoleLogger({ json: options.config.NODE_ENV === 'production', logLevels: ['error', 'warn'] })
  const app = await NestFactory.create<NestExpressApplication>(AppModule.with(options), { logger, abortOnError: false, rawBody: true })
  app.use(helmet())
  app.useBodyParser('json', { limit: '20kb' })
  app.enableCors({ origin: options.config.corsOrigins })
  app.setGlobalPrefix('api')
  return app
}
