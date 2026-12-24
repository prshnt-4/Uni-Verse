'use client';

import React, { useRef, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Paperclip, Download, Trash2, Upload, Loader2 } from 'lucide-react';
import { apiFetch, queryKeys } from '@/lib/api-client';
import { useToast } from '@/components/ui/ToastProvider';
import { AttachmentApiItem } from '@/types/phase2';

interface AttachmentPanelProps {
  targetType: 'task' | 'note' | 'assignment' | 'subject' | 'project';
  targetId: string;
  attachments?: AttachmentApiItem[];
  onUpdated?: () => void;
  compact?: boolean;
}

function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function AttachmentPanel({
  targetType,
  targetId,
  attachments = [],
  onUpdated,
  compact = false,
}: AttachmentPanelProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [uploading, setUploading] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const resolveMimeType = (file: File) => {
    if (file.type) return file.type;
    const ext = file.name.split('.').pop()?.toLowerCase();
    if (ext === 'md' || ext === 'markdown') return 'text/markdown';
    if (ext === 'txt') return 'text/plain';
    if (ext === 'pdf') return 'application/pdf';
    if (ext === 'docx') {
      return 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
    }
    if (ext === 'zip') return 'application/zip';
    return 'application/octet-stream';
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = '';

    if (file.size > 25 * 1024 * 1024) {
      toast({
        title: 'File too large',
        description: 'Attachments must be 25MB or smaller.',
        variant: 'error',
      });
      return;
    }

    const mimeType = resolveMimeType(file);
    setUploading(true);
    try {
      const presigned = await apiFetch<{
        uploadUrl: string;
        headers: Record<string, string>;
      }>('/api/v1/attachments', {
        method: 'POST',
        body: JSON.stringify({
          filename: file.name,
          mimeType,
          byteSize: file.size,
          targetType,
          targetId,
        }),
      });

      const putRes = await fetch(presigned.uploadUrl, {
        method: 'PUT',
        headers: presigned.headers,
        body: file,
      });

      if (!putRes.ok) {
        throw new Error('Failed to upload file bytes to storage');
      }

      await Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.dashboardSummary }),
        queryClient.invalidateQueries({ queryKey: ['subjects'] }),
        queryClient.invalidateQueries({ queryKey: ['tasks'] }),
        queryClient.invalidateQueries({ queryKey: ['notes'] }),
      ]);
      onUpdated?.();
      toast({ title: 'Attachment uploaded', description: file.name, variant: 'success' });
    } catch (err) {
      toast({
        title: 'Upload failed',
        description: err instanceof Error ? err.message : 'Unsupported file type or server error',
        variant: 'error',
      });
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async (attId: string) => {
    setDeletingId(attId);
    try {
      await apiFetch(`/api/v1/attachments/${attId}`, { method: 'DELETE' });
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.dashboardSummary }),
        queryClient.invalidateQueries({ queryKey: ['subjects'] }),
        queryClient.invalidateQueries({ queryKey: ['tasks'] }),
        queryClient.invalidateQueries({ queryKey: ['notes'] }),
      ]);
      onUpdated?.();
      toast({ title: 'Attachment removed', variant: 'info' });
    } catch (err) {
      toast({
        title: 'Could not delete attachment',
        description: err instanceof Error ? err.message : 'Try again',
        variant: 'error',
      });
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className={compact ? 'space-y-2' : 'space-y-2.5'}>
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-bold uppercase tracking-wider text-text-secondary flex items-center gap-1.5">
          <Paperclip className="w-3.5 h-3.5 text-primary" />
          <span>Attachments ({attachments.length})</span>
        </span>
        <div>
          <input
            ref={inputRef}
            type="file"
            onChange={handleFileChange}
            accept=".pdf,.png,.jpg,.jpeg,.webp,.md,.txt,.docx,.zip"
            className="hidden"
          />
          <button
            type="button"
            disabled={uploading}
            onClick={() => inputRef.current?.click()}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-lavender hover:bg-primary hover:text-white text-primary text-[11px] font-bold transition-colors disabled:opacity-60"
          >
            {uploading ? (
              <Loader2 className="w-3 h-3 animate-spin" />
            ) : (
              <Upload className="w-3 h-3" />
            )}
            <span>{uploading ? 'Uploading...' : 'Attach File'}</span>
          </button>
        </div>
      </div>

      {attachments.length > 0 && (
        <div className="space-y-1.5">
          {attachments.map((att) => (
            <div
              key={att.id}
              className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-lavender-light/50 border border-borderBase/60 text-[12px]"
            >
              <div className="min-w-0 flex-1">
                <p className="font-semibold text-text-main truncate">{att.originalFilename}</p>
                <p className="text-[10px] text-text-muted">{formatBytes(att.byteSize)}</p>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <a
                  href={`/api/v1/attachments/${att.id}/download`}
                  className="p-1.5 rounded-lg text-primary hover:bg-white transition-colors"
                  title="Download attachment"
                >
                  <Download className="w-3.5 h-3.5" />
                </a>
                <button
                  type="button"
                  disabled={deletingId === att.id}
                  onClick={() => handleDelete(att.id)}
                  className="p-1.5 rounded-lg text-text-muted hover:text-pinkAccent-dark hover:bg-white transition-colors disabled:opacity-50"
                  title="Delete attachment"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
