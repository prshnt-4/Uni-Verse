'use client';

import React, { useState, useEffect } from 'react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import {
  Settings,
  User,
  Sliders,
  RotateCcw,
  Save,
  CheckCircle2,
  GraduationCap,
  Shield,
} from 'lucide-react';
import { storageService } from '@/lib/storage';
import { AvatarImage } from '@/components/avatars/AvatarImage';
import { AvatarPickerModal } from '@/components/avatars/AvatarPickerModal';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { useAuthUser } from '@/components/providers/AuthUserContext';
import { useToast } from '@/components/ui/ToastProvider';

interface DepartmentOption {
  id: string;
  name: string;
  code: string;
}

interface UniversityOption {
  id: string;
  name: string;
  domain: string;
  departments: DepartmentOption[];
}

function SettingsContent() {
  const { user, refreshUser } = useAuthUser();
  const { toast } = useToast();

  const [fullName, setFullName] = useState('');
  const [username, setUsername] = useState('');
  const [roleHeadline, setRoleHeadline] = useState('');
  const [tagline, setTagline] = useState('');
  const [bio, setBio] = useState('');
  const [avatarUrl, setAvatarUrl] = useState('/avatars/regular/avatar-01.jpg');
  const [universityId, setUniversityId] = useState('');
  const [departmentId, setDepartmentId] = useState('');
  const [academicYear, setAcademicYear] = useState<string>('');
  const [currentSemesterLabel, setCurrentSemesterLabel] = useState('');
  const [locationCity, setLocationCity] = useState('');
  const [visibility, setVisibility] = useState<'public' | 'university' | 'friends' | 'private'>(
    'university'
  );
  const [portfolioEnabled, setPortfolioEnabled] = useState(false);

  const [universities, setUniversities] = useState<UniversityOption[]>([]);
  const [saving, setSaving] = useState(false);
  const [savedSuccess, setSavedSuccess] = useState(false);
  const [avatarPickerOpen, setAvatarPickerOpen] = useState(false);
  const [resetConfirmOpen, setResetConfirmOpen] = useState(false);

  useEffect(() => {
    fetch('/api/v1/catalog')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.universities) setUniversities(data.universities);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!user) return;
    setUsername(user.username || '');
    if (user.profile) {
      setFullName(user.profile.fullName || '');
      setRoleHeadline(user.profile.roleHeadline || '');
      setTagline(user.profile.tagline || '');
      setBio(user.profile.bio || '');
      setAvatarUrl(user.profile.avatarUrl || '/avatars/regular/avatar-01.jpg');
      setUniversityId(user.profile.universityId || '');
      setDepartmentId(user.profile.departmentId || '');
      setAcademicYear(user.profile.academicYear ? String(user.profile.academicYear) : '');
      setCurrentSemesterLabel(user.profile.currentSemesterLabel || '');
      setLocationCity(user.profile.locationCity || '');
      setVisibility(user.profile.visibility || 'university');
      setPortfolioEnabled(Boolean(user.profile.portfolioEnabled));
    }
  }, [user]);

  const selectedUniversity = universities.find((u) => u.id === universityId);
  const availableDepartments = selectedUniversity?.departments || [];

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSavedSuccess(false);

    try {
      const res = await fetch('/api/v1/me/profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName,
          username,
          roleHeadline,
          tagline,
          bio: bio.trim() ? bio.trim() : null,
          avatarUrl,
          universityId: universityId || null,
          departmentId: departmentId || null,
          academicYear: academicYear ? Number(academicYear) : null,
          currentSemesterLabel: currentSemesterLabel.trim() || null,
          locationCity: locationCity.trim() || null,
          visibility,
          portfolioEnabled,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error?.message || 'Unable to save profile');
      }

      setSavedSuccess(true);
      await refreshUser();
      window.dispatchEvent(new CustomEvent('universe-profile-sync'));
      toast({
        title: 'Profile updated',
        description: 'Your changes have been persisted to PostgreSQL.',
        variant: 'success',
      });
      setTimeout(() => setSavedSuccess(false), 3000);
    } catch (err) {
      toast({
        title: 'Save failed',
        description: err instanceof Error ? err.message : 'Unable to save profile.',
        variant: 'error',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleAvatarSave = async (nextAvatar: string) => {
    setAvatarUrl(nextAvatar);
    setAvatarPickerOpen(false);
    try {
      const res = await fetch('/api/v1/me/profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ avatarUrl: nextAvatar }),
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err?.error?.message || 'Failed to update avatar');
      }
      await refreshUser();
      window.dispatchEvent(new CustomEvent('universe-profile-sync'));
      toast({ title: 'Avatar updated!', variant: 'success' });
    } catch (err) {
      toast({
        title: 'Could not save avatar',
        description: err instanceof Error ? err.message : 'Please try again.',
        variant: 'error',
      });
    }
  };

  return (
    <div className="space-y-6 animate-fade-in pb-10 max-w-4xl">
      {/* Header */}
      <div className="bg-white rounded-2xl md:rounded-[26px] p-6 border border-borderBase/80 shadow-soft">
        <div className="flex items-center gap-2 mb-1">
          <span className="p-1.5 rounded-xl bg-lavender text-primary">
            <Settings className="w-5 h-5" />
          </span>
          <h1 className="text-xl md:text-2xl font-extrabold text-text-main">
            Account & Profile Settings
          </h1>
        </div>
        <p className="text-[13px] text-text-secondary">
          Manage your student identity, academic affiliation, privacy visibility, and avatar.
        </p>
      </div>

      {/* Profile Card & Form */}
      <div className="bg-white rounded-2xl md:rounded-[26px] p-6 sm:p-7 border border-borderBase/80 shadow-soft">
        <h2 className="text-[16px] font-bold text-text-main mb-4 flex items-center gap-2">
          <User className="w-4 h-4 text-primary" />
          <span>Student Identity</span>
        </h2>

        <div className="flex flex-col sm:flex-row items-center sm:items-start gap-5 mb-6 pb-6 border-b border-borderBase/60">
          <div className="relative">
            <div className="w-24 h-24 rounded-full p-1 bg-gradient-to-tr from-primary to-pinkAccent shadow-soft">
              <AvatarImage
                src={avatarUrl}
                alt={fullName || 'Profile avatar'}
                className="w-full h-full rounded-full object-cover bg-white"
                fallback={
                  <div className="flex h-full w-full items-center justify-center rounded-full bg-lavender text-primary">
                    <User className="h-8 w-8" />
                  </div>
                }
              />
            </div>
            <button
              type="button"
              onClick={() => setAvatarPickerOpen(true)}
              className="mt-2 w-full rounded-xl bg-lavender-light px-2 py-1.5 text-[10px] font-bold text-primary transition-colors hover:bg-lavender"
            >
              Choose / Upload
            </button>
          </div>

          <div className="text-center sm:text-left">
            <h3 className="text-lg font-bold text-text-main">
              {fullName || 'Uni-Verse Student'}
            </h3>
            <p className="text-[12px] font-semibold text-primary">
              @{username || 'username'} • {roleHeadline}
            </p>
            <p className="text-[11px] text-text-secondary mt-1">{tagline}</p>
            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2.5 mt-3">
              <span className="text-[11px] font-bold px-2.5 py-1 rounded-lg bg-lavender text-primary">
                🔥 {user?.profile?.streakDays ?? 0} Day Streak
              </span>
              <span className="text-[11px] font-bold px-2.5 py-1 rounded-lg bg-blueAccent-soft text-accent-blue">
                📚 {user?.profile?.studyHoursTotal ?? 0} Study Hours
              </span>
              {user?.universityVerified && (
                <span className="text-[11px] font-bold px-2.5 py-1 rounded-lg bg-[#E5F5EC] text-success">
                  ✓ Verified Campus Email
                </span>
              )}
            </div>
          </div>
        </div>

        <form onSubmit={handleSaveProfile} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="text-[12px] font-semibold text-text-secondary block mb-1">
                Full Name
              </label>
              <input
                type="text"
                required
                minLength={2}
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-borderBase text-[13px] focus:outline-none focus:ring-2 focus:ring-primary/20"
              />
            </div>

            <div>
              <label className="text-[12px] font-semibold text-text-secondary block mb-1">
                Username
              </label>
              <input
                type="text"
                required
                minLength={3}
                value={username}
                onChange={(e) =>
                  setUsername(e.target.value.toLowerCase().replace(/[^a-z0-9_-]/g, ''))
                }
                className="w-full px-3.5 py-2.5 rounded-xl border border-borderBase text-[13px] focus:outline-none focus:ring-2 focus:ring-primary/20"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="text-[12px] font-semibold text-text-secondary block mb-1">
                Role / Headline
              </label>
              <input
                type="text"
                required
                value={roleHeadline}
                onChange={(e) => setRoleHeadline(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-borderBase text-[13px] focus:outline-none focus:ring-2 focus:ring-primary/20"
              />
            </div>

            <div>
              <label className="text-[12px] font-semibold text-text-secondary block mb-1">
                Personal Tagline
              </label>
              <input
                type="text"
                value={tagline}
                onChange={(e) => setTagline(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-borderBase text-[13px] focus:outline-none focus:ring-2 focus:ring-primary/20"
              />
            </div>
          </div>

          <div>
            <label className="text-[12px] font-semibold text-text-secondary block mb-1">
              Bio
            </label>
            <textarea
              rows={3}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="Tell peers what you are studying and building..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-borderBase text-[13px] focus:outline-none focus:ring-2 focus:ring-primary/20"
            />
          </div>

          <div className="pt-3 border-t border-borderBase/60">
            <h3 className="text-[13px] font-bold text-text-main mb-3 flex items-center gap-1.5">
              <GraduationCap className="w-4 h-4 text-primary" />
              <span>Campus & Academic Details</span>
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-[12px] font-semibold text-text-secondary block mb-1">
                  University
                </label>
                <select
                  value={universityId}
                  onChange={(e) => {
                    setUniversityId(e.target.value);
                    setDepartmentId('');
                  }}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-borderBase text-[13px] bg-white"
                >
                  <option value="">Not specified</option>
                  {universities.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-[12px] font-semibold text-text-secondary block mb-1">
                  Department
                </label>
                <select
                  value={departmentId}
                  onChange={(e) => setDepartmentId(e.target.value)}
                  disabled={!universityId}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-borderBase text-[13px] bg-white disabled:bg-lavender-light/40"
                >
                  <option value="">Not specified</option>
                  {availableDepartments.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.code} — {d.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-[12px] font-semibold text-text-secondary block mb-1">
                  Current Semester
                </label>
                <input
                  type="text"
                  value={currentSemesterLabel}
                  onChange={(e) => setCurrentSemesterLabel(e.target.value)}
                  placeholder="Fall 2026"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-borderBase text-[13px]"
                />
              </div>

              <div>
                <label className="text-[12px] font-semibold text-text-secondary block mb-1">
                  City / Campus Location
                </label>
                <input
                  type="text"
                  value={locationCity}
                  onChange={(e) => setLocationCity(e.target.value)}
                  placeholder="e.g. Cambridge"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-borderBase text-[13px]"
                />
              </div>
            </div>
          </div>

          <div className="pt-3 border-t border-borderBase/60">
            <h3 className="text-[13px] font-bold text-text-main mb-3 flex items-center gap-1.5">
              <Shield className="w-4 h-4 text-primary" />
              <span>Privacy & Portfolio Visibility</span>
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-[12px] font-semibold text-text-secondary block mb-1">
                  Profile Visibility
                </label>
                <select
                  value={visibility}
                  onChange={(e) =>
                    setVisibility(
                      e.target.value as 'public' | 'university' | 'friends' | 'private'
                    )
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl border border-borderBase text-[13px] bg-white"
                >
                  <option value="public">Public</option>
                  <option value="university">University Only</option>
                  <option value="friends">Friends Only</option>
                  <option value="private">Private</option>
                </select>
              </div>

              <label className="flex items-center gap-3 p-3 rounded-2xl border border-borderBase cursor-pointer hover:bg-lavender-light/30 self-end">
                <input
                  type="checkbox"
                  checked={portfolioEnabled}
                  onChange={(e) => setPortfolioEnabled(e.target.checked)}
                  className="w-4 h-4 rounded text-primary"
                />
                <div>
                  <span className="text-[12px] font-bold text-text-main block">
                    Public Portfolio Enabled
                  </span>
                  <span className="text-[10px] text-text-secondary">
                    Allows public showcase (Phase 5)
                  </span>
                </div>
              </label>
            </div>
          </div>

          <div className="flex items-center justify-between pt-2">
            {savedSuccess ? (
              <span className="text-[12px] font-bold text-success flex items-center gap-1.5 animate-in fade-in">
                <CheckCircle2 className="w-4 h-4" />
                Profile saved to PostgreSQL!
              </span>
            ) : (
              <span />
            )}

            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary text-white text-[12px] font-bold shadow-soft hover:bg-primary-hover transition-all disabled:opacity-60"
            >
              <Save className="w-4 h-4" />
              <span>{saving ? 'Saving...' : 'Save Changes'}</span>
            </button>
          </div>
        </form>
      </div>

      {/* Data Persistence & Local Cache Controls */}
      <div className="bg-white rounded-2xl md:rounded-[26px] p-6 sm:p-7 border border-borderBase/80 shadow-soft">
        <h2 className="text-[16px] font-bold text-text-main mb-2 flex items-center gap-2">
          <Sliders className="w-4 h-4 text-primary" />
          <span>Data & Local Demo Cache</span>
        </h2>
        <p className="text-[12px] text-text-secondary mb-4 leading-relaxed">
          Your student identity, university, and skills are now stored in PostgreSQL. Task, routine, and study modules still cache local demo entries in your browser until Phase 2 completes.
        </p>

        <div className="p-4 rounded-2xl bg-pinkAccent-soft/40 border border-pinkAccent-soft flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h4 className="text-[13px] font-bold text-text-main">Reset Local Demo Cache</h4>
            <p className="text-[11px] text-text-secondary mt-0.5">
              Restore browser localStorage demo tasks/routines without affecting your cloud account.
            </p>
          </div>

          <button
            type="button"
            onClick={() => setResetConfirmOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-pinkAccent-dark text-white text-[12px] font-bold hover:bg-pinkAccent transition-colors shrink-0"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset Local Cache</span>
          </button>
        </div>
      </div>

      <AvatarPickerModal
        isOpen={avatarPickerOpen}
        selectedAvatar={avatarUrl}
        onSave={handleAvatarSave}
        onClose={() => setAvatarPickerOpen(false)}
      />

      <ConfirmDialog
        open={resetConfirmOpen}
        onOpenChange={setResetConfirmOpen}
        title="Reset Local Demo Cache"
        description="Clear local browser demo tasks, routines, and subjects back to sample defaults? Your PostgreSQL profile stays untouched."
        confirmLabel="Reset Local Cache"
        onConfirm={() => storageService.resetToDefaults()}
      />
    </div>
  );
}

export default function SettingsPage() {
  return (
    <DashboardLayout>
      <SettingsContent />
    </DashboardLayout>
  );
}
