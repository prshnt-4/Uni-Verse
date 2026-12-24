'use client';

import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import {
  CalendarCheck2,
  Plus,
  Flame,
  Clock,
  Trash2,
  Sun,
  BookOpen,
  Dumbbell,
  Moon,
  Check,
  Edit3,
  Repeat,
  Minus,
} from 'lucide-react';
import { apiFetch, queryKeys } from '@/lib/api-client';
import { useToast } from '@/components/ui/ToastProvider';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { HabitApi, RoutineApi } from '@/types/phase2';

function getPast7DateIsos(todayIso: string): string[] {
  const base = new Date(`${todayIso}T00:00:00Z`);
  const list: string[] = [];
  for (let offset = 6; offset >= 0; offset -= 1) {
    const d = new Date(base.getTime() - offset * 86400000);
    list.push(d.toISOString().slice(0, 10));
  }
  return list;
}

export default function RoutinePage() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const [filterCategory, setFilterCategory] = useState<string>('all');
  const [showRoutineModal, setShowRoutineModal] = useState(false);
  const [editingRoutine, setEditingRoutine] = useState<RoutineApi | null>(null);
  const [routineTitle, setRoutineTitle] = useState('');
  const [routineTime, setRoutineTime] = useState('08:00 AM');
  const [routineCategory, setRoutineCategory] = useState<RoutineApi['category']>('morning');
  const [routineNotes, setRoutineNotes] = useState('');

  const [showHabitModal, setShowHabitModal] = useState(false);
  const [habitTitle, setHabitTitle] = useState('');
  const [habitFrequency, setHabitFrequency] = useState<'daily' | 'weekly'>('daily');
  const [habitTarget, setHabitTarget] = useState('1');
  const [habitUnit, setHabitUnit] = useState('times');

  const [deleteTarget, setDeleteTarget] = useState<{
    kind: 'routine' | 'habit';
    id: string;
    label: string;
  } | null>(null);

  const { data: routinesData, isLoading: loadingRoutines } = useQuery({
    queryKey: queryKeys.routines,
    queryFn: () => apiFetch<{ todayIso: string; routines: RoutineApi[] }>('/api/v1/routines'),
  });

  const { data: habitsData } = useQuery({
    queryKey: queryKeys.habits,
    queryFn: () => apiFetch<{ todayIso: string; habits: HabitApi[] }>('/api/v1/habits'),
  });

  const todayIso = routinesData?.todayIso || habitsData?.todayIso || new Date().toISOString().slice(0, 10);
  const routines = routinesData?.routines ?? [];
  const habits = habitsData?.habits ?? [];
  const last7Days = getPast7DateIsos(todayIso);

  const invalidateAll = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: queryKeys.routines }),
      queryClient.invalidateQueries({ queryKey: queryKeys.habits }),
      queryClient.invalidateQueries({ queryKey: queryKeys.dashboardSummary }),
    ]);
  };

  const toggleRoutineMutation = useMutation({
    mutationFn: (id: string) =>
      apiFetch(`/api/v1/routines/${id}/logs/${todayIso}`, { method: 'POST' }),
    onSuccess: invalidateAll,
  });

  const saveRoutineMutation = useMutation({
    mutationFn: ({ id, payload }: { id?: string; payload: Record<string, unknown> }) =>
      id
        ? apiFetch(`/api/v1/routines/${id}`, { method: 'PATCH', body: JSON.stringify(payload) })
        : apiFetch('/api/v1/routines', { method: 'POST', body: JSON.stringify(payload) }),
    onSuccess: async () => {
      await invalidateAll();
      setShowRoutineModal(false);
      setEditingRoutine(null);
      toast({
        title: editingRoutine ? 'Routine updated' : 'Routine added',
        variant: 'success',
      });
    },
  });

  const createHabitMutation = useMutation({
    mutationFn: (payload: Record<string, unknown>) =>
      apiFetch('/api/v1/habits', { method: 'POST', body: JSON.stringify(payload) }),
    onSuccess: async () => {
      await invalidateAll();
      setHabitTitle('');
      setShowHabitModal(false);
      toast({ title: 'Habit added', variant: 'success' });
    },
  });

  const logHabitMutation = useMutation({
    mutationFn: ({ id, delta }: { id: string; delta: number }) =>
      apiFetch(`/api/v1/habits/${id}/logs/${todayIso}`, {
        method: 'POST',
        body: JSON.stringify({ delta }),
      }),
    onSuccess: invalidateAll,
  });

  const deleteMutation = useMutation({
    mutationFn: ({ kind, id }: { kind: 'routine' | 'habit'; id: string }) =>
      apiFetch(kind === 'routine' ? `/api/v1/routines/${id}` : `/api/v1/habits/${id}`, {
        method: 'DELETE',
      }),
    onSuccess: async () => {
      await invalidateAll();
      toast({ title: 'Removed successfully', variant: 'info' });
    },
  });

  const openNewRoutineModal = () => {
    setEditingRoutine(null);
    setRoutineTitle('');
    setRoutineTime('08:00 AM');
    setRoutineCategory('morning');
    setRoutineNotes('');
    setShowRoutineModal(true);
  };

  const openEditRoutineModal = (item: RoutineApi, e: React.MouseEvent) => {
    e.stopPropagation();
    setEditingRoutine(item);
    setRoutineTitle(item.title);
    setRoutineTime(item.scheduledTime);
    setRoutineCategory(item.category);
    setRoutineNotes(item.notes || '');
    setShowRoutineModal(true);
  };

  const filteredRoutines = routines.filter((r) =>
    filterCategory === 'all' ? true : r.category === filterCategory
  );

  const totalCount = routines.length;
  const completedCount = routines.filter((r) => r.completedToday).length;
  const completionPercent = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;
  const maxStreak = routines.reduce((max, r) => Math.max(max, r.currentStreak), 0);

  const getCategoryMeta = (cat: RoutineApi['category']) => {
    switch (cat) {
      case 'morning':
        return { icon: Sun, color: 'text-warning', bg: 'bg-[#FEF3D6]' };
      case 'study':
        return { icon: BookOpen, color: 'text-primary', bg: 'bg-lavender' };
      case 'exercise':
        return { icon: Dumbbell, color: 'text-pinkAccent-dark', bg: 'bg-pinkAccent-soft' };
      case 'evening':
        return { icon: Moon, color: 'text-accent-blue', bg: 'bg-blueAccent-soft' };
    }
  };

  return (
    <DashboardLayout>
      <div className="space-y-6 animate-fade-in pb-10">
        {/* Header */}
        <div className="bg-white rounded-2xl md:rounded-[26px] p-6 border border-borderBase/80 shadow-soft flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="p-1.5 rounded-xl bg-lavender text-primary">
                <CalendarCheck2 className="w-5 h-5" />
              </span>
              <h1 className="text-xl md:text-2xl font-extrabold text-text-main">
                Daily Routine &amp; Habits
              </h1>
            </div>
            <p className="text-[13px] text-text-secondary">
              Build consistency with date-stamped consecutive streaks and measurable daily habits ({todayIso}).
            </p>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={() => setShowHabitModal(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-2xl bg-lavender text-primary text-[12px] font-bold hover:bg-primary hover:text-white transition-all"
            >
              <Repeat className="w-4 h-4" />
              <span>Add Habit</span>
            </button>
            <button
              type="button"
              onClick={openNewRoutineModal}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-primary text-white text-[13px] font-bold shadow-soft hover:bg-primary-hover transition-all"
            >
              <Plus className="w-4 h-4" />
              <span>Add Routine Block</span>
            </button>
          </div>
        </div>

        {/* Metrics Banner */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="bg-white rounded-2xl p-5 border border-borderBase/80 shadow-soft flex items-center justify-between">
            <div>
              <p className="text-[12px] text-text-secondary font-semibold">Today&apos;s Completion</p>
              <h3 className="text-2xl font-extrabold text-primary mt-1">{completionPercent}%</h3>
              <p className="text-[11px] text-text-muted mt-0.5">
                {completedCount} of {totalCount} routine blocks done
              </p>
            </div>
            <div className="w-12 h-12 rounded-2xl bg-lavender flex items-center justify-center text-primary">
              <Check className="w-6 h-6" />
            </div>
          </div>

          <div className="bg-white rounded-2xl p-5 border border-borderBase/80 shadow-soft flex items-center justify-between">
            <div>
              <p className="text-[12px] text-text-secondary font-semibold">Top Active Streak</p>
              <h3 className="text-2xl font-extrabold text-pinkAccent-dark mt-1">{maxStreak} Days</h3>
              <p className="text-[11px] text-text-muted mt-0.5">Verified consecutive day logs</p>
            </div>
            <div className="w-12 h-12 rounded-2xl bg-pinkAccent-soft flex items-center justify-center text-pinkAccent-dark">
              <Flame className="w-6 h-6" />
            </div>
          </div>

          <div className="bg-white rounded-2xl p-5 border border-borderBase/80 shadow-soft flex flex-col justify-center">
            <div className="flex items-center justify-between text-[12px] font-bold mb-2">
              <span className="text-text-main">Daily Routine Pace</span>
              <span className="text-primary">{completionPercent}%</span>
            </div>
            <div className="h-3 rounded-full bg-lavender-light overflow-hidden p-0.5">
              <div
                className="h-full rounded-full bg-gradient-to-r from-primary to-accent-blue transition-all duration-500"
                style={{ width: `${completionPercent}%` }}
              />
            </div>
          </div>
        </div>

        {/* Routine Filter Bar */}
        <div className="flex flex-wrap items-center gap-2 bg-white p-1.5 rounded-2xl border border-borderBase/80 shadow-soft w-fit">
          {['all', 'morning', 'study', 'exercise', 'evening'].map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setFilterCategory(cat)}
              className={`px-3.5 py-1.5 rounded-xl text-[12px] font-bold capitalize transition-all ${
                filterCategory === cat
                  ? 'bg-primary text-white shadow-soft'
                  : 'text-text-secondary hover:text-text-main hover:bg-lavender-light/60'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* Routine Timeline List */}
        {loadingRoutines ? (
          <div className="bg-white rounded-2xl p-8 text-center text-[13px] text-text-secondary border border-borderBase/80">
            Loading routines...
          </div>
        ) : filteredRoutines.length === 0 ? (
          <div className="bg-white rounded-2xl p-10 text-center border border-dashed border-borderBase">
            <p className="text-[13px] text-text-secondary">
              No routine blocks in this category yet. Click &ldquo;Add Routine Block&rdquo; to create one.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {filteredRoutines.map((item) => {
              const meta = getCategoryMeta(item.category);
              const Icon = meta.icon;
              return (
                <div
                  key={item.id}
                  onClick={() => toggleRoutineMutation.mutate(item.id)}
                  className={`bg-white rounded-2xl p-4 sm:p-5 border transition-all cursor-pointer flex flex-col sm:flex-row sm:items-center justify-between gap-4 group ${
                    item.completedToday
                      ? 'border-borderBase/50 bg-lavender-light/20 opacity-85'
                      : 'border-borderBase/80 shadow-soft hover:shadow-card hover:border-primary/40'
                  }`}
                >
                  <div className="flex items-center gap-4 min-w-0">
                    <div
                      className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 ${meta.bg} ${meta.color}`}
                    >
                      <Icon className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h4
                          className={`text-[15px] font-bold truncate ${
                            item.completedToday ? 'line-through text-text-muted' : 'text-text-main'
                          }`}
                        >
                          {item.title}
                        </h4>
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-lavender-light text-primary capitalize">
                          {item.category}
                        </span>
                      </div>
                      <div className="flex items-center flex-wrap gap-3 text-[11px] text-text-secondary mt-1">
                        <span className="inline-flex items-center gap-1 font-medium">
                          <Clock className="w-3 h-3 text-text-muted" />
                          {item.scheduledTime}
                        </span>
                        <span className="inline-flex items-center gap-1 font-bold text-pinkAccent-dark">
                          <Flame className="w-3 h-3" />
                          {item.currentStreak} day streak (best: {item.longestStreak})
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Right: 7-day dots + Edit/Delete/Check */}
                  <div className="flex items-center gap-3 shrink-0 self-end sm:self-center">
                    <div className="hidden md:flex items-center gap-1" title="Last 7 days">
                      {last7Days.map((dayIso) => {
                        const hit = item.recentDates.includes(dayIso);
                        return (
                          <span
                            key={dayIso}
                            title={dayIso}
                            className={`w-2.5 h-2.5 rounded-full ${
                              hit ? 'bg-success' : 'bg-borderBase'
                            }`}
                          />
                        );
                      })}
                    </div>

                    <button
                      type="button"
                      onClick={(e) => openEditRoutineModal(item, e)}
                      className="p-2 rounded-xl text-text-muted hover:text-primary hover:bg-lavender-light"
                      title="Edit routine"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setDeleteTarget({
                          kind: 'routine',
                          id: item.id,
                          label: item.title,
                        });
                      }}
                      className="p-2 rounded-xl text-text-muted hover:text-pinkAccent-dark hover:bg-pinkAccent-soft/50"
                      title="Delete routine"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                    <span
                      className={`w-7 h-7 rounded-xl border-2 flex items-center justify-center transition-all ${
                        item.completedToday
                          ? 'bg-primary border-primary text-white shadow-soft'
                          : 'border-borderBase text-transparent'
                      }`}
                    >
                      <Check className="w-4 h-4 stroke-[3]" />
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Measurable Habits Tracker Section */}
        <div className="bg-white rounded-2xl md:rounded-[26px] p-5 sm:p-6 border border-borderBase/80 shadow-soft">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-[16px] font-bold text-text-main">Quantifiable Habits</h2>
              <p className="text-[11px] text-text-secondary">
                Log daily reps, glasses, flashcards, or pages read.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowHabitModal(true)}
              className="text-[12px] font-bold text-primary hover:underline"
            >
              + New Habit
            </button>
          </div>

          {habits.length === 0 ? (
            <p className="text-[12px] text-text-muted py-4 text-center">
              No habits created yet. Track repeatable daily goals here!
            </p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
              {habits.map((h) => {
                const reached = h.todayCount >= h.targetCountPerPeriod;
                return (
                  <div
                    key={h.id}
                    className={`p-4 rounded-2xl border transition-all flex flex-col justify-between gap-3 ${
                      reached
                        ? 'bg-[#E5F5EC]/40 border-success/40'
                        : 'bg-lavender-light/20 border-borderBase/70'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="text-[10px] font-bold uppercase text-primary bg-white px-2 py-0.5 rounded-full border border-borderBase/60">
                          {h.frequency}
                        </span>
                        <h4 className="text-[14px] font-bold text-text-main mt-1.5">{h.title}</h4>
                        <p className="text-[11px] text-pinkAccent-dark font-semibold mt-0.5 flex items-center gap-1">
                          <Flame className="w-3 h-3" />
                          <span>{h.currentStreak} day streak</span>
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          setDeleteTarget({ kind: 'habit', id: h.id, label: h.title })
                        }
                        className="p-1 text-text-muted hover:text-pinkAccent-dark"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <div className="flex items-center justify-between pt-2 border-t border-borderBase/50">
                      <span className="text-[12px] font-bold text-text-main">
                        {h.todayCount} / {h.targetCountPerPeriod} {h.unitLabel}
                      </span>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => logHabitMutation.mutate({ id: h.id, delta: -1 })}
                          className="w-7 h-7 rounded-xl bg-white border border-borderBase flex items-center justify-center text-text-secondary hover:text-text-main"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => logHabitMutation.mutate({ id: h.id, delta: 1 })}
                          className="w-7 h-7 rounded-xl bg-primary text-white flex items-center justify-center hover:bg-primary-hover"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Add/Edit Routine Modal */}
        {showRoutineModal && (
          <div className="fixed inset-0 z-50 bg-text-main/25 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-white rounded-[26px] max-w-md w-full p-6 shadow-float border border-borderBase">
              <h3 className="text-[16px] font-bold text-text-main mb-4">
                {editingRoutine ? 'Edit Routine Block' : 'Add Routine Block'}
              </h3>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!routineTitle.trim()) return;
                  saveRoutineMutation.mutate({
                    id: editingRoutine?.id,
                    payload: {
                      title: routineTitle.trim(),
                      scheduledTime: routineTime.trim() || '08:00 AM',
                      category: routineCategory,
                      notes: routineNotes.trim() || null,
                    },
                  });
                }}
                className="space-y-3.5"
              >
                <div>
                  <label className="text-[11px] font-bold uppercase text-text-secondary block mb-1">
                    Title
                  </label>
                  <input
                    type="text"
                    required
                    value={routineTitle}
                    onChange={(e) => setRoutineTitle(e.target.value)}
                    placeholder="e.g. Morning Deep Focus"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-borderBase text-[13px]"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-[11px] font-bold uppercase text-text-secondary block mb-1">
                      Scheduled Time
                    </label>
                    <input
                      type="text"
                      value={routineTime}
                      onChange={(e) => setRoutineTime(e.target.value)}
                      placeholder="08:00 AM"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-borderBase text-[13px]"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-bold uppercase text-text-secondary block mb-1">
                      Category
                    </label>
                    <select
                      value={routineCategory}
                      onChange={(e) => setRoutineCategory(e.target.value as any)}
                      className="w-full px-3 py-2.5 rounded-xl border border-borderBase text-[13px] bg-white"
                    >
                      <option value="morning">Morning</option>
                      <option value="study">Study</option>
                      <option value="exercise">Exercise</option>
                      <option value="evening">Evening</option>
                    </select>
                  </div>
                </div>
                <div>
                  <label className="text-[11px] font-semibold text-text-secondary block mb-1">
                    Notes (Optional)
                  </label>
                  <input
                    type="text"
                    value={routineNotes}
                    onChange={(e) => setRoutineNotes(e.target.value)}
                    placeholder="Details or checklist cue..."
                    className="w-full px-3.5 py-2 rounded-xl border border-borderBase text-[13px]"
                  />
                </div>
                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowRoutineModal(false)}
                    className="px-4 py-2 rounded-xl text-[12px] font-semibold text-text-secondary hover:bg-lavender"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={saveRoutineMutation.isPending}
                    className="px-5 py-2 rounded-xl bg-primary text-white text-[12px] font-bold"
                  >
                    Save Routine
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Add Habit Modal */}
        {showHabitModal && (
          <div className="fixed inset-0 z-50 bg-text-main/25 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-white rounded-[26px] max-w-md w-full p-6 shadow-float border border-borderBase">
              <h3 className="text-[16px] font-bold text-text-main mb-4">Create Quantifiable Habit</h3>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!habitTitle.trim()) return;
                  createHabitMutation.mutate({
                    title: habitTitle.trim(),
                    frequency: habitFrequency,
                    targetCountPerPeriod: Math.max(1, Number(habitTarget) || 1),
                    unitLabel: habitUnit.trim() || 'times',
                  });
                }}
                className="space-y-3"
              >
                <div>
                  <label className="text-[11px] font-bold uppercase text-text-secondary block mb-1">
                    Habit Title
                  </label>
                  <input
                    type="text"
                    required
                    value={habitTitle}
                    onChange={(e) => setHabitTitle(e.target.value)}
                    placeholder="e.g. Solve LeetCode Problems"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-borderBase text-[13px]"
                  />
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label className="text-[11px] font-semibold text-text-secondary block mb-1">
                      Frequency
                    </label>
                    <select
                      value={habitFrequency}
                      onChange={(e) => setHabitFrequency(e.target.value as any)}
                      className="w-full px-2.5 py-2 rounded-xl border border-borderBase text-[12px] bg-white"
                    >
                      <option value="daily">Daily</option>
                      <option value="weekly">Weekly</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-[11px] font-semibold text-text-secondary block mb-1">
                      Target
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={50}
                      value={habitTarget}
                      onChange={(e) => setHabitTarget(e.target.value)}
                      className="w-full px-2.5 py-2 rounded-xl border border-borderBase text-[12px]"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-semibold text-text-secondary block mb-1">
                      Unit
                    </label>
                    <input
                      type="text"
                      value={habitUnit}
                      onChange={(e) => setHabitUnit(e.target.value)}
                      placeholder="problems"
                      className="w-full px-2.5 py-2 rounded-xl border border-borderBase text-[12px]"
                    />
                  </div>
                </div>
                <div className="flex justify-end gap-2 pt-3">
                  <button
                    type="button"
                    onClick={() => setShowHabitModal(false)}
                    className="px-4 py-2 rounded-xl text-[12px] font-semibold text-text-secondary hover:bg-lavender"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={createHabitMutation.isPending}
                    className="px-5 py-2 rounded-xl bg-primary text-white text-[12px] font-bold"
                  >
                    Create Habit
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
            deleteTarget ? `Remove "${deleteTarget.label}" permanently?` : 'Remove item?'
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
