import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { env, hasR2Storage } from '@/lib/env';
import { getRequestId, logger } from '@/lib/logger';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const requestId = getRequestId(request.headers);
  const startedAt = Date.now();

  try {
    await prisma.$queryRaw`SELECT 1`;
    return NextResponse.json(
      {
        status: 'ok',
        service: 'uni-verse',
        timestamp: new Date().toISOString(),
        latencyMs: Date.now() - startedAt,
        checks: {
          database: 'up',
          rateLimiter: env.REDIS_URL ? 'redis' : 'memory-fallback',
          storage: hasR2Storage() ? 'r2' : 'local-fallback',
        },
      },
      { status: 200 }
    );
  } catch (error) {
    logger.error({ err: error, requestId }, 'Health check failed');
    return NextResponse.json(
      {
        status: 'degraded',
        service: 'uni-verse',
        timestamp: new Date().toISOString(),
        checks: {
          database: 'down',
        },
      },
      { status: 503 }
    );
  }
}
