'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Check, Upload, X, Loader2 } from 'lucide-react';
import {
  AVATAR_CATEGORIES,
  AVATARS,
  AvatarCategory,
  getAvatarsByCategory,
} from '@/lib/data/avatars';
import { AvatarImage } from './AvatarImage';
import { useToast } from '@/components/ui/ToastProvider';

interface AvatarPickerModalProps {
  isOpen: boolean;
  selectedAvatar: string;
  onSave: (avatar: string) => void;
  onClose: () => void;
}

export function AvatarPickerModal({
  isOpen,
  selectedAvatar,
  onSave,
  onClose,
}: AvatarPickerModalProps) {
  const { toast } = useToast();
  const [category, setCategory] = useState<AvatarCategory>('regular');
  const [draftAvatar, setDraftAvatar] = useState(selectedAvatar);
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const avatars = getAvatarsByCategory(category);
  const selectedImage = AVATARS.find((avatar) => avatar.src === draftAvatar);
  const previewAlt = selectedImage?.alt ?? 'Selected profile avatar';

  useEffect(() => {
    if (isOpen) {
      setDraftAvatar(selectedAvatar);
      setCategory('regular');
    }
  }, [isOpen, selectedAvatar]);

  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setUploading(true);
    try {
      const presignRes = await fetch('/api/v1/uploads/presign', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mimeType: file.type,
          byteSize: file.size,
        }),
      });
      const presignData = await presignRes.json();
      if (!presignRes.ok) {
        throw new Error(presignData?.error?.message || 'Unable to prepare avatar upload');
      }

      const uploadRes = await fetch(presignData.uploadUrl, {
        method: presignData.method || 'PUT',
        headers: presignData.headers || { 'Content-Type': file.type },
        body: file,
      });

      if (!uploadRes.ok) {
        throw new Error('Failed to upload image file');
      }

      setDraftAvatar(presignData.publicUrl);
      toast({
        title: 'Custom avatar uploaded',
        description: 'Click Save Avatar to apply it to your profile.',
        variant: 'success',
      });
    } catch (err) {
      toast({
        title: 'Upload failed',
        description: err instanceof Error ? err.message : 'Could not upload avatar.',
        variant: 'error',
      });
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-text-main/25 p-3 backdrop-blur-sm sm:p-5"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="avatar-picker-title"
        className="flex max-h-[min(90vh,760px)] w-full max-w-3xl flex-col overflow-hidden rounded-3xl border border-borderBase bg-white shadow-float"
      >
        <header className="flex items-start justify-between gap-4 border-b border-borderBase/60 px-5 py-4 sm:px-7 sm:py-5">
          <div>
            <h2 id="avatar-picker-title" className="text-lg font-extrabold text-text-main">
              Choose Your Avatar
            </h2>
            <p className="mt-1 text-[12px] text-text-secondary">
              Pick from 144 curated avatars or upload your own photo (JPEG/PNG/WebP, max 5MB).
            </p>
          </div>
          <div className="flex items-center gap-2">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="hidden"
              onChange={handleFileChange}
            />
            <button
              type="button"
              disabled={uploading}
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-lavender px-3 py-2 text-[11px] font-bold text-primary hover:bg-primary hover:text-white transition-colors disabled:opacity-60"
            >
              {uploading ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Upload className="h-3.5 w-3.5" />
              )}
              <span>{uploading ? 'Uploading...' : 'Upload Photo'}</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close avatar selection"
              className="rounded-xl p-2 text-text-secondary transition-colors hover:bg-lavender-light hover:text-text-main"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </header>

        <div className="flex min-h-0 flex-1 flex-col">
          <div className="flex gap-1 overflow-x-auto border-b border-borderBase/50 px-4 pt-3 sm:px-6">
            {AVATAR_CATEGORIES.map((item) => (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={category === item.id}
                onClick={() => setCategory(item.id)}
                className={`shrink-0 rounded-t-xl px-3 py-2.5 text-[12px] font-bold transition-colors sm:px-4 ${
                  category === item.id
                    ? 'border-b-2 border-primary bg-lavender-light text-primary'
                    : 'text-text-secondary hover:bg-lavender-light/60 hover:text-text-main'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          <div
            role="tabpanel"
            aria-label={AVATAR_CATEGORIES.find((item) => item.id === category)?.label}
            className="min-h-0 flex-1 overflow-y-auto px-4 py-4 sm:px-6 sm:py-5"
          >
            <div className="grid grid-cols-4 justify-items-center gap-x-2 gap-y-4 sm:grid-cols-6 sm:gap-x-4 sm:gap-y-5 md:grid-cols-8">
              {avatars.map((avatar) => {
                const isSelected = draftAvatar === avatar.src;
                return (
                  <button
                    key={avatar.id}
                    type="button"
                    aria-label={avatar.alt}
                    aria-pressed={isSelected}
                    title={avatar.alt}
                    onClick={() => setDraftAvatar(avatar.src)}
                    className={`group relative h-[58px] w-[58px] overflow-hidden rounded-full border-[3px] bg-lavender-light shadow-sm transition duration-200 hover:-translate-y-0.5 hover:scale-105 hover:shadow-soft focus:outline-none focus:ring-2 focus:ring-primary/40 sm:h-[66px] sm:w-[66px] ${
                      isSelected ? 'border-primary ring-2 ring-primary/15' : 'border-white hover:border-primary/50'
                    }`}
                  >
                    <AvatarImage
                      src={avatar.src}
                      alt={avatar.alt}
                      className="h-full w-full rounded-full object-cover"
                      fallback={
                        <span className="flex h-full w-full items-center justify-center text-[10px] font-bold text-primary">
                          Avatar
                        </span>
                      }
                    />
                    {isSelected && (
                      <span className="absolute bottom-0 right-0 flex h-5 w-5 items-center justify-center rounded-full border-2 border-white bg-primary text-white">
                        <Check className="h-3 w-3" />
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <footer className="flex flex-col gap-3 border-t border-borderBase/60 bg-white px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-7">
          <div className="flex items-center gap-3">
            <div className="h-12 w-12 overflow-hidden rounded-full border-2 border-primary/30 bg-lavender-light">
              <AvatarImage
                src={draftAvatar}
                alt={previewAlt}
                className="h-full w-full object-cover"
                fallback={
                  <span className="flex h-full w-full items-center justify-center text-[10px] font-bold text-primary">
                    Preview
                  </span>
                }
              />
            </div>
            <div>
              <p className="text-[11px] font-bold text-text-main">Selected avatar</p>
              <p className="text-[10px] text-text-secondary">{previewAlt}</p>
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-borderBase px-4 py-2.5 text-[12px] font-bold text-text-secondary transition-colors hover:bg-lavender-light"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => onSave(draftAvatar)}
              className="rounded-xl bg-primary px-5 py-2.5 text-[12px] font-bold text-white shadow-soft transition-colors hover:bg-primary-hover"
            >
              Save Avatar
            </button>
          </div>
        </footer>
      </section>
    </div>
  );
}
