import React from 'react';
import Link from 'next/link';
import { Compass, ArrowLeft } from 'lucide-react';

export default function NotFound() {
  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-6">
      <div className="max-w-md w-full bg-white rounded-3xl p-8 border border-borderBase shadow-float text-center space-y-4">
        <div className="w-14 h-14 rounded-2xl bg-lavender text-primary flex items-center justify-center mx-auto">
          <Compass className="w-7 h-7" />
        </div>
        <span className="inline-block text-[11px] font-bold px-3 py-1 rounded-full bg-lavender-light text-primary">
          404 • Page Not Found
        </span>
        <h1 className="text-2xl font-extrabold text-text-main">Lost in Uni-Verse</h1>
        <p className="text-[13px] text-text-secondary">
          The page you are looking for does not exist or may have been moved.
        </p>
        <div className="pt-2">
          <Link
            href="/"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-2xl bg-primary text-white text-[13px] font-bold shadow-soft hover:bg-primary-hover transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Dashboard</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
