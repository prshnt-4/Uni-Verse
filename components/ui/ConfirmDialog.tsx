'use client';

import React from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import { AlertTriangle, X } from 'lucide-react';
import { cn } from '@/lib/utils';

interface ConfirmDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  variant?: 'danger' | 'primary';
  onConfirm: () => void | Promise<void>;
  loading?: boolean;
}

export function ConfirmDialog({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  variant = 'danger',
  onConfirm,
  loading = false,
}: ConfirmDialogProps) {
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-text-main/25 backdrop-blur-sm animate-in fade-in duration-150" />
        <Dialog.Content
          className={cn(
            'fixed left-1/2 top-1/2 z-50 w-[calc(100%-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2',
            'rounded-3xl border border-borderBase bg-white p-6 shadow-float focus:outline-none animate-in fade-in zoom-in-95 duration-150'
          )}
        >
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <div
                className={cn(
                  'w-10 h-10 rounded-2xl flex items-center justify-center shrink-0',
                  variant === 'danger'
                    ? 'bg-pinkAccent-soft text-pinkAccent-dark'
                    : 'bg-lavender text-primary'
                )}
              >
                <AlertTriangle className="w-5 h-5" />
              </div>
              <Dialog.Title className="text-[16px] font-bold text-text-main">
                {title}
              </Dialog.Title>
            </div>
            <Dialog.Close
              aria-label="Close dialog"
              className="p-1.5 rounded-xl text-text-secondary hover:bg-lavender-light hover:text-text-main transition-colors"
            >
              <X className="w-4 h-4" />
            </Dialog.Close>
          </div>

          <Dialog.Description className="mt-3 text-[13px] text-text-secondary leading-relaxed">
            {description}
          </Dialog.Description>

          <div className="mt-6 flex items-center justify-end gap-2.5">
            <Dialog.Close asChild>
              <button
                type="button"
                disabled={loading}
                className="px-4 py-2 rounded-xl border border-borderBase text-[12px] font-bold text-text-secondary hover:bg-lavender-light transition-colors"
              >
                {cancelLabel}
              </button>
            </Dialog.Close>
            <button
              type="button"
              disabled={loading}
              onClick={onConfirm}
              className={cn(
                'px-5 py-2 rounded-xl text-[12px] font-bold text-white shadow-soft transition-colors disabled:opacity-60',
                variant === 'danger'
                  ? 'bg-pinkAccent-dark hover:bg-pinkAccent'
                  : 'bg-primary hover:bg-primary-hover'
              )}
            >
              {loading ? 'Please wait...' : confirmLabel}
            </button>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
