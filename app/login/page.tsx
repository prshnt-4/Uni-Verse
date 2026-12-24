'use client';

import React, { useEffect, useState, Suspense } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Mail, Lock, LogIn, AlertCircle, CheckCircle2 } from 'lucide-react';
import { AuthShell } from '@/components/auth/AuthShell';

function sanitizeRedirect(raw: string | null): string {
  if (!raw || !raw.startsWith('/') || raw.startsWith('//')) {
    return '/';
  }
  return raw;
}

function LoginFormContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [errorCode, setErrorCode] = useState<string | null>(null);
  const [infoMessage, setInfoMessage] = useState<string | null>(null);
  const [devVerifyUrl, setDevVerifyUrl] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [providers, setProviders] = useState({ google: false, github: false });

  useEffect(() => {
    const oauthErr = searchParams.get('error');
    if (oauthErr === 'oauth_failed') {
      setError('Single sign-on could not be completed. Please try again or use email login.');
    }

    fetch('/api/v1/auth/providers')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.providers) setProviders(data.providers);
      })
      .catch(() => {});
  }, [searchParams]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setErrorCode(null);
    setInfoMessage(null);
    setSubmitting(true);

    try {
      const res = await fetch('/api/v1/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();

      if (!res.ok) {
        setError(data?.error?.message || 'Sign in failed');
        setErrorCode(data?.error?.code || null);
        return;
      }

      const target = data.user?.profile?.onboardingCompleted
        ? sanitizeRedirect(searchParams.get('redirect'))
        : '/onboarding';
      router.push(target);
      router.refresh();
    } catch {
      setError('Unable to reach server. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleResendVerification = async () => {
    if (!email) return;
    setInfoMessage(null);
    setDevVerifyUrl(null);
    try {
      const res = await fetch('/api/v1/auth/verify-email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();
      if (res.ok) {
        setInfoMessage('If that account needs verification, a fresh verification email has been sent.');
        if (data.devVerificationUrl) {
          setDevVerifyUrl(data.devVerificationUrl);
        }
      }
    } catch {
      setError('Could not resend verification email.');
    }
  };

  return (
    <AuthShell
      title="Welcome back"
      subtitle="Sign in to your Uni-Verse academic and project workspace"
      footer={
        <>
          Don&apos;t have an account?{' '}
          <Link href="/register" className="font-bold text-primary hover:underline">
            Create student account
          </Link>
        </>
      }
    >
      <form onSubmit={handleLogin} className="space-y-4">
        {error && (
          <div className="p-3 rounded-2xl bg-pinkAccent-soft/70 border border-pinkAccent text-[12px] text-pinkAccent-dark space-y-2">
            <div className="flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
            {errorCode === 'EMAIL_NOT_VERIFIED' && (
              <button
                type="button"
                onClick={handleResendVerification}
                className="text-[11px] font-bold underline text-primary"
              >
                Resend verification link
              </button>
            )}
          </div>
        )}

        {infoMessage && (
          <div className="p-3 rounded-2xl bg-[#E5F5EC] border border-success text-[12px] text-text-main space-y-1.5">
            <div className="flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-success shrink-0 mt-0.5" />
              <span>{infoMessage}</span>
            </div>
            {devVerifyUrl && (
              <Link href={devVerifyUrl} className="block text-[11px] font-bold text-primary underline">
                Open dev verification link
              </Link>
            )}
          </div>
        )}

        <div>
          <label htmlFor="login-email" className="text-[12px] font-semibold text-text-secondary block mb-1">
            Email Address
          </label>
          <div className="relative">
            <Mail className="w-4 h-4 absolute left-3.5 top-3 text-text-muted" />
            <input
              id="login-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@university.edu"
              className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-borderBase text-[13px] focus:outline-none focus:ring-2 focus:ring-primary/20"
            />
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between mb-1">
            <label htmlFor="login-password" className="text-[12px] font-semibold text-text-secondary">
              Password
            </label>
            <Link href="/forgot-password" className="text-[11px] font-bold text-primary hover:underline">
              Forgot password?
            </Link>
          </div>
          <div className="relative">
            <Lock className="w-4 h-4 absolute left-3.5 top-3 text-text-muted" />
            <input
              id="login-password"
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
              className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-borderBase text-[13px] focus:outline-none focus:ring-2 focus:ring-primary/20"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-primary text-white text-[13px] font-bold shadow-soft hover:bg-primary-hover transition-colors disabled:opacity-60"
        >
          <LogIn className="w-4 h-4" />
          <span>{submitting ? 'Signing in...' : 'Sign In'}</span>
        </button>

        {(providers.google || providers.github) && (
          <div className="pt-3 border-t border-borderBase/60 space-y-2">
            <p className="text-[11px] text-center text-text-muted font-medium">Or continue with</p>
            <div className="grid grid-cols-2 gap-2.5">
              {providers.google && (
                <a
                  href="/api/v1/auth/oauth/google"
                  className="py-2 px-3 rounded-xl border border-borderBase text-center text-[12px] font-bold text-text-main hover:bg-lavender-light transition-colors"
                >
                  Google
                </a>
              )}
              {providers.github && (
                <a
                  href="/api/v1/auth/oauth/github"
                  className="py-2 px-3 rounded-xl border border-borderBase text-center text-[12px] font-bold text-text-main hover:bg-lavender-light transition-colors"
                >
                  GitHub
                </a>
              )}
            </div>
          </div>
        )}
      </form>
    </AuthShell>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={null}>
      <LoginFormContent />
    </Suspense>
  );
}
