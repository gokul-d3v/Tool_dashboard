'use client';

import * as React from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import {
  createColumnHelper,
  flexRender,
  getCoreRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  type SortingState,
  type VisibilityState,
  useReactTable,
} from '@tanstack/react-table';
import {
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  Columns3,
  FilterX,
  Search,
} from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import type { AttentionFlag, CourseCategory, PerformanceCategory, StudentStatus } from '@/types/domain';

export interface StudentRow {
  id: string;
  studentCode: string | null;
  name: string;
  email: string | null;
  mobile: string | null;
  course: string | null;
  domainName: string | null;
  batchName: string | null;
  hubName: string | null;
  courseCategory: CourseCategory;
  enrollmentDate: string | null;
  status: StudentStatus;
  rawStatus: string | null;
  attendancePercentage: number | null;
  examPassPercentage: number | null;
  reviewCompletionPercentage: number | null;
  lastExamDate: string | null;
  lastReviewDate: string | null;
  holdDays: number;
  isOnHold: boolean;
  breakStatus: string;
  breakDays: number;
  performanceCategory: PerformanceCategory;
  attentionCount: number;
  attentionFlags: AttentionFlag[];
  week: number | null;
}

interface StudentsApiResponse {
  totalStudentsInApi: number;
  loadedCount: number;
  courses: string[];
  students: StudentRow[];
}

const columnHelper = createColumnHelper<StudentRow>();

const STATUS_BADGE: Record<StudentStatus, 'positive' | 'warning' | 'info' | 'critical' | 'neutral'> = {
  Active: 'positive',
  'On Hold': 'warning',
  'On Break': 'info',
  Completed: 'positive',
  Dropped: 'critical',
  Unknown: 'neutral',
};

const PERF_BADGE: Record<PerformanceCategory, 'positive' | 'info' | 'neutral' | 'warning' | 'critical'> = {
  Excellent: 'positive',
  Good: 'info',
  Average: 'neutral',
  'Needs Improvement': 'warning',
  Critical: 'critical',
  Unavailable: 'neutral',
};

export function StudentsDirectory() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [search, setSearch] = React.useState(searchParams.get('search') ?? '');
  const [category, setCategory] = React.useState(searchParams.get('category') ?? 'ALL');
  const [course, setCourse] = React.useState(searchParams.get('course') ?? 'ALL');
  const [status, setStatus] = React.useState(searchParams.get('status') ?? 'ALL');
  const [holdFilter, setHoldFilter] = React.useState(searchParams.get('hold') ?? 'ALL');
  const [breakFilter, setBreakFilter] = React.useState(searchParams.get('break') ?? 'ALL');
  const [examFilter, setExamFilter] = React.useState(searchParams.get('exam') ?? 'ALL');
  const [performanceFilter, setPerformanceFilter] = React.useState(searchParams.get('performance') ?? 'ALL');
  const [attentionOnly, setAttentionOnly] = React.useState(searchParams.get('attention') === 'true');
  const [minAttendance, setMinAttendance] = React.useState(searchParams.get('minAttendance') ?? '');

  const [sorting, setSorting] = React.useState<SortingState>([]);
  const [columnVisibility, setColumnVisibility] = React.useState<VisibilityState>({});
  const [showColumnsMenu, setShowColumnsMenu] = React.useState(false);

  const { data, isLoading, isError, error } = useQuery<StudentsApiResponse>({
    queryKey: ['students'],
    queryFn: async () => {
      const res = await fetch('/api/students?limit=300');
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error ?? 'Failed to fetch students');
      }
      return res.json();
    },
  });

  const filteredStudents = React.useMemo(() => {
    if (!data?.students) return [];
    const q = search.trim().toLowerCase();
    const minAttNum = minAttendance !== '' ? Number(minAttendance) : null;

    return data.students.filter((s) => {
      if (q) {
        const matches =
          s.name.toLowerCase().includes(q) ||
          (s.studentCode ?? '').toLowerCase().includes(q) ||
          (s.course ?? '').toLowerCase().includes(q) ||
          (s.batchName ?? '').toLowerCase().includes(q);
        if (!matches) return false;
      }
      if (category !== 'ALL' && s.courseCategory !== category) return false;
      if (course !== 'ALL' && (s.course ?? '').trim() !== course) return false;
      if (status !== 'ALL' && s.status !== status) return false;
      if (holdFilter === 'ON_HOLD' && !s.isOnHold) return false;
      if (holdFilter === 'EXTENDED_HOLD' && s.holdDays < 14) return false;
      if (breakFilter === 'ON_BREAK' && s.breakStatus === 'None') return false;
      if (examFilter === 'PASSED' && (s.examPassPercentage === null || s.examPassPercentage < 50)) return false;
      if (examFilter === 'FAILED' && (s.examPassPercentage === null || s.examPassPercentage >= 50)) return false;
      if (performanceFilter !== 'ALL' && s.performanceCategory !== performanceFilter) return false;
      if (attentionOnly && s.attentionCount === 0) return false;
      if (minAttNum !== null && Number.isFinite(minAttNum)) {
        if (s.attendancePercentage === null || s.attendancePercentage < minAttNum) return false;
      }
      return true;
    });
  }, [
    data,
    search,
    category,
    course,
    status,
    holdFilter,
    breakFilter,
    examFilter,
    performanceFilter,
    attentionOnly,
    minAttendance,
  ]);

  const activeFilterCount = [
    search.trim() !== '',
    category !== 'ALL',
    course !== 'ALL',
    status !== 'ALL',
    holdFilter !== 'ALL',
    breakFilter !== 'ALL',
    examFilter !== 'ALL',
    performanceFilter !== 'ALL',
    attentionOnly,
    minAttendance !== '',
  ].filter(Boolean).length;

  const clearFilters = () => {
    setSearch('');
    setCategory('ALL');
    setCourse('ALL');
    setStatus('ALL');
    setHoldFilter('ALL');
    setBreakFilter('ALL');
    setExamFilter('ALL');
    setPerformanceFilter('ALL');
    setAttentionOnly(false);
    setMinAttendance('');
    router.replace('/students');
  };

  const columns = React.useMemo(
    () => [
      columnHelper.accessor((row) => row.studentCode ?? row.id.slice(0, 8), {
        id: 'studentCode',
        header: 'Student ID',
        cell: (info) => (
          <span className="font-mono text-[11px] text-slate-600 dark:text-slate-400">
            {info.getValue()}
          </span>
        ),
      }),
      columnHelper.accessor('name', {
        header: 'Student Name',
        cell: (info) => (
          <div>
            <div className="font-medium text-slate-900 dark:text-slate-100">
              {info.getValue()}
            </div>
            <div className="text-[11px] text-slate-500">
              {info.row.original.batchName ?? '—'} · {info.row.original.hubName ?? '—'}
            </div>
          </div>
        ),
      }),
      columnHelper.accessor('course', {
        header: 'Course',
        cell: (info) => (
          <span className="text-slate-700 dark:text-slate-300">{info.getValue() ?? 'N/A'}</span>
        ),
      }),
      columnHelper.accessor('courseCategory', {
        header: 'Category',
        cell: (info) => <Badge variant="info">{info.getValue()}</Badge>,
      }),
      columnHelper.accessor('enrollmentDate', {
        header: 'Enrolled',
        cell: (info) => (
          <span className="tabular-nums text-slate-500">
            {info.getValue() ? info.getValue()!.slice(0, 10) : 'N/A'}
          </span>
        ),
      }),
      columnHelper.accessor('status', {
        header: 'Status',
        cell: (info) => (
          <Badge variant={STATUS_BADGE[info.getValue()]}>{info.getValue()}</Badge>
        ),
      }),
      columnHelper.accessor('attendancePercentage', {
        header: 'Attendance %',
        cell: (info) => (
          <span className="tabular-nums">
            {info.getValue() !== null ? `${info.getValue()}%` : 'N/A'}
          </span>
        ),
      }),
      columnHelper.accessor('examPassPercentage', {
        header: 'Exam Status',
        cell: (info) => {
          const val = info.getValue();
          if (val === null) return <span className="text-slate-400">No data</span>;
          return (
            <Badge variant={val >= 50 ? 'positive' : 'critical'}>
              {val}% pass
            </Badge>
          );
        },
      }),
      columnHelper.accessor('lastExamDate', {
        header: 'Last Exam',
        cell: (info) => (
          <span className="tabular-nums text-slate-500">
            {info.getValue() ? info.getValue()!.slice(0, 10) : '—'}
          </span>
        ),
      }),
      columnHelper.accessor('lastReviewDate', {
        header: 'Last Review',
        cell: (info) => (
          <span className="tabular-nums text-slate-500">
            {info.getValue() ? info.getValue()!.slice(0, 10) : '—'}
          </span>
        ),
      }),
      columnHelper.accessor('holdDays', {
        header: 'Hold Days',
        cell: (info) => (
          <span className="tabular-nums">
            {info.getValue() > 0 ? `${info.getValue()}d` : '0d'}
          </span>
        ),
      }),
      columnHelper.accessor('breakStatus', {
        header: 'Break Status',
        cell: (info) => (
          <Badge variant={info.getValue() === 'None' ? 'neutral' : 'warning'}>
            {info.getValue()}
          </Badge>
        ),
      }),
      columnHelper.accessor('performanceCategory', {
        header: 'Performance',
        cell: (info) => (
          <Badge variant={PERF_BADGE[info.getValue()]}>{info.getValue()}</Badge>
        ),
      }),
    ],
    []
  );

  const table = useReactTable({
    data: filteredStudents,
    columns,
    state: { sorting, columnVisibility },
    onSortingChange: setSorting,
    onColumnVisibilityChange: setColumnVisibility,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    initialState: { pagination: { pageSize: 20 } },
  });

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-24 w-full rounded-xl" />
        <Skeleton className="h-96 w-full rounded-xl" />
      </div>
    );
  }

  if (isError || !data) {
    return (
      <Card className="border-rose-200 bg-rose-50/40">
        <CardHeader>
          <CardTitle className="text-rose-700">Failed to load student directory</CardTitle>
          <CardDescription>{error instanceof Error ? error.message : 'Unknown error'}</CardDescription>
        </CardHeader>
      </Card>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Student Management</h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Showing {filteredStudents.length} of {data.loadedCount} loaded students ({data.totalStudentsInApi.toLocaleString()} total in API)
          </p>
        </div>
        <div className="flex items-center gap-2">
          {activeFilterCount > 0 && (
            <Button variant="outline" size="sm" onClick={clearFilters}>
              <FilterX className="h-3.5 w-3.5" />
              Clear filters ({activeFilterCount})
            </Button>
          )}
          <div className="relative">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowColumnsMenu((v) => !v)}
            >
              <Columns3 className="h-3.5 w-3.5" />
              Columns
            </Button>
            {showColumnsMenu && (
              <div className="absolute right-0 z-20 mt-1 w-48 rounded-lg border border-slate-200 bg-white p-2 shadow-lg dark:border-slate-700 dark:bg-slate-900">
                {table.getAllLeafColumns().map((col) => (
                  <label
                    key={col.id}
                    className="flex cursor-pointer items-center gap-2 rounded px-2 py-1 text-xs hover:bg-slate-100 dark:hover:bg-slate-800"
                  >
                    <input
                      type="checkbox"
                      checked={col.getIsVisible()}
                      onChange={col.getToggleVisibilityHandler()}
                    />
                    <span>{typeof col.columnDef.header === 'string' ? col.columnDef.header : col.id}</span>
                  </label>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="grid grid-cols-1 gap-3 p-4 sm:grid-cols-2 md:grid-cols-4 lg:grid-cols-5">
          <div className="relative sm:col-span-2">
            <Search className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, student code, course, batch..."
              className="h-9 w-full rounded-lg border border-slate-200 bg-white pl-8 pr-3 text-xs outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-slate-900"
            />
          </div>

          <select
            aria-label="Category filter"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="h-9 rounded-lg border border-slate-200 bg-white px-2.5 text-xs dark:border-slate-700 dark:bg-slate-900"
          >
            <option value="ALL">All Categories (PAP/Upfront)</option>
            <option value="PAP">PAP</option>
            <option value="Upfront">Upfront</option>
            <option value="Unknown">Other / Unknown</option>
          </select>

          <select
            aria-label="Course filter"
            value={course}
            onChange={(e) => setCourse(e.target.value)}
            className="h-9 rounded-lg border border-slate-200 bg-white px-2.5 text-xs dark:border-slate-700 dark:bg-slate-900"
          >
            <option value="ALL">All Courses</option>
            {data.courses.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>

          <select
            aria-label="Status filter"
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            className="h-9 rounded-lg border border-slate-200 bg-white px-2.5 text-xs dark:border-slate-700 dark:bg-slate-900"
          >
            <option value="ALL">All Statuses</option>
            <option value="Active">Active</option>
            <option value="On Hold">On Hold</option>
            <option value="On Break">On Break</option>
            <option value="Completed">Completed</option>
            <option value="Dropped">Dropped</option>
          </select>

          <select
            aria-label="Hold filter"
            value={holdFilter}
            onChange={(e) => setHoldFilter(e.target.value)}
            className="h-9 rounded-lg border border-slate-200 bg-white px-2.5 text-xs dark:border-slate-700 dark:bg-slate-900"
          >
            <option value="ALL">All Hold States</option>
            <option value="ON_HOLD">Currently on Hold</option>
            <option value="EXTENDED_HOLD">Extended Hold (≥14d)</option>
          </select>

          <select
            aria-label="Break filter"
            value={breakFilter}
            onChange={(e) => setBreakFilter(e.target.value)}
            className="h-9 rounded-lg border border-slate-200 bg-white px-2.5 text-xs dark:border-slate-700 dark:bg-slate-900"
          >
            <option value="ALL">All Break States</option>
            <option value="ON_BREAK">Currently on Break</option>
          </select>

          <select
            aria-label="Exam filter"
            value={examFilter}
            onChange={(e) => setExamFilter(e.target.value)}
            className="h-9 rounded-lg border border-slate-200 bg-white px-2.5 text-xs dark:border-slate-700 dark:bg-slate-900"
          >
            <option value="ALL">All Exam Results</option>
            <option value="PASSED">Pass ≥ 50%</option>
            <option value="FAILED">Fail &lt; 50%</option>
          </select>

          <select
            aria-label="Performance filter"
            value={performanceFilter}
            onChange={(e) => setPerformanceFilter(e.target.value)}
            className="h-9 rounded-lg border border-slate-200 bg-white px-2.5 text-xs dark:border-slate-700 dark:bg-slate-900"
          >
            <option value="ALL">All Performance Tiers</option>
            <option value="Excellent">Excellent</option>
            <option value="Good">Good</option>
            <option value="Average">Average</option>
            <option value="Needs Improvement">Needs Improvement</option>
            <option value="Critical">Critical</option>
          </select>

          <div className="flex items-center gap-2">
            <input
              type="number"
              min={0}
              max={100}
              value={minAttendance}
              onChange={(e) => setMinAttendance(e.target.value)}
              placeholder="Min Att %"
              className="h-9 w-24 rounded-lg border border-slate-200 bg-white px-2.5 text-xs dark:border-slate-700 dark:bg-slate-900"
            />
            <label className="flex cursor-pointer items-center gap-1.5 text-xs text-slate-700 dark:text-slate-300">
              <input
                type="checkbox"
                checked={attentionOnly}
                onChange={(e) => setAttentionOnly(e.target.checked)}
              />
              Flagged only
            </label>
          </div>
        </CardContent>
      </Card>

      {/* Data Table */}
      <Card>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-400">
                {table.getHeaderGroups().map((headerGroup) => (
                  <tr key={headerGroup.id}>
                    {headerGroup.headers.map((header) => (
                      <th key={header.id} className="whitespace-nowrap px-3.5 py-3">
                        <button
                          type="button"
                          onClick={header.column.getToggleSortingHandler()}
                          className="inline-flex items-center gap-1 hover:text-slate-900 dark:hover:text-slate-100"
                        >
                          {flexRender(header.column.columnDef.header, header.getContext())}
                          <ArrowUpDown className="h-3 w-3 opacity-50" />
                        </button>
                      </th>
                    ))}
                  </tr>
                ))}
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {table.getRowModel().rows.length === 0 ? (
                  <tr>
                    <td
                      colSpan={columns.length}
                      className="px-4 py-10 text-center text-slate-500"
                    >
                      No students match the current filters.
                    </td>
                  </tr>
                ) : (
                  table.getRowModel().rows.map((row) => (
                    <tr
                      key={row.id}
                      onClick={() => router.push(`/students/${row.original.id}`)}
                      className="cursor-pointer hover:bg-blue-50/40 dark:hover:bg-slate-800/60"
                    >
                      {row.getVisibleCells().map((cell) => (
                        <td key={cell.id} className="whitespace-nowrap px-3.5 py-3">
                          {flexRender(cell.column.columnDef.cell, cell.getContext())}
                        </td>
                      ))}
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
          {/* Pagination */}
          <div className="flex items-center justify-between border-t border-slate-200 px-4 py-3 text-xs text-slate-500 dark:border-slate-800">
            <div>
              Page {table.getState().pagination.pageIndex + 1} of{' '}
              {Math.max(1, table.getPageCount())}
            </div>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => table.previousPage()}
                disabled={!table.getCanPreviousPage()}
              >
                <ChevronLeft className="h-3.5 w-3.5" />
                Prev
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => table.nextPage()}
                disabled={!table.getCanNextPage()}
              >
                Next
                <ChevronRight className="h-3.5 w-3.5" />
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
