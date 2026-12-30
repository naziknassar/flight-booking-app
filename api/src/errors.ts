import { ArgumentsHost, Catch, ExceptionFilter, HttpException, Injectable, Logger, PipeTransform } from '@nestjs/common'
import type { ErrorCode } from '@skybook/shared'
import type { Response } from 'express'
import type { ZodType } from 'zod'

/** The API answers with codes; the wording lives in the web app. */
export class AppError extends HttpException {
  constructor(code: ErrorCode, status: number, details: Record<string, unknown> = {}) {
    super({ code, ...details }, status)
  }
}

@Injectable()
export class Validate<T> implements PipeTransform<unknown, T> {
  constructor(private readonly schema: ZodType<T>) {}
  transform(value: unknown): T {
    const parsed = this.schema.safeParse(value)
    if (!parsed.success)
      throw new AppError('invalid', 422, { fields: parsed.error.issues.map((i) => i.path.join('.')) })
    return parsed.data
  }
}

@Catch()
export class ErrorFilter implements ExceptionFilter {
  private readonly logger = new Logger('api')

  catch(error: unknown, host: ArgumentsHost) {
    const response = host.switchToHttp().getResponse<Response>()
    if (error instanceof AppError) return response.status(error.getStatus()).json(error.getResponse())
    const status = error instanceof HttpException ? error.getStatus() : 500
    if (status === 500) this.logger.error(error instanceof Error ? error.stack : String(error))
    const code: ErrorCode = status === 429 ? 'rateLimited' : status === 404 ? 'notFound' : status < 500 ? 'invalid' : 'server'
    return response.status(status).json({ code })
  }
}
