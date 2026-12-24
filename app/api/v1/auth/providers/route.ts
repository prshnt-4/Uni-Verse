import { NextResponse } from 'next/server';
import { hasGoogleOAuth, hasGitHubOAuth } from '@/lib/env';
import { checkUsernameAvailability } from '@/lib/services/profile.service';
import { getCurrentSession } from '@/lib/auth/session';
import { handleApiError } from '@/lib/api-response';
import { getRequestId } from '@/lib/logger';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const requestId = getRequestId(request.headers);
  try {
    const { searchParams } = new URL(request.url);
    const username = searchParams.get('username');

    if (username !== null) {
      const session = await getCurrentSession();
      const result = await checkUsernameAvailability(username, session?.userId);
      return NextResponse.json(result, { status: 200 });
    }

    return NextResponse.json(
      {
        providers: {
          google: hasGoogleOAuth(),
          github: hasGitHubOAuth(),
        },
      },
      { status: 200 }
    );
  } catch (error) {
    return handleApiError(error, requestId);
  }
}
