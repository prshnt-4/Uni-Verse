import React from 'react';

export default function Loading() {
  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-6">
      <div className="flex flex-col items-center gap-3">
        <div className="w-10 h-10 rounded-2xl bg-primary/15 border-2 border-primary/30 border-t-primary animate-spin" />
        <p className="text-[12px] font-semibold text-text-secondary">Loading Uni-Verse...</p>
      </div>
    </div>
  );
}
