'use client';

import * as React from 'react';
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
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';

interface HeldStudent {
  id: string;
  studentCode: string | null;
  name: string;
  course: string | null;
  courseCategory: string;
  batchName: string | null;
  hubName: string | null;
  holdStartDate: string | null;
  holdDays: number;
  holdReason: string | null;
  expectedReturnDate: string | null;
  isExtended: boolean;
}

interface HoldsBreaksResponse {
  heldStudents: HeldStudent[];
  courses: string[];
}

export default function HoldsPage() {
  const [course, setCourse] = React.useState('ALL');
  const [category, setCategory] = React.useState('ALL');
  const [durationFilter, setDurationFilter] = React.useState('ALL');

  const { data, isLoading, isError, error } = useQuery<HoldsBreaksResponse>({
    queryKey: ['holds-breaks'],
    queryFn: async () => {
      const res = await fetch('/api/holds-breaks');
      if (!res.ok) throw new Error('Failed to load hold monitoring data');
      return res.json();
    },
  });

  const filtered = React.useMemo(() => {
    if (!data?.heldStudents) return [];
    return data.heldStudents.filter((s) => {
      if (course !== 'ALL' && (s.course ?? '').trim() !== course) return false;
      if (category !== 'ALL' && s.courseCategory !== category) return false;
      if (durationFilter === 'EXTENDED' && s.holdDays < 14) return false;
      if (durationFilter === 'CRITICAL' && s.holdDays < 30) return false;
      return true;
    });
  }, [data, course, category, durationFilter]);

  const distribution = React.useMemo(() => {
    const buckets = [
      { range: '0-7d', count: 0 },
      { range: '8-14d', count: 0 },
      { range: '15-30d', count: 0 },
      { range: '31d+', count: 0 },
    ];
    for (const s of filtered) {
      if (s.holdDays <= 7) buckets[0].count += 1;
      else if (s.holdDays <= 14) buckets[1].count += 1;
      else if (s.holdDays <= 30) buckets[2].count += 1;
      else buckets[3].count += 1;
    }
    return buckets;
  }, [filtered]);

  if (isLoading) return <Skeleton className="h-96 w-full rounded-xl" />;
  if (isError || !data) {
    return (
      <Card className="border-rose-200 bg-rose-50/40">
        <CardHeader>
          <CardTitle className="text-rose-700">Failed to load Hold Monitoring</CardTitle>
          <CardDescription>{error instanceof Error ? error.message : 'Error'}</CardDescription>
        </CardHeader>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Hold Monitoring</h1>
        <p className="text-xs text-slate-500">
          Dedicated tracking of currently held students, hold durations, and extended holds (≥14 days)
        </p>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="flex flex-wrap items-center gap-3 p-4">
          <select
            aria-label="Hold duration filter"
            value={durationFilter}
            onChange={(e) => setDurationFilter(e.target.value)}
            className="h-9 rounded-lg border border-slate-200 bg-white px-3 text-xs dark:border-slate-700 dark:bg-slate-900"
          >
            <option value="ALL">All Hold Durations</option>
            <option value="EXTENDED">Extended (≥14 days)</option>
            <option value="CRITICAL">Critical (≥30 days)</option>
          </select>
          <select
            aria-label="Hold course filter"
            value={course}
            onChange={(e) => setCourse(e.target.value)}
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
            aria-label="Hold category filter"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="h-9 rounded-lg border border-slate-200 bg-white px-3 text-xs dark:border-slate-700 dark:bg-slate-900"
          >
            <option value="ALL">All Categories</option>
            <option value="PAP">PAP</option>
            <option value="Upfront">Upfront</option>
          </select>
        </CardContent>
      </Card>

      {/* Distribution Chart */}
      <Card>
        <CardHeader>
          <CardTitle>Hold Duration Distribution ({filtered.length} students)</CardTitle>
          <CardDescription>Breakdown of active hold durations in days</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={distribution}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis dataKey="range" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip />
                <Bar dataKey="count" name="Held Students" fill="#F59E0B" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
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
                  <th className="px-4 py-3">Course / Category</th>
                  <th className="px-4 py-3">Hold Start</th>
                  <th className="px-4 py-3">Duration</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Profile</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filtered.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-8 text-center text-slate-500">
                      No held students match the selected filters.
                    </td>
                  </tr>
                ) : (
                  filtered.map((s) => (
                    <tr key={s.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                      <td className="px-4 py-3">
                        <div className="font-medium">{s.name}</div>
                        <div className="text-[11px] text-slate-500">
                          {s.studentCode ?? s.id.slice(0, 8)} · {s.batchName ?? '—'}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <div>{s.course ?? 'N/A'}</div>
                        <Badge variant="info" className="mt-1">
                          {s.courseCategory}
                        </Badge>
                      </td>
                      <td className="px-4 py-3 tabular-nums text-slate-500">
                        {s.holdStartDate ?? 'N/A'}
                      </td>
                      <td className="px-4 py-3 font-semibold tabular-nums">
                        {s.holdDays} days
                      </td>
                      <td className="px-4 py-3">
                        <Badge variant={s.holdDays >= 30 ? 'critical' : s.isExtended ? 'warning' : 'neutral'}>
                          {s.holdDays >= 30 ? 'Critical Hold' : s.isExtended ? 'Extended Hold' : 'Active Hold'}
                        </Badge>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <Link href={`/students/${s.id}`}>
                          <Button variant="outline" size="sm">
                            View
                          </Button>
                        </Link>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
