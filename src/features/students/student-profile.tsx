'use client';

import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ArrowLeft, AlertTriangle, Calendar, CheckCircle2, Clock } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import type { EnrichedStudent } from '@/services/brototype-api';
import type { RawReview } from '@/lib/validations/brototype';

interface StudentProfileResponse {
  enriched: EnrichedStudent;
  detail: {
    district?: string | null;
    state?: string | null;
    educationQualification?: string | null;
    coordinator?: { name?: string | null } | null;
    batch?: { name?: string | null; hub?: { name?: string | null } | null } | null;
  } | null;
  reviewCounts: {
    absentCount?: string | number;
    failedCount?: string | number;
    passedCount?: string | number;
    totalCount?: string | number;
  } | null;
  rawReviews: RawReview[];
}

export function StudentProfileView({ studentId }: { studentId: string }) {
  const { data, isLoading, isError, error } = useQuery<StudentProfileResponse>({
    queryKey: ['student-profile', studentId],
    queryFn: async () => {
      const res = await fetch(`/api/students/${studentId}`);
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error ?? 'Failed to fetch student profile');
      }
      return res.json();
    },
  });

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-32 w-full rounded-xl" />
        <Skeleton className="h-72 w-full rounded-xl" />
      </div>
    );
  }

  if (isError || !data) {
    return (
      <Card className="border-rose-200 bg-rose-50/40">
        <CardHeader>
          <CardTitle className="text-rose-700">Student profile unavailable</CardTitle>
          <CardDescription>{error instanceof Error ? error.message : 'Not found'}</CardDescription>
        </CardHeader>
        <CardContent>
          <Link href="/students">
            <Button variant="outline" size="sm">
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to Students
            </Button>
          </Link>
        </CardContent>
      </Card>
    );
  }

  const { enriched, detail, reviewCounts, rawReviews } = data;
  const { domain, raw } = enriched;

  const totalExams = domain.examinations.length;
  const passedExams = domain.examinations.filter((e) => e.status === 'Passed').length;
  const failedExams = domain.examinations.filter((e) => e.status === 'Failed').length;
  const totalReviews = Number(reviewCounts?.totalCount ?? domain.reviews.length);
  const completedReviews =
    Number(reviewCounts?.passedCount ?? 0) + Number(reviewCounts?.failedCount ?? 0) ||
    domain.reviews.filter((r) => r.status === 'Completed').length;
  const pendingReviews = domain.reviews.filter((r) => r.status === 'Pending').length;

  const examChartData = domain.examinations
    .slice(0, 12)
    .reverse()
    .map((e, i) => ({
      name: e.examDate ? e.examDate.slice(0, 10) : `Exam ${i + 1}`,
      outcome: e.status === 'Passed' ? 100 : e.status === 'Failed' ? 0 : 50,
      status: e.status,
    }));

  const timelineEvents = [
    ...(domain.enrollmentDate
      ? [
          {
            date: domain.enrollmentDate,
            title: 'Enrolled in Program',
            detail: `${domain.course ?? 'Course'} (${domain.courseCategory})`,
            tone: 'info' as const,
          },
        ]
      : []),
    ...rawReviews.slice(0, 15).map((r) => ({
      date: r.reviewTime ?? r.startTime ?? r.scheduledOn ?? '',
      title: `${r.reviewType ?? 'Review'}${r.specialType ? ` · ${r.specialType}` : ''}`,
      detail: `Status: ${r.status ?? 'Scheduled'}${r.week ? ` (Week ${r.week})` : ''}`,
      tone:
        (r.status ?? '').toLowerCase() === 'passed'
          ? ('positive' as const)
          : (r.status ?? '').toLowerCase() === 'failed'
          ? ('critical' as const)
          : ('neutral' as const),
    })),
    ...domain.breaks.map((b) => ({
      date: b.startDate,
      title: `Break (${b.status})`,
      detail: b.reason ?? 'Break period recorded',
      tone: 'warning' as const,
    })),
  ]
    .filter((ev) => ev.date)
    .sort((a, b) => b.date.localeCompare(a.date));

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <Link href="/students">
          <Button variant="outline" size="sm">
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Students
          </Button>
        </Link>
        <Badge variant="info">{domain.courseCategory}</Badge>
      </div>

      {/* Student Header Card */}
      <Card>
        <CardContent className="grid grid-cols-1 gap-4 p-5 md:grid-cols-4">
          <div className="md:col-span-2">
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-semibold">{domain.name}</h1>
              <Badge variant={domain.status === 'Active' ? 'positive' : 'warning'}>
                {domain.status}
              </Badge>
            </div>
            <p className="mt-1 text-xs text-slate-500">
              ID: {raw.studentCode ?? domain.id} · Batch: {raw.batchName ?? detail?.batch?.name ?? 'N/A'} · Hub:{' '}
              {raw.hubName ?? detail?.batch?.hub?.name ?? 'N/A'}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Course: {domain.course ?? 'N/A'} · Domain: {raw.domainName ?? 'N/A'}
            </p>
          </div>
          <div className="text-xs space-y-1">
            <div className="text-slate-500">Enrollment Date</div>
            <div className="font-medium tabular-nums">
              {domain.enrollmentDate ? domain.enrollmentDate.slice(0, 10) : 'N/A'}
            </div>
            <div className="pt-1 text-slate-500">Coordinator / Advisor</div>
            <div className="font-medium">{raw.advisorName ?? detail?.coordinator?.name ?? 'N/A'}</div>
          </div>
          <div className="text-xs space-y-1">
            <div className="text-slate-500">Hold Status</div>
            <div className="font-medium tabular-nums">
              {raw.isOnHold ? `On Hold (${enriched.holdDays} days)` : 'Not on hold'}
            </div>
            <div className="pt-1 text-slate-500">Break Status</div>
            <div className="font-medium">
              {raw.isStudentOnBreak ? `On Break (${enriched.breakDays} days)` : 'No active break'}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Attention Indicators */}
      {enriched.attentionFlags.length > 0 && (
        <Card className="border-rose-200 bg-rose-50/30 dark:border-rose-900/50 dark:bg-rose-950/20">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-rose-700 dark:text-rose-300">
              <AlertTriangle className="h-4 w-4" />
              Student Attention Indicators ({enriched.attentionFlags.length})
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {enriched.attentionFlags.map((flag) => (
              <div
                key={flag.ruleId}
                className="flex flex-col justify-between gap-1 rounded-lg border border-rose-200/80 bg-white p-3 text-xs dark:border-rose-900/40 dark:bg-slate-900 sm:flex-row sm:items-center"
              >
                <div>
                  <span className="font-semibold">{flag.title}: </span>
                  <span className="text-slate-600 dark:text-slate-300">{flag.reason}</span>
                </div>
                <Badge variant={flag.priority === 'Critical' ? 'critical' : 'warning'}>
                  {flag.priority} · {flag.metricLabel}
                </Badge>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {/* Performance Overview KPIs */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-6">
        <Card>
          <CardContent className="p-4">
            <div className="text-[11px] text-slate-500">Total Exams</div>
            <div className="mt-1 text-xl font-semibold tabular-nums">{totalExams}</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="text-[11px] text-slate-500">Passed / Failed</div>
            <div className="mt-1 text-xl font-semibold tabular-nums">
              {passedExams} / {failedExams}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="text-[11px] text-slate-500">Exam Pass %</div>
            <div className="mt-1 text-xl font-semibold tabular-nums">
              {enriched.examPassPercentage !== null ? `${enriched.examPassPercentage}%` : 'N/A'}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="text-[11px] text-slate-500">Review Presence %</div>
            <div className="mt-1 text-xl font-semibold tabular-nums">
              {enriched.attendancePercentage !== null ? `${enriched.attendancePercentage}%` : 'N/A'}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="text-[11px] text-slate-500">Reviews (Done/Total)</div>
            <div className="mt-1 text-xl font-semibold tabular-nums">
              {completedReviews} / {totalReviews}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="text-[11px] text-slate-500">Pending Reviews</div>
            <div className="mt-1 text-xl font-semibold tabular-nums">{pendingReviews}</div>
          </CardContent>
        </Card>
      </div>

      {/* Charts & Timeline */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Examination Outcomes Over Time</CardTitle>
            <CardDescription>100 = Passed, 0 = Failed, 50 = Pending</CardDescription>
          </CardHeader>
          <CardContent>
            {examChartData.length === 0 ? (
              <div className="flex h-56 items-center justify-center text-xs text-slate-500">
                No examination history recorded for this student.
              </div>
            ) : (
              <div className="h-56 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={examChartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                    <XAxis dataKey="name" tick={{ fontSize: 10 }} />
                    <YAxis domain={[0, 100]} tick={{ fontSize: 10 }} />
                    <Tooltip />
                    <Bar dataKey="outcome" fill="#3B82F6" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Student Activity Timeline</CardTitle>
            <CardDescription>Chronological enrollment, reviews, exams, and breaks</CardDescription>
          </CardHeader>
          <CardContent className="max-h-72 space-y-3 overflow-y-auto">
            {timelineEvents.length === 0 ? (
              <div className="text-xs text-slate-500">No activity events available.</div>
            ) : (
              timelineEvents.map((ev, i) => (
                <div key={i} className="flex items-start gap-3 border-b border-slate-100 pb-2.5 last:border-0 dark:border-slate-800">
                  <div className="mt-0.5 text-slate-400">
                    {ev.tone === 'positive' ? (
                      <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                    ) : ev.tone === 'warning' ? (
                      <Clock className="h-4 w-4 text-amber-500" />
                    ) : (
                      <Calendar className="h-4 w-4 text-blue-500" />
                    )}
                  </div>
                  <div className="flex-1 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="font-medium">{ev.title}</span>
                      <span className="tabular-nums text-[11px] text-slate-400">
                        {ev.date.slice(0, 10)}
                      </span>
                    </div>
                    <div className="text-slate-500">{ev.detail}</div>
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
