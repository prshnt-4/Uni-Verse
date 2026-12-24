import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { requireAuth } from '@/lib/auth/session';
import { handleApiError } from '@/lib/api-response';
import { getRequestId } from '@/lib/logger';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const requestId = getRequestId(request.headers);
  try {
    await requireAuth();
    const [universities, skills] = await Promise.all([
      prisma.university.findMany({
        orderBy: { name: 'asc' },
        include: {
          departments: {
            orderBy: { name: 'asc' },
          },
        },
      }),
      prisma.skill.findMany({
        orderBy: [{ category: 'asc' }, { name: 'asc' }],
      }),
    ]);

    return NextResponse.json({ universities, skills }, { status: 200 });
  } catch (error) {
    return handleApiError(error, requestId);
  }
}
