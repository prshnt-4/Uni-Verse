import { NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth/session';
import { handleApiError } from '@/lib/api-response';
import { getRequestId } from '@/lib/logger';
import { getDashboardSummary } from '@/lib/services/dashboard-search.service';

export async function GET(request: Request) {
  const requestId = getRequestId(request.headers);
  try {
    const session = await requireAuth();
    const summary = await getDashboardSummary(session.userId);
    return NextResponse.json(summary, { status: 200 });
  } catch (error) {
    return handleApiError(error, requestId);
  }
}
