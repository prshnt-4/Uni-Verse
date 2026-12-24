'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Sparkles, UploadCloud, ArrowRight } from 'lucide-react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { WelcomeHero } from '@/components/dashboard/WelcomeHero';
import { StatsCard } from '@/components/dashboard/StatsCard';
import {
  ProductivityChart,
  StudyHoursChart,
  WeeklyProgressCard,
  TaskDistributionChart,
  ProductivityPoint,
  StudyHourPoint,
  TaskDistributionSlice,
} from '@/components/dashboard/Charts';
import { ClassCards, DashboardSubjectItem } from '@/components/dashboard/ClassCards';
import { LessonsTable, CourseMaterialItem } from '@/components/dashboard/LessonsTable';
import { storageService } from '@/lib/storage';
import { useAuthUser } from '@/components/providers/AuthUserContext';
import { useToast } from '@/components/ui/ToastProvider';
import { apiFetch, queryKeys } from '@/lib/api-client';

interface DashboardSummaryResponse {
  kpis: {
    completedTasksCount: number;
    remainingTasksCount: number;
    tasksCompletedThisWeek: number;
    totalTasksCount: number;
    studyHoursTodayMinutes: number;
    studyHoursThisWeek: number;
    weeklyGoalHours: number;
    activeProjectsCount: number;
    activeRoutinesCount: number;
    weeklyProgressPercent: number;
  };
  charts: {
    productivityOverview: ProductivityPoint[];
    studyHoursDistribution: StudyHourPoint[];
    taskDistribution: TaskDistributionSlice[];
  };
  featuredSubjects: DashboardSubjectItem[];
  nextUp: {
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
  };
  courseMaterials: CourseMaterialItem[];
  sidebarBadges: {
    priority: number;
    inbox: number;
  };
}

function formatMinutesLabel(minutes: number): string {
  if (!minutes || minutes <= 0) return '0m';
  const hrs = Math.floor(minutes / 60);
  const mins = minutes % 60;
  if (hrs === 0) return `${mins}m`;
  return mins === 0 ? `${hrs}h` : `${hrs}h ${mins}m`;
}

function DashboardContent() {
  const { user, refreshUser } = useAuthUser();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [hasLegacySnapshot, setHasLegacySnapshot] = useState(false);
  const [importing, setImporting] = useState(false);

  const { data: summary } = useQuery({
    queryKey: queryKeys.dashboardSummary,
    queryFn: () => apiFetch<DashboardSummaryResponse>('/api/v1/dashboard/summary'),
  });

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const hasLegacy = Boolean(
        localStorage.getItem('dayflow_tasks_v1') ||
          localStorage.getItem('dayflow_subjects_v1') ||
          localStorage.getItem('dayflow_routines_v1')
      );
      setHasLegacySnapshot(hasLegacy);
    }
  }, []);

  const handleImportSnapshot = async () => {
    setImporting(true);
    try {
      const payload = {
        profile: storageService.getProfile(),
        subjects: storageService.getSubjects(),
        tasks: storageService.getTasks(),
        routines: storageService.getRoutines(),
        sessions: storageService.getStudySessions(),
        schedule: storageService.getSchedule(),
        deadlines: storageService.getDeadlines(),
      };
      const data = await apiFetch<{
        imported: { tasks: number; subjects: number; routines: number };
      }>('/api/v1/import/local-snapshot', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      toast({
        title: 'Workspace imported to PostgreSQL',
        description: `Imported ${data.imported.tasks} tasks, ${data.imported.subjects} subjects, and ${data.imported.routines} routines.`,
        variant: 'success',
      });
      await Promise.all([refreshUser(), queryClient.invalidateQueries()]);
    } catch (err) {
      toast({
        title: 'Could not import snapshot',
        description: err instanceof Error ? err.message : 'Please try again.',
        variant: 'error',
      });
    } finally {
      setImporting(false);
    }
  };

  const kpis = summary?.kpis;
  const firstName = user?.profile?.fullName?.split(' ')[0] || user?.username || 'Student';

  return (
    <div className="space-y-6 animate-fade-in pb-10">
      {user?.profile && !user.profile.onboardingCompleted && (
        <div className="rounded-2xl bg-white border border-primary/30 p-4 shadow-soft flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-lavender text-primary flex items-center justify-center shrink-0">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <p className="text-[13px] font-bold text-text-main">
                Finish setting up your student profile
              </p>
              <p className="text-[11px] text-text-secondary">
                Add your university, department, and skills to personalize Uni-Verse.
              </p>
            </div>
          </div>
          <Link
            href="/onboarding"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary text-white text-[12px] font-bold hover:bg-primary-hover shrink-0"
          >
            <span>Complete Onboarding</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      )}

      {user?.profile && !user.profile.hasImportedLocalSnapshot && hasLegacySnapshot && (
        <div className="rounded-2xl bg-lavender-light border border-lavender p-4 shadow-soft flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-white text-primary flex items-center justify-center shrink-0">
              <UploadCloud className="w-4 h-4" />
            </div>
            <div>
              <p className="text-[13px] font-bold text-text-main">
                Local browser workspace detected
              </p>
              <p className="text-[11px] text-text-secondary">
                Import your saved local tasks, subjects, and routines into your cloud account.
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={importing}
            onClick={handleImportSnapshot}
            className="px-4 py-2 rounded-xl bg-primary text-white text-[12px] font-bold hover:bg-primary-hover disabled:opacity-60 shrink-0"
          >
            {importing ? 'Importing...' : 'Import to Account'}
          </button>
        </div>
      )}

      <WelcomeHero
        completedTasksCount={kpis?.completedTasksCount ?? 0}
        remainingTasksCount={kpis?.remainingTasksCount ?? 0}
        studyHoursToday={formatMinutesLabel(kpis?.studyHoursTodayMinutes ?? 0)}
        userName={firstName}
        nextUp={summary?.nextUp}
      />

      <StatsCard kpis={kpis} />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        <div className="lg:col-span-8">
          <ProductivityChart data={summary?.charts.productivityOverview} />
        </div>
        <div className="lg:col-span-4">
          <WeeklyProgressCard
            progressPercent={kpis?.weeklyProgressPercent ?? 0}
            completedCount={kpis?.completedTasksCount ?? 0}
            totalCount={kpis?.totalTasksCount ?? 0}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        <div className="lg:col-span-6">
          <StudyHoursChart data={summary?.charts.studyHoursDistribution} />
        </div>
        <div className="lg:col-span-6">
          <TaskDistributionChart data={summary?.charts.taskDistribution} />
        </div>
      </div>

      <ClassCards subjects={summary?.featuredSubjects ?? []} />

      <LessonsTable materials={summary?.courseMaterials ?? []} />
    </div>
  );
}

export default function DashboardPage() {
  return (
    <DashboardLayout>
      <DashboardContent />
    </DashboardLayout>
  );
}
