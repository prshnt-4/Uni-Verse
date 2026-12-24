import { prisma } from '@/lib/db';
import { AppError, handleApiError } from '@/lib/api-response';
import { getRequestId } from '@/lib/logger';
import { generateUserIcsFeed } from '@/lib/services/study-calendar.service';

export async function GET(request: Request) {
  const requestId = getRequestId(request.headers);
  try {
    const { searchParams } = new URL(request.url);
    const token = searchParams.get('token')?.trim();
    if (!token) {
      throw new AppError(401, 'MISSING_FEED_TOKEN', 'Calendar feed token is required');
    }

    const user = await prisma.user.findUnique({
      where: { calendarFeedToken: token },
      select: { id: true },
    });
    if (!user) {
      throw new AppError(401, 'INVALID_FEED_TOKEN', 'Invalid calendar feed token');
    }

    const ics = await generateUserIcsFeed(user.id);
    return new Response(ics, {
      status: 200,
      headers: {
        'Content-Type': 'text/calendar; charset=utf-8',
        'Content-Disposition': 'inline; filename="uni-verse-schedule.ics"',
        'Cache-Control': 'no-store',
      },
    });
  } catch (error) {
    return handleApiError(error, requestId);
  }
}
