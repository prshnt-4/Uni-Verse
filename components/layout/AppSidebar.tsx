'use client';

import React, { Suspense, useState } from 'react';
import Link from 'next/link';
import { usePathname, useSearchParams } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import {
  Menu,
  Search,
  HelpCircle,
  FolderKanban,
  Archive,
  BarChart3,
  LayoutDashboard,
  CalendarCheck2,
  GraduationCap,
  CalendarDays,
  StickyNote,
  ChevronDown,
  X,
} from 'lucide-react';
import { FriendsSection } from '../friends/FriendsSection';
import { apiFetch, queryKeys } from '@/lib/api-client';

interface DashboardBadgeSummary {
  sidebarBadges?: {
    priority: number;
    inbox: number;
  };
}

interface AppSidebarProps {
  mobileOpen?: boolean;
  onCloseMobile?: () => void;
  collapsed?: boolean;
  onToggleCollapse?: () => void;
  onOpenSearch?: () => void;
}

function AppSidebarInner({
  mobileOpen = false,
  onCloseMobile,
  collapsed = false,
  onToggleCollapse,
  onOpenSearch,
}: AppSidebarProps) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const currentView = searchParams.get('view') || '';
  const [tasksSubmenuOpen, setTasksSubmenuOpen] = useState(true);
  const [showHelpModal, setShowHelpModal] = useState(false);

  const { data: summary } = useQuery({
    queryKey: queryKeys.dashboardSummary,
    queryFn: () => apiFetch<DashboardBadgeSummary>('/api/v1/dashboard/summary'),
  });

  const priorityCount = summary?.sidebarBadges?.priority ?? 0;
  const inboxCount = summary?.sidebarBadges?.inbox ?? 0;

  const taskSubItems = [
    {
      name: 'Priority',
      viewKey: 'priority',
      href: '/tasks?view=priority',
      badge: priorityCount > 0 ? String(priorityCount) : undefined,
      badgeColor: 'bg-blueAccent-soft text-accent-blue',
    },
    {
      name: 'Board',
      viewKey: 'board',
      href: '/projects',
    },
    {
      name: 'Inbox',
      viewKey: 'inbox',
      href: '/tasks?view=inbox',
      badge: inboxCount > 0 ? String(inboxCount) : undefined,
      badgeColor: 'bg-blueAccent-soft text-accent-blue',
    },
    {
      name: 'Activity',
      viewKey: 'activity',
      href: '/tasks?view=activity',
    },
  ];

  return (
    <>
      {/* Mobile Backdrop */}
      {mobileOpen && (
        <div
          className="fixed inset-0 bg-text-main/20 backdrop-blur-sm z-40 lg:hidden"
          onClick={onCloseMobile}
        />
      )}

      {/* Permanently Fixed Sidebar (220px, height: 100vh) */}
      <aside
        className={`fixed top-0 bottom-0 left-0 z-40 bg-white border border-borderBase/70 rounded-[20px] overflow-hidden flex flex-col justify-between transition-all duration-300 ease-in-out shadow-soft ${
          collapsed ? 'w-[72px]' : 'w-[220px]'
        } ${mobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}`}
        style={{ height: '100vh' }}
      >
        {/* Top Icons Bar */}
        <div className="shrink-0 p-3.5 pb-2.5 border-b border-borderBase/50 flex items-center justify-between">
          <button
            onClick={onToggleCollapse || onCloseMobile}
            className="p-1.5 rounded-xl text-text-secondary hover:text-text-main hover:bg-lavender-light transition-colors"
            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            aria-label="Toggle sidebar"
          >
            <Menu className="w-4 h-4 stroke-[2]" />
          </button>

          {!collapsed && (
            <>
              <button
                onClick={onOpenSearch}
                className="p-1.5 rounded-xl text-text-secondary hover:text-text-main hover:bg-lavender-light transition-colors"
                title="Command Search (⌘K)"
                aria-label="Quick search"
              >
                <Search className="w-4 h-4 stroke-[2]" />
              </button>

              <button
                onClick={() => setShowHelpModal(true)}
                className="p-1.5 rounded-xl text-text-secondary hover:text-text-main hover:bg-lavender-light transition-colors"
                title="Uni-Verse Shortcuts & Help"
                aria-label="Help"
              >
                <HelpCircle className="w-4 h-4 stroke-[2]" />
              </button>

              {onCloseMobile && (
                <button
                  onClick={onCloseMobile}
                  className="lg:hidden p-1.5 rounded-xl text-text-secondary hover:bg-lavender"
                  aria-label="Close sidebar"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </>
          )}
        </div>

        {/* Scrollable Navigation Container */}
        <div className="flex-1 overflow-y-auto overflow-x-hidden p-3 space-y-1">
          <Link
            href="/projects"
            onClick={onCloseMobile}
            className={`flex items-center gap-2.5 px-3 py-2 rounded-2xl text-[13px] font-semibold transition-all ${
              pathname === '/projects'
                ? 'bg-lavender text-primary shadow-inner-soft'
                : 'text-text-secondary hover:text-text-main hover:bg-lavender-light'
            }`}
            title="Projects"
          >
            <div className="w-4 h-4 flex items-center justify-center shrink-0">
              <FolderKanban className="w-4 h-4 stroke-[2]" />
            </div>
            {!collapsed && <span>Project</span>}
          </Link>

          <div>
            <button
              onClick={() => setTasksSubmenuOpen(!tasksSubmenuOpen)}
              className={`w-full flex items-center justify-between px-3 py-2 rounded-2xl text-[13px] font-semibold transition-all ${
                pathname === '/tasks' && currentView !== 'archive'
                  ? 'text-primary'
                  : 'text-text-secondary hover:text-text-main hover:bg-lavender-light'
              }`}
              title="Tasks"
            >
              <div className="flex items-center gap-2.5">
                <div className="flex items-center gap-1 shrink-0">
                  <span className="w-1.5 h-1.5 rounded-full bg-accent-blue" />
                  <span className="w-1.5 h-1.5 rounded-full bg-warning" />
                </div>
                {!collapsed && <span>Tasks</span>}
              </div>
              {!collapsed && (
                <ChevronDown
                  className={`w-3.5 h-3.5 text-text-muted transition-transform duration-200 ${
                    tasksSubmenuOpen ? 'rotate-180' : ''
                  }`}
                />
              )}
            </button>

            {!collapsed && tasksSubmenuOpen && (
              <div className="mt-0.5 space-y-0.5 pl-3">
                {taskSubItems.map((item) => {
                  const isItemActive =
                    item.viewKey === 'board'
                      ? pathname === '/projects'
                      : pathname === '/tasks' && currentView === item.viewKey;

                  return (
                    <Link
                      key={item.name}
                      href={item.href}
                      onClick={onCloseMobile}
                      className={`flex items-center justify-between px-3 py-1.5 rounded-xl text-[12px] font-medium transition-all ${
                        isItemActive
                          ? 'bg-lavender text-primary font-bold shadow-soft'
                          : 'text-text-secondary hover:text-text-main hover:bg-lavender-light/50'
                      }`}
                    >
                      <span>{item.name}</span>
                      {item.badge && (
                        <span
                          className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full ${item.badgeColor}`}
                        >
                          {item.badge}
                        </span>
                      )}
                    </Link>
                  );
                })}
              </div>
            )}
          </div>

          <div className="pt-2 space-y-0.5">
            <Link
              href="/tasks?view=archive"
              onClick={onCloseMobile}
              className={`flex items-center gap-2.5 px-3 py-2 rounded-2xl text-[13px] font-semibold transition-all ${
                pathname === '/tasks' && currentView === 'archive'
                  ? 'bg-lavender text-primary shadow-inner-soft'
                  : 'text-text-secondary hover:text-text-main hover:bg-lavender-light'
              }`}
              title="Archive"
            >
              <div className="w-4 h-4 flex items-center justify-center shrink-0">
                <Archive className="w-4 h-4 stroke-[2]" />
              </div>
              {!collapsed && <span>Archive</span>}
            </Link>

            <Link
              href="/analytics"
              onClick={onCloseMobile}
              className={`flex items-center gap-2.5 px-3 py-2 rounded-2xl text-[13px] font-semibold transition-all ${
                pathname === '/analytics'
                  ? 'bg-lavender text-primary shadow-inner-soft'
                  : 'text-text-secondary hover:text-text-main hover:bg-lavender-light'
              }`}
              title="Analytics"
            >
              <div className="w-4 h-4 flex items-center justify-center shrink-0">
                <BarChart3 className="w-4 h-4 stroke-[2]" />
              </div>
              {!collapsed && <span>Analytics</span>}
            </Link>
          </div>

          {!collapsed && (
            <div className="pt-2.5 mt-2 border-t border-borderBase/40 space-y-0.5">
              <span className="text-[10px] font-bold text-text-muted px-2.5 uppercase tracking-wider block mb-1">
                Hubs
              </span>
              <Link
                href="/"
                onClick={onCloseMobile}
                className={`flex items-center gap-2.5 px-3 py-1.5 rounded-xl text-[11px] font-semibold transition-colors ${
                  pathname === '/'
                    ? 'text-primary font-bold bg-lavender-light'
                    : 'text-text-secondary hover:text-text-main'
                }`}
              >
                <LayoutDashboard className="w-3.5 h-3.5 text-primary" />
                <span>Dashboard</span>
              </Link>
              <Link
                href="/tasks"
                onClick={onCloseMobile}
                className={`flex items-center gap-2.5 px-3 py-1.5 rounded-xl text-[11px] font-semibold transition-colors ${
                  pathname === '/tasks' && !currentView
                    ? 'text-primary font-bold bg-lavender-light'
                    : 'text-text-secondary hover:text-text-main'
                }`}
              >
                <CalendarCheck2 className="w-3.5 h-3.5 text-primary" />
                <span>All Tasks</span>
              </Link>
              <Link
                href="/routine"
                onClick={onCloseMobile}
                className={`flex items-center gap-2.5 px-3 py-1.5 rounded-xl text-[11px] font-semibold transition-colors ${
                  pathname === '/routine'
                    ? 'text-primary font-bold bg-lavender-light'
                    : 'text-text-secondary hover:text-text-main'
                }`}
              >
                <CalendarCheck2 className="w-3.5 h-3.5 text-accent-blue" />
                <span>My Routine</span>
              </Link>
              <Link
                href="/study"
                onClick={onCloseMobile}
                className={`flex items-center gap-2.5 px-3 py-1.5 rounded-xl text-[11px] font-semibold transition-colors ${
                  pathname === '/study'
                    ? 'text-primary font-bold bg-lavender-light'
                    : 'text-text-secondary hover:text-text-main'
                }`}
              >
                <GraduationCap className="w-3.5 h-3.5 text-pinkAccent-dark" />
                <span>Study Planner</span>
              </Link>
              <Link
                href="/calendar"
                onClick={onCloseMobile}
                className={`flex items-center gap-2.5 px-3 py-1.5 rounded-xl text-[11px] font-semibold transition-colors ${
                  pathname === '/calendar'
                    ? 'text-primary font-bold bg-lavender-light'
                    : 'text-text-secondary hover:text-text-main'
                }`}
              >
                <CalendarDays className="w-3.5 h-3.5 text-success" />
                <span>Calendar</span>
              </Link>
              <Link
                href="/notes"
                onClick={onCloseMobile}
                className={`flex items-center gap-2.5 px-3 py-1.5 rounded-xl text-[11px] font-semibold transition-colors ${
                  pathname === '/notes'
                    ? 'text-primary font-bold bg-lavender-light'
                    : 'text-text-secondary hover:text-text-main'
                }`}
              >
                <StickyNote className="w-3.5 h-3.5 text-primary" />
                <span>Study Notes</span>
              </Link>
            </div>
          )}
        </div>

        {/* Bottom Friends Section */}
        <div className="shrink-0 mt-auto p-3.5 pt-2.5 pb-3.5 border-t border-borderBase/60 bg-white">
          <FriendsSection onFriendClick={onCloseMobile} collapsed={collapsed} />
        </div>
      </aside>

      {showHelpModal && (
        <div className="fixed inset-0 z-50 bg-text-main/20 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-sm w-full p-5 shadow-float border border-borderBase animate-fade-in">
            <div className="flex items-center justify-between pb-3 border-b border-borderBase/60">
              <span className="text-[14px] font-bold text-text-main">Uni-Verse Quick Guide</span>
              <button
                onClick={() => setShowHelpModal(false)}
                className="text-text-secondary hover:text-text-main"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="py-3 text-[12px] text-text-secondary space-y-2">
              <p>
                • <strong>Global Search (⌘K / Ctrl+K):</strong> Jump across tasks, projects, subjects, notes, and deadlines.
              </p>
              <p>
                • <strong>Focus Timer:</strong> Start a Pomodoro timer inside Study Planner and track minutes automatically across pages.
              </p>
              <p>
                • <strong>Kanban Board:</strong> Drag cards across columns on the Projects board or edit checklists &amp; comments inside any task.
              </p>
            </div>
            <div className="pt-2 text-right">
              <button
                onClick={() => setShowHelpModal(false)}
                className="px-4 py-1.5 rounded-xl bg-primary text-white text-[12px] font-bold"
              >
                Got it
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export function AppSidebar(props: AppSidebarProps) {
  return (
    <Suspense fallback={null}>
      <AppSidebarInner {...props} />
    </Suspense>
  );
}
