'use client';

import * as React from 'react';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import {
  AlertTriangle,
  ArrowRight,
  Award,
  CalendarClock,
  CheckCircle2,
  PauseCircle,
  RefreshCw,
  Search,
  UserCheck,
  Users,
} from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import {
  MonthlyTrendsChart,
  PapVsUpfrontChart,
  PerformanceDistributionChart,
  StatusDistributionChart,
} from '@/components/charts/overview-charts';
import type { OverviewMetrics } from '@/services/analytics';
import type { AttentionPriority } from '@/types/domain';

interface OverviewApiResponse {
  generatedAt: string;
  sampleSize: number;
  totalStudentsInApi: number;
  overview: OverviewMetrics;
}

const PRIORITY_BADGE: Record<AttentionPriority, 'critical' | 'warning' | 'info'> = {
  Critical: 'critical',
  High: 'warning',
  Medium: 'info',
};

export function OverviewDashboard() {
  const [priorityFilter, setPriorityFilter] = React.useState<'ALL' | AttentionPriority>('ALL');
  const [searchQuery, setSearchQuery] = React.useState('');

  const { data, isLoading, isError, error, refetch, isFetching } = useQuery<OverviewApiResponse>({
    queryKey: ['overview'],
    queryFn: async () => {
      const res = await fetch('/api/overview');
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error ?? `Failed to load overview (${res.status})`);
      }
      return res.json();
    },
  });

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
          {Array.from({ length: 9 }).map((_, idx) => (
            <Skeleton key={idx} className="h-28 w-full rounded-xl" />
          ))}
        </div>
        <Skeleton className="h-72 w-full rounded-xl" />
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <Skeleton className="h-80 w-full rounded-xl" />
          <Skeleton className="h-80 w-full rounded-xl" />
        </div>
      </div>
    );
  }

  if (isError || !data) {
    return (
      <Card className="border-rose-200 bg-rose-50/40 dark:border-rose-900/50 dark:bg-rose-950/20">
        <CardHeader>
          <CardTitle className="text-rose-700 dark:text-rose-300">
            Unable to load live operations data
          </CardTitle>
          <CardDescription>
            {error instanceof Error ? error.message : 'An unexpected API error occurred.'}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button variant="outline" size="sm" onClick={() => refetch()}>
            <RefreshCw className="h-3.5 w-3.5" />
            Retry
          </Button>
        </CardContent>
      </Card>
    );
  }

  const { overview, totalStudentsInApi, sampleSize, generatedAt } = data;
  const { kpis } = overview;

  const kpiCards = [
    {
      label: 'Total Students',
      value: kpis.totalStudents.toLocaleString(),
      sub: `Analyzing latest ${sampleSize} records`,
      href: '/students',
      icon: Users,
      tone: 'neutral' as const,
    },
    {
      label: 'Active Students',
      value: kpis.activeStudents.toLocaleString(),
      sub: 'Across active hubs',
      href: '/students?status=Active',
      icon: UserCheck,
      tone: 'positive' as const,
    },
    {
      label: 'PAP Students',
      value: kpis.papStudents.toLocaleString(),
      sub: 'Pay After Placement cohort',
      href: '/students?category=PAP',
      icon: Award,
      tone: 'info' as const,
    },
    {
      label: 'Upfront Students',
      value: kpis.upfrontStudents.toLocaleString(),
      sub: 'Upfront fee cohort',
      href: '/students?category=Upfront',
      icon: CheckCircle2,
      tone: 'info' as const,
    },
    {
      label: 'Students on Hold',
      value: kpis.onHoldStudents.toLocaleString(),
      sub: 'Click to monitor holds',
      href: '/holds',
      icon: PauseCircle,
      tone: 'warning' as const,
    },
    {
      label: 'Students on Break',
      value: kpis.onBreakStudents.toLocaleString(),
      sub: 'In active sample',
      href: '/breaks',
      icon: CalendarClock,
      tone: 'warning' as const,
    },
    {
      label: 'Requiring Attention',
      value: kpis.attentionRequired.toLocaleString(),
      sub: 'Flagged by rule thresholds',
      href: '/students?attention=true',
      icon: AlertTriangle,
      tone: 'critical' as const,
    },
    {
      label: 'Avg Review Presence',
      value: kpis.avgAttendanceRate !== null ? `${kpis.avgAttendanceRate}%` : 'Unavailable',
      sub: 'Based on repeat-absent limit',
      href: '/academics',
      icon: UserCheck,
      tone: 'positive' as const,
    },
    {
      label: 'Exam / Review Pass Rate',
      value: kpis.overallExamPassRate !== null ? `${kpis.overallExamPassRate}%` : 'Unavailable',
      sub: `${kpis.pendingReviews} pending reviews`,
      href: '/academics',
      icon: Award,
      tone: 'positive' as const,
    },
  ];

  const filteredAttention = overview.attentionList.filter((item) => {
    if (priorityFilter !== 'ALL' && item.highestPriority !== priorityFilter) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      return (
        item.studentName.toLowerCase().includes(q) ||
        (item.studentCode ?? '').toLowerCase().includes(q) ||
        (item.course ?? '').toLowerCase().includes(q)
      );
    }
    return true;
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-50">
            Academic Operations Overview
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Live data from Brocamp Tool API ({totalStudentsInApi.toLocaleString()} total records) · Updated{' '}
            {new Date(generatedAt).toLocaleTimeString()}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => refetch()}
            disabled={isFetching}
          >
            <RefreshCw className={`h-3.5 w-3.5 ${isFetching ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
          <Link href="/reports">
            <Button size="sm">Generate Report</Button>
          </Link>
        </div>
      </div>

      {/* 1. 9 KPI Cards */}
      <section aria-label="Key Performance Indicators" className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-5">
        {kpiCards.map((card) => {
          const Icon = card.icon;
          return (
            <Link key={card.label} href={card.href} className="group block">
              <Card className="h-full transition-colors hover:border-blue-300 dark:hover:border-blue-800">
                <CardContent className="p-4">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                      {card.label}
                    </span>
                    <Badge variant={card.tone} className="px-1.5 py-0.5">
                      <Icon className="h-3 w-3" />
                    </Badge>
                  </div>
                  <div className="mt-2 text-2xl font-semibold tracking-tight tabular-nums text-slate-900 dark:text-slate-50">
                    {card.value}
                  </div>
                  <div className="mt-1 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                    <span>{card.sub}</span>
                    <ArrowRight className="h-3 w-3 opacity-0 transition-opacity group-hover:opacity-100" />
                  </div>
                </CardContent>
              </Card>
            </Link>
          );
        })}
      </section>

      {/* 2. Students Requiring Attention */}
      <Card>
        <CardHeader className="flex flex-col gap-3 border-b border-slate-100 pb-4 dark:border-slate-800 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex items-center gap-2">
              <CardTitle className="text-base">Students Requiring Attention</CardTitle>
              <Badge variant="critical">{overview.attentionList.length} flagged</Badge>
            </div>
            <CardDescription>
              Rule-based operational & academic alerts with explicit explanations
            </CardDescription>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-2 h-3.5 w-3.5 text-slate-400" />
              <input
                type="text"
                placeholder="Search flagged students..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="h-8 w-48 rounded-lg border border-slate-200 bg-white pl-8 pr-3 text-xs outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-slate-900"
              />
            </div>
            {(['ALL', 'Critical', 'High', 'Medium'] as const).map((level) => (
              <Button
                key={level}
                size="sm"
                variant={priorityFilter === level ? 'primary' : 'outline'}
                onClick={() => setPriorityFilter(level)}
              >
                {level === 'ALL' ? 'All' : level}
              </Button>
            ))}
          </div>
        </CardHeader>
        <CardContent className="p-0">
          {filteredAttention.length === 0 ? (
            <div className="p-6 text-center text-xs text-slate-500 dark:text-slate-400">
              No students match the selected attention filter.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-400">
                  <tr>
                    <th className="px-4 py-3">Student</th>
                    <th className="px-4 py-3">Course / Category</th>
                    <th className="px-4 py-3">Priority</th>
                    <th className="px-4 py-3">Reason & Metric</th>
                    <th className="px-4 py-3">Last Activity</th>
                    <th className="px-4 py-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {filteredAttention.slice(0, 12).map((item) => (
                    <tr
                      key={item.studentId}
                      className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40"
                    >
                      <td className="px-4 py-3">
                        <div className="font-medium text-slate-900 dark:text-slate-100">
                          {item.studentName}
                        </div>
                        <div className="text-[11px] text-slate-500">
                          {item.studentCode ?? item.studentId.slice(0, 8)}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="text-slate-700 dark:text-slate-300">
                          {item.course ?? 'N/A'}
                        </div>
                        <Badge variant="info" className="mt-1">
                          {item.courseCategory}
                        </Badge>
                      </td>
                      <td className="px-4 py-3">
                        <Badge variant={PRIORITY_BADGE[item.highestPriority]}>
                          {item.highestPriority}
                        </Badge>
                      </td>
                      <td className="max-w-md px-4 py-3">
                        <div className="space-y-1">
                          {item.flags.slice(0, 2).map((flag) => (
                            <div key={flag.ruleId} className="text-slate-700 dark:text-slate-300">
                              <span className="font-medium">{flag.title}:</span> {flag.reason}{' '}
                              <span className="font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                                ({flag.metricLabel})
                              </span>
                            </div>
                          ))}
                        </div>
                      </td>
                      <td className="px-4 py-3 tabular-nums text-slate-500">
                        {item.lastActivityDate ? item.lastActivityDate.slice(0, 10) : 'N/A'}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <Link href={`/students/${item.studentId}`}>
                          <Button variant="outline" size="sm">
                            Inspect
                          </Button>
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* 3. Main Analytics Charts */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <PerformanceDistributionChart data={overview.performanceDistribution} />
        <PapVsUpfrontChart data={overview.papVsUpfront} />
        <MonthlyTrendsChart data={overview.monthlyTrends} />
        <StatusDistributionChart data={overview.statusDistribution} />
      </div>

      {/* 4. Examination & Attendance Summaries */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Examination & Review Summary</CardTitle>
            <CardDescription>Aggregated from live /review records</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              <div className="rounded-lg border border-slate-200 p-3 dark:border-slate-800">
                <div className="text-[11px] text-slate-500">Attended</div>
                <div className="mt-1 text-xl font-semibold tabular-nums">
                  {overview.examinationAnalytics.totalAttended}
                </div>
              </div>
              <div className="rounded-lg border border-emerald-200 bg-emerald-50/40 p-3 dark:border-emerald-900/50 dark:bg-emerald-950/20">
                <div className="text-[11px] text-emerald-700 dark:text-emerald-300">Passed</div>
                <div className="mt-1 text-xl font-semibold tabular-nums text-emerald-700 dark:text-emerald-300">
                  {overview.examinationAnalytics.passed}
                </div>
              </div>
              <div className="rounded-lg border border-rose-200 bg-rose-50/40 p-3 dark:border-rose-900/50 dark:bg-rose-950/20">
                <div className="text-[11px] text-rose-700 dark:text-rose-300">Failed / Absent</div>
                <div className="mt-1 text-xl font-semibold tabular-nums text-rose-700 dark:text-rose-300">
                  {overview.examinationAnalytics.failed}
                </div>
              </div>
              <div className="rounded-lg border border-amber-200 bg-amber-50/40 p-3 dark:border-amber-900/50 dark:bg-amber-950/20">
                <div className="text-[11px] text-amber-800 dark:text-amber-300">Pending</div>
                <div className="mt-1 text-xl font-semibold tabular-nums text-amber-800 dark:text-amber-300">
                  {overview.examinationAnalytics.pending}
                </div>
              </div>
              <div className="rounded-lg border border-slate-200 p-3 dark:border-slate-800 sm:col-span-2">
                <div className="text-[11px] text-slate-500">No Recent Exam Activity</div>
                <div className="mt-1 text-xl font-semibold tabular-nums">
                  {overview.examinationAnalytics.noRecentExamCount} students
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Attendance & Review-Presence Tiers</CardTitle>
            <CardDescription>
              Distribution based on repeat-absent limits (raw daily sessions not exposed by API)
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="rounded-lg border border-emerald-200 bg-emerald-50/40 p-3 dark:border-emerald-900/50 dark:bg-emerald-950/20">
                <div className="text-[11px] text-emerald-700 dark:text-emerald-300">Excellent (≥85%)</div>
                <div className="mt-1 text-xl font-semibold tabular-nums">
                  {overview.attendanceAnalytics.excellent}
                </div>
              </div>
              <div className="rounded-lg border border-blue-200 bg-blue-50/40 p-3 dark:border-blue-900/50 dark:bg-blue-950/20">
                <div className="text-[11px] text-blue-700 dark:text-blue-300">Moderate (65-84%)</div>
                <div className="mt-1 text-xl font-semibold tabular-nums">
                  {overview.attendanceAnalytics.moderate}
                </div>
              </div>
              <div className="rounded-lg border border-rose-200 bg-rose-50/40 p-3 dark:border-rose-900/50 dark:bg-rose-950/20">
                <div className="text-[11px] text-rose-700 dark:text-rose-300">Poor (&lt;65%)</div>
                <div className="mt-1 text-xl font-semibold tabular-nums">
                  {overview.attendanceAnalytics.poor}
                </div>
              </div>
              <div className="rounded-lg border border-slate-200 p-3 dark:border-slate-800">
                <div className="text-[11px] text-slate-500">Unavailable</div>
                <div className="mt-1 text-xl font-semibold tabular-nums">
                  {overview.attendanceAnalytics.unavailable}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
