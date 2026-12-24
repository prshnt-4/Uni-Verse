'use client';

import React from 'react';
import Link from 'next/link';
import { ChevronRight, FileText, BookOpen, Plus } from 'lucide-react';

export interface DashboardSubjectItem {
  id: string;
  code: string;
  name: string;
  instructor: string;
  syllabusProgressPct: number;
  filesCount: number;
  weeklyHoursLogged: number;
  targetWeeklyHours: number;
}

interface ClassCardsProps {
  subjects: DashboardSubjectItem[];
}

export function ClassCards({ subjects }: ClassCardsProps) {
  const featured = subjects.slice(0, 3);

  const cardThemes = [
    {
      bg: 'bg-gradient-to-br from-[#4A69A8] to-[#6F91D5]',
      badge: 'bg-white/20 text-white',
    },
    {
      bg: 'bg-gradient-to-br from-[#53478F] to-[#7E70BD]',
      badge: 'bg-white/20 text-white',
    },
    {
      bg: 'bg-gradient-to-br from-[#D98276] to-[#F3AFA5]',
      badge: 'bg-white/20 text-white',
    },
  ];

  return (
    <div className="space-y-3.5">
      <div className="flex items-center justify-between">
        <h3 className="text-[15px] font-bold text-text-main">Classes &amp; Subjects</h3>
        <Link
          href="/study"
          className="inline-flex items-center gap-1 text-[12px] font-semibold text-primary hover:text-primary-dark transition-colors"
        >
          <span>View All</span>
          <ChevronRight className="w-3.5 h-3.5" />
        </Link>
      </div>

      {featured.length === 0 ? (
        <div className="rounded-2xl bg-white border border-dashed border-borderBase p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-lavender text-primary flex items-center justify-center shrink-0">
              <BookOpen className="w-5 h-5" />
            </div>
            <div>
              <p className="text-[13px] font-bold text-text-main">No subjects added yet</p>
              <p className="text-[11px] text-text-secondary">
                Create your semester courses to track syllabus progress, weekly study hours, and assignments.
              </p>
            </div>
          </div>
          <Link
            href="/study"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary text-white text-[12px] font-bold hover:bg-primary-hover shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Subject</span>
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 sm:gap-4">
          {featured.map((subj, idx) => {
            const theme = cardThemes[idx % cardThemes.length];
            return (
              <Link
                href="/study"
                key={subj.id}
                className={`rounded-2xl p-4 sm:p-5 ${theme.bg} shadow-soft hover:shadow-card hover:-translate-y-0.5 transition-all duration-200 flex flex-col justify-between text-white relative overflow-hidden min-h-[140px]`}
              >
                <div className="absolute -right-6 -bottom-6 w-24 h-24 rounded-full bg-white/10 blur-xl pointer-events-none" />

                <div>
                  <div className="flex items-center justify-between">
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${theme.badge}`}>
                      {subj.code}
                    </span>
                    <span className="text-[11px] font-bold text-white/90">
                      {subj.syllabusProgressPct}% Done
                    </span>
                  </div>

                  <h4 className="text-[14px] font-bold mt-2.5 leading-snug line-clamp-1">
                    {subj.name}
                  </h4>

                  <p className="text-[11px] text-white/80 mt-1">
                    {subj.weeklyHoursLogged}h / {subj.targetWeeklyHours}h this week
                  </p>
                </div>

                <div className="mt-4 pt-2.5 border-t border-white/20 flex items-center justify-between text-[11px] text-white/90">
                  <span className="flex items-center gap-1">
                    <FileText className="w-3 h-3" />
                    <span>{subj.filesCount} Files</span>
                  </span>
                  <span className="truncate max-w-[130px]">
                    {subj.instructor || 'Self-study'}
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
