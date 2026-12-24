import type { Metadata } from 'next';
import './globals.css';
import { ToastProvider } from '@/components/ui/ToastProvider';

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
        <ToastProvider>{children}</ToastProvider>
      </body>
    </html>
  );
}
