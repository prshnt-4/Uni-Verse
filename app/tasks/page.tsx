'use client';

import React, { Suspense, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import {
  CheckSquare,
  Plus,
  Search,
  LayoutList,
  LayoutGrid,
  CheckCircle2,
  Clock,
  Trash2,
  Calendar,
  Archive,
  Paperclip,
  MessageSquare,
} from 'lucide-react';
import { apiFetch, queryKeys } from '@/lib/api-client';
import { useToast } from '@/components/ui/ToastProvider';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { TaskDetailModal } from '@/components/tasks/TaskDetailModal';
import { ProjectApi, SubjectApi, TaskApi } from '@/types/phase2';

type TaskView =
  | 'all'
  | 'priority'
  | 'inbox'
  | 'today'
  | 'upcoming'
  | 'completed'
  | 'activity'
  | 'archive';

const VIEW_TABS: Array<{ key: TaskView; label: string }> = [
  { key: 'all', label: 'All Tasks' },
  { key: 'priority', label: 'Priority' },
  { key: 'inbox', label: 'Inbox' },
  { key: 'today', label: 'Today' },
  { key: 'upcoming', label: 'Upcoming' },
  { key: 'completed', label: 'Completed' },
  { key: 'activity', label: 'Activity' },
  { key: 'archive', label: 'Archive' },
];

function TasksContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const urlView = (searchParams.get('view') as TaskView) || 'all';
  const urlQ = searchParams.get('q') || '';

  const [viewMode, setViewMode] = useState<'list' | 'grid'>('list');
  const [searchQuery, setSearchQuery] = useState(urlQ);
  const [selectedProjectId, setSelectedProjectId] = useState('all');
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);
  const [deleteTargetId, setDeleteTargetId] = useState<string | null>(null);

  const [showAddModal, setShowAddModal] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<TaskApi['category']>('study');
  const [priority, setPriority] = useState<TaskApi['priority']>('medium');
  const [dueDate, setDueDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [projectId, setProjectId] = useState('');
  const [subjectId, setSubjectId] = useState('');
  const [estimatedMinutes, setEstimatedMinutes] = useState('');

  useEffect(() => {
    setSearchQuery(urlQ);
  }, [urlQ]);

  const filterKey = `${urlView}:${selectedProjectId}`;
  const { data: tasksData, isLoading } = useQuery({
    queryKey: queryKeys.tasks(filterKey),
    queryFn: () => {
      const params = new URLSearchParams();
      if (urlView && urlView !== 'all') params.set('view', urlView);
      if (selectedProjectId !== 'all') params.set('projectId', selectedProjectId);
      return apiFetch<{
        tasks: TaskApi[];
        badges: { priority: number; inbox: number; archive: number };
      }>(`/api/v1/tasks?${params.toString()}`);
    },
  });

  const { data: projectsData } = useQuery({
    queryKey: queryKeys.projects,
    queryFn: () => apiFetch<{ projects: ProjectApi[] }>('/api/v1/projects'),
  });

  const { data: subjectsData } = useQuery({
    queryKey: queryKeys.subjects,
    queryFn: () => apiFetch<{ subjects: SubjectApi[] }>('/api/v1/subjects'),
  });

  const tasks = tasksData?.tasks ?? [];
  const projects = projectsData?.projects ?? [];
  const subjects = subjectsData?.subjects ?? [];
  const selectedTask = tasks.find((t) => t.id === selectedTaskId) ?? null;

  const invalidateTasks = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ['tasks'] }),
      queryClient.invalidateQueries({ queryKey: queryKeys.projects }),
      queryClient.invalidateQueries({ queryKey: queryKeys.dashboardSummary }),
      queryClient.invalidateQueries({ queryKey: ['calendar'] }),
    ]);
  };

  const toggleStatusMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: TaskApi['status'] }) =>
      apiFetch(`/api/v1/tasks/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      }),
    onSuccess: invalidateTasks,
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) =>
      apiFetch(`/api/v1/tasks/${id}`, { method: 'DELETE' }),
    onSuccess: async () => {
      await invalidateTasks();
      toast({ title: 'Task deleted', variant: 'info' });
    },
  });

  const createMutation = useMutation({
    mutationFn: (payload: Record<string, unknown>) =>
      apiFetch('/api/v1/tasks', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
    onSuccess: async () => {
      await invalidateTasks();
      setTitle('');
      setDescription('');
      setEstimatedMinutes('');
      setShowAddModal(false);
      toast({ title: 'Task created', variant: 'success' });
    },
    onError: (err) => {
      toast({
        title: 'Could not create task',
        description: err instanceof Error ? err.message : 'Check form inputs',
        variant: 'error',
      });
    },
  });

  const handleSelectView = (view: TaskView) => {
    const params = new URLSearchParams(searchParams.toString());
    if (view === 'all') {
      params.delete('view');
    } else {
      params.set('view', view);
    }
    const qs = params.toString();
    router.replace(qs ? `/tasks?${qs}` : '/tasks');
  };

  const handleCreateTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    createMutation.mutate({
      title: title.trim(),
      description,
      category,
      priority,
      status: 'todo',
      projectId: projectId || null,
      subjectId: subjectId || null,
      dueAt: dueDate ? new Date(`${dueDate}T12:00:00Z`).toISOString() : null,
      estimatedMinutes: estimatedMinutes ? Number(estimatedMinutes) : null,
    });
  };

  const filteredTasks = tasks.filter((t) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      t.title.toLowerCase().includes(q) ||
      t.description.toLowerCase().includes(q) ||
      (t.project?.title.toLowerCase().includes(q) ?? false) ||
      (t.subject?.code.toLowerCase().includes(q) ?? false)
    );
  });

  const getPriorityBadge = (p: TaskApi['priority']) => {
    switch (p) {
      case 'high':
        return 'bg-pinkAccent-soft text-pinkAccent-dark';
      case 'medium':
        return 'bg-[#FEF3D6] text-[#B87A1E]';
      case 'low':
        return 'bg-blueAccent-soft text-blueAccent-dark';
    }
  };

  return (
    <div className="space-y-6 animate-fade-in pb-10">
      {/* Page Header */}
      <div className="bg-white rounded-2xl md:rounded-[26px] p-6 border border-borderBase/80 shadow-soft flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="p-1.5 rounded-xl bg-lavender text-primary">
              <CheckSquare className="w-5 h-5" />
            </span>
            <h1 className="text-xl md:text-2xl font-extrabold text-text-main">
              Tasks &amp; Execution
            </h1>
          </div>
          <p className="text-[13px] text-text-secondary">
            Manage daily assignments, priorities, checklists, and deadlines across your courses and projects.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowAddModal(true)}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-primary text-white text-[13px] font-bold shadow-soft hover:bg-primary-hover transition-all"
        >
          <Plus className="w-4 h-4" />
          <span>Add New Task</span>
        </button>
      </div>

      {/* Filter Views, Project Filter, Search & View Mode */}
      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center gap-1.5 bg-white p-1.5 rounded-2xl border border-borderBase/80 shadow-soft">
          {VIEW_TABS.map((tab) => {
            const active = urlView === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => handleSelectView(tab.key)}
                className={`px-3 py-1.5 rounded-xl text-[12px] font-bold capitalize transition-all ${
                  active
                    ? 'bg-primary text-white shadow-soft'
                    : 'text-text-secondary hover:text-text-main hover:bg-lavender-light/60'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2 flex-1">
            <div className="relative flex-1 min-w-[200px] sm:max-w-xs">
              <Search className="w-4 h-4 absolute left-3 top-2.5 text-text-muted" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Filter visible tasks..."
                className="w-full pl-9 pr-3 py-2 rounded-2xl bg-white border border-borderBase text-[13px] focus:outline-none focus:ring-2 focus:ring-primary/20 shadow-soft"
              />
            </div>

            <select
              value={selectedProjectId}
              onChange={(e) => setSelectedProjectId(e.target.value)}
              className="px-3 py-2 rounded-2xl bg-white border border-borderBase text-[12px] font-semibold text-text-main shadow-soft"
            >
              <option value="all">All Projects</option>
              {projects.map((proj) => (
                <option key={proj.id} value={proj.id}>
                  {proj.title}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-1 bg-white p-1 rounded-xl border border-borderBase shadow-soft self-start sm:self-auto">
            <button
              type="button"
              onClick={() => setViewMode('list')}
              className={`p-1.5 rounded-lg transition-colors ${
                viewMode === 'list' ? 'bg-lavender text-primary' : 'text-text-secondary hover:text-text-main'
              }`}
              aria-label="List view"
            >
              <LayoutList className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              className={`p-1.5 rounded-lg transition-colors ${
                viewMode === 'grid' ? 'bg-lavender text-primary' : 'text-text-secondary hover:text-text-main'
              }`}
              aria-label="Grid view"
            >
              <LayoutGrid className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Tasks Display */}
      {isLoading ? (
        <div className="bg-white rounded-2xl p-10 text-center text-[13px] text-text-secondary border border-borderBase/80">
          Loading tasks...
        </div>
      ) : filteredTasks.length === 0 ? (
        <div className="bg-white rounded-2xl md:rounded-[26px] p-12 text-center border border-borderBase/80 shadow-soft">
          <div className="w-12 h-12 rounded-2xl bg-lavender mx-auto flex items-center justify-center text-primary mb-3">
            <CheckSquare className="w-6 h-6" />
          </div>
          <h3 className="text-[15px] font-bold text-text-main">No matching tasks found</h3>
          <p className="text-[12px] text-text-secondary mt-1">
            Switch views or create a new task to get started.
          </p>
        </div>
      ) : viewMode === 'list' ? (
        <div className="bg-white rounded-2xl md:rounded-[26px] p-4 sm:p-5 border border-borderBase/80 shadow-soft divide-y divide-borderBase/50">
          {filteredTasks.map((task) => (
            <div
              key={task.id}
              onClick={() => setSelectedTaskId(task.id)}
              className={`flex items-center justify-between gap-4 py-3.5 px-2 transition-colors rounded-xl cursor-pointer hover:bg-lavender-light/30 ${
                task.status === 'completed' ? 'opacity-70' : ''
              }`}
            >
              <div className="flex items-start gap-3.5 min-w-0 flex-1">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    toggleStatusMutation.mutate({
                      id: task.id,
                      status: task.status === 'completed' ? 'todo' : 'completed',
                    });
                  }}
                  className={`mt-0.5 w-5 h-5 rounded-lg border flex items-center justify-center shrink-0 transition-colors ${
                    task.status === 'completed'
                      ? 'bg-primary border-primary text-white'
                      : 'border-borderBase hover:border-primary text-transparent'
                  }`}
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                </button>

                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-[10px] font-mono text-text-muted font-bold">
                      #{task.taskNumber}
                    </span>
                    <h4
                      className={`text-[14px] font-bold truncate ${
                        task.status === 'completed' ? 'line-through text-text-muted' : 'text-text-main'
                      }`}
                    >
                      {task.title}
                    </h4>
                    <span
                      className={`text-[10px] px-2 py-0.5 rounded-full font-bold capitalize ${getPriorityBadge(
                        task.priority
                      )}`}
                    >
                      {task.priority}
                    </span>
                    {task.subject && (
                      <span className="text-[10px] px-2 py-0.5 rounded-full bg-blueAccent-soft text-blueAccent-dark font-bold">
                        {task.subject.code}
                      </span>
                    )}
                  </div>

                  {task.description && (
                    <p className="text-[12px] text-text-secondary line-clamp-1 mt-0.5">
                      {task.description}
                    </p>
                  )}

                  <div className="flex items-center flex-wrap gap-3 text-[11px] text-text-muted mt-1.5">
                    <span className="inline-flex items-center gap-1 capitalize">
                      <span className="w-1.5 h-1.5 rounded-full bg-primary" />
                      {task.category}
                    </span>
                    {task.dueAt && (
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="w-3 h-3" />
                        {new Date(task.dueAt).toLocaleDateString()}
                      </span>
                    )}
                    {task.checklist.length > 0 && (
                      <span>
                        Checklist: {task.checklist.filter((c) => c.completed).length}/
                        {task.checklist.length}
                      </span>
                    )}
                    {(task._count?.attachments ?? 0) > 0 && (
                      <span className="inline-flex items-center gap-0.5">
                        <Paperclip className="w-3 h-3" />
                        {task._count?.attachments}
                      </span>
                    )}
                    {task.comments.length > 0 && (
                      <span className="inline-flex items-center gap-0.5">
                        <MessageSquare className="w-3 h-3" />
                        {task.comments.length}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-1 shrink-0" onClick={(e) => e.stopPropagation()}>
                {task.project && (
                  <span className="hidden md:inline-block px-2.5 py-1 rounded-xl bg-lavender-light text-primary text-[11px] font-semibold mr-1">
                    {task.project.title}
                  </span>
                )}
                <button
                  type="button"
                  onClick={() =>
                    toggleStatusMutation.mutate({
                      id: task.id,
                      status: task.status === 'archived' ? 'todo' : 'archived',
                    })
                  }
                  className="p-2 rounded-xl text-text-muted hover:text-primary hover:bg-lavender-light transition-colors"
                  title={task.status === 'archived' ? 'Restore from archive' : 'Archive task'}
                >
                  <Archive className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setDeleteTargetId(task.id)}
                  className="p-2 rounded-xl text-text-muted hover:text-pinkAccent-dark hover:bg-pinkAccent-soft/50 transition-colors"
                  title="Delete task"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredTasks.map((task) => (
            <div
              key={task.id}
              onClick={() => setSelectedTaskId(task.id)}
              className={`bg-white rounded-2xl p-5 border border-borderBase/80 shadow-soft hover:shadow-card transition-all flex flex-col justify-between cursor-pointer ${
                task.status === 'completed' ? 'opacity-70' : ''
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-2.5">
                  <span
                    className={`text-[10px] px-2 py-0.5 rounded-full font-bold capitalize ${getPriorityBadge(
                      task.priority
                    )}`}
                  >
                    {task.priority}
                  </span>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setDeleteTargetId(task.id);
                    }}
                    className="p-1 text-text-muted hover:text-pinkAccent-dark"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>

                <h4
                  className={`text-[15px] font-bold ${
                    task.status === 'completed' ? 'line-through text-text-muted' : 'text-text-main'
                  }`}
                >
                  {task.title}
                </h4>
                <p className="text-[12px] text-text-secondary line-clamp-2 mt-1.5">
                  {task.description || 'Click to inspect details, checklists, and attachments.'}
                </p>
              </div>

              <div className="mt-4 pt-3 border-t border-borderBase/60 flex items-center justify-between">
                <div className="flex items-center gap-1.5 text-[11px] text-text-muted">
                  <Clock className="w-3.5 h-3.5" />
                  <span>{task.dueAt ? new Date(task.dueAt).toLocaleDateString() : 'No due date'}</span>
                </div>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    toggleStatusMutation.mutate({
                      id: task.id,
                      status: task.status === 'completed' ? 'todo' : 'completed',
                    });
                  }}
                  className={`px-3 py-1 rounded-xl text-[11px] font-bold transition-all ${
                    task.status === 'completed'
                      ? 'bg-success/20 text-success'
                      : 'bg-lavender text-primary hover:bg-primary hover:text-white'
                  }`}
                >
                  {task.status === 'completed' ? 'Done' : 'Complete'}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add Task Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 bg-text-main/25 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-[26px] max-w-md w-full p-6 shadow-float border border-borderBase animate-fade-in">
            <h3 className="text-[16px] font-bold text-text-main mb-4">Create New Task</h3>
            <form onSubmit={handleCreateTask} className="space-y-3.5">
              <div>
                <label className="text-[11px] font-bold uppercase tracking-wider text-text-secondary block mb-1">
                  Task Title
                </label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Read Machine Learning Chapter 4"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-borderBase text-[13px] focus:outline-none focus:ring-2 focus:ring-primary/20"
                />
              </div>

              <div>
                <label className="text-[11px] font-bold uppercase tracking-wider text-text-secondary block mb-1">
                  Description
                </label>
                <textarea
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Key objectives or references..."
                  className="w-full px-3.5 py-2 rounded-xl border border-borderBase text-[13px] focus:outline-none focus:ring-2 focus:ring-primary/20"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[11px] font-bold uppercase tracking-wider text-text-secondary block mb-1">
                    Category
                  </label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as any)}
                    className="w-full px-3 py-2 rounded-xl border border-borderBase text-[13px] bg-white"
                  >
                    <option value="study">Study</option>
                    <option value="projects">Projects</option>
                    <option value="personal">Personal</option>
                    <option value="exercise">Exercise</option>
                  </select>
                </div>
                <div>
                  <label className="text-[11px] font-bold uppercase tracking-wider text-text-secondary block mb-1">
                    Priority
                  </label>
                  <select
                    value={priority}
                    onChange={(e) => setPriority(e.target.value as any)}
                    className="w-full px-3 py-2 rounded-xl border border-borderBase text-[13px] bg-white"
                  >
                    <option value="high">High</option>
                    <option value="medium">Medium</option>
                    <option value="low">Low</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[11px] font-bold uppercase tracking-wider text-text-secondary block mb-1">
                    Link Project
                  </label>
                  <select
                    value={projectId}
                    onChange={(e) => setProjectId(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-borderBase text-[12px] bg-white"
                  >
                    <option value="">None</option>
                    {projects.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.title}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-[11px] font-bold uppercase tracking-wider text-text-secondary block mb-1">
                    Link Subject
                  </label>
                  <select
                    value={subjectId}
                    onChange={(e) => setSubjectId(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-borderBase text-[12px] bg-white"
                  >
                    <option value="">None</option>
                    {subjects.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.code}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[11px] font-bold uppercase tracking-wider text-text-secondary block mb-1">
                    Due Date
                  </label>
                  <input
                    type="date"
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-borderBase text-[13px]"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-bold uppercase tracking-wider text-text-secondary block mb-1">
                    Est. Minutes
                  </label>
                  <input
                    type="number"
                    min={5}
                    max={2400}
                    value={estimatedMinutes}
                    onChange={(e) => setEstimatedMinutes(e.target.value)}
                    placeholder="45"
                    className="w-full px-3 py-2 rounded-xl border border-borderBase text-[13px]"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 rounded-xl text-[12px] font-semibold text-text-secondary hover:bg-lavender"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={createMutation.isPending}
                  className="px-5 py-2 rounded-xl bg-primary text-white text-[12px] font-bold shadow-soft hover:bg-primary-hover disabled:opacity-60"
                >
                  {createMutation.isPending ? 'Creating...' : 'Create Task'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <TaskDetailModal
        task={selectedTask}
        projects={projects}
        subjects={subjects}
        onClose={() => setSelectedTaskId(null)}
      />

      <ConfirmDialog
        open={Boolean(deleteTargetId)}
        onOpenChange={(open) => {
          if (!open) setDeleteTargetId(null);
        }}
        title="Delete Task"
        description="Are you sure you want to delete this task? All checklist items and comments inside it will be permanently deleted."
        confirmLabel="Delete"
        onConfirm={() => {
          if (deleteTargetId) {
            deleteMutation.mutate(deleteTargetId);
            setDeleteTargetId(null);
          }
        }}
      />
    </div>
  );
}

export default function TasksPage() {
  return (
    <DashboardLayout>
      <Suspense fallback={<div className="p-8 text-[13px] text-text-secondary">Loading tasks...</div>}>
        <TasksContent />
      </Suspense>
    </DashboardLayout>
  );
}
