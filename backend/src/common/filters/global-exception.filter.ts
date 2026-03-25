import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { FastifyReply, FastifyRequest } from 'fastify';

/**
 * Unified exception filter.
 *
 * Handles:
 *   1. NestJS HttpException (validation errors, guards, manual throws)
 *   2. Prisma known request errors (constraint violations, not-found)
 *   3. Everything else → 500 with sanitised message
 *
 * All error responses share this envelope:
 * {
 *   success: false,
 *   statusCode: number,
 *   error: string,
 *   message: string | string[],
 *   timestamp: string,
 *   path: string
 * }
 */
@Catch()
export class GlobalExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(GlobalExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const reply = ctx.getResponse<FastifyReply>();
    const request = ctx.getRequest<FastifyRequest>();

    const { status, message, error } = this.resolve(exception);

    // Log 5xx errors with full stack; 4xx at warn level
    if (status >= 500) {
      this.logger.error(
        `[${request.method}] ${request.url} → ${status}`,
        exception instanceof Error ? exception.stack : String(exception),
      );
    } else {
      this.logger.warn(`[${request.method}] ${request.url} → ${status}: ${message}`);
    }

    reply.status(status).send({
      success: false,
      statusCode: status,
      error,
      message,
      timestamp: new Date().toISOString(),
      path: request.url,
    });
  }

  // ── Resolution logic ──────────────────────────────────────────────────────

  private resolve(exception: unknown): {
    status: number;
    message: string | string[];
    error: string;
  } {
    // 1. NestJS HTTP exceptions (most common)
    if (exception instanceof HttpException) {
      const status = exception.getStatus();
      const response = exception.getResponse();

      // ValidationPipe emits { message: string[], error: string }
      if (typeof response === 'object' && response !== null) {
        const r = response as Record<string, unknown>;
        return {
          status,
          message: (r['message'] as string | string[]) ?? exception.message,
          error: (r['error'] as string) ?? this.httpStatusText(status),
        };
      }

      return {
        status,
        message: typeof response === 'string' ? response : exception.message,
        error: this.httpStatusText(status),
      };
    }

    // 2. Prisma known client errors
    if (exception instanceof Prisma.PrismaClientKnownRequestError) {
      return this.handlePrismaError(exception);
    }

    // 3. Prisma validation errors (bad query shape — developer error)
    if (exception instanceof Prisma.PrismaClientValidationError) {
      return {
        status: HttpStatus.BAD_REQUEST,
        message: 'Database query validation failed',
        error: 'Bad Request',
      };
    }

    // 4. Unknown / unhandled
    return {
      status: HttpStatus.INTERNAL_SERVER_ERROR,
      message: 'An unexpected error occurred',
      error: 'Internal Server Error',
    };
  }

  private handlePrismaError(err: Prisma.PrismaClientKnownRequestError): {
    status: number;
    message: string;
    error: string;
  } {
    switch (err.code) {
      // Unique constraint violation
      case 'P2002': {
        const fields = (err.meta?.target as string[])?.join(', ') ?? 'field';
        return {
          status: HttpStatus.CONFLICT,
          message: `A record with this ${fields} already exists`,
          error: 'Conflict',
        };
      }
      // Record not found (used by update/delete on non-existent rows)
      case 'P2025':
        return {
          status: HttpStatus.NOT_FOUND,
          message: (err.meta?.cause as string) ?? 'Record not found',
          error: 'Not Found',
        };
      // Foreign key constraint failed
      case 'P2003':
        return {
          status: HttpStatus.BAD_REQUEST,
          message: 'Related record does not exist',
          error: 'Bad Request',
        };
      // Required field missing
      case 'P2011':
        return {
          status: HttpStatus.BAD_REQUEST,
          message: 'A required field is missing',
          error: 'Bad Request',
        };
      // Value too long for column
      case 'P2000':
        return {
          status: HttpStatus.BAD_REQUEST,
          message: 'A provided value is too long',
          error: 'Bad Request',
        };
      default:
        this.logger.error(`Unhandled Prisma error ${err.code}`, err.stack);
        return {
          status: HttpStatus.INTERNAL_SERVER_ERROR,
          message: 'A database error occurred',
          error: 'Internal Server Error',
        };
    }
  }

  private httpStatusText(status: number): string {
    return HttpStatus[status] ?? 'Error';
  }
}
