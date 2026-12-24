'use client';

import React, { useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import rehypeSanitize from 'rehype-sanitize';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import {
  StickyNote,
  Plus,
  Search,
  Trash2,
  Bookmark,
  Pin,
  Edit3,
  Eye,
  X,
} from 'lucide-react';
import { apiFetch, queryKeys } from '@/lib/api-client';
import { useToast } from '@/components/ui/ToastProvider';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { AttachmentPanel } from '@/components/attachments/AttachmentPanel';
import { NoteApi, ProjectApi, SubjectApi } from '@/types/phase2';

const THEME_CLASSES: Record<string, string> = {
  lavender: 'bg-lavender-light/50 border-lavender',
  blue: 'bg-blueAccent-soft/40 border-blueAccent-soft',
  pink: 'bg-pinkAccent-soft/40 border-pinkAccent-soft',
  mint: 'bg-[#E5F5EC]/60 border-success/40',
};

export default function NotesPage() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const [search, setSearch] = useState('');
  const [filterSubjectId, setFilterSubjectId] = useState('all');
  const [activeNote, setActiveNote] = useState<NoteApi | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  const [editorMode, setEditorMode] = useState<'edit' | 'preview'>('edit');
  const [deleteTargetId, setDeleteTargetId] = useState<string | null>(null);

  // Editor form state
  const [title, setTitle] = useState('');
  const [contentMarkdown, setContentMarkdown] = useState('');
  const [tagsRaw, setTagsRaw] = useState('');
  const [subjectId, setSubjectId] = useState('');
  const [projectId, setProjectId] = useState('');
  const [colorTheme, setColorTheme] = useState('lavender');
  const [isPinned, setIsPinned] = useState(false);

  const filterKey = `${filterSubjectId}:${search.trim()}`;
  const { data: notesData, isLoading } = useQuery({
    queryKey: queryKeys.notes(filterKey),
    queryFn: () => {
      const params = new URLSearchParams();
      if (filterSubjectId !== 'all') params.set('subjectId', filterSubjectId);
      if (search.trim()) params.set('q', search.trim());
      return apiFetch<{ notes: NoteApi[] }>(`/api/v1/notes?${params.toString()}`);
    },
  });

  const { data: subjectsData } = useQuery({
    queryKey: queryKeys.subjects,
    queryFn: () => apiFetch<{ subjects: SubjectApi[] }>('/api/v1/subjects'),
  });

  const { data: projectsData } = useQuery({
    queryKey: queryKeys.projects,
    queryFn: () => apiFetch<{ projects: ProjectApi[] }>('/api/v1/projects'),
  });

  const notes = notesData?.notes ?? [];
  const subjects = subjectsData?.subjects ?? [];
  const projects = projectsData?.projects ?? [];

  const invalidateAll = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ['notes'] }),
      queryClient.invalidateQueries({ queryKey: queryKeys.dashboardSummary }),
    ]);
  };

  const saveNoteMutation = useMutation({
    mutationFn: ({ id, payload }: { id?: string; payload: Record<string, unknown> }) =>
      id
        ? apiFetch<{ note: NoteApi }>(`/api/v1/notes/${id}`, {
            method: 'PATCH',
            body: JSON.stringify(payload),
          })
        : apiFetch<{ note: NoteApi }>('/api/v1/notes', {
            method: 'POST',
            body: JSON.stringify(payload),
          }),
    onSuccess: async (res) => {
      await invalidateAll();
      setActiveNote(res.note);
      setIsCreating(false);
      toast({ title: activeNote ? 'Note saved' : 'Note created', variant: 'success' });
    },
    onError: (err) => {
      toast({
        title: 'Failed to save note',
        description: err instanceof Error ? err.message : 'Check fields',
        variant: 'error',
      });
    },
  });

  const togglePinMutation = useMutation({
    mutationFn: ({ id, nextPinned }: { id: string; nextPinned: boolean }) =>
      apiFetch(`/api/v1/notes/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({ isPinned: nextPinned }),
      }),
    onSuccess: invalidateAll,
  });

  const deleteNoteMutation = useMutation({
    mutationFn: (id: string) => apiFetch(`/api/v1/notes/${id}`, { method: 'DELETE' }),
    onSuccess: async () => {
      await invalidateAll();
      setActiveNote(null);
      setIsCreating(false);
      toast({ title: 'Note deleted', variant: 'info' });
    },
  });

  const openCreateModal = () => {
    setActiveNote(null);
    setTitle('');
    setContentMarkdown('');
    setTagsRaw('');
    setSubjectId(filterSubjectId !== 'all' ? filterSubjectId : '');
    setProjectId('');
    setColorTheme('lavender');
    setIsPinned(false);
    setEditorMode('edit');
    setIsCreating(true);
  };

  const openEditModal = (note: NoteApi) => {
    setActiveNote(note);
    setTitle(note.title);
    setContentMarkdown(note.contentMarkdown);
    setTagsRaw(note.tags.join(', '));
    setSubjectId(note.subjectId || '');
    setProjectId(note.projectId || '');
    setColorTheme(note.colorTheme || 'lavender');
    setIsPinned(note.isPinned);
    setEditorMode('edit');
    setIsCreating(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    const tags = tagsRaw
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 10);

    saveNoteMutation.mutate({
      id: activeNote?.id,
      payload: {
        title: title.trim(),
        contentMarkdown,
        tags,
        subjectId: subjectId || null,
        projectId: projectId || null,
        colorTheme,
        isPinned,
      },
    });
  };

  // Keep open activeNote synced with updated attachment list
  const liveActiveNote =
    activeNote ? notes.find((n) => n.id === activeNote.id) ?? activeNote : null;

  return (
    <DashboardLayout>
      <div className="space-y-6 animate-fade-in pb-10">
        {/* Header */}
        <div className="bg-white rounded-2xl md:rounded-[26px] p-6 border border-borderBase/80 shadow-soft flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="p-1.5 rounded-xl bg-lavender text-primary">
                <StickyNote className="w-5 h-5" />
              </span>
              <h1 className="text-xl md:text-2xl font-extrabold text-text-main">
                Study Notes &amp; Knowledge Base
              </h1>
            </div>
            <p className="text-[13px] text-text-secondary">
              Write sanitized Markdown lecture notes, formulas, code blocks, and attach reference files.
            </p>
          </div>

          <div className="flex items-center gap-2.5 flex-wrap">
            <div className="relative">
              <Search className="w-4 h-4 absolute left-3 top-2.5 text-text-muted" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search notes or tags..."
                className="pl-9 pr-3 py-2 rounded-2xl border border-borderBase text-[13px] focus:outline-none focus:ring-2 focus:ring-primary/20 bg-white"
              />
            </div>

            <select
              value={filterSubjectId}
              onChange={(e) => setFilterSubjectId(e.target.value)}
              className="px-3 py-2 rounded-2xl border border-borderBase text-[12px] font-semibold bg-white"
            >
              <option value="all">All Subjects</option>
              {subjects.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.code} • {s.name}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={openCreateModal}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-2xl bg-primary text-white text-[13px] font-bold shadow-soft hover:bg-primary-hover transition-all"
            >
              <Plus className="w-4 h-4" />
              <span>New Note</span>
            </button>
          </div>
        </div>

        {/* Notes Masonry / Grid */}
        {isLoading ? (
          <div className="bg-white rounded-2xl p-10 text-center text-[13px] text-text-secondary border border-borderBase/80">
            Loading notes...
          </div>
        ) : notes.length === 0 ? (
          <div className="bg-white rounded-2xl md:rounded-[26px] p-12 text-center border border-dashed border-borderBase">
            <StickyNote className="w-8 h-8 text-primary mx-auto mb-2" />
            <h3 className="text-[15px] font-bold text-text-main">No notes yet</h3>
            <p className="text-[12px] text-text-secondary mt-1 mb-4">
              Capture lecture takeaways, cheat sheets, and Markdown summaries.
            </p>
            <button
              type="button"
              onClick={openCreateModal}
              className="px-4 py-2 rounded-xl bg-primary text-white text-[12px] font-bold"
            >
              Create First Note
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {notes.map((note) => {
              const cardClass = THEME_CLASSES[note.colorTheme] || THEME_CLASSES.lavender;
              return (
                <div
                  key={note.id}
                  onClick={() => openEditModal(note)}
                  className={`rounded-2xl p-5 border shadow-soft hover:shadow-card transition-all flex flex-col justify-between min-h-[220px] cursor-pointer ${cardClass}`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-3">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        {note.subject && (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-white/80 text-[10px] font-bold text-primary border border-borderBase/60">
                            <Bookmark className="w-2.5 h-2.5" />
                            {note.subject.code}
                          </span>
                        )}
                        {note.tags.slice(0, 2).map((tag) => (
                          <span
                            key={tag}
                            className="px-2 py-0.5 rounded-full bg-white/70 text-[10px] font-semibold text-text-secondary"
                          >
                            #{tag}
                          </span>
                        ))}
                      </div>

                      <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
                        <button
                          type="button"
                          onClick={() =>
                            togglePinMutation.mutate({
                              id: note.id,
                              nextPinned: !note.isPinned,
                            })
                          }
                          className={`p-1 rounded-lg transition-colors ${
                            note.isPinned
                              ? 'text-primary bg-white'
                              : 'text-text-muted hover:text-primary'
                          }`}
                          title={note.isPinned ? 'Unpin note' : 'Pin note'}
                        >
                          <Pin className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTargetId(note.id)}
                          className="p-1 text-text-muted hover:text-pinkAccent-dark transition-colors"
                          title="Delete note"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    <h3 className="text-[15px] font-bold text-text-main mb-2 line-clamp-1">
                      {note.title}
                    </h3>

                    <div className="text-[12px] text-text-secondary leading-relaxed line-clamp-5 prose-clean">
                      <ReactMarkdown
                        remarkPlugins={[remarkGfm]}
                        rehypePlugins={[rehypeSanitize]}
                      >
                        {note.contentMarkdown || '*Empty note — click to start writing*'}
                      </ReactMarkdown>
                    </div>
                  </div>

                  <div className="mt-4 pt-3 border-t border-black/5 flex items-center justify-between text-[11px] text-text-muted">
                    <span>{new Date(note.updatedAt).toLocaleDateString()}</span>
                    <span>
                      {(note.attachments?.length ?? 0) > 0
                        ? `${note.attachments!.length} files`
                        : 'Click to edit'}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Markdown Note Editor / Preview Modal */}
        {isCreating && (
          <div className="fixed inset-0 z-50 bg-text-main/30 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-white rounded-[26px] max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 shadow-float border border-borderBase animate-fade-in">
              <div className="flex items-center justify-between pb-3 border-b border-borderBase/60 mb-4">
                <div className="flex items-center gap-2">
                  <h3 className="text-[16px] font-bold text-text-main">
                    {liveActiveNote ? 'Edit Markdown Note' : 'Create Markdown Note'}
                  </h3>
                  <div className="flex items-center gap-1 bg-lavender-light p-1 rounded-xl">
                    <button
                      type="button"
                      onClick={() => setEditorMode('edit')}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-bold inline-flex items-center gap-1 ${
                        editorMode === 'edit' ? 'bg-white text-primary shadow-soft' : 'text-text-secondary'
                      }`}
                    >
                      <Edit3 className="w-3 h-3" /> Write
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditorMode('preview')}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-bold inline-flex items-center gap-1 ${
                        editorMode === 'preview' ? 'bg-white text-primary shadow-soft' : 'text-text-secondary'
                      }`}
                    >
                      <Eye className="w-3 h-3" /> Preview
                    </button>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setIsCreating(false);
                    setActiveNote(null);
                  }}
                  className="p-1.5 rounded-xl text-text-muted hover:text-text-main"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleSave} className="space-y-3.5">
                <div>
                  <label className="text-[11px] font-bold uppercase text-text-secondary block mb-1">
                    Note Title
                  </label>
                  <input
                    type="text"
                    required
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="e.g. CAP Theorem & Distributed Consensus"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-borderBase text-[14px] font-bold"
                  />
                </div>

                {editorMode === 'edit' ? (
                  <div>
                    <label className="text-[11px] font-bold uppercase text-text-secondary block mb-1">
                      Markdown Content
                    </label>
                    <textarea
                      rows={8}
                      value={contentMarkdown}
                      onChange={(e) => setContentMarkdown(e.target.value)}
                      placeholder="Write structured Markdown notes (# Heading, **bold**, lists, code blocks)..."
                      className="w-full px-3.5 py-2.5 rounded-xl border border-borderBase text-[13px] font-mono"
                    />
                  </div>
                ) : (
                  <div className="min-h-[200px] p-4 rounded-xl border border-borderBase bg-lavender-light/20 text-[13px] text-text-main space-y-2">
                    <ReactMarkdown
                      remarkPlugins={[remarkGfm]}
                      rehypePlugins={[rehypeSanitize]}
                      components={{
                        h1: ({ children }) => (
                          <h1 className="text-lg font-extrabold mt-2">{children}</h1>
                        ),
                        h2: ({ children }) => (
                          <h2 className="text-base font-bold mt-2">{children}</h2>
                        ),
                        ul: ({ children }) => <ul className="list-disc pl-5 space-y-1">{children}</ul>,
                        ol: ({ children }) => (
                          <ol className="list-decimal pl-5 space-y-1">{children}</ol>
                        ),
                        code: ({ children }) => (
                          <code className="px-1.5 py-0.5 rounded bg-lavender text-primary font-mono text-[12px]">
                            {children}
                          </code>
                        ),
                      }}
                    >
                      {contentMarkdown || '*Nothing to preview yet.*'}
                    </ReactMarkdown>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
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
                      Project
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
                    <label className="text-[11px] font-semibold text-text-secondary block mb-1">
                      Theme Color
                    </label>
                    <select
                      value={colorTheme}
                      onChange={(e) => setColorTheme(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-borderBase text-[12px] bg-white"
                    >
                      <option value="lavender">Lavender</option>
                      <option value="blue">Sky Blue</option>
                      <option value="pink">Coral Pink</option>
                      <option value="mint">Mint Green</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-center">
                  <div>
                    <label className="text-[11px] font-semibold text-text-secondary block mb-1">
                      Tags (comma separated)
                    </label>
                    <input
                      type="text"
                      value={tagsRaw}
                      onChange={(e) => setTagsRaw(e.target.value)}
                      placeholder="exam, algorithms, midterm"
                      className="w-full px-3 py-2 rounded-xl border border-borderBase text-[12px]"
                    />
                  </div>
                  <label className="flex items-center gap-2 text-[12px] font-semibold text-text-main mt-4">
                    <input
                      type="checkbox"
                      checked={isPinned}
                      onChange={(e) => setIsPinned(e.target.checked)}
                      className="rounded border-borderBase text-primary"
                    />
                    <span>Pin note to top</span>
                  </label>
                </div>

                {liveActiveNote && (
                  <div className="pt-3 border-t border-borderBase/60">
                    <AttachmentPanel
                      targetType="note"
                      targetId={liveActiveNote.id}
                      attachments={liveActiveNote.attachments ?? []}
                      onUpdated={invalidateAll}
                    />
                  </div>
                )}

                <div className="flex items-center justify-between pt-3">
                  {liveActiveNote ? (
                    <button
                      type="button"
                      onClick={() => setDeleteTargetId(liveActiveNote.id)}
                      className="px-3 py-2 rounded-xl text-[12px] font-bold text-pinkAccent-dark hover:bg-pinkAccent-soft/40"
                    >
                      Delete Note
                    </button>
                  ) : (
                    <span className="text-[11px] text-text-muted">
                      Save note first to attach files.
                    </span>
                  )}

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setIsCreating(false);
                        setActiveNote(null);
                      }}
                      className="px-4 py-2 rounded-xl text-[12px] font-semibold text-text-secondary hover:bg-lavender"
                    >
                      Close
                    </button>
                    <button
                      type="submit"
                      disabled={saveNoteMutation.isPending}
                      className="px-5 py-2 rounded-xl bg-primary text-white text-[12px] font-bold"
                    >
                      {saveNoteMutation.isPending ? 'Saving...' : 'Save Note'}
                    </button>
                  </div>
                </div>
              </form>
            </div>
          </div>
        )}

        <ConfirmDialog
          open={Boolean(deleteTargetId)}
          onOpenChange={(open) => {
            if (!open) setDeleteTargetId(null);
          }}
          title="Delete Note"
          description="Permanently delete this Markdown note and its attachments?"
          confirmLabel="Delete"
          onConfirm={() => {
            if (deleteTargetId) {
              deleteNoteMutation.mutate(deleteTargetId);
              setDeleteTargetId(null);
            }
          }}
        />
      </div>
    </DashboardLayout>
  );
}
