'use client';

import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import {
  GraduationCap,
  Plus,
  Clock,
  CheckCircle2,
  Trash2,
  Timer,
  BookOpen,
  ClipboardList,
  Edit3,
} from 'lucide-react';
import { apiFetch, queryKeys } from '@/lib/api-client';
import { useToast } from '@/components/ui/ToastProvider';
import { useFocusTimer } from '@/components/providers/FocusTimerContext';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { AttachmentPanel } from '@/components/attachments/AttachmentPanel';
import {
  AssignmentApi,
  SemesterApi,
  StudySessionApi,
  SubjectApi,
} from '@/types/phase2';

export default function StudyPlannerPage() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { startTimer } = useFocusTimer();

  const [selectedSubjectId, setSelectedSubjectId] = useState<string>('all');
  const [expandedSubjectMaterials, setExpandedSubjectMaterials] = useState<string | null>(null);

  // Modals
  const [showSemesterModal, setShowSemesterModal] = useState(false);
  const [showSubjectModal, setShowSubjectModal] = useState(false);
  const [editingSubject, setEditingSubject] = useState<SubjectApi | null>(null);
  const [showSessionModal, setShowSessionModal] = useState(false);
  const [showAssignmentModal, setShowAssignmentModal] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState<{
    kind: 'subject' | 'assignment' | 'session';
    id: string;
    label: string;
  } | null>(null);

  // Semester form
  const [semName, setSemName] = useState('');
  const [semStart, setSemStart] = useState(() => new Date().toISOString().slice(0, 10));
  const [semEnd, setSemEnd] = useState(() => {
    const d = new Date();
    d.setMonth(d.getMonth() + 4);
    return d.toISOString().slice(0, 10);
  });

  // Subject form
  const [subName, setSubName] = useState('');
  const [subCode, setSubCode] = useState('');
  const [subInstructor, setSubInstructor] = useState('');
  const [subSemesterId, setSubSemesterId] = useState('');
  const [subTargetHours, setSubTargetHours] = useState('5');
  const [subProgressPct, setSubProgressPct] = useState('0');
  const [subExamDate, setSubExamDate] = useState('');
  const [subColor, setSubColor] = useState('#6255A5');

  // Session form
  const [sessSubjectId, setSessSubjectId] = useState('');
  const [sessTopic, setSessTopic] = useState('');
  const [sessDate, setSessDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [sessStartTime, setSessStartTime] = useState('14:00');
  const [sessDuration, setSessDuration] = useState('60');
  const [sessMode, setSessMode] = useState<'planned' | 'pomodoro' | 'deep_work'>('planned');

  // Assignment form
  const [assgSubjectId, setAssgSubjectId] = useState('');
  const [assgTitle, setAssgTitle] = useState('');
  const [assgType, setAssgType] = useState<AssignmentApi['assignmentType']>('homework');
  const [assgDueDate, setAssgDueDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [assgWeight, setAssgWeight] = useState('15');
  const [assgCreateTask, setAssgCreateTask] = useState(true);

  const { data: semData } = useQuery({
    queryKey: queryKeys.semesters,
    queryFn: () => apiFetch<{ semesters: SemesterApi[] }>('/api/v1/semesters'),
  });

  const { data: subjData, isLoading: loadingSubjects } = useQuery({
    queryKey: queryKeys.subjects,
    queryFn: () => apiFetch<{ subjects: SubjectApi[] }>('/api/v1/subjects'),
  });

  const { data: sessData } = useQuery({
    queryKey: queryKeys.studySessions(selectedSubjectId),
    queryFn: () =>
      apiFetch<{ sessions: StudySessionApi[] }>(
        selectedSubjectId === 'all'
          ? '/api/v1/study-sessions'
          : `/api/v1/study-sessions?subjectId=${selectedSubjectId}`
      ),
  });

  const { data: assgData } = useQuery({
    queryKey: queryKeys.assignments(selectedSubjectId),
    queryFn: () =>
      apiFetch<{ assignments: AssignmentApi[] }>(
        selectedSubjectId === 'all'
          ? '/api/v1/assignments'
          : `/api/v1/assignments?subjectId=${selectedSubjectId}`
      ),
  });

  const semesters = semData?.semesters ?? [];
  const subjects = subjData?.subjects ?? [];
  const sessions = sessData?.sessions ?? [];
  const assignments = assgData?.assignments ?? [];

  const invalidateAll = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: queryKeys.semesters }),
      queryClient.invalidateQueries({ queryKey: queryKeys.subjects }),
      queryClient.invalidateQueries({ queryKey: ['study-sessions'] }),
      queryClient.invalidateQueries({ queryKey: ['assignments'] }),
      queryClient.invalidateQueries({ queryKey: queryKeys.dashboardSummary }),
      queryClient.invalidateQueries({ queryKey: ['calendar'] }),
      queryClient.invalidateQueries({ queryKey: ['tasks'] }),
    ]);
  };

  const createSemesterMutation = useMutation({
    mutationFn: (payload: Record<string, unknown>) =>
      apiFetch('/api/v1/semesters', { method: 'POST', body: JSON.stringify(payload) }),
    onSuccess: async () => {
      await invalidateAll();
      setSemName('');
      setShowSemesterModal(false);
      toast({ title: 'Semester added', variant: 'success' });
    },
  });

  const saveSubjectMutation = useMutation({
    mutationFn: ({ id, payload }: { id?: string; payload: Record<string, unknown> }) =>
      id
        ? apiFetch(`/api/v1/subjects/${id}`, { method: 'PATCH', body: JSON.stringify(payload) })
        : apiFetch('/api/v1/subjects', { method: 'POST', body: JSON.stringify(payload) }),
    onSuccess: async () => {
      await invalidateAll();
      setShowSubjectModal(false);
      setEditingSubject(null);
      toast({ title: editingSubject ? 'Subject updated' : 'Subject added', variant: 'success' });
    },
    onError: (err) => {
      toast({
        title: 'Subject save failed',
        description: err instanceof Error ? err.message : 'Check fields',
        variant: 'error',
      });
    },
  });

  const updateAttendanceMutation = useMutation({
    mutationFn: ({ id, attended, total }: { id: string; attended: number; total: number }) =>
      apiFetch(`/api/v1/subjects/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({ attendanceAttended: attended, attendanceTotal: total }),
      }),
    onSuccess: invalidateAll,
  });

  const createSessionMutation = useMutation({
    mutationFn: (payload: Record<string, unknown>) =>
      apiFetch('/api/v1/study-sessions', { method: 'POST', body: JSON.stringify(payload) }),
    onSuccess: async () => {
      await invalidateAll();
      setSessTopic('');
      setShowSessionModal(false);
      toast({ title: 'Study session scheduled & synced to calendar', variant: 'success' });
    },
    onError: (err) => {
      toast({
        title: 'Could not schedule session',
        description: err instanceof Error ? err.message : 'Check inputs',
        variant: 'error',
      });
    },
  });

  const toggleSessionMutation = useMutation({
    mutationFn: ({ id, completed }: { id: string; completed: boolean }) =>
      apiFetch(`/api/v1/study-sessions/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({ completed }),
      }),
    onSuccess: invalidateAll,
  });

  const createAssignmentMutation = useMutation({
    mutationFn: (payload: Record<string, unknown>) =>
      apiFetch('/api/v1/assignments', { method: 'POST', body: JSON.stringify(payload) }),
    onSuccess: async () => {
      await invalidateAll();
      setAssgTitle('');
      setShowAssignmentModal(false);
      toast({ title: 'Assignment created', variant: 'success' });
    },
  });

  const updateAssignmentStatusMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: AssignmentApi['submissionStatus'] }) =>
      apiFetch(`/api/v1/assignments/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({ submissionStatus: status }),
      }),
    onSuccess: invalidateAll,
  });

  const deleteItemMutation = useMutation({
    mutationFn: ({ kind, id }: { kind: 'subject' | 'assignment' | 'session'; id: string }) => {
      const path =
        kind === 'subject'
          ? `/api/v1/subjects/${id}`
          : kind === 'assignment'
          ? `/api/v1/assignments/${id}`
          : `/api/v1/study-sessions/${id}`;
      return apiFetch(path, { method: 'DELETE' });
    },
    onSuccess: async () => {
      await invalidateAll();
      toast({ title: 'Deleted successfully', variant: 'info' });
    },
  });

  const openNewSubjectModal = () => {
    setEditingSubject(null);
    setSubName('');
    setSubCode('');
    setSubInstructor('');
    setSubSemesterId(semesters.find((s) => s.isCurrent)?.id || '');
    setSubTargetHours('5');
    setSubProgressPct('0');
    setSubExamDate('');
    setSubColor('#6255A5');
    setShowSubjectModal(true);
  };

  const openEditSubjectModal = (subj: SubjectApi) => {
    setEditingSubject(subj);
    setSubName(subj.name);
    setSubCode(subj.code);
    setSubInstructor(subj.instructor);
    setSubSemesterId(subj.semesterId || '');
    setSubTargetHours(String(subj.targetWeeklyHours));
    setSubProgressPct(String(subj.syllabusProgressPct));
    setSubExamDate(subj.examDate ? subj.examDate.slice(0, 10) : '');
    setSubColor(subj.colorToken || '#6255A5');
    setShowSubjectModal(true);
  };

  const handleSaveSubject = (e: React.FormEvent) => {
    e.preventDefault();
    if (!subName.trim() || !subCode.trim()) return;
    saveSubjectMutation.mutate({
      id: editingSubject?.id,
      payload: {
        name: subName.trim(),
        code: subCode.trim(),
        instructor: subInstructor.trim(),
        semesterId: subSemesterId || null,
        targetWeeklyHours: Number(subTargetHours) || 5,
        syllabusProgressPct: Math.min(100, Math.max(0, Number(subProgressPct) || 0)),
        examDate: subExamDate ? new Date(`${subExamDate}T09:00:00Z`).toISOString() : null,
        colorToken: subColor,
      },
    });
  };

  const handleCreateSession = (e: React.FormEvent) => {
    e.preventDefault();
    if (!sessSubjectId || !sessTopic.trim()) return;
    const [hh, mm] = sessStartTime.split(':').map(Number);
    const startDt = new Date(sessDate);
    startDt.setHours(hh || 14, mm || 0, 0, 0);
    const mins = Math.max(5, Number(sessDuration) || 60);
    const endDt = new Date(startDt.getTime() + mins * 60 * 1000);
    createSessionMutation.mutate({
      subjectId: sessSubjectId,
      topic: sessTopic.trim(),
      startsAt: startDt.toISOString(),
      endsAt: endDt.toISOString(),
      durationMinutes: mins,
      mode: sessMode,
      syncToCalendar: true,
    });
  };

  return (
    <DashboardLayout>
      <div className="space-y-6 animate-fade-in pb-10">
        {/* Header */}
        <div className="bg-white rounded-2xl md:rounded-[26px] p-6 border border-borderBase/80 shadow-soft flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="p-1.5 rounded-xl bg-blueAccent-soft text-accent-blue">
                <GraduationCap className="w-5 h-5" />
              </span>
              <h1 className="text-xl md:text-2xl font-extrabold text-text-main">
                Study Planner &amp; Academic Progress
              </h1>
            </div>
            <p className="text-[13px] text-text-secondary">
              Track courses, syllabus coverage, attendance, assignments, materials, and live focus sessions.
            </p>
          </div>

          <div className="flex items-center flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setShowSemesterModal(true)}
              className="px-3 py-2 rounded-xl bg-lavender-light text-primary text-[12px] font-bold hover:bg-lavender transition-colors"
            >
              + Semester
            </button>
            <button
              type="button"
              onClick={openNewSubjectModal}
              className="px-3.5 py-2 rounded-xl bg-lavender text-primary text-[12px] font-bold hover:bg-primary hover:text-white transition-colors inline-flex items-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Subject</span>
            </button>
            <button
              type="button"
              onClick={() => {
                if (subjects.length === 0) {
                  toast({ title: 'Add a subject first', variant: 'info' });
                  openNewSubjectModal();
                  return;
                }
                setAssgSubjectId(
                  selectedSubjectId !== 'all' ? selectedSubjectId : subjects[0].id
                );
                setShowAssignmentModal(true);
              }}
              className="px-3.5 py-2 rounded-xl bg-blueAccent-soft text-blueAccent-dark text-[12px] font-bold hover:opacity-90 transition-opacity inline-flex items-center gap-1"
            >
              <ClipboardList className="w-3.5 h-3.5" />
              <span>Add Assignment</span>
            </button>
            <button
              type="button"
              onClick={() => {
                if (subjects.length === 0) {
                  toast({ title: 'Add a subject first', variant: 'info' });
                  openNewSubjectModal();
                  return;
                }
                setSessSubjectId(
                  selectedSubjectId !== 'all' ? selectedSubjectId : subjects[0].id
                );
                setShowSessionModal(true);
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary text-white text-[12px] font-bold shadow-soft hover:bg-primary-hover transition-all"
            >
              <Plus className="w-4 h-4" />
              <span>Schedule Session</span>
            </button>
          </div>
        </div>

        {/* Semesters Strip */}
        {semesters.length > 0 && (
          <div className="flex items-center gap-2 flex-wrap">
            {semesters.map((sem) => (
              <span
                key={sem.id}
                className={`px-3 py-1.5 rounded-xl text-[11px] font-bold border ${
                  sem.isCurrent
                    ? 'bg-primary text-white border-primary'
                    : 'bg-white text-text-secondary border-borderBase'
                }`}
              >
                {sem.name} ({sem._count?.subjects ?? 0} courses)
              </span>
            ))}
          </div>
        )}

        {/* Subject Cards */}
        {loadingSubjects ? (
          <div className="bg-white rounded-2xl p-8 text-center text-[13px] text-text-secondary border border-borderBase/80">
            Loading subjects...
          </div>
        ) : subjects.length === 0 ? (
          <div className="bg-white rounded-2xl p-10 text-center border border-dashed border-borderBase">
            <BookOpen className="w-8 h-8 text-primary mx-auto mb-2" />
            <h3 className="text-[15px] font-bold text-text-main">No subjects enrolled yet</h3>
            <p className="text-[12px] text-text-secondary mt-1 mb-4">
              Add your courses to start logging focus blocks, assignments, and syllabi.
            </p>
            <button
              type="button"
              onClick={openNewSubjectModal}
              className="px-4 py-2 rounded-xl bg-primary text-white text-[12px] font-bold"
            >
              Create First Subject
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {subjects.map((subj) => {
              const attPct =
                subj.attendanceTotal > 0
                  ? Math.round((subj.attendanceAttended / subj.attendanceTotal) * 100)
                  : 100;
              const isMaterialsOpen = expandedSubjectMaterials === subj.id;
              return (
                <div
                  key={subj.id}
                  className="bg-white rounded-2xl p-5 border border-borderBase/80 shadow-soft flex flex-col justify-between gap-3"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <span
                        className="text-[11px] font-bold px-2.5 py-0.5 rounded-full text-white"
                        style={{ backgroundColor: subj.colorToken || '#6255A5' }}
                      >
                        {subj.code}
                      </span>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openEditSubjectModal(subj)}
                          className="p-1.5 rounded-lg text-text-muted hover:text-primary hover:bg-lavender-light"
                          title="Edit subject"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setDeleteConfirm({
                              kind: 'subject',
                              id: subj.id,
                              label: subj.name,
                            })
                          }
                          className="p-1.5 rounded-lg text-text-muted hover:text-pinkAccent-dark hover:bg-pinkAccent-soft/50"
                          title="Delete subject"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    <h3 className="text-[15px] font-bold text-text-main leading-snug">
                      {subj.name}
                    </h3>
                    <p className="text-[11px] text-text-secondary mt-0.5">
                      {subj.instructor || 'Self-paced'}
                      {subj.semester ? ` • ${subj.semester.name}` : ''}
                    </p>

                    <div className="mt-3 space-y-1.5">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="text-text-secondary font-medium">Syllabus Coverage</span>
                        <span className="font-bold text-primary">{subj.syllabusProgressPct}%</span>
                      </div>
                      <div className="h-2 rounded-full bg-lavender-light overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all duration-500"
                          style={{
                            width: `${subj.syllabusProgressPct}%`,
                            backgroundColor: subj.colorToken || '#6255A5',
                          }}
                        />
                      </div>
                    </div>

                    {/* Attendance & Weekly Hours */}
                    <div className="mt-3 grid grid-cols-2 gap-2 text-[11px]">
                      <div className="p-2 rounded-xl bg-lavender-light/40 border border-borderBase/50">
                        <span className="text-text-muted block">Weekly Hours</span>
                        <span className="font-bold text-text-main">
                          {subj.weeklyHoursLogged}h / {subj.targetWeeklyHours}h
                        </span>
                      </div>
                      <div className="p-2 rounded-xl bg-lavender-light/40 border border-borderBase/50 flex items-center justify-between gap-1">
                        <div>
                          <span className="text-text-muted block">Attendance</span>
                          <span className="font-bold text-text-main">
                            {subj.attendanceAttended}/{subj.attendanceTotal} ({attPct}%)
                          </span>
                        </div>
                        <div className="flex flex-col gap-0.5">
                          <button
                            type="button"
                            onClick={() =>
                              updateAttendanceMutation.mutate({
                                id: subj.id,
                                attended: subj.attendanceAttended + 1,
                                total: subj.attendanceTotal + 1,
                              })
                            }
                            className="px-1.5 py-0.5 rounded bg-success/20 text-success font-bold text-[10px]"
                            title="Log attended class"
                          >
                            +P
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              updateAttendanceMutation.mutate({
                                id: subj.id,
                                attended: subj.attendanceAttended,
                                total: subj.attendanceTotal + 1,
                              })
                            }
                            className="px-1.5 py-0.5 rounded bg-pinkAccent-soft text-pinkAccent-dark font-bold text-[10px]"
                            title="Log missed class"
                          >
                            +A
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Quick Focus + Materials Toggle */}
                  <div className="pt-2.5 border-t border-borderBase/60 flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        startTimer({
                          subjectId: subj.id,
                          subjectName: subj.name,
                          subjectCode: subj.code,
                          topic: `${subj.name} Deep Study`,
                          targetMinutes: 25,
                          mode: 'pomodoro',
                        })
                      }
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-primary text-white text-[11px] font-bold hover:bg-primary-hover"
                    >
                      <Timer className="w-3.5 h-3.5" />
                      <span>25m Focus</span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedSubjectMaterials(isMaterialsOpen ? null : subj.id)
                      }
                      className="text-[11px] font-bold text-primary hover:underline"
                    >
                      {isMaterialsOpen
                        ? 'Hide Files'
                        : `Materials (${subj.attachments?.length ?? subj.filesCount})`}
                    </button>
                  </div>

                  {isMaterialsOpen && (
                    <div className="pt-2 border-t border-borderBase/50">
                      <AttachmentPanel
                        targetType="subject"
                        targetId={subj.id}
                        attachments={subj.attachments ?? []}
                        onUpdated={invalidateAll}
                        compact
                      />
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* Filter Bar for Assignments & Study Sessions */}
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={() => setSelectedSubjectId('all')}
              className={`px-3 py-1.5 rounded-xl text-[12px] font-bold ${
                selectedSubjectId === 'all'
                  ? 'bg-primary text-white'
                  : 'bg-white border border-borderBase text-text-secondary'
              }`}
            >
              All Courses
            </button>
            {subjects.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => setSelectedSubjectId(s.id)}
                className={`px-3 py-1.5 rounded-xl text-[12px] font-bold ${
                  selectedSubjectId === s.id
                    ? 'bg-primary text-white'
                    : 'bg-white border border-borderBase text-text-secondary'
                }`}
              >
                {s.code}
              </button>
            ))}
          </div>
        </div>

        {/* Two-column Ledger: Assignments & Study Sessions */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {/* Assignments */}
          <div className="bg-white rounded-2xl md:rounded-[26px] p-5 border border-borderBase/80 shadow-soft">
            <h2 className="text-[15px] font-bold text-text-main mb-3">
              Coursework &amp; Assignments ({assignments.length})
            </h2>
            {assignments.length === 0 ? (
              <p className="text-[12px] text-text-muted py-6 text-center">
                No assignments added yet.
              </p>
            ) : (
              <div className="space-y-2.5">
                {assignments.map((assg) => (
                  <div
                    key={assg.id}
                    className="p-3.5 rounded-2xl border border-borderBase/70 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-lavender text-primary">
                          {assg.subject?.code || 'SUBJ'}
                        </span>
                        <span className="text-[10px] uppercase font-bold text-text-muted">
                          {assg.assignmentType.replace('_', ' ')} • {assg.weightPercent}%
                        </span>
                      </div>
                      <h4 className="text-[13px] font-bold text-text-main truncate mt-1">
                        {assg.title}
                      </h4>
                      <p className="text-[11px] text-text-secondary mt-0.5">
                        Due {new Date(assg.dueAt).toLocaleDateString()}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <select
                        value={assg.submissionStatus}
                        onChange={(e) =>
                          updateAssignmentStatusMutation.mutate({
                            id: assg.id,
                            status: e.target.value as any,
                          })
                        }
                        className="px-2 py-1 rounded-xl border border-borderBase text-[11px] font-semibold bg-white"
                      >
                        <option value="not_started">Not Started</option>
                        <option value="in_progress">In Progress</option>
                        <option value="submitted">Submitted</option>
                        <option value="graded">Graded</option>
                      </select>
                      <button
                        type="button"
                        onClick={() =>
                          setDeleteConfirm({
                            kind: 'assignment',
                            id: assg.id,
                            label: assg.title,
                          })
                        }
                        className="p-1.5 text-text-muted hover:text-pinkAccent-dark"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Study Sessions */}
          <div className="bg-white rounded-2xl md:rounded-[26px] p-5 border border-borderBase/80 shadow-soft">
            <h2 className="text-[15px] font-bold text-text-main mb-3">
              Planned &amp; Focus Study Sessions ({sessions.length})
            </h2>
            {sessions.length === 0 ? (
              <p className="text-[12px] text-text-muted py-6 text-center">
                No study sessions scheduled yet.
              </p>
            ) : (
              <div className="space-y-2.5">
                {sessions.map((sess) => (
                  <div
                    key={sess.id}
                    className={`p-3.5 rounded-2xl border flex items-center justify-between gap-3 ${
                      sess.completed
                        ? 'bg-lavender-light/40 border-borderBase/50 opacity-80'
                        : 'bg-white border-borderBase/70'
                    }`}
                  >
                    <div className="flex items-start gap-3 min-w-0 flex-1">
                      <button
                        type="button"
                        onClick={() =>
                          toggleSessionMutation.mutate({
                            id: sess.id,
                            completed: !sess.completed,
                          })
                        }
                        className={`mt-0.5 w-5 h-5 rounded-lg border flex items-center justify-center shrink-0 ${
                          sess.completed
                            ? 'bg-primary border-primary text-white'
                            : 'border-borderBase text-transparent'
                        }`}
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                      </button>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-[10px] font-bold text-primary bg-lavender px-2 py-0.5 rounded-full">
                            {sess.subject.code}
                          </span>
                          <span className="text-[10px] text-text-muted uppercase">
                            {sess.mode.replace('_', ' ')}
                          </span>
                        </div>
                        <h4
                          className={`text-[13px] font-bold mt-1 truncate ${
                            sess.completed ? 'line-through text-text-muted' : 'text-text-main'
                          }`}
                        >
                          {sess.topic}
                        </h4>
                        <p className="text-[11px] text-text-secondary flex items-center gap-1 mt-0.5">
                          <Clock className="w-3 h-3" />
                          <span>
                            {new Date(sess.startsAt).toLocaleString([], {
                              month: 'short',
                              day: 'numeric',
                              hour: '2-digit',
                              minute: '2-digit',
                            })}{' '}
                            • {sess.actualMinutes ?? sess.durationMinutes} min
                          </span>
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      {!sess.completed && (
                        <button
                          type="button"
                          onClick={() =>
                            startTimer({
                              subjectId: sess.subjectId,
                              subjectName: sess.subject.name,
                              subjectCode: sess.subject.code,
                              topic: sess.topic,
                              targetMinutes: sess.durationMinutes,
                              mode: 'pomodoro',
                              existingSessionId: sess.id,
                            })
                          }
                          className="p-1.5 rounded-lg bg-lavender text-primary hover:bg-primary hover:text-white"
                          title="Launch focus timer for this session"
                        >
                          <Timer className="w-3.5 h-3.5" />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() =>
                          setDeleteConfirm({
                            kind: 'session',
                            id: sess.id,
                            label: sess.topic,
                          })
                        }
                        className="p-1.5 text-text-muted hover:text-pinkAccent-dark"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Semester Modal */}
        {showSemesterModal && (
          <div className="fixed inset-0 z-50 bg-text-main/25 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-white rounded-[26px] max-w-sm w-full p-6 shadow-float border border-borderBase">
              <h3 className="text-[16px] font-bold text-text-main mb-4">Add Academic Semester</h3>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!semName.trim()) return;
                  createSemesterMutation.mutate({
                    name: semName.trim(),
                    startDate: semStart,
                    endDate: semEnd,
                    isCurrent: true,
                  });
                }}
                className="space-y-3"
              >
                <div>
                  <label className="text-[11px] font-bold uppercase text-text-secondary block mb-1">
                    Semester Label
                  </label>
                  <input
                    type="text"
                    required
                    value={semName}
                    onChange={(e) => setSemName(e.target.value)}
                    placeholder="e.g. Fall 2026"
                    className="w-full px-3.5 py-2 rounded-xl border border-borderBase text-[13px]"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-[11px] font-semibold text-text-secondary block mb-1">
                      Start Date
                    </label>
                    <input
                      type="date"
                      value={semStart}
                      onChange={(e) => setSemStart(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-borderBase text-[12px]"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-semibold text-text-secondary block mb-1">
                      End Date
                    </label>
                    <input
                      type="date"
                      value={semEnd}
                      onChange={(e) => setSemEnd(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-borderBase text-[12px]"
                    />
                  </div>
                </div>
                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowSemesterModal(false)}
                    className="px-4 py-2 rounded-xl text-[12px] font-semibold text-text-secondary hover:bg-lavender"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 rounded-xl bg-primary text-white text-[12px] font-bold"
                  >
                    Save Semester
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Subject Create/Edit Modal */}
        {showSubjectModal && (
          <div className="fixed inset-0 z-50 bg-text-main/25 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-white rounded-[26px] max-w-md w-full p-6 shadow-float border border-borderBase">
              <h3 className="text-[16px] font-bold text-text-main mb-4">
                {editingSubject ? 'Edit Subject' : 'Add New Subject'}
              </h3>
              <form onSubmit={handleSaveSubject} className="space-y-3">
                <div className="grid grid-cols-3 gap-3">
                  <div className="col-span-1">
                    <label className="text-[11px] font-bold uppercase text-text-secondary block mb-1">
                      Code
                    </label>
                    <input
                      type="text"
                      required
                      value={subCode}
                      onChange={(e) => setSubCode(e.target.value)}
                      placeholder="CS301"
                      className="w-full px-3 py-2 rounded-xl border border-borderBase text-[13px]"
                    />
                  </div>
                  <div className="col-span-2">
                    <label className="text-[11px] font-bold uppercase text-text-secondary block mb-1">
                      Course Title
                    </label>
                    <input
                      type="text"
                      required
                      value={subName}
                      onChange={(e) => setSubName(e.target.value)}
                      placeholder="Operating Systems"
                      className="w-full px-3 py-2 rounded-xl border border-borderBase text-[13px]"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-[11px] font-semibold text-text-secondary block mb-1">
                      Instructor
                    </label>
                    <input
                      type="text"
                      value={subInstructor}
                      onChange={(e) => setSubInstructor(e.target.value)}
                      placeholder="Prof. Sharma"
                      className="w-full px-3 py-2 rounded-xl border border-borderBase text-[13px]"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-semibold text-text-secondary block mb-1">
                      Semester
                    </label>
                    <select
                      value={subSemesterId}
                      onChange={(e) => setSubSemesterId(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-borderBase text-[12px] bg-white"
                    >
                      <option value="">Unassigned</option>
                      {semesters.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label className="text-[11px] font-semibold text-text-secondary block mb-1">
                      Weekly Goal (h)
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={80}
                      value={subTargetHours}
                      onChange={(e) => setSubTargetHours(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-borderBase text-[13px]"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-semibold text-text-secondary block mb-1">
                      Syllabus %
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={100}
                      value={subProgressPct}
                      onChange={(e) => setSubProgressPct(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-borderBase text-[13px]"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-semibold text-text-secondary block mb-1">
                      Color
                    </label>
                    <input
                      type="color"
                      value={subColor}
                      onChange={(e) => setSubColor(e.target.value)}
                      className="w-full h-9 rounded-xl border border-borderBase p-1 bg-white"
                    />
                  </div>
                </div>
                <div>
                  <label className="text-[11px] font-semibold text-text-secondary block mb-1">
                    Final Exam Date (Optional)
                  </label>
                  <input
                    type="date"
                    value={subExamDate}
                    onChange={(e) => setSubExamDate(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-borderBase text-[13px]"
                  />
                </div>

                <div className="flex justify-end gap-2 pt-3">
                  <button
                    type="button"
                    onClick={() => setShowSubjectModal(false)}
                    className="px-4 py-2 rounded-xl text-[12px] font-semibold text-text-secondary hover:bg-lavender"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={saveSubjectMutation.isPending}
                    className="px-5 py-2 rounded-xl bg-primary text-white text-[12px] font-bold"
                  >
                    {saveSubjectMutation.isPending ? 'Saving...' : 'Save Subject'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Assignment Modal */}
        {showAssignmentModal && (
          <div className="fixed inset-0 z-50 bg-text-main/25 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-white rounded-[26px] max-w-md w-full p-6 shadow-float border border-borderBase">
              <h3 className="text-[16px] font-bold text-text-main mb-4">Add Assignment</h3>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!assgSubjectId || !assgTitle.trim()) return;
                  createAssignmentMutation.mutate({
                    subjectId: assgSubjectId,
                    title: assgTitle.trim(),
                    assignmentType: assgType,
                    dueAt: new Date(`${assgDueDate}T23:59:00Z`).toISOString(),
                    weightPercent: Number(assgWeight) || 0,
                    createLinkedTask: assgCreateTask,
                  });
                }}
                className="space-y-3"
              >
                <div>
                  <label className="text-[11px] font-bold uppercase text-text-secondary block mb-1">
                    Course
                  </label>
                  <select
                    value={assgSubjectId}
                    onChange={(e) => setAssgSubjectId(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-borderBase text-[13px] bg-white"
                  >
                    {subjects.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.code} • {s.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-[11px] font-bold uppercase text-text-secondary block mb-1">
                    Title
                  </label>
                  <input
                    type="text"
                    required
                    value={assgTitle}
                    onChange={(e) => setAssgTitle(e.target.value)}
                    placeholder="e.g. Lab 3: Memory Allocator"
                    className="w-full px-3.5 py-2 rounded-xl border border-borderBase text-[13px]"
                  />
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label className="text-[11px] font-semibold text-text-secondary block mb-1">
                      Type
                    </label>
                    <select
                      value={assgType}
                      onChange={(e) => setAssgType(e.target.value as any)}
                      className="w-full px-2.5 py-2 rounded-xl border border-borderBase text-[12px] bg-white"
                    >
                      <option value="homework">Homework</option>
                      <option value="lab">Lab</option>
                      <option value="essay">Essay</option>
                      <option value="quiz">Quiz</option>
                      <option value="exam_prep">Exam Prep</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-[11px] font-semibold text-text-secondary block mb-1">
                      Weight %
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={100}
                      value={assgWeight}
                      onChange={(e) => setAssgWeight(e.target.value)}
                      className="w-full px-2.5 py-2 rounded-xl border border-borderBase text-[12px]"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-semibold text-text-secondary block mb-1">
                      Due Date
                    </label>
                    <input
                      type="date"
                      value={assgDueDate}
                      onChange={(e) => setAssgDueDate(e.target.value)}
                      className="w-full px-2 py-2 rounded-xl border border-borderBase text-[12px]"
                    />
                  </div>
                </div>
                <label className="flex items-center gap-2 text-[12px] text-text-main pt-1">
                  <input
                    type="checkbox"
                    checked={assgCreateTask}
                    onChange={(e) => setAssgCreateTask(e.target.checked)}
                    className="rounded border-borderBase text-primary"
                  />
                  <span>Also create linked task in Tasks ledger</span>
                </label>

                <div className="flex justify-end gap-2 pt-3">
                  <button
                    type="button"
                    onClick={() => setShowAssignmentModal(false)}
                    className="px-4 py-2 rounded-xl text-[12px] font-semibold text-text-secondary hover:bg-lavender"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={createAssignmentMutation.isPending}
                    className="px-5 py-2 rounded-xl bg-primary text-white text-[12px] font-bold"
                  >
                    Save Assignment
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Schedule Study Session Modal */}
        {showSessionModal && (
          <div className="fixed inset-0 z-50 bg-text-main/25 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-white rounded-[26px] max-w-md w-full p-6 shadow-float border border-borderBase">
              <h3 className="text-[16px] font-bold text-text-main mb-4">Schedule Study Session</h3>
              <form onSubmit={handleCreateSession} className="space-y-3">
                <div>
                  <label className="text-[11px] font-bold uppercase text-text-secondary block mb-1">
                    Subject
                  </label>
                  <select
                    value={sessSubjectId}
                    onChange={(e) => setSessSubjectId(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-borderBase text-[13px] bg-white"
                  >
                    {subjects.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.code} • {s.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-[11px] font-bold uppercase text-text-secondary block mb-1">
                    Topic / Objective
                  </label>
                  <input
                    type="text"
                    required
                    value={sessTopic}
                    onChange={(e) => setSessTopic(e.target.value)}
                    placeholder="e.g. Dynamic Programming Problem Set"
                    className="w-full px-3.5 py-2 rounded-xl border border-borderBase text-[13px]"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-[11px] font-semibold text-text-secondary block mb-1">
                      Date
                    </label>
                    <input
                      type="date"
                      value={sessDate}
                      onChange={(e) => setSessDate(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-borderBase text-[12px]"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-semibold text-text-secondary block mb-1">
                      Start Time
                    </label>
                    <input
                      type="time"
                      value={sessStartTime}
                      onChange={(e) => setSessStartTime(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-borderBase text-[12px]"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-[11px] font-semibold text-text-secondary block mb-1">
                      Duration (minutes)
                    </label>
                    <input
                      type="number"
                      min={5}
                      max={720}
                      value={sessDuration}
                      onChange={(e) => setSessDuration(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-borderBase text-[12px]"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-semibold text-text-secondary block mb-1">
                      Mode
                    </label>
                    <select
                      value={sessMode}
                      onChange={(e) => setSessMode(e.target.value as any)}
                      className="w-full px-3 py-2 rounded-xl border border-borderBase text-[12px] bg-white"
                    >
                      <option value="planned">Planned Block</option>
                      <option value="pomodoro">Pomodoro</option>
                      <option value="deep_work">Deep Work</option>
                    </select>
                  </div>
                </div>

                <div className="flex justify-end gap-2 pt-3">
                  <button
                    type="button"
                    onClick={() => setShowSessionModal(false)}
                    className="px-4 py-2 rounded-xl text-[12px] font-semibold text-text-secondary hover:bg-lavender"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={createSessionMutation.isPending}
                    className="px-5 py-2 rounded-xl bg-primary text-white text-[12px] font-bold"
                  >
                    Schedule Session
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        <ConfirmDialog
          open={Boolean(deleteConfirm)}
          onOpenChange={(open) => {
            if (!open) setDeleteConfirm(null);
          }}
          title="Confirm Deletion"
          description={
            deleteConfirm
              ? `Permanently delete "${deleteConfirm.label}"?`
              : 'Permanently delete this item?'
          }
          confirmLabel="Delete"
          onConfirm={() => {
            if (deleteConfirm) {
              deleteItemMutation.mutate({ kind: deleteConfirm.kind, id: deleteConfirm.id });
              setDeleteConfirm(null);
            }
          }}
        />
      </div>
    </DashboardLayout>
  );
}
