import {
  ExceptionFilter,
  Catch,
  ArgumentsHost,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { Request, Response } from 'express';
import { ErrorCodes } from '../constants/error-codes';
import { ApiErrorResponse } from '../interfaces/api-response.interface';

/**
 * Global exception filter — returns consistent { success, error, requestId } shape.
 * Without this, NestJS returns varying error formats and may leak stack traces in production.
 * Alternative: use a dedicated error-handling middleware per framework layer.
 */
@Catch()
export class GlobalExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(GlobalExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();

    const requestId =
      (request.headers['x-request-id'] as string) ||
      (request.headers['x-correlation-id'] as string) ||
      'unknown';

    let status = HttpStatus.INTERNAL_SERVER_ERROR;
    let code: string = ErrorCodes.INTERNAL_ERROR;
    let message = 'An unexpected error occurred';

    if (exception instanceof HttpException) {
      status = exception.getStatus();
      const exceptionResponse = exception.getResponse();

      if (typeof exceptionResponse === 'object' && exceptionResponse !== null) {
        const body = exceptionResponse as Record<string, unknown>;
        code = (body.code as string) || this.statusToCode(status);
        message = Array.isArray(body.message)
          ? body.message.join(', ')
          : (body.message as string) || exception.message;
      } else {
        message = exception.message;
        code = this.statusToCode(status);
      }
    }

    if (status >= 500) {
      this.logger.error(
        { requestId, err: exception instanceof Error ? exception.stack : exception },
        message,
      );
    }

    const errorResponse: ApiErrorResponse = {
      success: false,
      error: { code, message },
      requestId,
    };

    response.status(status).json(errorResponse);
  }

  private statusToCode(status: number): string {
    switch (status) {
      case HttpStatus.NOT_FOUND:
        return ErrorCodes.NOT_FOUND;
      case HttpStatus.UNAUTHORIZED:
        return ErrorCodes.UNAUTHORIZED;
      case HttpStatus.FORBIDDEN:
        return ErrorCodes.FORBIDDEN;
      case HttpStatus.CONFLICT:
        return ErrorCodes.CONFLICT;
      case HttpStatus.TOO_MANY_REQUESTS:
        return ErrorCodes.RATE_LIMIT_EXCEEDED;
      case HttpStatus.BAD_REQUEST:
        return ErrorCodes.VALIDATION_ERROR;
      default:
        return ErrorCodes.INTERNAL_ERROR;
    }
  }
}
