import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { env, hasGoogleOAuth, hasGitHubOAuth } from '@/lib/env';
import { completeOAuthLogin } from '@/lib/services/auth.service';
import { getSessionCookieOptions, SESSION_COOKIE_NAME } from '@/lib/auth/session';
import { AppError } from '@/lib/api-response';
import { logger, getRequestId } from '@/lib/logger';

export const dynamic = 'force-dynamic';

export async function GET(
  request: Request,
  { params }: { params: { provider: string } }
) {
  const requestId = getRequestId(request.headers);
  const provider = params.provider.toLowerCase();

  try {
    const { searchParams } = new URL(request.url);
    const code = searchParams.get('code');
    const state = searchParams.get('state');
    const savedState = cookies().get('universe_oauth_state')?.value;

    if (!code || !state || !savedState || state !== savedState) {
      throw new AppError(400, 'INVALID_OAUTH_STATE', 'Invalid OAuth callback state');
    }

    const redirectUri = `${env.NEXT_PUBLIC_APP_URL}/api/v1/auth/oauth/${provider}/callback`;
    let profile: {
      providerAccountId: string;
      email: string;
      fullName: string;
      avatarUrl?: string;
    };

    if (provider === 'google') {
      if (!hasGoogleOAuth()) throw new AppError(501, 'OAUTH_NOT_CONFIGURED', 'Google OAuth disabled');
      const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
          code,
          client_id: env.GOOGLE_CLIENT_ID,
          client_secret: env.GOOGLE_CLIENT_SECRET,
          redirect_uri: redirectUri,
          grant_type: 'authorization_code',
        }),
      });
      const tokenData = await tokenRes.json();
      if (!tokenRes.ok || !tokenData.access_token) {
        throw new AppError(401, 'OAUTH_TOKEN_ERROR', 'Failed to exchange Google OAuth code');
      }
      const userRes = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
        headers: { Authorization: `Bearer ${tokenData.access_token}` },
      });
      const userInfo = await userRes.json();
      if (!userInfo.email || !userInfo.sub) {
        throw new AppError(400, 'OAUTH_PROFILE_ERROR', 'Google profile missing required email');
      }
      profile = {
        providerAccountId: String(userInfo.sub),
        email: String(userInfo.email),
        fullName: String(userInfo.name || userInfo.email.split('@')[0]),
        avatarUrl: typeof userInfo.picture === 'string' ? userInfo.picture : undefined,
      };
    } else if (provider === 'github') {
      if (!hasGitHubOAuth()) throw new AppError(501, 'OAUTH_NOT_CONFIGURED', 'GitHub OAuth disabled');
      const tokenRes = await fetch('https://github.com/login/oauth/access_token', {
        method: 'POST',
        headers: {
          Accept: 'application/json',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          client_id: env.GITHUB_CLIENT_ID,
          client_secret: env.GITHUB_CLIENT_SECRET,
          code,
          redirect_uri: redirectUri,
        }),
      });
      const tokenData = await tokenRes.json();
      if (!tokenRes.ok || !tokenData.access_token) {
        throw new AppError(401, 'OAUTH_TOKEN_ERROR', 'Failed to exchange GitHub OAuth code');
      }
      const userRes = await fetch('https://api.github.com/user', {
        headers: { Authorization: `Bearer ${tokenData.access_token}` },
      });
      const userInfo = await userRes.json();
      let email: string | undefined = userInfo.email;
      if (!email) {
        const emailsRes = await fetch('https://api.github.com/user/emails', {
          headers: { Authorization: `Bearer ${tokenData.access_token}` },
        });
        const emails = await emailsRes.json();
        const primary = Array.isArray(emails)
          ? emails.find((e: { primary?: boolean; verified?: boolean; email?: string }) => e.primary && e.verified)
          : null;
        email = primary?.email;
      }
      if (!email || !userInfo.id) {
        throw new AppError(400, 'OAUTH_PROFILE_ERROR', 'GitHub account must have a verified email');
      }
      profile = {
        providerAccountId: String(userInfo.id),
        email,
        fullName: String(userInfo.name || userInfo.login || 'Uni-Verse Student'),
        avatarUrl: typeof userInfo.avatar_url === 'string' ? userInfo.avatar_url : undefined,
      };
    } else {
      throw new AppError(400, 'UNSUPPORTED_PROVIDER', 'Unsupported OAuth provider');
    }

    const { sessionData } = await completeOAuthLogin(
      {
        provider: provider as 'google' | 'github',
        ...profile,
      },
      request.headers
    );

    const response = NextResponse.redirect(new URL('/', env.NEXT_PUBLIC_APP_URL));
    response.cookies.set(
      SESSION_COOKIE_NAME,
      sessionData.rawToken,
      getSessionCookieOptions(sessionData.expiresAt)
    );
    response.cookies.delete('universe_oauth_state');
    return response;
  } catch (error) {
    logger.warn({ err: error, requestId, provider }, 'OAuth callback failed');
    return NextResponse.redirect(new URL('/login?error=oauth_failed', env.NEXT_PUBLIC_APP_URL));
  }
}
