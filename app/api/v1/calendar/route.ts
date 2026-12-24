import { NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth/session';
import { AppError, handleApiError } from '@/lib/api-response';
import { getRequestId } from '@/lib/logger';
import { getCalendarRange } from '@/lib/services/study-calendar.service';

export async function GET(request: Request) {
  const requestId = getRequestId(request.headers);
  try {
    const session = await requireAuth();
    const { searchParams } = new URL(request.url);
    const now = new Date();
    const defaultFrom = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
    const defaultTo = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 0, 23, 59, 59, 999));

    const fromRaw = searchParams.get('from');
    const toRaw = searchParams.get('to');
    const from = fromRaw ? new Date(fromRaw) : defaultFrom;
    const to = toRaw ? new Date(toRaw) : defaultTo;

    if (Number.isNaN(from.getTime()) || Number.isNaN(to.getTime())) {
      throw new AppError(400, 'INVALID_DATE_RANGE', 'Valid ISO from and to dates are required');
    }

    const data = await getCalendarRange(session.userId, from, to);
    return NextResponse.json(data, { status: 200 });
  } catch (error) {
    return handleApiError(error, requestId);
  }
}
