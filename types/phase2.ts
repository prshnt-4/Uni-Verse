export interface AttachmentApiItem {
  id: string;
  originalFilename: string;
  mimeType: string;
  byteSize: number;
  createdAt: string;
}

export interface SemesterApi {
  id: string;
  name: string;
  startDate: string;
  endDate: string;
  isCurrent: boolean;
  _count?: { subjects: number };
}

export interface SubjectApi {
  id: string;
  semesterId: string | null;
  name: string;
  code: string;
  instructor: string;
  colorToken: string;
  targetWeeklyHours: number;
  weeklyHoursLogged: number;
  syllabusProgressPct: number;
  filesCount: number;
  examDate: string | null;
  nextSessionLabel: string | null;
  attendanceAttended: number;
  attendanceTotal: number;
  semester?: { id: string; name: string; isCurrent: boolean } | null;
  attachments?: AttachmentApiItem[];
  _count?: {
    assignments: number;
    studySessions: number;
    notes: number;
    attachments: number;
  };
}

export interface AssignmentApi {
  id: string;
  subjectId: string;
  title: string;
  description: string;
  assignmentType: 'homework' | 'lab' | 'essay' | 'quiz' | 'exam_prep';
  dueAt: string;
  weightPercent: number;
  scoreAchieved: number | null;
  maxScore: number | null;
  submissionStatus: 'not_started' | 'in_progress' | 'submitted' | 'graded';
  subject?: { id: string; name: string; code: string; colorToken: string };
}

export interface ProjectApi {
  id: string;
  title: string;
  description: string;
  category: string;
  visibility: 'private' | 'team' | 'public';
  status: 'planning' | 'in_progress' | 'review' | 'completed' | 'archived';
  progressPct: number;
  taskStats?: { total: number; completed: number };
  _count?: { tasks: number; notes: number; attachments: number };
}

export interface TaskChecklistItemApi {
  id: string;
  taskId: string;
  text: string;
  completed: boolean;
  position: number;
}

export interface TaskCommentApi {
  id: string;
  body: string;
  createdAt: string;
  author: {
    id: string;
    username: string;
    profile: { fullName: string; avatarUrl: string } | null;
  };
}

export interface TaskApi {
  id: string;
  taskNumber: number;
  title: string;
  description: string;
  projectId: string | null;
  subjectId: string | null;
  assignmentId: string | null;
  category: 'study' | 'projects' | 'personal' | 'exercise';
  priority: 'high' | 'medium' | 'low';
  status: 'backlog' | 'todo' | 'in_progress' | 'completed' | 'archived';
  position: number;
  estimatedMinutes: number | null;
  dueAt: string | null;
  completedAt: string | null;
  updatedAt: string;
  project: { id: string; title: string } | null;
  subject: { id: string; name: string; code: string; colorToken: string } | null;
  checklist: TaskChecklistItemApi[];
  comments: TaskCommentApi[];
  attachments?: AttachmentApiItem[];
  _count?: { attachments: number };
}

export interface RoutineApi {
  id: string;
  title: string;
  scheduledTime: string;
  category: 'morning' | 'study' | 'exercise' | 'evening';
  notes: string | null;
  completedToday: boolean;
  currentStreak: number;
  longestStreak: number;
  recentDates: string[];
}

export interface HabitApi {
  id: string;
  title: string;
  frequency: 'daily' | 'weekly';
  targetCountPerPeriod: number;
  unitLabel: string;
  todayCount: number;
  currentStreak: number;
  longestStreak: number;
}

export interface StudySessionApi {
  id: string;
  subjectId: string;
  topic: string;
  startsAt: string;
  endsAt: string;
  durationMinutes: number;
  actualMinutes: number | null;
  focusRating: number | null;
  mode: 'planned' | 'pomodoro' | 'deep_work';
  completed: boolean;
  notes: string | null;
  subject: { id: string; name: string; code: string; colorToken: string };
}

export interface CalendarEventApi {
  id: string;
  title: string;
  category: 'class' | 'study' | 'project' | 'workout' | 'exam' | 'personal';
  startsAt: string;
  endsAt: string;
  subjectId: string | null;
  projectId: string | null;
  instructor: string | null;
  locationRoom: string | null;
  completed: boolean;
  subject?: { id: string; name: string; code: string; colorToken: string } | null;
  project?: { id: string; title: string } | null;
}

export interface DeadlineApi {
  id: string;
  title: string;
  dueAt: string;
  priority: 'high' | 'medium' | 'low';
  kind: 'exam' | 'submission' | 'milestone' | 'personal';
  completed: boolean;
  subject?: { id: string; name: string; code: string } | null;
  project?: { id: string; title: string } | null;
}

export interface NoteApi {
  id: string;
  subjectId: string | null;
  projectId: string | null;
  title: string;
  contentMarkdown: string;
  tags: string[];
  colorTheme: string;
  isPinned: boolean;
  createdAt: string;
  updatedAt: string;
  subject?: { id: string; name: string; code: string } | null;
  project?: { id: string; title: string } | null;
  attachments?: AttachmentApiItem[];
}
