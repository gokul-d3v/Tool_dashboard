'use client';

import * as React from 'react';
import { useQuery } from '@tanstack/react-query';
import { Download, FileSpreadsheet, FileText } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import {
  downloadCsv,
  downloadPdf,
  downloadXlsx,
  type ReportRow,
} from '@/services/report-export';
import type { OverviewMetrics } from '@/services/analytics';

const REPORT_TYPES = [
  { id: 'overall', label: 'Overall Student Performance Report' },
  { id: 'pap', label: 'PAP Student Report' },
  { id: 'upfront', label: 'Upfront Student Report' },
  { id: 'hold', label: 'Hold Students Report' },
  { id: 'break', label: 'Break Students Report' },
  { id: 'exam', label: 'Examination Performance Report' },
  { id: 'attendance', label: 'Attendance Report' },
  { id: 'review', label: 'Review Status Report' },
  { id: 'individual', label: 'Individual Student Report' },
] as const;

interface ReportApiResponse {
  generatedAt: string;
  appliedFilters: {
    course: string;
    category: string;
    status: string;
  };
  summary: OverviewMetrics;
  rows: ReportRow[];
  courses: string[];
}

export default function ReportsPage() {
  const [reportType, setReportType] = React.useState<string>('overall');
  const [course, setCourse] = React.useState<string>('');
  const [category, setCategory] = React.useState<string>('');
  const [status, setStatus] = React.useState<string>('');
  const [dateFrom, setDateFrom] = React.useState<string>('');
  const [dateTo, setDateTo] = React.useState<string>('');
  const [selectedStudentId, setSelectedStudentId] = React.useState<string>('');

  const effectiveCategory =
    reportType === 'pap' ? 'PAP' : reportType === 'upfront' ? 'Upfront' : category;
  const effectiveStatus =
    reportType === 'hold' ? 'On Hold' : reportType === 'break' ? 'On Break' : status;

  const { data, isLoading, isError, error } = useQuery<ReportApiResponse>({
    queryKey: ['reports', course, effectiveCategory, effectiveStatus],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (course) params.set('course', course);
      if (effectiveCategory) params.set('category', effectiveCategory);
      if (effectiveStatus) params.set('status', effectiveStatus);
      const res = await fetch(`/api/reports?${params.toString()}`);
      if (!res.ok) throw new Error('Failed to generate report data');
      return res.json();
    },
  });

  const filteredRows = React.useMemo(() => {
    if (!data?.rows) return [];
    return data.rows.filter((r) => {
      if (reportType === 'individual' && selectedStudentId && r.id !== selectedStudentId) {
        return false;
      }
      if (dateFrom && r.enrollmentDate && r.enrollmentDate.slice(0, 10) < dateFrom) {
        return false;
      }
      if (dateTo && r.enrollmentDate && r.enrollmentDate.slice(0, 10) > dateTo) {
        return false;
      }
      return true;
    });
  }, [data, reportType, selectedStudentId, dateFrom, dateTo]);

  const reportTitle =
    REPORT_TYPES.find((t) => t.id === reportType)?.label ?? 'Student Operations Report';

  const metadata = {
    reportTitle,
    generatedAt: data?.generatedAt ?? '',
    appliedFilters: {
      course: course || 'All',
      category: effectiveCategory || 'All',
      status: effectiveStatus || 'All',
      dateFrom,
      dateTo,
    },
  };

  if (isLoading) return <Skeleton className="h-96 w-full rounded-xl" />;
  if (isError || !data) {
    return (
      <Card className="border-rose-200 bg-rose-50/40">
        <CardHeader>
          <CardTitle className="text-rose-700">Failed to load Report Module</CardTitle>
          <CardDescription>{error instanceof Error ? error.message : 'Error'}</CardDescription>
        </CardHeader>
      </Card>
    );
  }

  const filename = `academicops-${reportType}-report-${data.generatedAt.slice(0, 10)}`;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Report Generation System</h1>
          <p className="text-xs text-slate-500">
            Configure filters, preview summary statistics, and export full filtered datasets
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => downloadCsv(filteredRows, filename)}
            disabled={filteredRows.length === 0}
          >
            <Download className="h-3.5 w-3.5" />
            Export CSV
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => downloadXlsx(filteredRows, metadata, filename)}
            disabled={filteredRows.length === 0}
          >
            <FileSpreadsheet className="h-3.5 w-3.5" />
            Export Excel
          </Button>
          <Button
            size="sm"
            onClick={() => downloadPdf(filteredRows, metadata, filename)}
            disabled={filteredRows.length === 0}
          >
            <FileText className="h-3.5 w-3.5" />
            Export PDF
          </Button>
        </div>
      </div>

      {/* Report Configuration */}
      <Card>
        <CardHeader>
          <CardTitle>Report Configuration</CardTitle>
          <CardDescription>Select report type and operational filters</CardDescription>
        </CardHeader>
        <CardContent className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <label className="mb-1 block text-[11px] font-medium text-slate-500">
              Report Type
            </label>
            <select
              aria-label="Report Type"
              value={reportType}
              onChange={(e) => setReportType(e.target.value)}
              className="h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-xs dark:border-slate-700 dark:bg-slate-900"
            >
              {REPORT_TYPES.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-[11px] font-medium text-slate-500">Course</label>
            <select
              aria-label="Course Filter"
              value={course}
              onChange={(e) => setCourse(e.target.value)}
              className="h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-xs dark:border-slate-700 dark:bg-slate-900"
            >
              <option value="">All Courses</option>
              {data.courses.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-[11px] font-medium text-slate-500">
              PAP / Upfront
            </label>
            <select
              aria-label="Category Filter"
              value={effectiveCategory}
              disabled={reportType === 'pap' || reportType === 'upfront'}
              onChange={(e) => setCategory(e.target.value)}
              className="h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-xs disabled:opacity-60 dark:border-slate-700 dark:bg-slate-900"
            >
              <option value="">All Categories</option>
              <option value="PAP">PAP</option>
              <option value="Upfront">Upfront</option>
            </select>
          </div>

          <div>
            <label className="mb-1 block text-[11px] font-medium text-slate-500">
              Student Status
            </label>
            <select
              aria-label="Status Filter"
              value={effectiveStatus}
              disabled={reportType === 'hold' || reportType === 'break'}
              onChange={(e) => setStatus(e.target.value)}
              className="h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-xs disabled:opacity-60 dark:border-slate-700 dark:bg-slate-900"
            >
              <option value="">All Statuses</option>
              <option value="Active">Active</option>
              <option value="On Hold">On Hold</option>
              <option value="On Break">On Break</option>
              <option value="Completed">Completed</option>
              <option value="Dropped">Dropped</option>
            </select>
          </div>

          <div>
            <label className="mb-1 block text-[11px] font-medium text-slate-500">
              Enrolled From
            </label>
            <input
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              className="h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-xs dark:border-slate-700 dark:bg-slate-900"
            />
          </div>

          <div>
            <label className="mb-1 block text-[11px] font-medium text-slate-500">
              Enrolled To
            </label>
            <input
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              className="h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-xs dark:border-slate-700 dark:bg-slate-900"
            />
          </div>

          {reportType === 'individual' && (
            <div className="sm:col-span-2 lg:col-span-3">
              <label className="mb-1 block text-[11px] font-medium text-slate-500">
                Select Student
              </label>
              <select
                value={selectedStudentId}
                onChange={(e) => setSelectedStudentId(e.target.value)}
                className="h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-xs dark:border-slate-700 dark:bg-slate-900"
              >
                <option value="">All Loaded Students</option>
                {data.rows.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.name} ({r.studentCode || r.id.slice(0, 8)})
                  </option>
                ))}
              </select>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Report Preview */}
      <Card>
        <CardHeader className="border-b border-slate-100 dark:border-slate-800">
          <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
            <div>
              <CardTitle>{reportTitle} — Preview</CardTitle>
              <CardDescription>
                Generated {new Date(metadata.generatedAt).toLocaleString()} · Filters: Course=
                {metadata.appliedFilters.course}, Category={metadata.appliedFilters.category}, Status=
                {metadata.appliedFilters.status}
              </CardDescription>
            </div>
            <Badge variant="info">{filteredRows.length} records in export</Badge>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <div className="max-h-[460px] overflow-auto">
            <table className="w-full text-left text-xs">
              <thead className="sticky top-0 border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase text-slate-500 dark:border-slate-800 dark:bg-slate-900">
                <tr>
                  <th className="px-4 py-2.5">Student ID</th>
                  <th className="px-4 py-2.5">Name</th>
                  <th className="px-4 py-2.5">Course</th>
                  <th className="px-4 py-2.5">Category</th>
                  <th className="px-4 py-2.5">Status</th>
                  <th className="px-4 py-2.5">Attendance %</th>
                  <th className="px-4 py-2.5">Exam Pass %</th>
                  <th className="px-4 py-2.5">Hold Days</th>
                  <th className="px-4 py-2.5">Performance</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filteredRows.slice(0, 50).map((r) => (
                  <tr key={r.id}>
                    <td className="px-4 py-2.5 font-mono text-[11px]">{r.studentCode || r.id.slice(0, 8)}</td>
                    <td className="px-4 py-2.5 font-medium">{r.name}</td>
                    <td className="px-4 py-2.5">{r.course}</td>
                    <td className="px-4 py-2.5">{r.courseCategory}</td>
                    <td className="px-4 py-2.5">{r.status}</td>
                    <td className="px-4 py-2.5 tabular-nums">
                      {r.attendancePercentage !== null ? `${r.attendancePercentage}%` : 'N/A'}
                    </td>
                    <td className="px-4 py-2.5 tabular-nums">
                      {r.examPassPercentage !== null ? `${r.examPassPercentage}%` : 'N/A'}
                    </td>
                    <td className="px-4 py-2.5 tabular-nums">{r.holdDays}d</td>
                    <td className="px-4 py-2.5">{r.performanceCategory}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
