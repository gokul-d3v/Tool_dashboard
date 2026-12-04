'use client';

import * as React from 'react';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { differenceInCalendarDays, isValid, parseISO } from 'date-fns';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';

interface BreakRow {
  id: string;
  studentId: string;
  studentName: string;
  course: string | null;
  domainName: string | null;
  batchName: string | null;
  startDate: string;
  expectedReturnDate: string | null;
  actualReturnDate: string | null;
  status: 'Active' | 'Completed' | 'Overdue' | 'Cancelled';
  reason: string | null;
}

interface HoldsBreaksResponse {
  breakRecords: BreakRow[];
  courses: string[];
}

function computeBreakDays(row: BreakRow): number | null {
  const start = parseISO(row.startDate);
  if (!isValid(start)) return null;
  const end =
    row.status === 'Completed' && (row.actualReturnDate || row.expectedReturnDate)
      ? parseISO((row.actualReturnDate || row.expectedReturnDate)!)
      : new Date();
  if (!isValid(end)) return null;
  return Math.max(0, differenceInCalendarDays(end, start));
}

export default function BreaksPage() {
  const [statusFilter, setStatusFilter] = React.useState('ALL');
  const [courseFilter, setCourseFilter] = React.useState('ALL');

  const { data, isLoading, isError, error } = useQuery<HoldsBreaksResponse>({
    queryKey: ['holds-breaks'],
    queryFn: async () => {
      const res = await fetch('/api/holds-breaks');
      if (!res.ok) throw new Error('Failed to load break monitoring data');
      return res.json();
    },
  });

  const filtered = React.useMemo(() => {
    if (!data?.breakRecords) return [];
    return data.breakRecords.filter((b) => {
      if (statusFilter !== 'ALL' && b.status !== statusFilter) return false;
      if (courseFilter !== 'ALL' && (b.course ?? '').trim() !== courseFilter) return false;
      return true;
    });
  }, [data, statusFilter, courseFilter]);

  if (isLoading) return <Skeleton className="h-96 w-full rounded-xl" />;
  if (isError || !data) {
    return (
      <Card className="border-rose-200 bg-rose-50/40">
        <CardHeader>
          <CardTitle className="text-rose-700">Failed to load Break Monitoring</CardTitle>
          <CardDescription>{error instanceof Error ? error.message : 'Error'}</CardDescription>
        </CardHeader>
      </Card>
    );
  }

  const overdueCount = data.breakRecords.filter((b) => b.status === 'Overdue').length;
  const activeCount = data.breakRecords.filter((b) => b.status === 'Active').length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Break Monitoring</h1>
          <p className="text-xs text-slate-500">
            Separate tracking of student break periods, expected returns, and overdue returns
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant="info">{activeCount} Active</Badge>
          <Badge variant="critical">{overdueCount} Overdue</Badge>
        </div>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="flex flex-wrap items-center gap-3 p-4">
          <select
            aria-label="Break status filter"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="h-9 rounded-lg border border-slate-200 bg-white px-3 text-xs dark:border-slate-700 dark:bg-slate-900"
          >
            <option value="ALL">All Break Statuses</option>
            <option value="Active">Active</option>
            <option value="Overdue">Overdue</option>
            <option value="Completed">Completed / Released</option>
          </select>
          <select
            aria-label="Break course filter"
            value={courseFilter}
            onChange={(e) => setCourseFilter(e.target.value)}
            className="h-9 rounded-lg border border-slate-200 bg-white px-3 text-xs dark:border-slate-700 dark:bg-slate-900"
          >
            <option value="ALL">All Courses</option>
            {data.courses.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </CardContent>
      </Card>

      {/* Table */}
      <Card>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:border-slate-800 dark:bg-slate-900/60">
                <tr>
                  <th className="px-4 py-3">Student</th>
                  <th className="px-4 py-3">Course / Batch</th>
                  <th className="px-4 py-3">Break Start</th>
                  <th className="px-4 py-3">Expected Return</th>
                  <th className="px-4 py-3">Actual Return</th>
                  <th className="px-4 py-3">Duration</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Profile</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filtered.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="px-4 py-8 text-center text-slate-500">
                      No break records match the selected filters.
                    </td>
                  </tr>
                ) : (
                  filtered.map((b) => {
                    const days = computeBreakDays(b);
                    return (
                      <tr key={b.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                        <td className="px-4 py-3 font-medium">{b.studentName}</td>
                        <td className="px-4 py-3">
                          <div>{b.course ?? 'N/A'}</div>
                          <div className="text-[11px] text-slate-500">{b.batchName ?? '—'}</div>
                        </td>
                        <td className="px-4 py-3 tabular-nums text-slate-500">
                          {b.startDate ? b.startDate.slice(0, 10) : 'N/A'}
                        </td>
                        <td className="px-4 py-3 tabular-nums text-slate-500">
                          {b.expectedReturnDate ? b.expectedReturnDate.slice(0, 10) : 'N/A'}
                        </td>
                        <td className="px-4 py-3 tabular-nums text-slate-500">
                          {b.actualReturnDate ? b.actualReturnDate.slice(0, 10) : '—'}
                        </td>
                        <td className="px-4 py-3 font-semibold tabular-nums">
                          {days !== null ? `${days} days` : 'N/A'}
                        </td>
                        <td className="px-4 py-3">
                          <Badge
                            variant={
                              b.status === 'Overdue'
                                ? 'critical'
                                : b.status === 'Active'
                                ? 'warning'
                                : 'positive'
                            }
                          >
                            {b.status}
                          </Badge>
                        </td>
                        <td className="px-4 py-3 text-right">
                          <Link href={`/students/${b.studentId}`}>
                            <Button variant="outline" size="sm">
                              View
                            </Button>
                          </Link>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
