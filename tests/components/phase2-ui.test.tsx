import React from 'react';
import { describe, expect, it, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MonthlyCalendar } from '@/components/calendar/MonthlyCalendar';
import { LessonsTable } from '@/components/dashboard/LessonsTable';
import { WelcomeHero } from '@/components/dashboard/WelcomeHero';

describe('Phase 2 UI Components', () => {
  it('navigates across dynamic months and selects dates in MonthlyCalendar', () => {
    const onSelectDate = vi.fn();
    const onMonthChange = vi.fn();
    const initial = new Date(2026, 2, 15); // March 2026

    render(
      <MonthlyCalendar
        selectedDate={initial}
        onSelectDate={onSelectDate}
        eventDates={['2026-03-20']}
        onMonthChange={onMonthChange}
      />
    );

    expect(screen.getByText('March 2026')).toBeInTheDocument();
    fireEvent.click(screen.getByLabelText('Next month'));
    expect(screen.getByText('April 2026')).toBeInTheDocument();
    expect(onMonthChange).toHaveBeenCalledWith(2026, 3);

    fireEvent.click(screen.getByText('20'));
    expect(onSelectDate).toHaveBeenCalled();
  });

  it('renders real downloadable course materials in LessonsTable', () => {
    render(
      <LessonsTable
        materials={[
          {
            id: 'att-123',
            originalFilename: 'Lecture-01-Syllabus.pdf',
            mimeType: 'application/pdf',
            byteSize: 204800,
            createdAt: '2026-10-12T10:00:00Z',
            subject: {
              id: 'sub-1',
              code: 'CS301',
              name: 'Operating Systems',
              instructor: 'Dr. Nair',
            },
          },
        ]}
      />
    );

    expect(screen.getByText('Lecture-01-Syllabus.pdf')).toBeInTheDocument();
    const downloadLink = screen.getByRole('link', { name: /download/i });
    expect(downloadLink).toHaveAttribute('href', '/api/v1/attachments/att-123/download');
  });

  it('renders live KPI pills and Next Session card instead of hardcoded Lagos weather in WelcomeHero', () => {
    render(
      <WelcomeHero
        completedTasksCount={7}
        remainingTasksCount={3}
        studyHoursToday="1h 30m"
        userName="Aanya"
        nextUp={{
          event: {
            id: 'ev-1',
            title: 'Distributed Systems Lab',
            startsAt: '2026-10-15T14:00:00Z',
            locationRoom: 'Room 304',
          },
          deadline: null,
        }}
      />
    );

    expect(screen.getByText(/Aanya/)).toBeInTheDocument();
    expect(screen.getByText('7 completed')).toBeInTheDocument();
    expect(screen.getByText('3 remaining')).toBeInTheDocument();
    expect(screen.getByText('Distributed Systems Lab')).toBeInTheDocument();
    expect(screen.queryByText(/Lagos/i)).not.toBeInTheDocument();
  });
});
