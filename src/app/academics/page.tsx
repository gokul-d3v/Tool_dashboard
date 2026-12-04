'use client';

import * as React from 'react';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import type { RawReview } from '@/lib/validations/brototype';

interface AcademicsResponse {
  reviews: RawReview[];
  attendanceRequests: {
    totalCount: number;
    items: Array<{
      requestId: string;
      requestType?: string | null;
      requestSubType?: string | null;
      status?: string | null;
      studentId?: string | null;
      studentName?: string | null;
      studentCode?: string | null;
      batchName?: string | null;
      startDate?: string | null;
      endDate?: string | null;
      totalLeaveDays?: number | null;
    }>;
  };
  courses: string[];
  students: Array<{
    id: string;
    name: string;
    studentCode: string | null;
    course: string | null;
    courseCategory: string;
    examPassPercentage: number | null;
    reviewCompletionPercentage: number | null;
    attendancePercentage: number | null;
    lastExamDate: string | null;
    lastReviewDate: string | null;
  }>;
}

export default function AcademicsPage() {
  const [courseFilter, setCourseFilter] = React.useState('ALL');
  const [categoryFilter, setCategoryFilter] = React.useState('ALL');
  const [statusFilter, setStatusFilter] = React.useState('ALL');

  const { data, isLoading, isError, error } = useQuery<AcademicsResponse>({
    queryKey: ['academics'],
    queryFn: async () => {
      const res = await fetch('/api/academics');
      if (!res.ok) throw new Error('Failed to load examination & review analytics');
      return res.json();
    },
  });

  const filteredStudents = React.useMemo(() => {
    if (!data?.students) return [];
    return data.students.filter((s) => {
      if (courseFilter !== 'ALL' && (s.course ?? '').trim() !== courseFilter) return false;
      if (categoryFilter !== 'ALL' && s.courseCategory !== categoryFilter) return false;
      return true;
    });
  }, [data, courseFilter, categoryFilter]);

  const filteredReviews = React.useMemo(() => {
    if (!data?.reviews) return [];
    return data.reviews.filter((r) => {
      if (statusFilter === 'ALL') return true;
      const st = (r.status ?? 'pending').toLowerCase();
      return st === statusFilter.toLowerCase();
    });
  }, [data, statusFilter]);

  if (isLoading) return <Skeleton className="h-96 w-full rounded-xl" />;
  if (isError || !data) {
    return (
      <Card className="border-rose-200 bg-rose-50/40">
        <CardHeader>
          <CardTitle className="text-rose-700">Failed to load Academic Analytics</CardTitle>
          <CardDescription>{error instanceof Error ? error.message : 'Error'}</CardDescription>
        </CardHeader>
      </Card>
    );
  }

  const passed = filteredReviews.filter((r) => (r.status ?? '').toLowerCase() === 'passed').length;
  const failed = filteredReviews.filter((r) => (r.status ?? '').toLowerCase() === 'failed').length;
  const absent = filteredReviews.filter((r) => (r.status ?? '').toLowerCase() === 'absent').length;
  const pending = filteredReviews.filter((r) => !r.status || r.status.toLowerCase() === 'pending').length;
  const completed = passed + failed + absent;
  const passPct = completed > 0 ? Math.round((passed / completed) * 1000) / 10 : null;
  const failPct = completed > 0 ? Math.round(((failed + absent) / completed) * 1000) / 10 : null;

  // Course-wise performance
  const courseMap = new Map<string, { passSum: number; passCount: number; revSum: number; revCount: number }>();
  for (const s of filteredStudents) {
    const key = s.course ?? 'Unknown';
    const entry = courseMap.get(key) ?? { passSum: 0, passCount: 0, revSum: 0, revCount: 0 };
    if (s.examPassPercentage !== null) {
      entry.passSum += s.examPassPercentage;
      entry.passCount += 1;
    }
    if (s.reviewCompletionPercentage !== null) {
      entry.revSum += s.reviewCompletionPercentage;
      entry.revCount += 1;
    }
    courseMap.set(key, entry);
  }
  const coursePerformance = Array.from(courseMap.entries()).map(([name, val]) => ({
    course: name,
    avgPassPct: val.passCount > 0 ? Math.round((val.passSum / val.passCount) * 10) / 10 : 0,
    avgReviewPct: val.revCount > 0 ? Math.round((val.revSum / val.revCount) * 10) / 10 : 0,
  }));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Examination & Review Analytics</h1>
        <p className="text-xs text-slate-500">
          Academic evaluation outcomes, review attendance, course-wise pass rates, and leave requests
        </p>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="flex flex-wrap items-center gap-3 p-4">
          <select
            aria-label="Academic course filter"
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
          <select
            aria-label="Academic category filter"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="h-9 rounded-lg border border-slate-200 bg-white px-3 text-xs dark:border-slate-700 dark:bg-slate-900"
          >
            <option value="ALL">All Categories</option>
            <option value="PAP">PAP</option>
            <option value="Upfront">Upfront</option>
          </select>
          <select
            aria-label="Review status filter"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="h-9 rounded-lg border border-slate-200 bg-white px-3 text-xs dark:border-slate-700 dark:bg-slate-900"
          >
            <option value="ALL">All Review/Exam Statuses</option>
            <option value="passed">Passed</option>
            <option value="failed">Failed</option>
            <option value="absent">Missed / Absent</option>
            <option value="pending">Pending</option>
          </select>
        </CardContent>
      </Card>

      {/* Summary KPIs */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        <Card>
          <CardContent className="p-4">
            <div className="text-[11px] text-slate-500">Total Records</div>
            <div className="mt-1 text-xl font-semibold tabular-nums">{filteredReviews.length}</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="text-[11px] text-emerald-700">Passed</div>
            <div className="mt-1 text-xl font-semibold tabular-nums text-emerald-700">{passed}</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="text-[11px] text-rose-700">Failed / Absent</div>
            <div className="mt-1 text-xl font-semibold tabular-nums text-rose-700">
              {failed + absent}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="text-[11px] text-amber-700">Pending</div>
            <div className="mt-1 text-xl font-semibold tabular-nums text-amber-700">{pending}</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="text-[11px] text-slate-500">Pass %</div>
            <div className="mt-1 text-xl font-semibold tabular-nums">
              {passPct !== null ? `${passPct}%` : 'N/A'}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="text-[11px] text-slate-500">Fail %</div>
            <div className="mt-1 text-xl font-semibold tabular-nums">
              {failPct !== null ? `${failPct}%` : 'N/A'}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Course-wise Performance Chart */}
      <Card>
        <CardHeader>
          <CardTitle>Course-wise Examination & Review Performance</CardTitle>
          <CardDescription>Average pass rate and review completion rate per course</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={coursePerformance}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis dataKey="course" tick={{ fontSize: 11 }} />
                <YAxis domain={[0, 100]} unit="%" tick={{ fontSize: 11 }} />
                <Tooltip />
                <Legend />
                <Bar dataKey="avgPassPct" name="Avg Exam Pass %" fill="#10B981" radius={[4, 4, 0, 0]} />
                <Bar dataKey="avgReviewPct" name="Avg Review Completion %" fill="#3B82F6" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>

      {/* Recent Exam & Review History + Attendance Leave Requests */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Recent Examinations & Reviews</CardTitle>
            <CardDescription>Latest entries from /review</CardDescription>
          </CardHeader>
          <CardContent className="p-0">
            <div className="max-h-96 overflow-y-auto">
              <table className="w-full text-left text-xs">
                <thead className="sticky top-0 border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase text-slate-500 dark:border-slate-800 dark:bg-slate-900">
                  <tr>
                    <th className="px-4 py-2.5">Student</th>
                    <th className="px-4 py-2.5">Type</th>
                    <th className="px-4 py-2.5">Status</th>
                    <th className="px-4 py-2.5">Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {filteredReviews.slice(0, 25).map((r, i) => (
                    <tr key={r.id ?? r.reviewId ?? i}>
                      <td className="px-4 py-2.5 font-medium">
                        {r.studentId ? (
                          <Link href={`/students/${r.studentId}`} className="text-blue-600 hover:underline">
                            {r.studentName ?? 'Student'}
                          </Link>
                        ) : (
                          r.studentName ?? 'Student'
                        )}
                      </td>
                      <td className="px-4 py-2.5">
                        {r.reviewType ?? 'Review'} {r.specialType ? `· ${r.specialType}` : ''}
                      </td>
                      <td className="px-4 py-2.5">
                        <Badge
                          variant={
                            (r.status ?? '').toLowerCase() === 'passed'
                              ? 'positive'
                              : (r.status ?? '').toLowerCase() === 'failed'
                              ? 'critical'
                              : 'warning'
                          }
                        >
                          {r.status ?? 'Pending'}
                        </Badge>
                      </td>
                      <td className="px-4 py-2.5 tabular-nums text-slate-500">
                        {(r.reviewTime ?? r.startTime ?? r.scheduledOn ?? '').slice(0, 10) || '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>
              Attendance & Leave Requests ({data.attendanceRequests.totalCount.toLocaleString()})
            </CardTitle>
            <CardDescription>Live leave & late/early requests from /student/attendance/requests</CardDescription>
          </CardHeader>
          <CardContent className="p-0">
            <div className="max-h-96 overflow-y-auto">
              <table className="w-full text-left text-xs">
                <thead className="sticky top-0 border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase text-slate-500 dark:border-slate-800 dark:bg-slate-900">
                  <tr>
                    <th className="px-4 py-2.5">Student</th>
                    <th className="px-4 py-2.5">Request</th>
                    <th className="px-4 py-2.5">Dates</th>
                    <th className="px-4 py-2.5">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {data.attendanceRequests.items.slice(0, 25).map((req) => (
                    <tr key={req.requestId}>
                      <td className="px-4 py-2.5 font-medium">
                        {req.studentId ? (
                          <Link href={`/students/${req.studentId}`} className="text-blue-600 hover:underline">
                            {req.studentName ?? 'Student'}
                          </Link>
                        ) : (
                          req.studentName ?? 'Student'
                        )}
                      </td>
                      <td className="px-4 py-2.5">
                        {req.requestType} {req.requestSubType ? `(${req.requestSubType})` : ''}
                      </td>
                      <td className="px-4 py-2.5 tabular-nums text-slate-500">
                        {req.startDate ?? '—'}
                      </td>
                      <td className="px-4 py-2.5">
                        <Badge variant={req.status === 'Pending' ? 'warning' : 'neutral'}>
                          {req.status ?? 'Pending'}
                        </Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
