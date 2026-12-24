import { NextResponse } from 'next/server';
import { z } from 'zod';
import { requireAuth } from '@/lib/auth/session';
import { handleApiError, parseUuidParam } from '@/lib/api-response';
import { getRequestId } from '@/lib/logger';
import { logHabit } from '@/lib/services/routines-habits.service';

const logHabitBodySchema = z.object({
  delta: z.number().int().min(-10).max(10).default(1),
});

export async function POST(
  request: Request,
  { params }: { params: { id: string; date: string } }
) {
  const requestId = getRequestId(request.headers);
  try {
    const session = await requireAuth();
    const habitId = parseUuidParam(params.id, 'habit ID');
    const raw = await request.text();
    const body = raw ? JSON.parse(raw) : {};
    const parsed = logHabitBodySchema.parse(body);
    const result = await logHabit(session.userId, habitId, params.date, parsed.delta);
    return NextResponse.json(result, { status: 200 });
  } catch (error) {
    return handleApiError(error, requestId);
  }
}
