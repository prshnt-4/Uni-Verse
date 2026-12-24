'use client';

export async function apiFetch<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    ...init,
    headers: {
      ...(init?.body && !(init.body instanceof FormData)
        ? { 'Content-Type': 'application/json' }
        : {}),
      ...(init?.headers ?? {}),
    },
  });

  if (!res.ok) {
    let message = `Request failed (${res.status})`;
    try {
      const errBody = await res.json();
      if (errBody?.error?.message) {
        message = errBody.error.message;
      }
    } catch {
      // keep status fallback
    }
    throw new Error(message);
  }

  return res.json() as Promise<T>;
}

export const queryKeys = {
  dashboardSummary: ['dashboard-summary'] as const,
  semesters: ['semesters'] as const,
  subjects: ['subjects'] as const,
  assignments: (subjectId?: string) => ['assignments', subjectId ?? 'all'] as const,
  projects: ['projects'] as const,
  tasks: (filterKey: string) => ['tasks', filterKey] as const,
  routines: ['routines'] as const,
  habits: ['habits'] as const,
  studySessions: (subjectId?: string) => ['study-sessions', subjectId ?? 'all'] as const,
  calendar: (rangeKey: string) => ['calendar', rangeKey] as const,
  deadlines: ['deadlines'] as const,
  notes: (filterKey: string) => ['notes', filterKey] as const,
};
