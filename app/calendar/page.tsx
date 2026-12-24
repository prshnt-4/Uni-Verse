'use client';

import React, { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import {
  CalendarDays,
  Plus,
  ChevronLeft,
  ChevronRight,
  Clock,
  Check,
  Trash2,
  Copy,
  Bell,
} from 'lucide-react';
import { apiFetch, queryKeys } from '@/lib/api-client';
import { useToast } from '@/components/ui/ToastProvider';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { CalendarEventApi, DeadlineApi } from '@/types/phase2';

interface CalendarTaskLite {
  id: string;
  taskNumber: number;
  title: string;
  priority: string;
  status: string;
  dueAt: string;
  category: string;
}

interface CalendarRangeData {
  events: CalendarEventApi[];
  deadlines: DeadlineApi[];
  tasks: CalendarTaskLite[];
}

function toDateIso(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export default function CalendarPage() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const [viewMode, setViewMode] = useState<'month' | 'week' | 'day'>('month');
  const [cursorDate, setCursorDate] = useState<Date>(() => new Date());
  const [selectedDate, setSelectedDate] = useState<Date>(() => new Date());

  const [showAddEventModal, setShowAddEventModal] = useState(false);
  const [eventTitle, setEventTitle] = useState('');
  const [eventCategory, setEventCategory] = useState<CalendarEventApi['category']>('class');
  const [eventStartTime, setEventStartTime] = useState('09:00');
  const [eventEndTime, setEventEndTime] = useState('10:30');
  const [eventRoom, setEventRoom] = useState('');

  const [showAddDeadlineModal, setShowAddDeadlineModal] = useState(false);
  const [dlTitle, setDlTitle] = useState('');
  const [dlPriority, setDlPriority] = useState<'high' | 'medium' | 'low'>('high');
  const [dlKind, setDlKind] = useState<'exam' | 'submission' | 'milestone' | 'personal'>('exam');

  const [deleteTarget, setDeleteTarget] = useState<{
    kind: 'event' | 'deadline';
    id: string;
    label: string;
  } | null>(null);

  const year = cursorDate.getFullYear();
  const month = cursorDate.getMonth();

  const rangeBounds = useMemo(() => {
    if (viewMode === 'day') {
      const from = new Date(
        selectedDate.getFullYear(),
        selectedDate.getMonth(),
        selectedDate.getDate(),
        0,
        0,
        0
      );
      const to = new Date(
        selectedDate.getFullYear(),
        selectedDate.getMonth(),
        selectedDate.getDate(),
        23,
        59,
        59,
        999
      );
      return { from, to };
    }
    if (viewMode === 'week') {
      const dow = (cursorDate.getDay() + 6) % 7;
      const start = new Date(cursorDate.getFullYear(), cursorDate.getMonth(), cursorDate.getDate() - dow, 0, 0, 0);
      const end = new Date(start.getFullYear(), start.getMonth(), start.getDate() + 6, 23, 59, 59, 999);
      return { from: start, to: end };
    }
    const from = new Date(year, month, 1, 0, 0, 0);
    const to = new Date(year, month + 1, 0, 23, 59, 59, 999);
    return { from, to };
  }, [viewMode, cursorDate, selectedDate, year, month]);

  const { data: calData, isLoading } = useQuery({
    queryKey: queryKeys.calendar(
      `${viewMode}:${rangeBounds.from.toISOString()}:${rangeBounds.to.toISOString()}`
    ),
    queryFn: () =>
      apiFetch<CalendarRangeData>(
        `/api/v1/calendar?from=${encodeURIComponent(rangeBounds.from.toISOString())}&to=${encodeURIComponent(
          rangeBounds.to.toISOString()
        )}`
      ),
  });

  const events = calData?.events ?? [];
  const deadlines = calData?.deadlines ?? [];
  const dueTasks = calData?.tasks ?? [];

  const invalidateAll = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ['calendar'] }),
      queryClient.invalidateQueries({ queryKey: queryKeys.deadlines }),
      queryClient.invalidateQueries({ queryKey: queryKeys.dashboardSummary }),
    ]);
  };

  const createEventMutation = useMutation({
    mutationFn: (payload: Record<string, unknown>) =>
      apiFetch('/api/v1/calendar/events', { method: 'POST', body: JSON.stringify(payload) }),
    onSuccess: async () => {
      await invalidateAll();
      setEventTitle('');
      setEventRoom('');
      setShowAddEventModal(false);
      toast({ title: 'Calendar event saved', variant: 'success' });
    },
    onError: (err) => {
      toast({
        title: 'Invalid event time',
        description: err instanceof Error ? err.message : 'End time must be after start time',
        variant: 'error',
      });
    },
  });

  const toggleEventMutation = useMutation({
    mutationFn: ({ id, completed }: { id: string; completed: boolean }) =>
      apiFetch(`/api/v1/calendar/events/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({ completed }),
      }),
    onSuccess: invalidateAll,
  });

  const createDeadlineMutation = useMutation({
    mutationFn: (payload: Record<string, unknown>) =>
      apiFetch('/api/v1/deadlines', { method: 'POST', body: JSON.stringify(payload) }),
    onSuccess: async () => {
      await invalidateAll();
      setDlTitle('');
      setShowAddDeadlineModal(false);
      toast({ title: 'Deadline added', variant: 'success' });
    },
  });

  const toggleDeadlineMutation = useMutation({
    mutationFn: ({ id, completed }: { id: string; completed: boolean }) =>
      apiFetch(`/api/v1/deadlines/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({ completed }),
      }),
    onSuccess: invalidateAll,
  });

  const deleteMutation = useMutation({
    mutationFn: ({ kind, id }: { kind: 'event' | 'deadline'; id: string }) =>
      apiFetch(
        kind === 'event' ? `/api/v1/calendar/events/${id}` : `/api/v1/deadlines/${id}`,
        { method: 'DELETE' }
      ),
    onSuccess: async () => {
      await invalidateAll();
      toast({ title: 'Removed from calendar', variant: 'info' });
    },
  });

  const handleCopyIcsFeed = async () => {
    try {
      const res = await apiFetch<{ feedPath: string }>('/api/v1/calendar/feed-token');
      const fullUrl = `${window.location.origin}${res.feedPath}`;
      await navigator.clipboard.writeText(fullUrl);
      toast({
        title: 'Calendar .ics feed URL copied!',
        description: 'Subscribe in Apple Calendar, Google Calendar, or Outlook.',
        variant: 'success',
      });
    } catch {
      toast({ title: 'Could not copy feed URL', variant: 'error' });
    }
  };

  const navigateRange = (dir: -1 | 1) => {
    if (viewMode === 'day') {
      const next = new Date(selectedDate);
      next.setDate(next.getDate() + dir);
      setSelectedDate(next);
      setCursorDate(next);
    } else if (viewMode === 'week') {
      const next = new Date(cursorDate);
      next.setDate(next.getDate() + dir * 7);
      setCursorDate(next);
    } else {
      const next = new Date(year, month + dir, 1);
      setCursorDate(next);
    }
  };

  const selectedDateIso = toDateIso(selectedDate);
  const selectedDayEvents = events.filter((e) => toDateIso(new Date(e.startsAt)) === selectedDateIso);
  const selectedDayDeadlines = deadlines.filter((d) => toDateIso(new Date(d.dueAt)) === selectedDateIso);
  const selectedDayTasks = dueTasks.filter((t) => toDateIso(new Date(t.dueAt)) === selectedDateIso);

  const daysOfWeek = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  const firstDayOfMonth = new Date(year, month, 1).getDay();
  const startDayOffset = (firstDayOfMonth + 6) % 7;
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const weekDays = useMemo(() => {
    const dow = (cursorDate.getDay() + 6) % 7;
    const monday = new Date(cursorDate.getFullYear(), cursorDate.getMonth(), cursorDate.getDate() - dow);
    return Array.from({ length: 7 }).map((_, i) => {
      const d = new Date(monday);
      d.setDate(monday.getDate() + i);
      return d;
    });
  }, [cursorDate]);

  return (
    <DashboardLayout>
      <div className="space-y-6 animate-fade-in pb-10">
        {/* Header */}
        <div className="bg-white rounded-2xl md:rounded-[26px] p-6 border border-borderBase/80 shadow-soft flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="p-1.5 rounded-xl bg-lavender text-primary">
                <CalendarDays className="w-5 h-5" />
              </span>
              <h1 className="text-xl md:text-2xl font-extrabold text-text-main">
                Calendar &amp; Unified Schedule
              </h1>
            </div>
            <p className="text-[13px] text-text-secondary">
              Unified view of classes, study blocks, exam deadlines, and due tasks with live .ics feed sync.
            </p>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={handleCopyIcsFeed}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-lavender-light text-primary text-[12px] font-bold hover:bg-lavender transition-colors"
            >
              <Copy className="w-3.5 h-3.5" />
              <span>Copy .ics Feed</span>
            </button>
            <button
              type="button"
              onClick={() => setShowAddDeadlineModal(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-pinkAccent-soft text-pinkAccent-dark text-[12px] font-bold hover:opacity-90"
            >
              <Bell className="w-3.5 h-3.5" />
              <span>Add Deadline</span>
            </button>
            <button
              type="button"
              onClick={() => setShowAddEventModal(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary text-white text-[12px] font-bold shadow-soft hover:bg-primary-hover"
            >
              <Plus className="w-4 h-4" />
              <span>Add Event</span>
            </button>
          </div>
        </div>

        {/* Navigation & View Switcher */}
        <div className="bg-white rounded-2xl md:rounded-[26px] p-6 border border-borderBase/80 shadow-soft">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
            <div className="flex items-center gap-3">
              <h2 className="text-lg font-bold text-text-main">
                {viewMode === 'day'
                  ? selectedDate.toLocaleDateString([], {
                      weekday: 'long',
                      month: 'long',
                      day: 'numeric',
                      year: 'numeric',
                    })
                  : cursorDate.toLocaleDateString([], { month: 'long', year: 'numeric' })}
              </h2>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => navigateRange(-1)}
                  className="p-2 rounded-xl bg-lavender-light text-text-secondary hover:text-text-main"
                  aria-label="Previous"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const now = new Date();
                    setCursorDate(now);
                    setSelectedDate(now);
                  }}
                  className="px-2.5 py-1 rounded-xl bg-lavender-light text-primary text-[11px] font-bold"
                >
                  Today
                </button>
                <button
                  type="button"
                  onClick={() => navigateRange(1)}
                  className="p-2 rounded-xl bg-lavender-light text-text-secondary hover:text-text-main"
                  aria-label="Next"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="flex items-center gap-1 bg-lavender-light/60 p-1 rounded-xl border border-borderBase self-start">
              {(['month', 'week', 'day'] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setViewMode(m)}
                  className={`px-3 py-1 rounded-lg text-[12px] font-bold capitalize ${
                    viewMode === m ? 'bg-white text-primary shadow-soft' : 'text-text-secondary'
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>
          </div>

          {isLoading ? (
            <div className="py-12 text-center text-[13px] text-text-secondary">Loading calendar...</div>
          ) : viewMode === 'month' ? (
            <>
              <div className="grid grid-cols-7 gap-2 text-center mb-2">
                {daysOfWeek.map((d) => (
                  <div
                    key={d}
                    className="text-[11px] font-bold text-text-secondary uppercase py-1"
                  >
                    {d}
                  </div>
                ))}
              </div>
              <div className="grid grid-cols-7 gap-2">
                {Array.from({ length: startDayOffset }).map((_, i) => (
                  <div
                    key={`empty-${i}`}
                    className="h-24 rounded-2xl bg-lavender-light/20 border border-borderBase/20"
                  />
                ))}
                {Array.from({ length: daysInMonth }).map((_, idx) => {
                  const dayNum = idx + 1;
                  const cellDate = new Date(year, month, dayNum);
                  const cellIso = toDateIso(cellDate);
                  const dayEvents = events.filter((e) => toDateIso(new Date(e.startsAt)) === cellIso);
                  const dayDeadlines = deadlines.filter(
                    (d) => toDateIso(new Date(d.dueAt)) === cellIso
                  );
                  const isSelected = cellIso === selectedDateIso;
                  const isToday = cellIso === toDateIso(new Date());

                  return (
                    <div
                      key={dayNum}
                      onClick={() => setSelectedDate(cellDate)}
                      className={`h-24 rounded-2xl p-2 border transition-all cursor-pointer flex flex-col justify-between overflow-hidden ${
                        isSelected
                          ? 'border-primary bg-lavender-light/40 shadow-soft ring-2 ring-primary/20'
                          : isToday
                          ? 'border-pinkAccent bg-pinkAccent-soft/20'
                          : 'border-borderBase/70 bg-white hover:border-primary/40'
                      }`}
                    >
                      <span
                        className={`text-[12px] font-bold w-6 h-6 rounded-full flex items-center justify-center ${
                          isSelected
                            ? 'bg-primary text-white'
                            : isToday
                            ? 'bg-pinkAccent-dark text-white'
                            : 'text-text-main'
                        }`}
                      >
                        {dayNum}
                      </span>

                      <div className="space-y-1 overflow-hidden">
                        {dayEvents.slice(0, 2).map((evt) => (
                          <div
                            key={evt.id}
                            className={`text-[9px] font-semibold px-1.5 py-0.5 rounded-md truncate ${
                              evt.category === 'class'
                                ? 'bg-blueAccent-soft text-blueAccent-dark'
                                : evt.category === 'project'
                                ? 'bg-lavender text-primary'
                                : 'bg-[#E5F5EC] text-success'
                            }`}
                          >
                            {evt.title}
                          </div>
                        ))}
                        {dayDeadlines.slice(0, 1).map((dl) => (
                          <div
                            key={dl.id}
                            className="text-[9px] font-bold px-1.5 py-0.5 rounded-md truncate bg-pinkAccent-soft text-pinkAccent-dark"
                          >
                            Due: {dl.title}
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          ) : viewMode === 'week' ? (
            <div className="grid grid-cols-1 md:grid-cols-7 gap-3">
              {weekDays.map((dayObj) => {
                const iso = toDateIso(dayObj);
                const dEvents = events.filter((e) => toDateIso(new Date(e.startsAt)) === iso);
                const dDeadlines = deadlines.filter((d) => toDateIso(new Date(d.dueAt)) === iso);
                const isSelected = iso === selectedDateIso;
                return (
                  <div
                    key={iso}
                    onClick={() => setSelectedDate(dayObj)}
                    className={`rounded-2xl p-3 border min-h-[200px] cursor-pointer space-y-2 ${
                      isSelected ? 'border-primary bg-lavender-light/30' : 'border-borderBase/70'
                    }`}
                  >
                    <p className="text-[12px] font-bold text-text-main">
                      {dayObj.toLocaleDateString([], { weekday: 'short', day: 'numeric' })}
                    </p>
                    {dEvents.map((e) => (
                      <div
                        key={e.id}
                        className="p-2 rounded-xl bg-lavender text-[11px] font-semibold text-primary"
                      >
                        {e.title}
                      </div>
                    ))}
                    {dDeadlines.map((dl) => (
                      <div
                        key={dl.id}
                        className="p-2 rounded-xl bg-pinkAccent-soft text-[11px] font-bold text-pinkAccent-dark"
                      >
                        Due: {dl.title}
                      </div>
                    ))}
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="text-[13px] text-text-secondary">
              Viewing agenda for {selectedDate.toLocaleDateString()}. See detailed breakdown below.
            </div>
          )}
        </div>

        {/* Selected Date Agenda Breakdown */}
        <div className="bg-white rounded-2xl md:rounded-[26px] p-6 border border-borderBase/80 shadow-soft space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-[15px] font-bold text-text-main">
                Agenda for {selectedDate.toLocaleDateString([], { weekday: 'long', month: 'short', day: 'numeric' })}
              </h3>
              <p className="text-[12px] text-text-secondary">
                {selectedDayEvents.length} events • {selectedDayDeadlines.length} deadlines •{' '}
                {selectedDayTasks.length} due tasks
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowAddEventModal(true)}
              className="text-[12px] font-bold text-primary hover:underline"
            >
              + Add to Day
            </button>
          </div>

          {selectedDayEvents.length === 0 &&
          selectedDayDeadlines.length === 0 &&
          selectedDayTasks.length === 0 ? (
            <p className="text-[12px] text-text-muted py-4">
              Nothing scheduled for this date. Click &ldquo;+ Add to Day&rdquo; to block time.
            </p>
          ) : (
            <div className="space-y-2.5">
              {selectedDayEvents.map((evt) => (
                <div
                  key={evt.id}
                  className="p-3.5 rounded-2xl border border-borderBase/80 flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <button
                      type="button"
                      onClick={() =>
                        toggleEventMutation.mutate({ id: evt.id, completed: !evt.completed })
                      }
                      className={`w-6 h-6 rounded-xl border-2 flex items-center justify-center shrink-0 ${
                        evt.completed
                          ? 'bg-primary border-primary text-white'
                          : 'border-borderBase text-transparent'
                      }`}
                    >
                      <Check className="w-3.5 h-3.5 stroke-[3]" />
                    </button>
                    <div className="min-w-0">
                      <h4
                        className={`text-[14px] font-bold truncate ${
                          evt.completed ? 'line-through text-text-muted' : 'text-text-main'
                        }`}
                      >
                        {evt.title}
                      </h4>
                      <p className="text-[11px] text-text-secondary flex items-center gap-2 mt-0.5">
                        <span className="inline-flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          {new Date(evt.startsAt).toLocaleTimeString([], {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}{' '}
                          -{' '}
                          {new Date(evt.endsAt).toLocaleTimeString([], {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </span>
                        {evt.locationRoom && <span>• {evt.locationRoom}</span>}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-lavender text-primary">
                      {evt.category}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setDeleteTarget({ kind: 'event', id: evt.id, label: evt.title })
                      }
                      className="p-1.5 text-text-muted hover:text-pinkAccent-dark"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}

              {selectedDayDeadlines.map((dl) => (
                <div
                  key={dl.id}
                  className="p-3.5 rounded-2xl border border-pinkAccent-soft bg-pinkAccent-soft/20 flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() =>
                        toggleDeadlineMutation.mutate({ id: dl.id, completed: !dl.completed })
                      }
                      className={`w-6 h-6 rounded-xl border-2 flex items-center justify-center ${
                        dl.completed
                          ? 'bg-pinkAccent-dark border-pinkAccent-dark text-white'
                          : 'border-pinkAccent text-transparent'
                      }`}
                    >
                      <Check className="w-3.5 h-3.5 stroke-[3]" />
                    </button>
                    <div>
                      <h4
                        className={`text-[13px] font-bold ${
                          dl.completed ? 'line-through text-text-muted' : 'text-pinkAccent-dark'
                        }`}
                      >
                        [Deadline] {dl.title}
                      </h4>
                      <p className="text-[11px] text-text-secondary">
                        Priority: {dl.priority} • {dl.kind}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setDeleteTarget({ kind: 'deadline', id: dl.id, label: dl.title })
                    }
                    className="p-1.5 text-text-muted hover:text-pinkAccent-dark"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}

              {selectedDayTasks.map((t) => (
                <div
                  key={t.id}
                  className="p-3 rounded-2xl border border-borderBase/60 bg-lavender-light/30 flex items-center justify-between text-[12px]"
                >
                  <span className="font-semibold text-text-main">
                    Task #{t.taskNumber}: {t.title}
                  </span>
                  <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-white text-primary">
                    {t.status.replace('_', ' ')}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Add Event Modal */}
        {showAddEventModal && (
          <div className="fixed inset-0 z-50 bg-text-main/25 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-white rounded-[26px] max-w-md w-full p-6 shadow-float border border-borderBase">
              <h3 className="text-[16px] font-bold text-text-main mb-1">Add Calendar Event</h3>
              <p className="text-[11px] text-text-secondary mb-4">
                Date: {selectedDate.toLocaleDateString()}
              </p>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!eventTitle.trim()) return;
                  const [sh, sm] = eventStartTime.split(':').map(Number);
                  const [eh, em] = eventEndTime.split(':').map(Number);
                  const startsAt = new Date(
                    selectedDate.getFullYear(),
                    selectedDate.getMonth(),
                    selectedDate.getDate(),
                    sh || 9,
                    sm || 0
                  );
                  const endsAt = new Date(
                    selectedDate.getFullYear(),
                    selectedDate.getMonth(),
                    selectedDate.getDate(),
                    eh || 10,
                    em || 30
                  );
                  createEventMutation.mutate({
                    title: eventTitle.trim(),
                    category: eventCategory,
                    startsAt: startsAt.toISOString(),
                    endsAt: endsAt.toISOString(),
                    locationRoom: eventRoom.trim() || null,
                  });
                }}
                className="space-y-3"
              >
                <div>
                  <label className="text-[11px] font-bold uppercase text-text-secondary block mb-1">
                    Event Title
                  </label>
                  <input
                    type="text"
                    required
                    value={eventTitle}
                    onChange={(e) => setEventTitle(e.target.value)}
                    placeholder="e.g. Algorithms Seminar"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-borderBase text-[13px]"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-[11px] font-semibold text-text-secondary block mb-1">
                      Start Time
                    </label>
                    <input
                      type="time"
                      value={eventStartTime}
                      onChange={(e) => setEventStartTime(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-borderBase text-[13px]"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-semibold text-text-secondary block mb-1">
                      End Time
                    </label>
                    <input
                      type="time"
                      value={eventEndTime}
                      onChange={(e) => setEventEndTime(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-borderBase text-[13px]"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-[11px] font-semibold text-text-secondary block mb-1">
                      Category
                    </label>
                    <select
                      value={eventCategory}
                      onChange={(e) => setEventCategory(e.target.value as any)}
                      className="w-full px-3 py-2 rounded-xl border border-borderBase text-[13px] bg-white"
                    >
                      <option value="class">Class</option>
                      <option value="study">Study</option>
                      <option value="project">Project</option>
                      <option value="workout">Workout</option>
                      <option value="exam">Exam</option>
                      <option value="personal">Personal</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-[11px] font-semibold text-text-secondary block mb-1">
                      Room / Link
                    </label>
                    <input
                      type="text"
                      value={eventRoom}
                      onChange={(e) => setEventRoom(e.target.value)}
                      placeholder="LH-204"
                      className="w-full px-3 py-2 rounded-xl border border-borderBase text-[13px]"
                    />
                  </div>
                </div>
                <div className="flex justify-end gap-2 pt-3">
                  <button
                    type="button"
                    onClick={() => setShowAddEventModal(false)}
                    className="px-4 py-2 rounded-xl text-[12px] font-semibold text-text-secondary hover:bg-lavender"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={createEventMutation.isPending}
                    className="px-5 py-2 rounded-xl bg-primary text-white text-[12px] font-bold"
                  >
                    Save Event
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Add Deadline Modal */}
        {showAddDeadlineModal && (
          <div className="fixed inset-0 z-50 bg-text-main/25 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-white rounded-[26px] max-w-md w-full p-6 shadow-float border border-borderBase">
              <h3 className="text-[16px] font-bold text-text-main mb-1">Add Deadline</h3>
              <p className="text-[11px] text-text-secondary mb-4">
                Due on: {selectedDate.toLocaleDateString()}
              </p>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!dlTitle.trim()) return;
                  createDeadlineMutation.mutate({
                    title: dlTitle.trim(),
                    dueAt: new Date(
                      selectedDate.getFullYear(),
                      selectedDate.getMonth(),
                      selectedDate.getDate(),
                      23,
                      59
                    ).toISOString(),
                    priority: dlPriority,
                    kind: dlKind,
                  });
                }}
                className="space-y-3"
              >
                <div>
                  <label className="text-[11px] font-bold uppercase text-text-secondary block mb-1">
                    Deadline Title
                  </label>
                  <input
                    type="text"
                    required
                    value={dlTitle}
                    onChange={(e) => setDlTitle(e.target.value)}
                    placeholder="e.g. OS Midterm Exam"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-borderBase text-[13px]"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-[11px] font-semibold text-text-secondary block mb-1">
                      Priority
                    </label>
                    <select
                      value={dlPriority}
                      onChange={(e) => setDlPriority(e.target.value as any)}
                      className="w-full px-3 py-2 rounded-xl border border-borderBase text-[13px] bg-white"
                    >
                      <option value="high">High</option>
                      <option value="medium">Medium</option>
                      <option value="low">Low</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-[11px] font-semibold text-text-secondary block mb-1">
                      Kind
                    </label>
                    <select
                      value={dlKind}
                      onChange={(e) => setDlKind(e.target.value as any)}
                      className="w-full px-3 py-2 rounded-xl border border-borderBase text-[13px] bg-white"
                    >
                      <option value="exam">Exam</option>
                      <option value="submission">Submission</option>
                      <option value="milestone">Milestone</option>
                      <option value="personal">Personal</option>
                    </select>
                  </div>
                </div>
                <div className="flex justify-end gap-2 pt-3">
                  <button
                    type="button"
                    onClick={() => setShowAddDeadlineModal(false)}
                    className="px-4 py-2 rounded-xl text-[12px] font-semibold text-text-secondary hover:bg-lavender"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={createDeadlineMutation.isPending}
                    className="px-5 py-2 rounded-xl bg-primary text-white text-[12px] font-bold"
                  >
                    Save Deadline
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        <ConfirmDialog
          open={Boolean(deleteTarget)}
          onOpenChange={(open) => {
            if (!open) setDeleteTarget(null);
          }}
          title="Delete Item"
          description={
            deleteTarget ? `Remove "${deleteTarget.label}" from your calendar?` : 'Remove item?'
          }
          confirmLabel="Delete"
          onConfirm={() => {
            if (deleteTarget) {
              deleteMutation.mutate({ kind: deleteTarget.kind, id: deleteTarget.id });
              setDeleteTarget(null);
            }
          }}
        />
      </div>
    </DashboardLayout>
  );
}
