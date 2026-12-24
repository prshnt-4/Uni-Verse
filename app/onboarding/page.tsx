'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  Sparkles,
  User,
  GraduationCap,
  Shield,
  ArrowRight,
  ArrowLeft,
  Check,
  Loader2,
} from 'lucide-react';
import { AvatarImage } from '@/components/avatars/AvatarImage';
import { AvatarPickerModal } from '@/components/avatars/AvatarPickerModal';
import { useToast } from '@/components/ui/ToastProvider';

interface DepartmentOption {
  id: string;
  name: string;
  code: string;
}

interface UniversityOption {
  id: string;
  name: string;
  shortName: string | null;
  domain: string;
  departments: DepartmentOption[];
}

interface SkillOption {
  id: string;
  name: string;
  slug: string;
  category: string;
}

export default function OnboardingPage() {
  const router = useRouter();
  const { toast } = useToast();
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [universities, setUniversities] = useState<UniversityOption[]>([]);
  const [skillsCatalog, setSkillsCatalog] = useState<SkillOption[]>([]);

  const [fullName, setFullName] = useState('');
  const [username, setUsername] = useState('');
  const [roleHeadline, setRoleHeadline] = useState('University Student');
  const [tagline, setTagline] = useState('Building better habits every day.');
  const [avatarUrl, setAvatarUrl] = useState('/avatars/regular/avatar-01.jpg');
  const [avatarPickerOpen, setAvatarPickerOpen] = useState(false);

  const [universityId, setUniversityId] = useState('');
  const [departmentId, setDepartmentId] = useState('');
  const [academicYear, setAcademicYear] = useState<number>(2);
  const [currentSemesterLabel, setCurrentSemesterLabel] = useState('Fall 2026');
  const [locationCity, setLocationCity] = useState('');

  const [selectedSkillIds, setSelectedSkillIds] = useState<string[]>([]);
  const [visibility, setVisibility] = useState<'public' | 'university' | 'friends' | 'private'>(
    'university'
  );
  const [portfolioEnabled, setPortfolioEnabled] = useState(true);

  useEffect(() => {
    Promise.all([fetch('/api/v1/me'), fetch('/api/v1/catalog')])
      .then(async ([meRes, catRes]) => {
        if (meRes.status === 401) {
          router.push('/login');
          return;
        }
        const meData = await meRes.json();
        const catData = catRes.ok ? await catRes.json() : { universities: [], skills: [] };

        if (meData.user) {
          setUsername(meData.user.username || '');
          if (meData.user.profile) {
            setFullName(meData.user.profile.fullName || '');
            setRoleHeadline(meData.user.profile.roleHeadline || 'University Student');
            setTagline(meData.user.profile.tagline || '');
            setAvatarUrl(meData.user.profile.avatarUrl || '/avatars/regular/avatar-01.jpg');
            setUniversityId(meData.user.profile.universityId || '');
            setDepartmentId(meData.user.profile.departmentId || '');
            setAcademicYear(meData.user.profile.academicYear || 2);
            setCurrentSemesterLabel(meData.user.profile.currentSemesterLabel || 'Fall 2026');
            setLocationCity(meData.user.profile.locationCity || '');
            setVisibility(meData.user.profile.visibility || 'university');
            setPortfolioEnabled(Boolean(meData.user.profile.portfolioEnabled));
          }
          if (Array.isArray(meData.user.skills)) {
            setSelectedSkillIds(meData.user.skills.map((s: { id: string }) => s.id));
          }
        }

        setUniversities(catData.universities || []);
        setSkillsCatalog(catData.skills || []);
      })
      .finally(() => setLoading(false));
  }, [router]);

  const selectedUniversity = universities.find((u) => u.id === universityId);
  const availableDepartments = selectedUniversity?.departments || [];

  const toggleSkill = (skillId: string) => {
    setSelectedSkillIds((prev) =>
      prev.includes(skillId)
        ? prev.filter((id) => id !== skillId)
        : prev.length >= 15
        ? prev
        : [...prev, skillId]
    );
  };

  const handleFinish = async () => {
    setSaving(true);
    try {
      const profileRes = await fetch('/api/v1/me/profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName,
          username,
          roleHeadline,
          tagline,
          avatarUrl,
          universityId: universityId || null,
          departmentId: departmentId || null,
          academicYear,
          currentSemesterLabel: currentSemesterLabel || null,
          locationCity: locationCity || null,
          visibility,
          portfolioEnabled,
          completeOnboarding: true,
        }),
      });
      const profileData = await profileRes.json();
      if (!profileRes.ok) {
        throw new Error(profileData?.error?.message || 'Unable to save profile');
      }

      const skillsRes = await fetch('/api/v1/me/skills', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          skills: selectedSkillIds.map((skillId) => ({
            skillId,
            proficiency: 'intermediate',
          })),
        }),
      });
      if (!skillsRes.ok) {
        const skillsErr = await skillsRes.json();
        throw new Error(skillsErr?.error?.message || 'Unable to save skills');
      }

      toast({
        title: 'Onboarding complete!',
        description: 'Welcome to your Uni-Verse workspace.',
        variant: 'success',
      });
      router.push('/');
      router.refresh();
    } catch (err) {
      toast({
        title: 'Could not complete onboarding',
        description: err instanceof Error ? err.message : 'Please review your inputs.',
        variant: 'error',
      });
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Loader2 className="w-8 h-8 text-primary animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background text-text-main flex items-center justify-center p-4 sm:p-6">
      <div className="max-w-2xl w-full space-y-6 animate-fade-in">
        <div className="text-center space-y-2">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white border border-borderBase shadow-soft text-[12px] font-extrabold text-primary">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Uni-Verse Onboarding • Step {step} of 3</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-text-main">
            Personalize your student workspace
          </h1>
          <p className="text-[13px] text-text-secondary">
            Set up your identity, campus affiliation, and interests in under a minute.
          </p>
        </div>

        {/* Step indicators */}
        <div className="grid grid-cols-3 gap-2">
          {[
            { num: 1, label: 'Identity', icon: User },
            { num: 2, label: 'Campus', icon: GraduationCap },
            { num: 3, label: 'Skills & Privacy', icon: Shield },
          ].map((item) => {
            const Icon = item.icon;
            const active = step === item.num;
            const done = step > item.num;
            return (
              <button
                key={item.num}
                type="button"
                onClick={() => setStep(item.num)}
                className={`p-3 rounded-2xl border text-left flex items-center gap-2.5 transition-all ${
                  active
                    ? 'bg-white border-primary shadow-soft text-primary'
                    : done
                    ? 'bg-lavender-light border-lavender text-primary'
                    : 'bg-white/60 border-borderBase text-text-secondary'
                }`}
              >
                <span
                  className={`w-7 h-7 rounded-xl flex items-center justify-center shrink-0 ${
                    active || done ? 'bg-primary text-white' : 'bg-lavender-light text-text-muted'
                  }`}
                >
                  {done ? <Check className="w-4 h-4" /> : <Icon className="w-4 h-4" />}
                </span>
                <span className="text-[12px] font-bold truncate">{item.label}</span>
              </button>
            );
          })}
        </div>

        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-borderBase/80 shadow-card space-y-6">
          {step === 1 && (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row items-center gap-5 pb-4 border-b border-borderBase/60">
                <div className="w-20 h-20 rounded-full p-1 bg-gradient-to-tr from-primary to-pinkAccent shadow-soft">
                  <AvatarImage
                    src={avatarUrl}
                    alt={fullName || 'Avatar'}
                    className="w-full h-full rounded-full object-cover bg-white"
                    fallback={<div className="w-full h-full rounded-full bg-lavender" />}
                  />
                </div>
                <div className="text-center sm:text-left space-y-1.5">
                  <h3 className="text-[14px] font-bold text-text-main">Profile Avatar</h3>
                  <p className="text-[12px] text-text-secondary">
                    Choose an illustration or upload your own picture.
                  </p>
                  <button
                    type="button"
                    onClick={() => setAvatarPickerOpen(true)}
                    className="px-3.5 py-1.5 rounded-xl bg-lavender text-primary text-[12px] font-bold hover:bg-primary hover:text-white transition-colors"
                  >
                    Choose or Upload Avatar
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-[12px] font-semibold text-text-secondary block mb-1">
                    Full Name
                  </label>
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-borderBase text-[13px]"
                  />
                </div>
                <div>
                  <label className="text-[12px] font-semibold text-text-secondary block mb-1">
                    Username (@handle)
                  </label>
                  <input
                    type="text"
                    required
                    value={username}
                    onChange={(e) =>
                      setUsername(e.target.value.toLowerCase().replace(/[^a-z0-9_-]/g, ''))
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl border border-borderBase text-[13px]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-[12px] font-semibold text-text-secondary block mb-1">
                    Headline / Role
                  </label>
                  <input
                    type="text"
                    value={roleHeadline}
                    onChange={(e) => setRoleHeadline(e.target.value)}
                    placeholder="CS Junior • ML & Systems"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-borderBase text-[13px]"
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
                    className="w-full px-3.5 py-2.5 rounded-xl border border-borderBase text-[13px]"
                  />
                </div>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-4">
              <div>
                <label className="text-[12px] font-semibold text-text-secondary block mb-1">
                  University / Institution
                </label>
                <select
                  value={universityId}
                  onChange={(e) => {
                    setUniversityId(e.target.value);
                    setDepartmentId('');
                  }}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-borderBase text-[13px] bg-white"
                >
                  <option value="">Select university (optional)</option>
                  {universities.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.name} ({u.domain})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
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
                    <option value="">Select department (optional)</option>
                    {availableDepartments.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.code} — {d.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-[12px] font-semibold text-text-secondary block mb-1">
                    Academic Year
                  </label>
                  <select
                    value={academicYear}
                    onChange={(e) => setAcademicYear(Number(e.target.value))}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-borderBase text-[13px] bg-white"
                  >
                    {[1, 2, 3, 4, 5].map((yr) => (
                      <option key={yr} value={yr}>
                        Year {yr}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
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
                    Campus City
                  </label>
                  <input
                    type="text"
                    value={locationCity}
                    onChange={(e) => setLocationCity(e.target.value)}
                    placeholder="e.g. Cambridge, New Delhi"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-borderBase text-[13px]"
                  />
                </div>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-5">
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="text-[12px] font-semibold text-text-secondary">
                    Select Skills & Interests (up to 15)
                  </label>
                  <span className="text-[11px] font-bold text-primary">
                    {selectedSkillIds.length} selected
                  </span>
                </div>
                <div className="flex flex-wrap gap-2 max-h-48 overflow-y-auto p-1">
                  {skillsCatalog.map((skill) => {
                    const active = selectedSkillIds.includes(skill.id);
                    return (
                      <button
                        key={skill.id}
                        type="button"
                        onClick={() => toggleSkill(skill.id)}
                        className={`px-3 py-1.5 rounded-xl text-[11px] font-bold border transition-all ${
                          active
                            ? 'bg-primary text-white border-primary shadow-soft'
                            : 'bg-lavender-light/50 text-text-main border-borderBase hover:border-primary/40'
                        }`}
                      >
                        {skill.name}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-3 border-t border-borderBase/60">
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
                    <option value="public">Public (Anyone on Uni-Verse)</option>
                    <option value="university">University Peers Only</option>
                    <option value="friends">Accepted Friends Only</option>
                    <option value="private">Private (Only Me)</option>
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
                      Enable Public Portfolio
                    </span>
                    <span className="text-[10px] text-text-secondary">
                      Allow sharing /u/{username || 'you'}
                    </span>
                  </div>
                </label>
              </div>
            </div>
          )}

          <div className="flex items-center justify-between pt-4 border-t border-borderBase/60">
            {step > 1 ? (
              <button
                type="button"
                onClick={() => setStep(step - 1)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-borderBase text-[12px] font-bold text-text-secondary hover:bg-lavender-light"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Back</span>
              </button>
            ) : (
              <span />
            )}

            {step < 3 ? (
              <button
                type="button"
                onClick={() => setStep(step + 1)}
                className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-primary text-white text-[12px] font-bold shadow-soft hover:bg-primary-hover"
              >
                <span>Continue</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            ) : (
              <button
                type="button"
                disabled={saving || fullName.trim().length < 2}
                onClick={handleFinish}
                className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-primary text-white text-[12px] font-bold shadow-soft hover:bg-primary-hover disabled:opacity-60"
              >
                {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
                <span>{saving ? 'Saving...' : 'Launch Workspace'}</span>
              </button>
            )}
          </div>
        </div>
      </div>

      <AvatarPickerModal
        isOpen={avatarPickerOpen}
        selectedAvatar={avatarUrl}
        onSave={(nextAvatar) => {
          setAvatarUrl(nextAvatar);
          setAvatarPickerOpen(false);
        }}
        onClose={() => setAvatarPickerOpen(false)}
      />
    </div>
  );
}
