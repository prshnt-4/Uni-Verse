'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { CalendarClock, CheckCircle2, Clock, MapPin, Sparkles, ArrowRight } from 'lucide-react';
import { formatTimeGreeting, getCurrentTimeFormatted } from '@/lib/utils';
import { HeroTendingIllustration } from '../illustrations/Illustrations';

interface NextUpInfo {
  event: {
    id: string;
    title: string;
    startsAt: string;
    locationRoom?: string | null;
    category?: string;
  } | null;
  deadline: {
    id: string;
    title: string;
    dueAt: string;
    priority: string;
  } | null;
}

interface WelcomeHeroProps {
  completedTasksCount: number;
  remainingTasksCount: number;
  studyHoursToday: string;
  userName?: string;
  nextUp?: NextUpInfo;
}

export function WelcomeHero({
  completedTasksCount,
  remainingTasksCount,
  studyHoursToday = '0h',
  userName = 'Student',
  nextUp,
}: WelcomeHeroProps) {
  const [timeStr, setTimeStr] = useState<string>(() => getCurrentTimeFormatted());
  const [greetingInfo, setGreetingInfo] = useState(() => formatTimeGreeting());

  useEffect(() => {
    setTimeStr(getCurrentTimeFormatted());
    setGreetingInfo(formatTimeGreeting());
    const interval = setInterval(() => {
      setTimeStr(getCurrentTimeFormatted());
      setGreetingInfo(formatTimeGreeting());
    }, 60000);
    return () => clearInterval(interval);
  }, []);

  const nextEvent = nextUp?.event ?? null;
  const nextDeadline = nextUp?.deadline ?? null;

  return (
    <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-stretch">
      {/* Main Welcome Hero Card */}
      <div className="md:col-span-8 lg:col-span-9 bg-white rounded-2xl md:rounded-[26px] p-6 border border-borderBase/80 shadow-soft relative overflow-hidden flex flex-col justify-between">
        <div className="flex flex-wrap items-center justify-between gap-3 relative z-10">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-lavender text-primary text-[11px] font-semibold tracking-wide shadow-inner-soft">
            <span className="w-2 h-2 rounded-full bg-primary" />
            <span>Uni-Verse Focus</span>
          </div>

          <div className="text-right">
            <span className="text-[28px] sm:text-[34px] font-extrabold tracking-tight text-primary-dark block leading-none">
              {timeStr}
            </span>
          </div>
        </div>

        <div className="mt-4 md:mt-2 relative z-10 flex flex-col sm:flex-row items-start sm:items-end justify-between gap-4">
          <div className="max-w-md">
            <h1 className="text-xl sm:text-2xl lg:text-[26px] font-extrabold text-text-main tracking-tight leading-tight">
              {greetingInfo.greeting}, {userName} {greetingInfo.icon}
            </h1>
            <p className="text-[13px] text-text-secondary mt-1">
              Stay on top of coursework, routines, and projects at your own pace.
            </p>

            <div className="flex flex-wrap items-center gap-2.5 mt-4">
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-lavender text-text-main text-[11px] font-semibold">
                <CheckCircle2 className="w-3.5 h-3.5 text-success" />
                <span>{completedTasksCount} completed</span>
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-pinkAccent-soft text-text-main text-[11px] font-semibold">
                <Sparkles className="w-3.5 h-3.5 text-pinkAccent-dark" />
                <span>{remainingTasksCount} remaining</span>
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-blueAccent-soft text-text-main text-[11px] font-semibold">
                <Clock className="w-3.5 h-3.5 text-blueAccent-dark" />
                <span>{studyHoursToday} planned today</span>
              </span>
            </div>
          </div>

          <div className="hidden sm:block shrink-0 -mb-2">
            <HeroTendingIllustration className="w-48 lg:w-56 h-auto" />
          </div>
        </div>
      </div>

      {/* Live Next Class / Deadline Focus Card */}
      <div className="md:col-span-4 lg:col-span-3 bg-white rounded-2xl md:rounded-[26px] p-5 border border-borderBase/80 shadow-soft flex flex-col justify-between">
        <div className="flex items-center justify-between gap-2">
          <div className="w-10 h-10 rounded-2xl bg-blueAccent-soft/70 flex items-center justify-center text-accent-blue shadow-inner-soft shrink-0">
            <CalendarClock className="w-5 h-5" />
          </div>
          <Link
            href="/calendar"
            className="text-[11px] font-semibold text-primary hover:underline inline-flex items-center gap-0.5"
          >
            <span>Schedule</span>
            <ArrowRight className="w-3 h-3" />
          </Link>
        </div>

        <div className="mt-3 space-y-2.5 flex-1 flex flex-col justify-center">
          {nextEvent ? (
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-primary">
                Next Session
              </span>
              <h4 className="text-[13px] font-bold text-text-main line-clamp-2 mt-0.5">
                {nextEvent.title}
              </h4>
              <p className="text-[11px] text-text-secondary mt-1 flex items-center gap-1">
                <Clock className="w-3 h-3 shrink-0" />
                <span className="truncate">
                  {new Date(nextEvent.startsAt).toLocaleString([], {
                    month: 'short',
                    day: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </span>
              </p>
              {nextEvent.locationRoom && (
                <p className="text-[11px] text-text-muted flex items-center gap-1 mt-0.5 truncate">
                  <MapPin className="w-3 h-3 shrink-0" />
                  <span>{nextEvent.locationRoom}</span>
                </p>
              )}
            </div>
          ) : nextDeadline ? (
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-pinkAccent-dark">
                Next Deadline
              </span>
              <h4 className="text-[13px] font-bold text-text-main line-clamp-2 mt-0.5">
                {nextDeadline.title}
              </h4>
              <p className="text-[11px] text-text-secondary mt-1">
                Due{' '}
                {new Date(nextDeadline.dueAt).toLocaleDateString([], {
                  month: 'short',
                  day: 'numeric',
                })}{' '}
                • {nextDeadline.priority}
              </p>
            </div>
          ) : (
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-text-muted">
                Up Next
              </span>
              <h4 className="text-[13px] font-bold text-text-main mt-0.5">Clear Schedule</h4>
              <p className="text-[11px] text-text-secondary mt-1">
                Add a study block or exam deadline to plan your week.
              </p>
            </div>
          )}
        </div>

        <div className="mt-3 pt-2.5 border-t border-borderBase/60 flex items-center justify-between text-[11px]">
          <Link href="/study" className="font-semibold text-primary hover:underline">
            Start Focus Timer
          </Link>
          <span className="text-text-muted">25m</span>
        </div>
      </div>
    </div>
  );
}
