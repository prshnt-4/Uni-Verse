import { NextResponse } from 'next/server';
import { z, ZodError } from 'zod';
import { logger } from './logger';

const uuidSchema = z.string().uuid();

export function parseUuidParam(value: string, label = 'ID'): string {
  const parsed = uuidSchema.safeParse(value);
  if (!parsed.success) {
    throw new AppError(400, 'INVALID_ID', `Invalid ${label} format`);
  }
  return parsed.data;
}

export class AppError extends Error {
  status: number;
  code: string;
  details?: unknown;

  constructor(status: number, code: string, message: string, details?: unknown) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export function handleApiError(error: unknown, requestId?: string) {
  if (error instanceof AppError) {
    return NextResponse.json(
      {
        error: {
          code: error.code,
          message: error.message,
          ...(error.details ? { details: error.details } : {}),
        },
        ...(requestId ? { requestId } : {}),
      },
      { status: error.status }
    );
  }

  if (error instanceof ZodError) {
    return NextResponse.json(
      {
        error: {
          code: 'VALIDATION_ERROR',
          message: error.issues[0]?.message || 'Validation failed',
          details: error.issues.map((issue) => ({
            path: issue.path.join('.'),
            message: issue.message,
          })),
        },
        ...(requestId ? { requestId } : {}),
      },
      { status: 400 }
    );
  }

  logger.error({ err: error, requestId }, 'Unhandled API error');

  return NextResponse.json(
    {
      error: {
        code: 'INTERNAL_SERVER_ERROR',
        message: 'An unexpected server error occurred',
      },
      ...(requestId ? { requestId } : {}),
    },
    { status: 500 }
  );
}
