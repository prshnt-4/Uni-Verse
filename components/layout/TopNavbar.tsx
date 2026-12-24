'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import {
  Search,
  Bell,
  Menu,
  User,
  Sliders,
  LogOut,
  Clock,
  CalendarClock,
  Timer,
} from 'lucide-react';
import { getCurrentDateFormatted } from '@/lib/utils';
import { AvatarImage } from '@/components/avatars/AvatarImage';
import { useAuthUser } from '@/components/providers/AuthUserContext';
import { useFocusTimer } from '@/components/providers/FocusTimerContext';
import { useToast } from '@/components/ui/ToastProvider';
import { apiFetch, queryKeys } from '@/lib/api-client';

interface TopNavbarProps {
  onOpenMobileSidebar: () => void;
  onOpenSearch?: (initial?: string) => void;
}

interface SummaryNotifications {
  nextUp?: {
    event: { id: string; title: string; startsAt: string } | null;
    deadline: { id: string; title: string; dueAt: string; priority: string } | null;
  };
}

export function TopNavbar({
  onOpenMobileSidebar,
  onOpenSearch,
}: TopNavbarProps) {
  const router = useRouter();
  const { user } = useAuthUser();
  const { timer } = useFocusTimer();
  const { toast } = useToast();
  const [profileOpen, setProfileOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const currentDate = getCurrentDateFormatted();

  const { data: summary } = useQuery({
    queryKey: queryKeys.dashboardSummary,
    queryFn: () => apiFetch<SummaryNotifications>('/api/v1/dashboard/summary'),
  });

  const displayName = user?.profile?.fullName || user?.username || 'Student';
  const displayRole = user?.profile?.roleHeadline || 'Student';
  const displayAvatar = user?.profile?.avatarUrl || '/avatars/aanya.svg';

  const nextEvent = summary?.nextUp?.event ?? null;
  const nextDeadline = summary?.nextUp?.deadline ?? null;
  const hasReminder = Boolean(nextEvent || nextDeadline);

  const handleLogout = async () => {
    setProfileOpen(false);
    try {
      await fetch('/api/v1/auth/logout', { method: 'POST' });
      router.push('/login');
      router.refresh();
    } catch {
      toast({ title: 'Sign out failed', variant: 'error' });
    }
  };

  return (
    <header className="relative z-30 flex items-center justify-between gap-4 py-4 px-6 bg-transparent">
      {/* Left: Mobile Menu Button & Command Search Trigger */}
      <div className="flex items-center gap-3 flex-1 max-w-xl">
        <button
          onClick={onOpenMobileSidebar}
          className="lg:hidden p-2 rounded-2xl bg-white border border-borderBase text-text-secondary hover:text-text-main shadow-soft"
          aria-label="Open navigation menu"
        >
          <Menu className="w-5 h-5" />
        </button>

        <button
          type="button"
          onClick={() => onOpenSearch?.('')}
          className="w-full flex items-center justify-between pl-3.5 pr-3 py-2.5 rounded-2xl bg-white border border-borderBase/80 text-[13px] text-text-muted shadow-soft hover:border-primary/40 transition-all text-left"
        >
          <span className="flex items-center gap-2.5 truncate">
            <Search className="w-4 h-4 shrink-0" />
            <span className="truncate">Search tasks, subjects, projects, notes...</span>
          </span>
          <kbd className="hidden sm:inline-block px-2 py-0.5 text-[10px] font-bold text-text-muted bg-lavender-light rounded-md border border-borderBase/70 shrink-0">
            ⌘K
          </kbd>
        </button>
      </div>

      {/* Right: Focus Badge, Date, Notifications, Profile */}
      <div className="flex items-center gap-3">
        {timer && (
          <Link
            href="/study"
            className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-primary text-white text-[12px] font-bold shadow-soft"
          >
            <Timer className="w-3.5 h-3.5" />
            <span className="font-mono">
              {String(Math.floor(timer.remainingSeconds / 60)).padStart(2, '0')}:
              {String(timer.remainingSeconds % 60).padStart(2, '0')}
            </span>
          </Link>
        )}

        <div className="hidden md:flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/70 border border-borderBase/60 text-[12px] font-medium text-text-secondary shadow-soft">
          <Clock className="w-3.5 h-3.5 text-primary" />
          <span>{currentDate}</span>
        </div>

        {/* Notification Bell Dropdown */}
        <div className="relative">
          <button
            onClick={() => {
              setNotificationsOpen(!notificationsOpen);
              setProfileOpen(false);
            }}
            className="relative p-2.5 rounded-2xl bg-white border border-borderBase/70 text-text-secondary hover:text-text-main shadow-soft hover:shadow-card transition-all"
            aria-label="View reminders"
          >
            <Bell className="w-4 h-4" />
            {hasReminder && (
              <span className="absolute top-2 right-2 w-2 h-2 rounded-full bg-pinkAccent" />
            )}
          </button>

          {notificationsOpen && (
            <div className="absolute right-0 mt-2 w-80 rounded-2xl bg-white border border-borderBase shadow-float p-3 z-50 animate-in fade-in zoom-in-95 duration-150">
              <div className="flex items-center justify-between pb-2 border-b border-borderBase/60 px-2">
                <span className="text-[13px] font-bold text-text-main">Upcoming Reminders</span>
                <Link
                  href="/calendar"
                  onClick={() => setNotificationsOpen(false)}
                  className="text-[11px] font-semibold text-primary hover:underline"
                >
                  Open Calendar
                </Link>
              </div>
              <div className="divide-y divide-borderBase/40 mt-1 max-h-64 overflow-y-auto">
                {nextEvent && (
                  <Link
                    href="/calendar"
                    onClick={() => setNotificationsOpen(false)}
                    className="block p-2.5 rounded-xl hover:bg-lavender-light transition-colors"
                  >
                    <div className="flex items-start gap-2.5">
                      <div className="w-7 h-7 rounded-xl bg-blueAccent-soft flex items-center justify-center text-primary shrink-0 mt-0.5">
                        <Clock className="w-3.5 h-3.5" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-[12px] font-medium text-text-main truncate">
                          Next: {nextEvent.title}
                        </p>
                        <p className="text-[10px] text-text-muted mt-0.5">
                          {new Date(nextEvent.startsAt).toLocaleString()}
                        </p>
                      </div>
                    </div>
                  </Link>
                )}

                {nextDeadline && (
                  <Link
                    href="/calendar"
                    onClick={() => setNotificationsOpen(false)}
                    className="block p-2.5 rounded-xl hover:bg-lavender-light transition-colors"
                  >
                    <div className="flex items-start gap-2.5">
                      <div className="w-7 h-7 rounded-xl bg-pinkAccent-soft flex items-center justify-center text-pinkAccent-dark shrink-0 mt-0.5">
                        <CalendarClock className="w-3.5 h-3.5" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-[12px] font-medium text-text-main truncate">
                          Due: {nextDeadline.title}
                        </p>
                        <p className="text-[10px] text-text-muted mt-0.5">
                          {new Date(nextDeadline.dueAt).toLocaleDateString()} •{' '}
                          {nextDeadline.priority}
                        </p>
                      </div>
                    </div>
                  </Link>
                )}

                {!hasReminder && (
                  <div className="p-3 text-center text-[12px] text-text-muted">
                    You&apos;re all caught up — no upcoming sessions or deadlines scheduled.
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Profile Avatar & Dropdown */}
        <div className="relative">
          <button
            onClick={() => {
              setProfileOpen(!profileOpen);
              setNotificationsOpen(false);
            }}
            className="flex items-center gap-2 p-1 pl-1.5 pr-2.5 rounded-2xl bg-white border border-borderBase/70 shadow-soft hover:shadow-card transition-all"
          >
            <div className="w-8 h-8 rounded-full overflow-hidden ring-2 ring-lavender">
              <AvatarImage
                src={displayAvatar}
                alt={displayName}
                className="w-full h-full object-cover"
                fallback={<div className="h-full w-full bg-lavender" />}
              />
            </div>
            <span className="hidden sm:inline-block text-[13px] font-semibold text-text-main">
              {displayName.split(' ')[0]}
            </span>
          </button>

          {profileOpen && (
            <div className="absolute right-0 mt-2 w-56 rounded-2xl bg-white border border-borderBase shadow-float p-2 z-50 animate-in fade-in zoom-in-95 duration-150">
              <div className="p-2.5 border-b border-borderBase/60">
                <p className="text-[13px] font-bold text-text-main truncate">{displayName}</p>
                <p className="text-[11px] text-text-secondary truncate">
                  {user ? `@${user.username} • ${displayRole}` : displayRole}
                </p>
              </div>
              <div className="pt-1 space-y-0.5">
                <Link
                  href="/settings"
                  onClick={() => setProfileOpen(false)}
                  className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-[12px] font-medium text-text-secondary hover:text-text-main hover:bg-lavender-light transition-colors"
                >
                  <User className="w-3.5 h-3.5 text-primary" />
                  <span>My Profile</span>
                </Link>
                <Link
                  href="/settings"
                  onClick={() => setProfileOpen(false)}
                  className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-[12px] font-medium text-text-secondary hover:text-text-main hover:bg-lavender-light transition-colors"
                >
                  <Sliders className="w-3.5 h-3.5 text-primary" />
                  <span>Preferences</span>
                </Link>
                <button
                  onClick={handleLogout}
                  className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-[12px] font-bold text-pinkAccent-dark hover:bg-pinkAccent-soft/50 transition-colors text-left"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Sign Out</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
