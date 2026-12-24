'use client';

import React, { useState } from 'react';
import {
  DndContext,
  DragEndEvent,
  PointerSensor,
  KeyboardSensor,
  useSensor,
  useSensors,
  useDraggable,
  useDroppable,
} from '@dnd-kit/core';
import { CSS } from '@dnd-kit/utilities';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import {
  FolderKanban,
  Plus,
  CheckCircle2,
  Paperclip,
  MessageSquare,
  Search,
  ArrowRight,
  GripVertical,
  Trash2,
} from 'lucide-react';
import { apiFetch, queryKeys } from '@/lib/api-client';
import { useToast } from '@/components/ui/ToastProvider';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { TaskDetailModal } from '@/components/tasks/TaskDetailModal';
import { ProjectApi, SubjectApi, TaskApi } from '@/types/phase2';

type BoardColumn = 'backlog' | 'todo' | 'in_progress' | 'completed';

const COLUMNS: Array<{ id: BoardColumn; title: string; color: string; bg: string }> = [
  { id: 'backlog', title: 'Backlog', color: 'bg-text-muted', bg: 'bg-lavender-light/30' },
  { id: 'todo', title: 'To Do', color: 'bg-accent-blue', bg: 'bg-blueAccent-soft/20' },
  { id: 'in_progress', title: 'In Progress', color: 'bg-warning', bg: 'bg-[#FEF3D6]/30' },
  { id: 'completed', title: 'Completed', color: 'bg-success', bg: 'bg-[#E5F5EC]/40' },
];

function DraggableKanbanCard({
  task,
  onSelect,
  onMoveStatus,
  getPriorityStyle,
}: {
  task: TaskApi;
  onSelect: () => void;
  onMoveStatus: (next: BoardColumn, e: React.MouseEvent) => void;
  getPriorityStyle: (p: TaskApi['priority']) => string;
}) {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({
    id: task.id,
    data: { status: task.status },
  });

  const style = transform
    ? { transform: CSS.Translate.toString(transform), zIndex: isDragging ? 40 : undefined }
    : undefined;

  const doneCount = task.checklist.filter((c) => c.completed).length;
  const totalCheck = task.checklist.length;
  const attachmentCount = task._count?.attachments ?? task.attachments?.length ?? 0;

  return (
    <div
      ref={setNodeRef}
      style={style}
      onClick={onSelect}
      className={`bg-white rounded-2xl p-4 border border-borderBase/80 shadow-soft hover:shadow-card hover:border-primary/40 transition-all cursor-pointer group ${
        isDragging ? 'opacity-80 ring-2 ring-primary/40' : ''
      }`}
    >
      <div className="flex items-center justify-between gap-2 mb-2">
        <div className="flex items-center gap-1.5 min-w-0">
          <button
            type="button"
            {...listeners}
            {...attributes}
            onClick={(e) => e.stopPropagation()}
            className="p-0.5 text-text-muted hover:text-primary cursor-grab active:cursor-grabbing shrink-0"
            aria-label="Drag task card"
          >
            <GripVertical className="w-3.5 h-3.5" />
          </button>
          <span className="text-[10px] font-mono text-text-muted font-bold">
            #{task.taskNumber}
          </span>
        </div>
        <span
          className={`text-[10px] px-2 py-0.5 rounded-full font-bold capitalize ${getPriorityStyle(
            task.priority
          )}`}
        >
          {task.priority}
        </span>
      </div>

      <h4 className="text-[13px] font-bold text-text-main group-hover:text-primary transition-colors leading-snug">
        {task.title}
      </h4>

      {task.project && (
        <span className="inline-block mt-2 text-[10px] font-medium px-2 py-0.5 rounded-md bg-lavender-light text-primary truncate max-w-full">
          {task.project.title}
        </span>
      )}

      {totalCheck > 0 && (
        <div className="mt-3">
          <div className="flex items-center justify-between text-[10px] text-text-secondary mb-1">
            <span>Checklist</span>
            <span className="font-bold">
              {doneCount}/{totalCheck}
            </span>
          </div>
          <div className="h-1.5 rounded-full bg-lavender-light overflow-hidden">
            <div
              className="h-full bg-primary rounded-full transition-all duration-300"
              style={{ width: `${Math.round((doneCount / totalCheck) * 100)}%` }}
            />
          </div>
        </div>
      )}

      <div className="mt-3.5 pt-2.5 border-t border-borderBase/50 flex items-center justify-between">
        <div className="flex items-center gap-2.5 text-[11px] text-text-muted">
          {task.comments.length > 0 && (
            <span className="flex items-center gap-1">
              <MessageSquare className="w-3 h-3" />
              {task.comments.length}
            </span>
          )}
          {attachmentCount > 0 && (
            <span className="flex items-center gap-1">
              <Paperclip className="w-3 h-3" />
              {attachmentCount}
            </span>
          )}
        </div>

        <div className="flex items-center gap-1">
          {task.status === 'backlog' && (
            <button
              type="button"
              onClick={(e) => onMoveStatus('todo', e)}
              className="text-[10px] font-bold text-primary hover:bg-lavender px-2 py-0.5 rounded-md inline-flex items-center gap-0.5"
            >
              To Do <ArrowRight className="w-2.5 h-2.5" />
            </button>
          )}
          {task.status === 'todo' && (
            <button
              type="button"
              onClick={(e) => onMoveStatus('in_progress', e)}
              className="text-[10px] font-bold text-primary hover:bg-lavender px-2 py-0.5 rounded-md inline-flex items-center gap-0.5"
            >
              Start <ArrowRight className="w-2.5 h-2.5" />
            </button>
          )}
          {task.status === 'in_progress' && (
            <button
              type="button"
              onClick={(e) => onMoveStatus('completed', e)}
              className="text-[10px] font-bold text-success hover:bg-[#E5F5EC] px-2 py-0.5 rounded-md inline-flex items-center gap-0.5"
            >
              Done <CheckCircle2 className="w-2.5 h-2.5" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

function DroppableKanbanColumn({
  col,
  tasks,
  children,
}: {
  col: { id: BoardColumn; title: string; color: string; bg: string };
  tasks: TaskApi[];
  children: React.ReactNode;
}) {
  const { setNodeRef, isOver } = useDroppable({ id: col.id });

  return (
    <div
      ref={setNodeRef}
      className={`rounded-2xl p-4 ${col.bg} border flex flex-col min-h-[420px] transition-colors ${
        isOver ? 'border-primary ring-2 ring-primary/20' : 'border-borderBase/60'
      }`}
    >
      <div className="flex items-center justify-between mb-3.5 px-1">
        <div className="flex items-center gap-2">
          <span className={`w-2.5 h-2.5 rounded-full ${col.color}`} />
          <h3 className="text-[14px] font-bold text-text-main">{col.title}</h3>
        </div>
        <span className="text-[11px] font-bold text-text-secondary bg-white px-2 py-0.5 rounded-full border border-borderBase">
          {tasks.length}
        </span>
      </div>
      <div className="space-y-3 flex-1">{children}</div>
    </div>
  );
}

export default function ProjectsPage() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);
  const [filterProjectId, setFilterProjectId] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [showAddTaskModal, setShowAddTaskModal] = useState(false);
  const [showAddProjectModal, setShowAddProjectModal] = useState(false);
  const [deleteProjectId, setDeleteProjectId] = useState<string | null>(null);

  // Project form
  const [projTitle, setProjTitle] = useState('');
  const [projCategory, setProjCategory] = useState('Academic');
  const [projDescription, setProjDescription] = useState('');

  // Task form
  const [newTitle, setNewTitle] = useState('');
  const [newDescription, setNewDescription] = useState('');
  const [newProjectId, setNewProjectId] = useState('');
  const [newCategory, setNewCategory] = useState<TaskApi['category']>('projects');
  const [newPriority, setNewPriority] = useState<TaskApi['priority']>('medium');
  const [newStatus, setNewStatus] = useState<BoardColumn>('todo');
  const [newDueDate, setNewDueDate] = useState(() => new Date().toISOString().slice(0, 10));

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor)
  );

  const { data: projectsData } = useQuery({
    queryKey: queryKeys.projects,
    queryFn: () => apiFetch<{ projects: ProjectApi[] }>('/api/v1/projects'),
  });

  const { data: subjectsData } = useQuery({
    queryKey: queryKeys.subjects,
    queryFn: () => apiFetch<{ subjects: SubjectApi[] }>('/api/v1/subjects'),
  });

  const { data: tasksData, isLoading } = useQuery({
    queryKey: queryKeys.tasks(`board:${filterProjectId}`),
    queryFn: () => {
      const params = new URLSearchParams();
      if (filterProjectId !== 'all') params.set('projectId', filterProjectId);
      return apiFetch<{ tasks: TaskApi[] }>(`/api/v1/tasks?${params.toString()}`);
    },
  });

  const projects = projectsData?.projects ?? [];
  const subjects = subjectsData?.subjects ?? [];
  const tasks = tasksData?.tasks ?? [];
  const selectedTask = tasks.find((t) => t.id === selectedTaskId) ?? null;

  const invalidateAll = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ['tasks'] }),
      queryClient.invalidateQueries({ queryKey: queryKeys.projects }),
      queryClient.invalidateQueries({ queryKey: queryKeys.dashboardSummary }),
    ]);
  };

  const createProjectMutation = useMutation({
    mutationFn: (payload: { title: string; category: string; description: string }) =>
      apiFetch('/api/v1/projects', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
    onSuccess: async () => {
      await invalidateAll();
      setProjTitle('');
      setProjDescription('');
      setShowAddProjectModal(false);
      toast({ title: 'Project created', variant: 'success' });
    },
    onError: (err) => {
      toast({
        title: 'Could not create project',
        description: err instanceof Error ? err.message : 'Check project title',
        variant: 'error',
      });
    },
  });

  const deleteProjectMutation = useMutation({
    mutationFn: (id: string) =>
      apiFetch(`/api/v1/projects/${id}`, { method: 'DELETE' }),
    onSuccess: async () => {
      if (filterProjectId === deleteProjectId) setFilterProjectId('all');
      await invalidateAll();
      toast({ title: 'Project removed', variant: 'info' });
    },
  });

  const moveTaskMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: BoardColumn }) =>
      apiFetch(`/api/v1/tasks/${id}/move`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      }),
    onSuccess: invalidateAll,
  });

  const createTaskMutation = useMutation({
    mutationFn: (payload: Record<string, unknown>) =>
      apiFetch('/api/v1/tasks', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
    onSuccess: async () => {
      await invalidateAll();
      setNewTitle('');
      setNewDescription('');
      setShowAddTaskModal(false);
      toast({ title: 'Card added to Kanban board', variant: 'success' });
    },
    onError: (err) => {
      toast({
        title: 'Failed to create card',
        description: err instanceof Error ? err.message : 'Please try again',
        variant: 'error',
      });
    },
  });

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over) return;
    const taskId = String(active.id);
    const targetCol = String(over.id) as BoardColumn;
    const currentTask = tasks.find((t) => t.id === taskId);
    if (!currentTask || currentTask.status === targetCol) return;
    moveTaskMutation.mutate({ id: taskId, status: targetCol });
  };

  const getPriorityStyle = (p: TaskApi['priority']) => {
    switch (p) {
      case 'high':
        return 'bg-pinkAccent-soft text-pinkAccent-dark';
      case 'medium':
        return 'bg-[#FEF3D6] text-[#B87A1E]';
      case 'low':
        return 'bg-blueAccent-soft text-blueAccent-dark';
    }
  };

  const visibleTasks = tasks.filter((t) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return t.title.toLowerCase().includes(q) || t.description.toLowerCase().includes(q);
  });

  return (
    <DashboardLayout>
      <div className="space-y-6 animate-fade-in pb-10">
        {/* Header */}
        <div className="bg-white rounded-2xl md:rounded-[26px] p-6 border border-borderBase/80 shadow-soft flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="p-1.5 rounded-xl bg-lavender text-primary">
                <FolderKanban className="w-5 h-5" />
              </span>
              <h1 className="text-xl md:text-2xl font-extrabold text-text-main">
                Projects &amp; Kanban Board
              </h1>
            </div>
            <p className="text-[13px] text-text-secondary">
              Organize milestones across projects and drag cards smoothly between workflow columns.
            </p>
          </div>

          <div className="flex items-center gap-2.5 flex-wrap">
            <button
              type="button"
              onClick={() => setShowAddProjectModal(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-2xl bg-lavender text-primary text-[12px] font-bold hover:bg-primary hover:text-white transition-all"
            >
              <Plus className="w-4 h-4" />
              <span>New Project</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setNewProjectId(filterProjectId !== 'all' ? filterProjectId : projects[0]?.id || '');
                setShowAddTaskModal(true);
              }}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-primary text-white text-[13px] font-bold shadow-soft hover:bg-primary-hover transition-all"
            >
              <Plus className="w-4 h-4" />
              <span>New Task Card</span>
            </button>
          </div>
        </div>

        {/* Project Summary Strips & Filter */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={() => setFilterProjectId('all')}
              className={`px-3.5 py-1.5 rounded-xl text-[12px] font-bold transition-all ${
                filterProjectId === 'all'
                  ? 'bg-primary text-white shadow-soft'
                  : 'bg-white border border-borderBase text-text-secondary hover:text-text-main'
              }`}
            >
              All Projects ({projects.length})
            </button>
            {projects.map((proj) => (
              <div key={proj.id} className="inline-flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setFilterProjectId(proj.id)}
                  className={`px-3.5 py-1.5 rounded-xl text-[12px] font-bold transition-all inline-flex items-center gap-2 ${
                    filterProjectId === proj.id
                      ? 'bg-primary text-white shadow-soft'
                      : 'bg-white border border-borderBase text-text-secondary hover:text-text-main'
                  }`}
                >
                  <span>{proj.title}</span>
                  <span className="text-[10px] opacity-80">{proj.progressPct}%</span>
                </button>
                {filterProjectId === proj.id && (
                  <button
                    type="button"
                    onClick={() => setDeleteProjectId(proj.id)}
                    className="p-1.5 rounded-lg text-text-muted hover:text-pinkAccent-dark bg-white border border-borderBase"
                    title="Delete project"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            ))}
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 absolute left-3 top-2.5 text-text-muted" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search cards..."
              className="w-full pl-9 pr-3 py-2 rounded-2xl bg-white border border-borderBase text-[13px] focus:outline-none focus:ring-2 focus:ring-primary/20 shadow-soft"
            />
          </div>
        </div>

        {/* Drag-and-Drop Kanban Columns */}
        {isLoading ? (
          <div className="bg-white rounded-2xl p-10 text-center text-[13px] text-text-secondary border border-borderBase/80">
            Loading Kanban board...
          </div>
        ) : (
          <DndContext sensors={sensors} onDragEnd={handleDragEnd}>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 items-start">
              {COLUMNS.map((col) => {
                const colTasks = visibleTasks.filter((t) => t.status === col.id);
                return (
                  <DroppableKanbanColumn key={col.id} col={col} tasks={colTasks}>
                    {colTasks.map((task) => (
                      <DraggableKanbanCard
                        key={task.id}
                        task={task}
                        onSelect={() => setSelectedTaskId(task.id)}
                        onMoveStatus={(next, e) => {
                          e.stopPropagation();
                          moveTaskMutation.mutate({ id: task.id, status: next });
                        }}
                        getPriorityStyle={getPriorityStyle}
                      />
                    ))}

                    <button
                      type="button"
                      onClick={() => {
                        setNewStatus(col.id);
                        setNewProjectId(
                          filterProjectId !== 'all' ? filterProjectId : projects[0]?.id || ''
                        );
                        setShowAddTaskModal(true);
                      }}
                      className="w-full py-2.5 rounded-xl border border-dashed border-borderBase text-[12px] font-semibold text-text-secondary hover:text-primary hover:border-primary/40 hover:bg-white transition-all flex items-center justify-center gap-1"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Add Card</span>
                    </button>
                  </DroppableKanbanColumn>
                );
              })}
            </div>
          </DndContext>
        )}

        {/* Create Project Modal */}
        {showAddProjectModal && (
          <div className="fixed inset-0 z-50 bg-text-main/25 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-white rounded-[26px] max-w-md w-full p-6 shadow-float border border-borderBase animate-fade-in">
              <h3 className="text-[16px] font-bold text-text-main mb-4">Create New Project</h3>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!projTitle.trim()) return;
                  createProjectMutation.mutate({
                    title: projTitle.trim(),
                    category: projCategory.trim() || 'Academic',
                    description: projDescription,
                  });
                }}
                className="space-y-3.5"
              >
                <div>
                  <label className="text-[11px] font-bold uppercase tracking-wider text-text-secondary block mb-1">
                    Project Name
                  </label>
                  <input
                    type="text"
                    required
                    value={projTitle}
                    onChange={(e) => setProjTitle(e.target.value)}
                    placeholder="e.g. Autonomous Drone Lab"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-borderBase text-[13px]"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-bold uppercase tracking-wider text-text-secondary block mb-1">
                    Category
                  </label>
                  <input
                    type="text"
                    value={projCategory}
                    onChange={(e) => setProjCategory(e.target.value)}
                    placeholder="Research / Engineering / Coursework"
                    className="w-full px-3.5 py-2 rounded-xl border border-borderBase text-[13px]"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-bold uppercase tracking-wider text-text-secondary block mb-1">
                    Description
                  </label>
                  <textarea
                    rows={2}
                    value={projDescription}
                    onChange={(e) => setProjDescription(e.target.value)}
                    placeholder="Scope, goals, and deliverables..."
                    className="w-full px-3.5 py-2 rounded-xl border border-borderBase text-[13px]"
                  />
                </div>
                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowAddProjectModal(false)}
                    className="px-4 py-2 rounded-xl text-[12px] font-semibold text-text-secondary hover:bg-lavender"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={createProjectMutation.isPending}
                    className="px-5 py-2 rounded-xl bg-primary text-white text-[12px] font-bold"
                  >
                    {createProjectMutation.isPending ? 'Saving...' : 'Create Project'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Create Task Card Modal */}
        {showAddTaskModal && (
          <div className="fixed inset-0 z-50 bg-text-main/25 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-white rounded-[26px] max-w-md w-full p-6 shadow-float border border-borderBase animate-fade-in">
              <h3 className="text-[16px] font-bold text-text-main mb-4">Add Task to Board</h3>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!newTitle.trim()) return;
                  createTaskMutation.mutate({
                    title: newTitle.trim(),
                    description: newDescription,
                    projectId: newProjectId || null,
                    category: newCategory,
                    priority: newPriority,
                    status: newStatus,
                    dueAt: newDueDate ? new Date(`${newDueDate}T12:00:00Z`).toISOString() : null,
                  });
                }}
                className="space-y-3.5"
              >
                <div>
                  <label className="text-[11px] font-bold uppercase tracking-wider text-text-secondary block mb-1">
                    Task Title
                  </label>
                  <input
                    type="text"
                    required
                    value={newTitle}
                    onChange={(e) => setNewTitle(e.target.value)}
                    placeholder="e.g. Build REST API Endpoints"
                    className="w-full px-3.5 py-2 rounded-xl border border-borderBase text-[13px]"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-bold uppercase tracking-wider text-text-secondary block mb-1">
                    Description
                  </label>
                  <textarea
                    rows={2}
                    value={newDescription}
                    onChange={(e) => setNewDescription(e.target.value)}
                    placeholder="Requirements..."
                    className="w-full px-3.5 py-2 rounded-xl border border-borderBase text-[13px]"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-[11px] font-bold uppercase tracking-wider text-text-secondary block mb-1">
                      Project
                    </label>
                    <select
                      value={newProjectId}
                      onChange={(e) => setNewProjectId(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-borderBase text-[12px] bg-white"
                    >
                      <option value="">Standalone</option>
                      {projects.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.title}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="text-[11px] font-bold uppercase tracking-wider text-text-secondary block mb-1">
                      Column
                    </label>
                    <select
                      value={newStatus}
                      onChange={(e) => setNewStatus(e.target.value as BoardColumn)}
                      className="w-full px-3 py-2 rounded-xl border border-borderBase text-[12px] bg-white"
                    >
                      <option value="backlog">Backlog</option>
                      <option value="todo">To Do</option>
                      <option value="in_progress">In Progress</option>
                      <option value="completed">Completed</option>
                    </select>
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label className="text-[11px] font-semibold text-text-secondary block mb-1">
                      Priority
                    </label>
                    <select
                      value={newPriority}
                      onChange={(e) => setNewPriority(e.target.value as any)}
                      className="w-full px-2.5 py-2 rounded-xl border border-borderBase text-[12px] bg-white"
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
                      value={newCategory}
                      onChange={(e) => setNewCategory(e.target.value as any)}
                      className="w-full px-2.5 py-2 rounded-xl border border-borderBase text-[12px] bg-white"
                    >
                      <option value="projects">Projects</option>
                      <option value="study">Study</option>
                      <option value="personal">Personal</option>
                      <option value="exercise">Exercise</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-[11px] font-semibold text-text-secondary block mb-1">
                      Due Date
                    </label>
                    <input
                      type="date"
                      value={newDueDate}
                      onChange={(e) => setNewDueDate(e.target.value)}
                      className="w-full px-2 py-2 rounded-xl border border-borderBase text-[12px]"
                    />
                  </div>
                </div>

                <div className="flex items-center justify-end gap-2 pt-3">
                  <button
                    type="button"
                    onClick={() => setShowAddTaskModal(false)}
                    className="px-4 py-2 rounded-xl text-[12px] font-semibold text-text-secondary hover:bg-lavender"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={createTaskMutation.isPending}
                    className="px-5 py-2 rounded-xl bg-primary text-white text-[12px] font-bold shadow-soft hover:bg-primary-hover"
                  >
                    {createTaskMutation.isPending ? 'Adding...' : 'Add Card'}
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
          open={Boolean(deleteProjectId)}
          onOpenChange={(open) => {
            if (!open) setDeleteProjectId(null);
          }}
          title="Delete Project"
          description="Delete this project container? Tasks previously assigned to it will remain as standalone tasks."
          confirmLabel="Delete Project"
          onConfirm={() => {
            if (deleteProjectId) {
              deleteProjectMutation.mutate(deleteProjectId);
              setDeleteProjectId(null);
            }
          }}
        />
      </div>
    </DashboardLayout>
  );
}
