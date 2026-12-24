import { NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth/session';
import { handleApiError } from '@/lib/api-response';
import { getRequestId } from '@/lib/logger';
import { globalSearch } from '@/lib/services/dashboard-search.service';

export async function GET(request: Request) {
  const requestId = getRequestId(request.headers);
  try {
    const session = await requireAuth();
    const { searchParams } = new URL(request.url);
    const q = searchParams.get('q') || '';
    const results = await globalSearch(session.userId, q);
    return NextResponse.json(results, { status: 200 });
  } catch (error) {
    return handleApiError(error, requestId);
  }
}
