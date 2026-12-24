'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  Search,
  X,
  CheckSquare,
  FolderKanban,
  BookOpen,
  StickyNote,
  CalendarClock,
  ArrowRight,
  Loader2,
} from 'lucide-react';
import { apiFetch } from '@/lib/api-client';

interface SearchResults {
  tasks: Array<{ id: string; taskNumber: number; title: string; status: string; priority: string }>;
  projects: Array<{ id: string; title: string; category: string; status: string }>;
  subjects: Array<{ id: string; code: string; name: string; instructor: string }>;
  notes: Array<{ id: string; title: string; tags: string[]; isPinned: boolean }>;
  deadlines: Array<{ id: string; title: string; dueAt: string; priority: string; kind: string }>;
}

const MODULE_JUMPS = [
  { label: 'Dashboard Overview', href: '/', hint: 'Summary & charts' },
  { label: 'Tasks Ledger', href: '/tasks', hint: 'All tasks & filters' },
  { label: 'Priority Tasks', href: '/tasks?view=priority', hint: 'High priority queue' },
  { label: 'Projects & Kanban Board', href: '/projects', hint: 'Drag-and-drop columns' },
  { label: 'Study Planner & Subjects', href: '/study', hint: 'Courses, assignments & timer' },
  { label: 'Daily Routine & Habits', href: '/routine', hint: 'Streaks & trackers' },
  { label: 'Calendar & Deadlines', href: '/calendar', hint: 'Month/Week/Day & .ics feed' },
  { label: 'Study Notes', href: '/notes', hint: 'Markdown knowledge base' },
  { label: 'Profile & Settings', href: '/settings', hint: 'Account & preferences' },
];

interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
  initialQuery?: string;
}

export function CommandPalette({ open, onClose, initialQuery = '' }: CommandPaletteProps) {
  const router = useRouter();
  const [query, setQuery] = useState(initialQuery);
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<SearchResults | null>(null);

  useEffect(() => {
    if (open) {
      setQuery(initialQuery);
    }
  }, [open, initialQuery]);

  useEffect(() => {
    if (!open) return;
    const trimmed = query.trim();
    if (!trimmed) {
      setResults(null);
      return;
    }

    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const data = await apiFetch<SearchResults>(
          `/api/v1/search?q=${encodeURIComponent(trimmed)}`
        );
        setResults(data);
      } catch {
        setResults(null);
      } finally {
        setLoading(false);
      }
    }, 180);

    return () => clearTimeout(timer);
  }, [query, open]);

  if (!open) return null;

  const navigate = (href: string) => {
    onClose();
    router.push(href);
  };

  const filteredModules = MODULE_JUMPS.filter((m) =>
    !query.trim()
      ? true
      : m.label.toLowerCase().includes(query.toLowerCase()) ||
        m.hint.toLowerCase().includes(query.toLowerCase())
  );

  const hasRemoteResults =
    results &&
    (results.tasks.length > 0 ||
      results.projects.length > 0 ||
      results.subjects.length > 0 ||
      results.notes.length > 0 ||
      results.deadlines.length > 0);

  return (
    <div
      className="fixed inset-0 z-50 bg-text-main/30 backdrop-blur-sm flex items-start justify-center pt-16 p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl rounded-3xl bg-white border border-borderBase shadow-float overflow-hidden animate-fade-in"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 px-4 py-3.5 border-b border-borderBase/60">
          <Search className="w-4 h-4 text-primary shrink-0" />
          <input
            type="text"
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search tasks, subjects, projects, notes, deadlines..."
            className="flex-1 text-[13px] text-text-main placeholder-text-muted focus:outline-none bg-transparent"
          />
          {loading && <Loader2 className="w-4 h-4 text-primary animate-spin shrink-0" />}
          <kbd className="hidden sm:inline-block px-2 py-0.5 text-[10px] font-bold text-text-muted bg-lavender-light rounded-md border border-borderBase">
            ESC
          </kbd>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-text-muted hover:text-text-main"
            aria-label="Close command search"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="max-h-[420px] overflow-y-auto p-3 space-y-4">
          {query.trim() && results && !hasRemoteResults && !loading && (
            <p className="text-[12px] text-text-muted text-center py-4">
              No matching records found for &ldquo;{query.trim()}&rdquo;.
            </p>
          )}

          {results && results.tasks.length > 0 && (
            <div>
              <p className="px-2.5 pb-1 text-[10px] font-bold uppercase tracking-wider text-text-muted">
                Tasks
              </p>
              <div className="space-y-1">
                {results.tasks.map((task) => (
                  <button
                    key={task.id}
                    onClick={() => navigate(`/tasks?q=${encodeURIComponent(task.title)}`)}
                    className="w-full flex items-center justify-between px-3 py-2 rounded-xl hover:bg-lavender-light text-left transition-colors"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <CheckSquare className="w-3.5 h-3.5 text-primary shrink-0" />
                      <span className="text-[11px] font-mono text-text-muted shrink-0">
                        #{task.taskNumber}
                      </span>
                      <span className="text-[12px] font-semibold text-text-main truncate">
                        {task.title}
                      </span>
                    </div>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-lavender text-primary uppercase shrink-0">
                      {task.status.replace('_', ' ')}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {results && results.subjects.length > 0 && (
            <div>
              <p className="px-2.5 pb-1 text-[10px] font-bold uppercase tracking-wider text-text-muted">
                Subjects
              </p>
              <div className="space-y-1">
                {results.subjects.map((sub) => (
                  <button
                    key={sub.id}
                    onClick={() => navigate('/study')}
                    className="w-full flex items-center justify-between px-3 py-2 rounded-xl hover:bg-lavender-light text-left transition-colors"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <BookOpen className="w-3.5 h-3.5 text-accent-blue shrink-0" />
                      <span className="text-[11px] font-bold text-primary shrink-0">
                        {sub.code}
                      </span>
                      <span className="text-[12px] font-semibold text-text-main truncate">
                        {sub.name}
                      </span>
                    </div>
                    <span className="text-[11px] text-text-muted truncate max-w-[120px]">
                      {sub.instructor}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {results && results.projects.length > 0 && (
            <div>
              <p className="px-2.5 pb-1 text-[10px] font-bold uppercase tracking-wider text-text-muted">
                Projects
              </p>
              <div className="space-y-1">
                {results.projects.map((proj) => (
                  <button
                    key={proj.id}
                    onClick={() => navigate('/projects')}
                    className="w-full flex items-center justify-between px-3 py-2 rounded-xl hover:bg-lavender-light text-left transition-colors"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <FolderKanban className="w-3.5 h-3.5 text-success shrink-0" />
                      <span className="text-[12px] font-semibold text-text-main truncate">
                        {proj.title}
                      </span>
                    </div>
                    <span className="text-[10px] font-semibold text-text-muted shrink-0">
                      {proj.category}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {results && results.notes.length > 0 && (
            <div>
              <p className="px-2.5 pb-1 text-[10px] font-bold uppercase tracking-wider text-text-muted">
                Notes
              </p>
              <div className="space-y-1">
                {results.notes.map((note) => (
                  <button
                    key={note.id}
                    onClick={() => navigate('/notes')}
                    className="w-full flex items-center justify-between px-3 py-2 rounded-xl hover:bg-lavender-light text-left transition-colors"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <StickyNote className="w-3.5 h-3.5 text-warning shrink-0" />
                      <span className="text-[12px] font-semibold text-text-main truncate">
                        {note.title}
                      </span>
                    </div>
                    {note.isPinned && (
                      <span className="text-[10px] font-bold text-primary">Pinned</span>
                    )}
                  </button>
                ))}
              </div>
            </div>
          )}

          {results && results.deadlines.length > 0 && (
            <div>
              <p className="px-2.5 pb-1 text-[10px] font-bold uppercase tracking-wider text-text-muted">
                Deadlines
              </p>
              <div className="space-y-1">
                {results.deadlines.map((dl) => (
                  <button
                    key={dl.id}
                    onClick={() => navigate('/calendar')}
                    className="w-full flex items-center justify-between px-3 py-2 rounded-xl hover:bg-lavender-light text-left transition-colors"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <CalendarClock className="w-3.5 h-3.5 text-pinkAccent-dark shrink-0" />
                      <span className="text-[12px] font-semibold text-text-main truncate">
                        {dl.title}
                      </span>
                    </div>
                    <span className="text-[10px] text-text-muted shrink-0">
                      {new Date(dl.dueAt).toLocaleDateString()}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {filteredModules.length > 0 && (
            <div>
              <p className="px-2.5 pb-1 text-[10px] font-bold uppercase tracking-wider text-text-muted">
                Jump To Module
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1">
                {filteredModules.map((mod) => (
                  <button
                    key={mod.href}
                    onClick={() => navigate(mod.href)}
                    className="flex items-center justify-between px-3 py-2 rounded-xl hover:bg-lavender-light text-left transition-colors group"
                  >
                    <div>
                      <p className="text-[12px] font-semibold text-text-main">{mod.label}</p>
                      <p className="text-[10px] text-text-muted">{mod.hint}</p>
                    </div>
                    <ArrowRight className="w-3.5 h-3.5 text-text-muted group-hover:text-primary transition-colors" />
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
