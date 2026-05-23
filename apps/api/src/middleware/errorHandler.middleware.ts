 import type { Request, Response, NextFunction } from 'express';
import { AppError, ValidationError } from '../errors/AppError.js';

// Catches every error thrown anywhere in the app
// Formats it into the standard { error, code, requestId } shape
// Never leaks stack traces to the client in production
export function errorHandler(
  err: unknown,
  req: Request,
  res: Response,
  _next: NextFunction
): void {
  const requestId =
    (req.headers['x-request-id'] as string | undefined) ?? 'unknown';

  // Validation errors include a fields object
  if (err instanceof ValidationError) {
    res.status(422).json({
      error: err.message,
      code: err.code,
      requestId,
      data: { fields: err.fields },
    });
    return;
  }

  // All other known app errors
  if (err instanceof AppError) {
    res.status(err.status).json({
      error: err.message,
      code: err.code,
      requestId,
    });
    return;
  }

  // Unknown error — log it server side, return generic 500
  console.error('[unhandled error]', {
    requestId,
    error: err instanceof Error ? err.message : String(err),
    stack: err instanceof Error ? err.stack : undefined,
    stack:
      process.env['NODE_ENV'] !== 'production'
        ? err instanceof Error
          ? err.stack
          : undefined
        : '[redacted]',
  });

  res.status(500).json({
    error: 'An internal error occurred',
    code: 'INTERNAL_ERROR',
    requestId,
  });
}
