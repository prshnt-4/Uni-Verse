import React from 'react';
import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { AvatarPickerModal } from '@/components/avatars/AvatarPickerModal';
import { ToastProvider } from '@/components/ui/ToastProvider';

describe('Shared UI Primitives', () => {
  it('renders ConfirmDialog and triggers onConfirm', () => {
    const onConfirm = vi.fn();
    const onOpenChange = vi.fn();

    render(
      <ConfirmDialog
        open={true}
        onOpenChange={onOpenChange}
        title="Delete Item"
        description="Confirm deletion."
        confirmLabel="Yes Delete"
        onConfirm={onConfirm}
      />
    );

    expect(screen.getByText('Delete Item')).toBeInTheDocument();
    fireEvent.click(screen.getByText('Yes Delete'));
    expect(onConfirm).toHaveBeenCalledTimes(1);
  });

  it('switches avatar categories and saves selected avatar', () => {
    const onSave = vi.fn();
    const onClose = vi.fn();

    render(
      <ToastProvider>
        <AvatarPickerModal
          isOpen={true}
          selectedAvatar="/avatars/regular/avatar-01.jpg"
          onSave={onSave}
          onClose={onClose}
        />
      </ToastProvider>
    );

    fireEvent.click(screen.getByRole('tab', { name: 'Anime Style' }));
    const animeAvatar = screen.getByRole('button', { name: 'Anime-style profile avatar 2' });
    fireEvent.click(animeAvatar);
    fireEvent.click(screen.getByRole('button', { name: 'Save Avatar' }));

    expect(onSave).toHaveBeenCalledWith('/avatars/anime/anime-avatar-02.jpg');
  });
});
