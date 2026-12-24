import { NextResponse } from 'next/server';
import { env, hasGoogleOAuth, hasGitHubOAuth } from '@/lib/env';
import { generateOpaqueToken } from '@/lib/auth/tokens';
import { handleApiError, AppError } from '@/lib/api-response';
import { getRequestId } from '@/lib/logger';

export const dynamic = 'force-dynamic';

export async function GET(
  request: Request,
  { params }: { params: { provider: string } }
) {
  const requestId = getRequestId(request.headers);
  try {
    const provider = params.provider.toLowerCase();
    const state = generateOpaqueToken(24);
    const redirectUri = `${env.NEXT_PUBLIC_APP_URL}/api/v1/auth/oauth/${provider}/callback`;

    let authUrl: string;

    if (provider === 'google') {
      if (!hasGoogleOAuth()) {
        throw new AppError(501, 'OAUTH_NOT_CONFIGURED', 'Google OAuth is not configured');
      }
      const query = new URLSearchParams({
        client_id: env.GOOGLE_CLIENT_ID,
        redirect_uri: redirectUri,
        response_type: 'code',
        scope: 'openid email profile',
        state,
        prompt: 'select_account',
      });
      authUrl = `https://accounts.google.com/o/oauth2/v2/auth?${query.toString()}`;
    } else if (provider === 'github') {
      if (!hasGitHubOAuth()) {
        throw new AppError(501, 'OAUTH_NOT_CONFIGURED', 'GitHub OAuth is not configured');
      }
      const query = new URLSearchParams({
        client_id: env.GITHUB_CLIENT_ID,
        redirect_uri: redirectUri,
        scope: 'read:user user:email',
        state,
      });
      authUrl = `https://github.com/login/oauth/authorize?${query.toString()}`;
    } else {
      throw new AppError(400, 'UNSUPPORTED_PROVIDER', 'Unsupported OAuth provider');
    }

    const response = NextResponse.redirect(authUrl);
    response.cookies.set('universe_oauth_state', state, {
      httpOnly: true,
      sameSite: 'lax',
      secure: env.NODE_ENV === 'production',
      path: '/',
      maxAge: 600,
    });
    return response;
  } catch (error) {
    return handleApiError(error, requestId);
  }
}
