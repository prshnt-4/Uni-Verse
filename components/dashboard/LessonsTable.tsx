'use client';

import React from 'react';
import Link from 'next/link';
import { ChevronRight, Download, FileText } from 'lucide-react';

export interface CourseMaterialItem {
  id: string;
  originalFilename: string;
  mimeType: string;
  byteSize: number;
  createdAt: string;
  subject: {
    id: string;
    code: string;
    name: string;
    instructor: string;
  } | null;
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function LessonsTable({ materials = [] }: { materials?: CourseMaterialItem[] }) {
  return (
    <div className="bg-white rounded-2xl md:rounded-[26px] p-5 sm:p-6 border border-borderBase/80 shadow-soft">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="text-[15px] font-bold text-text-main">Course Materials &amp; Resources</h3>
          <p className="text-[11px] text-text-secondary">
            Uploaded syllabi, lecture notes, and reference documents
          </p>
        </div>
        <Link
          href="/study"
          className="inline-flex items-center gap-1 text-[12px] font-semibold text-primary hover:text-primary-dark transition-colors"
        >
          <span>Manage in Study</span>
          <ChevronRight className="w-3.5 h-3.5" />
        </Link>
      </div>

      {materials.length === 0 ? (
        <div className="rounded-xl border border-dashed border-borderBase p-6 text-center text-[12px] text-text-secondary">
          No course materials uploaded yet. Attach PDFs, Markdown notes, or slides from the{' '}
          <Link href="/study" className="text-primary font-semibold hover:underline">
            Study Planner
          </Link>
          .
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-borderBase/60 text-[11px] font-bold text-text-secondary uppercase tracking-wider">
                <th className="pb-3 pl-1">Course</th>
                <th className="pb-3">File &amp; Instructor</th>
                <th className="pb-3">Size</th>
                <th className="pb-3">Uploaded</th>
                <th className="pb-3 text-right pr-2">Download</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-borderBase/40 text-[12px]">
              {materials.map((mat) => (
                <tr key={mat.id} className="hover:bg-lavender-light/40 transition-colors">
                  <td className="py-3 pl-1">
                    <span className="px-2.5 py-1 rounded-xl bg-lavender text-primary font-bold inline-flex items-center justify-center text-[11px]">
                      {mat.subject?.code || 'DOC'}
                    </span>
                  </td>
                  <td className="py-3">
                    <div className="flex items-center gap-2">
                      <FileText className="w-3.5 h-3.5 text-primary shrink-0" />
                      <div className="min-w-0">
                        <p className="font-semibold text-text-main truncate max-w-[240px]">
                          {mat.originalFilename}
                        </p>
                        <p className="text-[11px] text-text-secondary truncate">
                          {mat.subject?.name || 'General'}
                          {mat.subject?.instructor ? ` • ${mat.subject.instructor}` : ''}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="py-3 text-text-secondary font-medium">
                    {formatFileSize(mat.byteSize)}
                  </td>
                  <td className="py-3 text-text-secondary font-medium">
                    {new Date(mat.createdAt).toLocaleDateString()}
                  </td>
                  <td className="py-3 text-right pr-2">
                    <a
                      href={`/api/v1/attachments/${mat.id}/download`}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-blueAccent-soft/70 hover:bg-blueAccent-soft text-blueAccent-dark font-medium text-[11px] transition-colors"
                    >
                      <Download className="w-3 h-3" />
                      <span>Download</span>
                    </a>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
