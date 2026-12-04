import * as React from 'react';
import type { Metadata } from 'next';
import './globals.css';
import { Providers } from '@/components/providers';
import { AppShell } from '@/components/layout/app-shell';

export const metadata: Metadata = {
  title: 'AcademicOps — Student Performance & Operations Intelligence',
  description:
    'Enterprise academic operations platform for monitoring student performance, PAP vs Upfront cohorts, holds, breaks, examinations, and attendance.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body>
        <Providers>
          <React.Suspense fallback={<div className="min-h-screen bg-[#F8FAFC]" />}>
            <AppShell>{children}</AppShell>
          </React.Suspense>
        </Providers>
      </body>
    </html>
  );
}
