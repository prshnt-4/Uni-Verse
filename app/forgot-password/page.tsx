'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Mail, CheckCircle2, AlertCircle } from 'lucide-react';
import { AuthShell } from '@/components/auth/AuthShell';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [devResetUrl, setDevResetUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch('/api/v1/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error?.message || 'Unable to process request');
        return;
      }
      setSubmitted(true);
      if (data.devResetUrl) {
        setDevResetUrl(data.devResetUrl);
      }
    } catch {
      setError('Unable to reach server.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell
      title="Reset password"
      subtitle="Enter your account email and we will send a reset link"
      footer={
        <Link href="/login" className="font-bold text-primary hover:underline">
          Back to Sign In
        </Link>
      }
    >
      {submitted ? (
        <div className="space-y-4 text-center">
          <CheckCircle2 className="w-10 h-10 text-success mx-auto" />
          <p className="text-[13px] text-text-secondary">
            If an account exists for <strong className="text-text-main">{email}</strong>, a
            password reset link has been sent (valid for 15 minutes).
          </p>
          {devResetUrl && (
            <Link
              href={devResetUrl.replace(/^https?:\/\/[^/]+/, '')}
              className="inline-block w-full py-2 px-4 rounded-xl bg-primary text-white text-[12px] font-bold"
            >
              Open Dev Password Reset Link
            </Link>
          )}
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div className="p-3 rounded-2xl bg-pinkAccent-soft/70 border border-pinkAccent text-[12px] text-pinkAccent-dark flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}
          <div>
            <label htmlFor="forgot-email" className="text-[12px] font-semibold text-text-secondary block mb-1">
              Email Address
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 absolute left-3.5 top-3 text-text-muted" />
              <input
                id="forgot-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@university.edu"
                className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-borderBase text-[13px] focus:outline-none focus:ring-2 focus:ring-primary/20"
              />
            </div>
          </div>
          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 px-4 rounded-xl bg-primary text-white text-[13px] font-bold shadow-soft hover:bg-primary-hover transition-colors disabled:opacity-60"
          >
            {loading ? 'Sending...' : 'Send Reset Link'}
          </button>
        </form>
      )}
    </AuthShell>
  );
}
