'use client';

import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Pause, Play, CheckCircle2, X, Timer } from 'lucide-react';
import { apiFetch, queryKeys } from '@/lib/api-client';
import { useToast } from '@/components/ui/ToastProvider';

interface ActiveTimerState {
  sessionId: string | null;
  subjectId: string;
  subjectName: string;
  subjectCode: string;
  topic: string;
  targetMinutes: number;
  remainingSeconds: number;
  elapsedSeconds: number;
  running: boolean;
  mode: 'pomodoro' | 'deep_work';
}

interface StartTimerArgs {
  subjectId: string;
  subjectName: string;
  subjectCode: string;
  topic: string;
  targetMinutes?: number;
  mode?: 'pomodoro' | 'deep_work';
  existingSessionId?: string;
}

interface FocusTimerContextValue {
  timer: ActiveTimerState | null;
  startTimer: (args: StartTimerArgs) => Promise<void>;
  pauseTimer: () => void;
  resumeTimer: () => void;
  discardTimer: () => void;
  completeTimer: (focusRating?: number) => Promise<void>;
  completing: boolean;
}

const STORAGE_KEY = 'universe_active_focus_timer_v1';
const FocusTimerContext = createContext<FocusTimerContextValue | null>(null);

export function FocusTimerProvider({ children }: { children: React.ReactNode }) {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [timer, setTimer] = useState<ActiveTimerState | null>(null);
  const [completing, setCompleting] = useState(false);

  // Restore persisted focus timer cleanly on client mount
  useEffect(() => {
    try {
      const raw = sessionStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as ActiveTimerState;
        if (parsed && parsed.subjectId && parsed.topic) {
          setTimer(parsed);
        }
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  useEffect(() => {
    try {
      if (timer) {
        sessionStorage.setItem(STORAGE_KEY, JSON.stringify(timer));
      } else {
        sessionStorage.removeItem(STORAGE_KEY);
      }
    } catch {
      // ignore storage errors
    }
  }, [timer]);

  const isRunning = Boolean(timer?.running);

  useEffect(() => {
    if (!isRunning) return;
    const interval = setInterval(() => {
      setTimer((prev) => {
        if (!prev || !prev.running) return prev;
        const nextRemaining = Math.max(0, prev.remainingSeconds - 1);
        return {
          ...prev,
          remainingSeconds: nextRemaining,
          elapsedSeconds: prev.elapsedSeconds + 1,
          running: nextRemaining > 0,
        };
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [isRunning]);

  const startTimer = useCallback(
    async (args: StartTimerArgs) => {
      const minutes = args.targetMinutes ?? 25;
      const mode = args.mode ?? 'pomodoro';
      let sessionId = args.existingSessionId ?? null;

      if (!sessionId) {
        const now = new Date();
        const endsAt = new Date(now.getTime() + minutes * 60 * 1000);
        const res = await apiFetch<{ session: { id: string } }>('/api/v1/study-sessions', {
          method: 'POST',
          body: JSON.stringify({
            subjectId: args.subjectId,
            topic: args.topic,
            startsAt: now.toISOString(),
            endsAt: endsAt.toISOString(),
            durationMinutes: minutes,
            mode,
            syncToCalendar: true,
          }),
        });
        sessionId = res.session.id;
        queryClient.invalidateQueries({ queryKey: ['study-sessions'] });
        queryClient.invalidateQueries({ queryKey: queryKeys.dashboardSummary });
      }

      setTimer({
        sessionId,
        subjectId: args.subjectId,
        subjectName: args.subjectName,
        subjectCode: args.subjectCode,
        topic: args.topic,
        targetMinutes: minutes,
        remainingSeconds: minutes * 60,
        elapsedSeconds: 0,
        running: true,
        mode,
      });
      toast({
        title: `Focus timer started (${minutes}m)`,
        description: `${args.subjectCode}: ${args.topic}`,
        variant: 'success',
      });
    },
    [queryClient, toast]
  );

  const pauseTimer = useCallback(() => {
    setTimer((prev) => (prev ? { ...prev, running: false } : null));
  }, []);

  const resumeTimer = useCallback(() => {
    setTimer((prev) =>
      prev && prev.remainingSeconds > 0 ? { ...prev, running: true } : prev
    );
  }, []);

  const discardTimer = useCallback(() => {
    setTimer(null);
  }, []);

  const completeTimer = useCallback(
    async (focusRating = 5) => {
      if (!timer) return;
      setCompleting(true);
      try {
        const actualMinutes = Math.max(
          1,
          Math.round(timer.elapsedSeconds / 60) || timer.targetMinutes
        );
        if (timer.sessionId) {
          await apiFetch(`/api/v1/study-sessions/${timer.sessionId}`, {
            method: 'PATCH',
            body: JSON.stringify({
              completed: true,
              actualMinutes,
              focusRating,
            }),
          });
        }
        await Promise.all([
          queryClient.invalidateQueries({ queryKey: ['study-sessions'] }),
          queryClient.invalidateQueries({ queryKey: queryKeys.subjects }),
          queryClient.invalidateQueries({ queryKey: queryKeys.dashboardSummary }),
          queryClient.invalidateQueries({ queryKey: ['calendar'] }),
        ]);
        toast({
          title: 'Focus session completed!',
          description: `Logged ${actualMinutes}m for ${timer.subjectCode}`,
          variant: 'success',
        });
        setTimer(null);
      } catch (err) {
        toast({
          title: 'Failed to save focus session',
          description: err instanceof Error ? err.message : 'Please try again',
          variant: 'error',
        });
      } finally {
        setCompleting(false);
      }
    },
    [timer, queryClient, toast]
  );

  const formatClock = (secs: number) => {
    const mins = Math.floor(secs / 60);
    const rem = secs % 60;
    return `${String(mins).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
  };

  return (
    <FocusTimerContext.Provider
      value={{
        timer,
        startTimer,
        pauseTimer,
        resumeTimer,
        discardTimer,
        completeTimer,
        completing,
      }}
    >
      {children}

      {timer && (
        <div
          className="fixed bottom-4 right-4 z-50 flex items-center gap-3 px-4 py-3 rounded-2xl bg-text-main text-white shadow-float border border-white/10 max-w-md"
          data-testid="focus-timer-bar"
        >
          <div className="w-9 h-9 rounded-xl bg-primary flex items-center justify-center shrink-0">
            <Timer className="w-4 h-4 text-white" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded bg-white/15 text-lavender">
                {timer.subjectCode}
              </span>
              <span className="font-mono text-[15px] font-extrabold tabular-nums">
                {formatClock(timer.remainingSeconds)}
              </span>
            </div>
            <p className="text-[11px] text-white/80 truncate mt-0.5">{timer.topic}</p>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              onClick={timer.running ? pauseTimer : resumeTimer}
              className="p-2 rounded-xl bg-white/10 hover:bg-white/20 transition-colors"
              title={timer.running ? 'Pause focus timer' : 'Resume focus timer'}
              aria-label={timer.running ? 'Pause focus timer' : 'Resume focus timer'}
            >
              {timer.running ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            </button>
            <button
              onClick={() => completeTimer(5)}
              disabled={completing}
              className="px-2.5 py-1.5 rounded-xl bg-success text-text-main text-[11px] font-bold hover:opacity-90 transition-opacity flex items-center gap-1 disabled:opacity-60"
              title="Finish and log study session"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Done</span>
            </button>
            <button
              onClick={discardTimer}
              className="p-1.5 rounded-xl text-white/60 hover:text-white hover:bg-white/10 transition-colors"
              title="Dismiss focus timer"
              aria-label="Dismiss focus timer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}
    </FocusTimerContext.Provider>
  );
}

export function useFocusTimer() {
  const ctx = useContext(FocusTimerContext);
  if (!ctx) {
    throw new Error('useFocusTimer must be used inside FocusTimerProvider');
  }
  return ctx;
}
