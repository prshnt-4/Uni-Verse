'use client';

import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';

export interface AuthenticatedUser {
  id: string;
  email: string;
  username: string;
  globalRole: string;
  emailVerified: boolean;
  universityVerified: boolean;
  profile: {
    fullName: string;
    roleHeadline: string;
    tagline: string;
    bio: string | null;
    avatarUrl: string;
    universityId: string | null;
    departmentId: string | null;
    university: { id: string; name: string; shortName: string | null; domain: string } | null;
    department: { id: string; name: string; code: string } | null;
    academicYear: number | null;
    graduationYear: number | null;
    currentSemesterLabel: string | null;
    locationCity: string | null;
    visibility: 'public' | 'university' | 'friends' | 'private';
    portfolioEnabled: boolean;
    onboardingCompleted: boolean;
    hasImportedLocalSnapshot: boolean;
    streakDays: number;
    tasksCompletedTotal: number;
    studyHoursTotal: number;
  } | null;
  preferences: {
    theme: string;
    timezone: string;
    weekStartDay: string;
    dailyStudyGoalMinutes: number;
    reducedMotion: boolean;
    aiAssistantEnabled: boolean;
  } | null;
  skills: Array<{
    id: string;
    name: string;
    slug: string;
    category: string;
    proficiency: 'beginner' | 'intermediate' | 'advanced';
    endorsementsCount: number;
  }>;
}

interface AuthUserContextValue {
  user: AuthenticatedUser | null;
  loading: boolean;
  refreshUser: () => Promise<void>;
  setUser: React.Dispatch<React.SetStateAction<AuthenticatedUser | null>>;
}

const AuthUserContext = createContext<AuthUserContextValue | null>(null);

export function AuthUserProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthenticatedUser | null>(null);
  const [loading, setLoading] = useState(true);

  const refreshUser = useCallback(async () => {
    try {
      const res = await fetch('/api/v1/me', { cache: 'no-store' });
      if (res.ok) {
        const data = await res.json();
        setUser(data.user ?? null);
      } else if (res.status === 401) {
        setUser(null);
      }
    } catch {
      // Keep existing state on transient network error
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshUser();
    const handleSync = () => {
      refreshUser();
    };
    window.addEventListener('universe-profile-sync', handleSync);
    return () => window.removeEventListener('universe-profile-sync', handleSync);
  }, [refreshUser]);

  return (
    <AuthUserContext.Provider value={{ user, loading, refreshUser, setUser }}>
      {children}
    </AuthUserContext.Provider>
  );
}

export function useAuthUser() {
  const ctx = useContext(AuthUserContext);
  if (!ctx) {
    return {
      user: null,
      loading: false,
      refreshUser: async () => {},
      setUser: () => {},
    };
  }
  return ctx;
}
