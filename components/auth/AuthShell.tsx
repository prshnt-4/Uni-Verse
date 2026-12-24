'use client';

import React from 'react';
import Link from 'next/link';
import { Sparkles } from 'lucide-react';

interface AuthShellProps {
  title: string;
  subtitle: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
}

export function AuthShell({ title, subtitle, children, footer }: AuthShellProps) {
  return (
    <div className="min-h-screen bg-background text-text-main relative flex items-center justify-center p-4 sm:p-6 overflow-hidden">
      <div className="fixed top-10 left-10 w-72 h-72 rounded-full bg-lavender/80 blur-3xl pointer-events-none -z-10" />
      <div className="fixed bottom-12 right-10 w-96 h-96 rounded-full bg-pinkAccent-soft/70 blur-3xl pointer-events-none -z-10" />
      <div className="fixed top-1/2 left-1/3 w-80 h-80 rounded-full bg-blueAccent-soft/60 blur-3xl pointer-events-none -z-10" />

      <div className="w-full max-w-md space-y-5 animate-fade-in">
        <div className="text-center space-y-2">
          <Link
            href="/login"
            className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white border border-borderBase shadow-soft text-[12px] font-extrabold text-primary"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Uni-Verse</span>
          </Link>
          <h1 className="text-2xl sm:text-[28px] font-extrabold text-text-main tracking-tight">
            {title}
          </h1>
          <p className="text-[13px] text-text-secondary">{subtitle}</p>
        </div>

        <div className="bg-white rounded-3xl p-6 sm:p-7 border border-borderBase/80 shadow-card">
          {children}
        </div>

        {footer && <div className="text-center text-[12px] text-text-secondary">{footer}</div>}
      </div>
    </div>
  );
}
