'use client';

import React, { useEffect, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import {
  CheckCircle2,
  X,
  Send,
  Trash2,
  Plus,
  Save,
  Clock,
} from 'lucide-react';
import { apiFetch, queryKeys } from '@/lib/api-client';
import { useToast } from '@/components/ui/ToastProvider';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { AvatarImage } from '@/components/avatars/AvatarImage';
import { AttachmentPanel } from '@/components/attachments/AttachmentPanel';
import { ProjectApi, SubjectApi, TaskApi } from '@/types/phase2';

interface TaskDetailModalProps {
  task: TaskApi | null;
  projects: ProjectApi[];
  subjects: SubjectApi[];
  onClose: () => void;
}

export function TaskDetailModal({
  task,
  projects,
  subjects,
  onClose,
}: TaskDetailModalProps) {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState<'high' | 'medium' | 'low'>('medium');
  const [status, setStatus] = useState<TaskApi['status']>('todo');
  const [category, setCategory] = useState<TaskApi['category']>('study');
  const [projectId, setProjectId] = useState('');
  const [subjectId, setSubjectId] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [estimatedMinutes, setEstimatedMinutes] = useState('');
  const [newChecklistText, setNewChecklistText] = useState('');
  const [newCommentText, setNewCommentText] = useState('');
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);

  useEffect(() => {
    if (!task) return;
    setTitle(task.title);
    setDescription(task.description || '');
    setPriority(task.priority);
    setStatus(task.status);
    setCategory(task.category);
    setProjectId(task.projectId || '');
    setSubjectId(task.subjectId || '');
    setDueDate(task.dueAt ? task.dueAt.slice(0, 10) : '');
    setEstimatedMinutes(task.estimatedMinutes ? String(task.estimatedMinutes) : '');
  }, [task]);

  const invalidateAll = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ['tasks'] }),
      queryClient.invalidateQueries({ queryKey: queryKeys.projects }),
      queryClient.invalidateQueries({ queryKey: queryKeys.dashboardSummary }),
      queryClient.invalidateQueries({ queryKey: ['calendar'] }),
    ]);
  };

  const updateMutation = useMutation({
    mutationFn: (payload: Record<string, unknown>) =>
      apiFetch(`/api/v1/tasks/${task!.id}`, {
        method: 'PATCH',
        body: JSON.stringify(payload),
      }),
    onSuccess: async () => {
      await invalidateAll();
      toast({ title: 'Task updated', variant: 'success' });
    },
    onError: (err) => {
      toast({
        title: 'Failed to update task',
        description: err instanceof Error ? err.message : 'Please try again',
        variant: 'error',
      });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: () =>
      apiFetch(`/api/v1/tasks/${task!.id}`, { method: 'DELETE' }),
    onSuccess: async () => {
      await invalidateAll();
      toast({ title: 'Task deleted', variant: 'info' });
      onClose();
    },
  });

  const addChecklistMutation = useMutation({
    mutationFn: (text: string) =>
      apiFetch(`/api/v1/tasks/${task!.id}/checklist`, {
        method: 'POST',
        body: JSON.stringify({ text }),
      }),
    onSuccess: async () => {
      setNewChecklistText('');
      await invalidateAll();
    },
  });

  const toggleChecklistMutation = useMutation({
    mutationFn: ({ itemId, completed }: { itemId: string; completed: boolean }) =>
      apiFetch(`/api/v1/tasks/${task!.id}/checklist/${itemId}`, {
        method: 'PATCH',
        body: JSON.stringify({ completed }),
      }),
    onSuccess: invalidateAll,
  });

  const deleteChecklistMutation = useMutation({
    mutationFn: (itemId: string) =>
      apiFetch(`/api/v1/tasks/${task!.id}/checklist/${itemId}`, {
        method: 'DELETE',
      }),
    onSuccess: invalidateAll,
  });

  const addCommentMutation = useMutation({
    mutationFn: (body: string) =>
      apiFetch(`/api/v1/tasks/${task!.id}/comments`, {
        method: 'POST',
        body: JSON.stringify({ body }),
      }),
    onSuccess: async () => {
      setNewCommentText('');
      await invalidateAll();
    },
  });

  if (!task) return null;

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    updateMutation.mutate({
      title: title.trim(),
      description,
      priority,
      status,
      category,
      projectId: projectId || null,
      subjectId: subjectId || null,
      dueAt: dueDate ? new Date(`${dueDate}T12:00:00Z`).toISOString() : null,
      estimatedMinutes: estimatedMinutes ? Number(estimatedMinutes) : null,
    });
  };

  return (
    <>
      <div
        className="fixed inset-0 z-50 bg-text-main/30 backdrop-blur-sm flex items-center justify-center p-4"
        onClick={onClose}
      >
        <div
          className="bg-white rounded-[26px] max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 shadow-float border border-borderBase animate-fade-in"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <div className="flex items-start justify-between pb-4 border-b border-borderBase/60 gap-3">
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-mono text-text-muted bg-lavender px-2 py-0.5 rounded-md font-bold">
                #{task.taskNumber}
              </span>
              <span className="text-[11px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-lavender-light text-primary">
                {task.status.replace('_', ' ')}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setConfirmDeleteOpen(true)}
                className="p-2 rounded-xl text-pinkAccent-dark hover:bg-pinkAccent-soft/50 transition-colors"
                title="Delete task"
              >
                <Trash2 className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={onClose}
                className="p-2 rounded-xl text-text-muted hover:text-text-main hover:bg-lavender-light"
                aria-label="Close modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Editable Properties Form */}
          <form onSubmit={handleSave} className="mt-4 space-y-4">
            <div>
              <label className="text-[11px] font-bold uppercase tracking-wider text-text-secondary block mb-1">
                Task Title
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl border border-borderBase text-[14px] font-bold text-text-main focus:outline-none focus:ring-2 focus:ring-primary/20"
              />
            </div>

            <div>
              <label className="text-[11px] font-bold uppercase tracking-wider text-text-secondary block mb-1">
                Description
              </label>
              <textarea
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Notes, requirements, links..."
                className="w-full px-3.5 py-2 rounded-xl border border-borderBase text-[13px] text-text-main focus:outline-none focus:ring-2 focus:ring-primary/20"
              />
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              <div>
                <label className="text-[11px] font-semibold text-text-secondary block mb-1">
                  Status
                </label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value as TaskApi['status'])}
                  className="w-full px-3 py-2 rounded-xl border border-borderBase text-[12px] bg-white"
                >
                  <option value="backlog">Backlog</option>
                  <option value="todo">To Do</option>
                  <option value="in_progress">In Progress</option>
                  <option value="completed">Completed</option>
                  <option value="archived">Archived</option>
                </select>
              </div>
              <div>
                <label className="text-[11px] font-semibold text-text-secondary block mb-1">
                  Priority
                </label>
                <select
                  value={priority}
                  onChange={(e) => setPriority(e.target.value as any)}
                  className="w-full px-3 py-2 rounded-xl border border-borderBase text-[12px] bg-white"
                >
                  <option value="high">High</option>
                  <option value="medium">Medium</option>
                  <option value="low">Low</option>
                </select>
              </div>
              <div>
                <label className="text-[11px] font-semibold text-text-secondary block mb-1">
                  Category
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value as any)}
                  className="w-full px-3 py-2 rounded-xl border border-borderBase text-[12px] bg-white"
                >
                  <option value="study">Study</option>
                  <option value="projects">Projects</option>
                  <option value="personal">Personal</option>
                  <option value="exercise">Exercise</option>
                </select>
              </div>
              <div>
                <label className="text-[11px] font-semibold text-text-secondary block mb-1">
                  Project
                </label>
                <select
                  value={projectId}
                  onChange={(e) => setProjectId(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-borderBase text-[12px] bg-white"
                >
                  <option value="">None (Standalone)</option>
                  {projects.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.title}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-[11px] font-semibold text-text-secondary block mb-1">
                  Subject
                </label>
                <select
                  value={subjectId}
                  onChange={(e) => setSubjectId(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-borderBase text-[12px] bg-white"
                >
                  <option value="">None</option>
                  {subjects.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.code} • {s.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-[11px] font-semibold text-text-secondary block mb-1">
                  Due Date
                </label>
                <input
                  type="date"
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-borderBase text-[12px]"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <div className="flex items-center gap-2">
                <Clock className="w-3.5 h-3.5 text-text-muted" />
                <input
                  type="number"
                  min={1}
                  max={2400}
                  value={estimatedMinutes}
                  onChange={(e) => setEstimatedMinutes(e.target.value)}
                  placeholder="Est. min"
                  className="w-24 px-2.5 py-1.5 rounded-xl border border-borderBase text-[12px]"
                />
                <span className="text-[11px] text-text-muted">minutes estimate</span>
              </div>

              <button
                type="submit"
                disabled={updateMutation.isPending}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary text-white text-[12px] font-bold hover:bg-primary-hover disabled:opacity-60"
              >
                <Save className="w-3.5 h-3.5" />
                <span>{updateMutation.isPending ? 'Saving...' : 'Save Changes'}</span>
              </button>
            </div>
          </form>

          {/* Checklist CRUD */}
          <div className="mt-6 pt-5 border-t border-borderBase/60">
            <h4 className="text-[13px] font-bold text-text-main mb-2.5">
              Subtask Checklist ({task.checklist.filter((c) => c.completed).length}/
              {task.checklist.length})
            </h4>
            <div className="space-y-1.5 mb-3">
              {task.checklist.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-2 p-2.5 rounded-xl border border-borderBase/60 hover:bg-lavender-light/30"
                >
                  <button
                    type="button"
                    onClick={() =>
                      toggleChecklistMutation.mutate({
                        itemId: item.id,
                        completed: !item.completed,
                      })
                    }
                    className="flex items-center gap-2.5 text-left min-w-0 flex-1"
                  >
                    <div
                      className={`w-4 h-4 rounded-md border flex items-center justify-center shrink-0 ${
                        item.completed
                          ? 'bg-primary border-primary text-white'
                          : 'border-borderBase text-transparent'
                      }`}
                    >
                      <CheckCircle2 className="w-3 h-3" />
                    </div>
                    <span
                      className={`text-[12px] font-medium truncate ${
                        item.completed ? 'line-through text-text-muted' : 'text-text-main'
                      }`}
                    >
                      {item.text}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteChecklistMutation.mutate(item.id)}
                    className="p-1 text-text-muted hover:text-pinkAccent-dark"
                    title="Remove checklist item"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!newChecklistText.trim()) return;
                addChecklistMutation.mutate(newChecklistText.trim());
              }}
              className="flex gap-2"
            >
              <input
                type="text"
                value={newChecklistText}
                onChange={(e) => setNewChecklistText(e.target.value)}
                placeholder="Add a checklist step..."
                className="flex-1 px-3 py-1.5 rounded-xl border border-borderBase text-[12px] focus:outline-none focus:ring-2 focus:ring-primary/20"
              />
              <button
                type="submit"
                disabled={addChecklistMutation.isPending}
                className="px-3 py-1.5 rounded-xl bg-lavender text-primary text-[12px] font-bold hover:bg-primary hover:text-white transition-colors inline-flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add</span>
              </button>
            </form>
          </div>

          {/* Attachments */}
          <div className="mt-6 pt-5 border-t border-borderBase/60">
            <AttachmentPanel
              targetType="task"
              targetId={task.id}
              attachments={task.attachments ?? []}
              onUpdated={invalidateAll}
            />
          </div>

          {/* Comments */}
          <div className="mt-6 pt-5 border-t border-borderBase/60">
            <h4 className="text-[13px] font-bold text-text-main mb-2.5">
              Comments ({task.comments.length})
            </h4>
            <div className="space-y-2.5 mb-3 max-h-48 overflow-y-auto pr-1">
              {task.comments.length === 0 ? (
                <p className="text-[12px] text-text-muted italic">
                  No notes or comments on this task yet.
                </p>
              ) : (
                task.comments.map((cm) => {
                  const authorName = cm.author.profile?.fullName || cm.author.username;
                  const authorAvatar = cm.author.profile?.avatarUrl || '/avatars/aanya.svg';
                  return (
                    <div
                      key={cm.id}
                      className="flex items-start gap-2.5 bg-lavender-light/40 p-3 rounded-xl border border-borderBase/50"
                    >
                      <AvatarImage
                        src={authorAvatar}
                        alt={authorName}
                        className="w-7 h-7 rounded-full object-cover shrink-0"
                        fallback={<div className="w-7 h-7 rounded-full bg-lavender" />}
                      />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[12px] font-bold text-text-main">
                            {authorName}
                          </span>
                          <span className="text-[10px] text-text-muted">
                            {new Date(cm.createdAt).toLocaleString()}
                          </span>
                        </div>
                        <p className="text-[12px] text-text-secondary mt-0.5 break-words">
                          {cm.body}
                        </p>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!newCommentText.trim()) return;
                addCommentMutation.mutate(newCommentText.trim());
              }}
              className="flex gap-2"
            >
              <input
                type="text"
                value={newCommentText}
                onChange={(e) => setNewCommentText(e.target.value)}
                placeholder="Write a progress comment..."
                className="flex-1 px-3 py-2 rounded-xl border border-borderBase text-[12px] focus:outline-none focus:ring-2 focus:ring-primary/20"
              />
              <button
                type="submit"
                disabled={addCommentMutation.isPending}
                className="p-2 px-4 rounded-xl bg-primary text-white text-[12px] font-bold hover:bg-primary-hover flex items-center gap-1 disabled:opacity-60"
              >
                <Send className="w-3.5 h-3.5" />
                <span>Send</span>
              </button>
            </form>
          </div>
        </div>
      </div>

      <ConfirmDialog
        open={confirmDeleteOpen}
        onOpenChange={setConfirmDeleteOpen}
        title="Delete Task"
        description={`Delete "${task.title}"? Checklists and comments inside it will be permanently removed.`}
        confirmLabel="Delete"
        onConfirm={() => deleteMutation.mutate()}
      />
    </>
  );
}
