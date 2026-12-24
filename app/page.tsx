'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { Sparkles, UploadCloud, ArrowRight } from 'lucide-react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { WelcomeHero } from '@/components/dashboard/WelcomeHero';
import { StatsCard } from '@/components/dashboard/StatsCard';
import {
  ProductivityChart,
  StudyHoursChart,
  WeeklyProgressCard,
  TaskDistributionChart,
} from '@/components/dashboard/Charts';
import { ClassCards } from '@/components/dashboard/ClassCards';
import { LessonsTable } from '@/components/dashboard/LessonsTable';
import { storageService } from '@/lib/storage';
import { Task, Subject } from '@/types';
import { useAuthUser } from '@/components/providers/AuthUserContext';
import { useToast } from '@/components/ui/ToastProvider';

function DashboardContent() {
  const { user, refreshUser } = useAuthUser();
  const { toast } = useToast();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [hasLegacySnapshot, setHasLegacySnapshot] = useState(false);
  const [importing, setImporting] = useState(false);

  const loadData = () => {
    setTasks(storageService.getTasks());
    setSubjects(storageService.getSubjects());
    if (typeof window !== 'undefined') {
      const hasLegacy = Boolean(
        localStorage.getItem('dayflow_tasks_v1') ||
          localStorage.getItem('dayflow_subjects_v1') ||
          localStorage.getItem('dayflow_routines_v1')
      );
      setHasLegacySnapshot(hasLegacy);
    }
  };

  useEffect(() => {
    loadData();
    const handleSync = () => loadData();
    window.addEventListener('dayflow-sync', handleSync);
    return () => window.removeEventListener('dayflow-sync', handleSync);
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
      const res = await fetch('/api/v1/import/local-snapshot', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error?.message || 'Import failed');
      }
      toast({
        title: 'Workspace imported to PostgreSQL',
        description: `Imported ${data.imported.tasks} tasks, ${data.imported.subjects} subjects, and ${data.imported.routines} routines.`,
        variant: 'success',
      });
      await refreshUser();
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

  const completedCount = tasks.filter((t) => t.status === 'completed').length;
  const remainingCount = tasks.filter((t) => t.status !== 'completed').length;
  const firstName = user?.profile?.fullName?.split(' ')[0] || 'Student';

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

      {/* Top Hero Card + Weather Card */}
      <WelcomeHero
        completedTasksCount={completedCount}
        remainingTasksCount={remainingCount}
        studyHoursToday="2h 30m"
        userName={firstName}
      />

      {/* 4 Summary Statistic Cards */}
      <StatsCard />

      {/* Primary Analytics Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        <div className="lg:col-span-8">
          <ProductivityChart />
        </div>
        <div className="lg:col-span-4">
          <WeeklyProgressCard />
        </div>
      </div>

      {/* Secondary Analytics Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        <div className="lg:col-span-6">
          <StudyHoursChart />
        </div>
        <div className="lg:col-span-6">
          <TaskDistributionChart />
        </div>
      </div>

      {/* Classes Section */}
      <ClassCards subjects={subjects} />

      {/* Lessons Ledger Table */}
      <LessonsTable />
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
