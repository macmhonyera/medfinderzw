import {
  CallHandler,
  ExecutionContext,
  Injectable,
  Logger,
  NestInterceptor,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { tap } from 'rxjs/operators';
import { FastifyRequest } from 'fastify';

/**
 * Logs every request with method, path, status code, and duration.
 *
 * Output example:
 *   GET /api/v1/search?query=Amoxicillin&lat=-17.83&lng=31.05  →  200  [47ms]
 */
@Injectable()
export class LoggingInterceptor implements NestInterceptor {
  private readonly logger = new Logger('HTTP');

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const req = context.switchToHttp().getRequest<FastifyRequest>();
    const { method, url } = req;
    const start = Date.now();

    return next.handle().pipe(
      tap({
        next: () => {
          const status = context.switchToHttp().getResponse().statusCode;
          const ms = Date.now() - start;
          this.logger.log(`${method} ${url}  →  ${status}  [${ms}ms]`);
        },
        error: () => {
          // Errors are logged in GlobalExceptionFilter; skip double-logging here.
        },
      }),
    );
  }
}
