'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Bell,
  Clock,
  Plus,
  BookOpen,
  Code,
  Calculator,
  Dumbbell,
  Check,
} from 'lucide-react';
import { MonthlyCalendar } from '../calendar/MonthlyCalendar';
import { AvatarImage } from '@/components/avatars/AvatarImage';
import { useAuthUser } from '@/components/providers/AuthUserContext';
import { useToast } from '@/components/ui/ToastProvider';
import { apiFetch, queryKeys } from '@/lib/api-client';

interface CalendarEventApi {
  id: string;
  title: string;
  category: 'class' | 'study' | 'project' | 'workout' | 'exam' | 'personal';
  startsAt: string;
  endsAt: string;
  completed: boolean;
}

interface DeadlineApi {
  id: string;
  title: string;
  dueAt: string;
  priority: 'high' | 'medium' | 'low';
  kind: string;
  completed: boolean;
}

interface CalendarRangeResponse {
  events: CalendarEventApi[];
  deadlines: DeadlineApi[];
}

interface RightPanelProps {
  className?: string;
}

function toLocalDateStr(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function RightPanel({ className = '' }: RightPanelProps) {
  const { user } = useAuthUser();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [selectedDate, setSelectedDate] = useState<Date>(() => new Date());
  const [viewYear, setViewYear] = useState(() => new Date().getFullYear());
  const [viewMonth, setViewMonth] = useState(() => new Date().getMonth());

  const [showAddModal, setShowAddModal] = useState(false);
  const [newEventTitle, setNewEventTitle] = useState('');
  const [newStartTime, setNewStartTime] = useState('14:00');
  const [newEndTime, setNewEndTime] = useState('15:30');
  const [newEventCategory, setNewEventCategory] = useState<
    'class' | 'study' | 'project' | 'workout' | 'exam' | 'personal'
  >('study');

  const monthFromIso = useMemo(
    () => new Date(viewYear, viewMonth, 1, 0, 0, 0).toISOString(),
    [viewYear, viewMonth]
  );
  const monthToIso = useMemo(
    () => new Date(viewYear, viewMonth + 1, 0, 23, 59, 59, 999).toISOString(),
    [viewYear, viewMonth]
  );
  const rangeKey = `panel-${viewYear}-${viewMonth}`;

  const { data: calendarData } = useQuery({
    queryKey: queryKeys.calendar(rangeKey),
    queryFn: () =>
      apiFetch<CalendarRangeResponse>(
        `/api/v1/calendar?from=${encodeURIComponent(monthFromIso)}&to=${encodeURIComponent(monthToIso)}`
      ),
  });

  const { data: deadlinesData } = useQuery({
    queryKey: queryKeys.deadlines,
    queryFn: () => apiFetch<{ deadlines: DeadlineApi[] }>('/api/v1/deadlines'),
  });

  const selectedDateStr = toLocalDateStr(selectedDate);
  const allMonthEvents = useMemo(
    () => calendarData?.events ?? [],
    [calendarData?.events]
  );
  const daySchedule = allMonthEvents.filter(
    (evt) => toLocalDateStr(new Date(evt.startsAt)) === selectedDateStr
  );

  const eventDates = useMemo(() => {
    const dates = new Set<string>();
    for (const evt of allMonthEvents) {
      dates.add(toLocalDateStr(new Date(evt.startsAt)));
    }
    for (const dl of calendarData?.deadlines ?? []) {
      dates.add(toLocalDateStr(new Date(dl.dueAt)));
    }
    return Array.from(dates);
  }, [allMonthEvents, calendarData?.deadlines]);

  const deadlines = (deadlinesData?.deadlines ?? []).slice(0, 8);

  const toggleEventMutation = useMutation({
    mutationFn: ({ id, completed }: { id: string; completed: boolean }) =>
      apiFetch(`/api/v1/calendar/events/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({ completed }),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['calendar'] });
      queryClient.invalidateQueries({ queryKey: queryKeys.dashboardSummary });
    },
  });

  const toggleDeadlineMutation = useMutation({
    mutationFn: ({ id, completed }: { id: string; completed: boolean }) =>
      apiFetch(`/api/v1/deadlines/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({ completed }),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.deadlines });
      queryClient.invalidateQueries({ queryKey: ['calendar'] });
      queryClient.invalidateQueries({ queryKey: queryKeys.dashboardSummary });
    },
  });

  const createEventMutation = useMutation({
    mutationFn: (payload: {
      title: string;
      category: string;
      startsAt: string;
      endsAt: string;
    }) =>
      apiFetch('/api/v1/calendar/events', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['calendar'] });
      queryClient.invalidateQueries({ queryKey: queryKeys.dashboardSummary });
      setNewEventTitle('');
      setShowAddModal(false);
      toast({ title: 'Schedule event added', variant: 'success' });
    },
    onError: (err) => {
      toast({
        title: 'Could not save event',
        description: err instanceof Error ? err.message : 'Check start & end time',
        variant: 'error',
      });
    },
  });

  const handleAddEvent = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newEventTitle.trim()) return;
    const [sh, sm] = newStartTime.split(':').map(Number);
    const [eh, em] = newEndTime.split(':').map(Number);
    const startDt = new Date(
      selectedDate.getFullYear(),
      selectedDate.getMonth(),
      selectedDate.getDate(),
      sh || 14,
      sm || 0
    );
    const endDt = new Date(
      selectedDate.getFullYear(),
      selectedDate.getMonth(),
      selectedDate.getDate(),
      eh || 15,
      em || 0
    );
    createEventMutation.mutate({
      title: newEventTitle.trim(),
      category: newEventCategory,
      startsAt: startDt.toISOString(),
      endsAt: endDt.toISOString(),
    });
  };

  const displayProfile = {
    name: user?.profile?.fullName || user?.username || 'Student',
    role: user?.profile?.roleHeadline || 'Student',
    tagline: user?.profile?.tagline || 'Building consistency one study block at a time.',
    avatar: user?.profile?.avatarUrl || '/avatars/aanya.svg',
  };

  const isTodaySelected = selectedDateStr === toLocalDateStr(new Date());

  const getCategoryIcon = (category: string) => {
    switch (category) {
      case 'class':
        return <Calculator className="w-4 h-4 text-accent-blue" />;
      case 'project':
        return <Code className="w-4 h-4 text-primary" />;
      case 'workout':
        return <Dumbbell className="w-4 h-4 text-pinkAccent-dark" />;
      default:
        return <BookOpen className="w-4 h-4 text-success" />;
    }
  };

  const getCategoryBg = (category: string) => {
    switch (category) {
      case 'class':
        return 'bg-blueAccent-soft';
      case 'project':
        return 'bg-lavender';
      case 'workout':
        return 'bg-pinkAccent-soft';
      default:
        return 'bg-[#E5F5EC]';
    }
  };

  return (
    <aside
      className={`w-full lg:w-[310px] shrink-0 space-y-5 p-5 bg-white lg:border-l border-borderBase/60 flex flex-col ${className}`}
    >
      {/* Profile Card */}
      <div className="rounded-2xl bg-gradient-to-b from-lavender-light to-white p-4 border border-borderBase/70 flex flex-col items-center text-center shadow-soft">
        <div className="relative">
          <div className="w-20 h-20 rounded-full p-1 bg-gradient-to-tr from-primary to-pinkAccent shadow-soft">
            <div className="w-full h-full rounded-full overflow-hidden bg-white">
              <AvatarImage
                src={displayProfile.avatar}
                alt={displayProfile.name}
                className="w-full h-full object-cover"
                fallback={<div className="h-full w-full bg-lavender" />}
              />
            </div>
          </div>
          <span className="absolute bottom-0 right-1 w-5 h-5 rounded-full bg-success border-2 border-white flex items-center justify-center text-[10px] text-white">
            <Check className="w-3 h-3 stroke-[3]" />
          </span>
        </div>

        <h3 className="text-[15px] font-bold text-text-main mt-3">{displayProfile.name}</h3>
        <span className="text-[11px] font-semibold text-primary px-2.5 py-0.5 rounded-full bg-lavender mt-1">
          {displayProfile.role}
        </span>
        <p className="text-[11px] text-text-secondary mt-1.5 italic line-clamp-2">
          &ldquo;{displayProfile.tagline}&rdquo;
        </p>

        <Link
          href="/settings"
          className="mt-3.5 w-full py-2 px-4 rounded-xl bg-primary/10 hover:bg-primary text-primary hover:text-white text-[12px] font-semibold transition-all duration-200 text-center"
        >
          View Profile
        </Link>
      </div>

      {/* Interactive Monthly Calendar */}
      <div className="rounded-2xl bg-white p-4 border border-borderBase/70 shadow-soft">
        <MonthlyCalendar
          selectedDate={selectedDate}
          onSelectDate={setSelectedDate}
          eventDates={eventDates}
          onMonthChange={(y, m) => {
            setViewYear(y);
            setViewMonth(m);
          }}
        />
      </div>

      {/* Filtered Schedule for Selected Date */}
      <div className="rounded-2xl bg-white p-4 border border-borderBase/70 shadow-soft">
        <div className="flex items-center justify-between mb-3">
          <div>
            <h4 className="text-[14px] font-bold text-text-main">
              {isTodaySelected
                ? "Today's Schedule"
                : selectedDate.toLocaleDateString([], { month: 'short', day: 'numeric' }) +
                  ' Schedule'}
            </h4>
            <p className="text-[11px] text-text-secondary">
              {daySchedule.filter((s) => s.completed).length} of {daySchedule.length} completed
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowAddModal(true)}
            className="p-1.5 rounded-xl bg-lavender hover:bg-primary hover:text-white text-primary transition-colors"
            title="Add schedule event"
          >
            <Plus className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-2.5 max-h-[280px] overflow-y-auto pr-1">
          {daySchedule.length === 0 ? (
            <p className="text-[11px] text-text-muted py-4 text-center">
              No events scheduled for this date.
            </p>
          ) : (
            daySchedule.map((item) => (
              <div
                key={item.id}
                onClick={() =>
                  toggleEventMutation.mutate({ id: item.id, completed: !item.completed })
                }
                className={`group flex items-center justify-between p-2.5 rounded-xl border transition-all cursor-pointer ${
                  item.completed
                    ? 'bg-lavender-light/50 border-borderBase/40 opacity-70'
                    : 'bg-white border-borderBase/80 hover:border-primary/40 hover:shadow-soft'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div
                    className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${getCategoryBg(
                      item.category
                    )}`}
                  >
                    {getCategoryIcon(item.category)}
                  </div>
                  <div className="min-w-0">
                    <h5
                      className={`text-[12px] font-semibold truncate ${
                        item.completed ? 'line-through text-text-muted' : 'text-text-main'
                      }`}
                    >
                      {item.title}
                    </h5>
                    <p className="text-[10px] text-text-secondary flex items-center gap-1 mt-0.5">
                      <Clock className="w-2.5 h-2.5" />
                      <span>
                        {new Date(item.startsAt).toLocaleTimeString([], {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}{' '}
                        -{' '}
                        {new Date(item.endsAt).toLocaleTimeString([], {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </span>
                    </p>
                  </div>
                </div>

                <span
                  className={`w-5 h-5 rounded-lg border flex items-center justify-center transition-colors shrink-0 ml-2 ${
                    item.completed
                      ? 'bg-primary border-primary text-white'
                      : 'border-borderBase text-transparent'
                  }`}
                >
                  <Check className="w-3 h-3 stroke-[3]" />
                </span>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Live Deadlines & Reminders */}
      <div className="rounded-2xl bg-white p-4 border border-borderBase/70 shadow-soft">
        <div className="flex items-center justify-between mb-3">
          <h4 className="text-[14px] font-bold text-text-main">Deadlines</h4>
          <span className="text-[10px] font-bold text-pinkAccent-dark px-2 py-0.5 rounded-full bg-pinkAccent-soft">
            {deadlines.filter((d) => !d.completed).length} Due
          </span>
        </div>

        <div className="space-y-2 max-h-[220px] overflow-y-auto pr-1">
          {deadlines.length === 0 ? (
            <p className="text-[11px] text-text-muted py-3 text-center">
              No deadlines added yet.
            </p>
          ) : (
            deadlines.map((dl) => (
              <div
                key={dl.id}
                onClick={() =>
                  toggleDeadlineMutation.mutate({ id: dl.id, completed: !dl.completed })
                }
                className={`flex items-start gap-2.5 p-2.5 rounded-xl border transition-all cursor-pointer ${
                  dl.completed
                    ? 'bg-lavender-light/40 border-borderBase/40 opacity-60'
                    : 'bg-white border-borderBase/80 hover:bg-lavender-light/30'
                }`}
              >
                <div className="p-1.5 rounded-lg bg-lavender text-primary shrink-0 mt-0.5">
                  <Bell className="w-3.5 h-3.5" />
                </div>
                <div className="min-w-0 flex-1">
                  <p
                    className={`text-[12px] font-medium leading-snug ${
                      dl.completed ? 'line-through text-text-muted' : 'text-text-main'
                    }`}
                  >
                    {dl.title}
                  </p>
                  <div className="flex items-center gap-2 mt-1">
                    <span className="text-[10px] text-text-secondary">
                      {new Date(dl.dueAt).toLocaleDateString()}
                    </span>
                    <span
                      className={`text-[9px] px-1.5 py-0.5 rounded-full font-bold ${
                        dl.priority === 'high'
                          ? 'bg-pinkAccent-soft text-pinkAccent-dark'
                          : dl.priority === 'medium'
                          ? 'bg-[#FEF3D6] text-[#B87A1E]'
                          : 'bg-blueAccent-soft text-blueAccent-dark'
                      }`}
                    >
                      {dl.priority}
                    </span>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Add Schedule Event Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 bg-text-main/20 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-sm w-full p-5 shadow-float border border-borderBase animate-fade-in">
            <h3 className="text-[15px] font-bold text-text-main mb-1">Add Schedule Event</h3>
            <p className="text-[11px] text-text-secondary mb-3">
              Scheduled on {selectedDate.toLocaleDateString()}
            </p>
            <form onSubmit={handleAddEvent} className="space-y-3">
              <div>
                <label className="text-[11px] font-semibold text-text-secondary block mb-1">
                  Event Title
                </label>
                <input
                  type="text"
                  required
                  value={newEventTitle}
                  onChange={(e) => setNewEventTitle(e.target.value)}
                  placeholder="e.g. Machine Learning Lab"
                  className="w-full px-3 py-2 rounded-xl border border-borderBase text-[13px] focus:outline-none focus:ring-2 focus:ring-primary/20"
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="text-[11px] font-semibold text-text-secondary block mb-1">
                    Start Time
                  </label>
                  <input
                    type="time"
                    value={newStartTime}
                    onChange={(e) => setNewStartTime(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-borderBase text-[13px]"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-semibold text-text-secondary block mb-1">
                    End Time
                  </label>
                  <input
                    type="time"
                    value={newEndTime}
                    onChange={(e) => setNewEndTime(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-borderBase text-[13px]"
                  />
                </div>
              </div>

              <div>
                <label className="text-[11px] font-semibold text-text-secondary block mb-1">
                  Category
                </label>
                <select
                  value={newEventCategory}
                  onChange={(e) => setNewEventCategory(e.target.value as any)}
                  className="w-full px-3 py-2 rounded-xl border border-borderBase text-[13px] focus:outline-none focus:ring-2 focus:ring-primary/20 bg-white"
                >
                  <option value="class">Class</option>
                  <option value="study">Study</option>
                  <option value="project">Project</option>
                  <option value="workout">Workout</option>
                  <option value="exam">Exam</option>
                  <option value="personal">Personal</option>
                </select>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-3 py-1.5 rounded-xl text-[12px] font-medium text-text-secondary hover:bg-lavender"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={createEventMutation.isPending}
                  className="px-4 py-1.5 rounded-xl bg-primary text-white text-[12px] font-bold shadow-soft hover:bg-primary-hover disabled:opacity-60"
                >
                  {createEventMutation.isPending ? 'Saving...' : 'Save Event'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </aside>
  );
}
