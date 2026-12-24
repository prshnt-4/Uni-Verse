'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { User, Mail, Lock, AtSign, CheckCircle2, AlertCircle, UserPlus } from 'lucide-react';
import { AuthShell } from '@/components/auth/AuthShell';

export default function RegisterPage() {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [usernameStatus, setUsernameStatus] = useState<'idle' | 'checking' | 'available' | 'taken'>(
    'idle'
  );
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [registered, setRegistered] = useState<{
    email: string;
    devVerificationUrl?: string;
  } | null>(null);

  useEffect(() => {
    const clean = username.trim().toLowerCase();
    if (clean.length < 3) {
      setUsernameStatus('idle');
      return;
    }

    setUsernameStatus('checking');
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(
          `/api/v1/auth/providers?username=${encodeURIComponent(clean)}`
        );
        const data = await res.json();
        setUsernameStatus(data.available ? 'available' : 'taken');
      } catch {
        setUsernameStatus('idle');
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [username]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      const res = await fetch('/api/v1/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fullName, email, username, password }),
      });
      const data = await res.json();

      if (!res.ok) {
        setError(data?.error?.message || 'Registration failed');
        return;
      }

      setRegistered({
        email,
        devVerificationUrl: data.devVerificationUrl,
      });
    } catch {
      setError('Unable to reach server. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  if (registered) {
    return (
      <AuthShell
        title="Verify your email"
        subtitle="One quick step before entering your workspace"
      >
        <div className="space-y-4 text-center">
          <div className="w-12 h-12 rounded-2xl bg-[#E5F5EC] text-success flex items-center justify-center mx-auto">
            <CheckCircle2 className="w-6 h-6" />
          </div>
          <p className="text-[13px] text-text-secondary leading-relaxed">
            We sent a verification link to <strong className="text-text-main">{registered.email}</strong>.
            Open the link to activate your account and launch onboarding.
          </p>

          {registered.devVerificationUrl && (
            <div className="p-3.5 rounded-2xl bg-lavender-light border border-lavender text-left space-y-2">
              <p className="text-[11px] font-bold text-primary uppercase tracking-wider">
                Local Development Preview
              </p>
              <Link
                href={registered.devVerificationUrl.replace(/^https?:\/\/[^/]+/, '')}
                className="inline-flex w-full items-center justify-center py-2 px-4 rounded-xl bg-primary text-white text-[12px] font-bold hover:bg-primary-hover transition-colors"
              >
                Verify Email Now
              </Link>
            </div>
          )}

          <Link
            href="/login"
            className="inline-block text-[12px] font-bold text-primary hover:underline"
          >
            Return to Sign In
          </Link>
        </div>
      </AuthShell>
    );
  }

  return (
    <AuthShell
      title="Create your Uni-Verse"
      subtitle="Plan smarter, build together, and track your academic journey"
      footer={
        <>
          Already have an account?{' '}
          <Link href="/login" className="font-bold text-primary hover:underline">
            Sign in
          </Link>
        </>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-3.5">
        {error && (
          <div className="p-3 rounded-2xl bg-pinkAccent-soft/70 border border-pinkAccent text-[12px] text-pinkAccent-dark flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <div>
          <label htmlFor="reg-name" className="text-[12px] font-semibold text-text-secondary block mb-1">
            Full Name
          </label>
          <div className="relative">
            <User className="w-4 h-4 absolute left-3.5 top-3 text-text-muted" />
            <input
              id="reg-name"
              type="text"
              required
              minLength={2}
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Maya Patel"
              className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-borderBase text-[13px] focus:outline-none focus:ring-2 focus:ring-primary/20"
            />
          </div>
        </div>

        <div>
          <label htmlFor="reg-username" className="text-[12px] font-semibold text-text-secondary block mb-1">
            Username
          </label>
          <div className="relative">
            <AtSign className="w-4 h-4 absolute left-3.5 top-3 text-text-muted" />
            <input
              id="reg-username"
              type="text"
              required
              minLength={3}
              maxLength={30}
              value={username}
              onChange={(e) => setUsername(e.target.value.toLowerCase().replace(/[^a-z0-9_-]/g, ''))}
              placeholder="mayapatel"
              className="w-full pl-10 pr-24 py-2.5 rounded-xl border border-borderBase text-[13px] focus:outline-none focus:ring-2 focus:ring-primary/20"
            />
            {usernameStatus !== 'idle' && (
              <span
                className={`absolute right-3 top-2.5 text-[10px] font-bold px-2 py-0.5 rounded-full ${
                  usernameStatus === 'available'
                    ? 'bg-[#E5F5EC] text-success'
                    : usernameStatus === 'taken'
                    ? 'bg-pinkAccent-soft text-pinkAccent-dark'
                    : 'bg-lavender-light text-text-muted'
                }`}
              >
                {usernameStatus === 'checking'
                  ? 'Checking...'
                  : usernameStatus === 'available'
                  ? 'Available'
                  : 'Unavailable'}
              </span>
            )}
          </div>
        </div>

        <div>
          <label htmlFor="reg-email" className="text-[12px] font-semibold text-text-secondary block mb-1">
            Email Address
          </label>
          <div className="relative">
            <Mail className="w-4 h-4 absolute left-3.5 top-3 text-text-muted" />
            <input
              id="reg-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="maya@mit.edu"
              className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-borderBase text-[13px] focus:outline-none focus:ring-2 focus:ring-primary/20"
            />
          </div>
        </div>

        <div>
          <label htmlFor="reg-password" className="text-[12px] font-semibold text-text-secondary block mb-1">
            Password
          </label>
          <div className="relative">
            <Lock className="w-4 h-4 absolute left-3.5 top-3 text-text-muted" />
            <input
              id="reg-password"
              type="password"
              required
              minLength={10}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="At least 10 chars, letter + number"
              className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-borderBase text-[13px] focus:outline-none focus:ring-2 focus:ring-primary/20"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={submitting || usernameStatus === 'taken'}
          className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-primary text-white text-[13px] font-bold shadow-soft hover:bg-primary-hover transition-colors disabled:opacity-60"
        >
          <UserPlus className="w-4 h-4" />
          <span>{submitting ? 'Creating account...' : 'Create Account'}</span>
        </button>
      </form>
    </AuthShell>
  );
}
