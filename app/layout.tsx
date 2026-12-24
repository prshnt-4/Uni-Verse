import type { Metadata } from 'next';
import './globals.css';
import { QueryProvider } from '@/components/providers/QueryProvider';
import { ToastProvider } from '@/components/ui/ToastProvider';
import { FocusTimerProvider } from '@/components/providers/FocusTimerContext';

export const metadata: Metadata = {
  title: 'Uni-Verse — Plan smarter. Build together. Grow as a community.',
  description:
    'Your all-in-one student platform for academic planning, tasks, projects, daily routines, peer networking, and portfolios.',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="font-sans bg-background text-text-main antialiased selection:bg-lavender selection:text-primary">
        <QueryProvider>
          <ToastProvider>
            <FocusTimerProvider>{children}</FocusTimerProvider>
          </ToastProvider>
        </QueryProvider>
      </body>
    </html>
  );
}
