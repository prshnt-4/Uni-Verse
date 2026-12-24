'use client';

import React, { useEffect, useState, Suspense } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { CheckCircle2, AlertCircle, Loader2 } from 'lucide-react';
import { AuthShell } from '@/components/auth/AuthShell';

function VerifyEmailContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get('token');
  const [status, setStatus] = useState<'verifying' | 'success' | 'error'>(
    token ? 'verifying' : 'error'
  );
  const [message, setMessage] = useState(
    token ? 'Verifying your email address...' : 'Missing verification token.'
  );

  useEffect(() => {
    if (!token) return;
    let active = true;

    fetch('/api/v1/auth/verify-email', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token }),
    })
      .then(async (res) => {
        const data = await res.json();
        if (!active) return;
        if (!res.ok) {
          setStatus('error');
          setMessage(data?.error?.message || 'Verification failed.');
          return;
        }
        setStatus('success');
        setMessage('Email verified! Taking you to onboarding...');
        setTimeout(() => {
          const next = data.user?.profile?.onboardingCompleted ? '/' : '/onboarding';
          router.push(next);
          router.refresh();
        }, 900);
      })
      .catch(() => {
        if (!active) return;
        setStatus('error');
        setMessage('Network error while verifying email.');
      });

    return () => {
      active = false;
    };
  }, [token, router]);

  return (
    <AuthShell title="Email Verification" subtitle="Activating your Uni-Verse student account">
      <div className="text-center space-y-4 py-2">
        {status === 'verifying' && (
          <Loader2 className="w-10 h-10 text-primary animate-spin mx-auto" />
        )}
        {status === 'success' && (
          <CheckCircle2 className="w-10 h-10 text-success mx-auto" />
        )}
        {status === 'error' && (
          <AlertCircle className="w-10 h-10 text-pinkAccent-dark mx-auto" />
        )}
        <p className="text-[13px] font-medium text-text-main">{message}</p>
        {status === 'error' && (
          <Link
            href="/login"
            className="inline-block px-5 py-2 rounded-xl bg-primary text-white text-[12px] font-bold"
          >
            Go to Sign In
          </Link>
        )}
      </div>
    </AuthShell>
  );
}

export default function VerifyEmailPage() {
  return (
    <Suspense fallback={null}>
      <VerifyEmailContent />
    </Suspense>
  );
}
