import { format, isValid, parseISO } from 'date-fns';
import type { EnrichedStudent } from './brototype-api';
import type { RawHub, RawReview } from '@/lib/validations/brototype';
import type { AttentionPriority, CourseCategory, PerformanceCategory, StudentStatus } from '@/types/domain';

export interface OverviewMetrics {
  kpis: {
    totalStudents: number;
    activeStudents: number;
    papStudents: number;
    upfrontStudents: number;
    onHoldStudents: number;
    onBreakStudents: number;
    attentionRequired: number;
    avgAttendanceRate: number | null;
    overallExamPassRate: number | null;
    pendingReviews: number;
  };
  performanceDistribution: Array<{ category: PerformanceCategory; count: number }>;
  papVsUpfront: Array<{
    metric: string;
    pap: number | null;
    upfront: number | null;
    unit: 'count' | 'percent';
  }>;
  monthlyTrends: Array<{
    month: string;
    examPassRate: number | null;
    reviewCompletionRate: number | null;
    totalReviews: number;
  }>;
  statusDistribution: Array<{ status: StudentStatus; count: number }>;
  examinationAnalytics: {
    totalAttended: number;
    passed: number;
    failed: number;
    pending: number;
    noRecentExamCount: number;
  };
  attendanceAnalytics: {
    excellent: number;
    moderate: number;
    poor: number;
    unavailable: number;
  };
  attentionList: Array<{
    studentId: string;
    studentName: string;
    studentCode: string | null;
    course: string | null;
    courseCategory: CourseCategory;
    lastActivityDate: string | null;
    highestPriority: AttentionPriority;
    flags: EnrichedStudent['attentionFlags'];
  }>;
  hubSummary: Array<{
    name: string;
    location: string | null;
    activeStudents: number;
    onHold: number;
    papStudents: number;
    upfrontStudents: number;
    placed: number;
  }>;
}

function round1(val: number): number {
  return Math.round(val * 10) / 10;
}

function avgOrNull(values: Array<number | null>): number | null {
  const valid = values.filter((v): v is number => v !== null && Number.isFinite(v));
  if (valid.length === 0) return null;
  return round1(valid.reduce((a, b) => a + b, 0) / valid.length);
}

const PRIORITY_WEIGHT: Record<AttentionPriority, number> = {
  Critical: 3,
  High: 2,
  Medium: 1,
};

export function buildOverviewMetrics(params: {
  totalStudentsInApi: number;
  students: EnrichedStudent[];
  reviews: RawReview[];
  hubs: RawHub[];
}): OverviewMetrics {
  const { totalStudentsInApi, students, reviews, hubs } = params;

  // Global hub totals when available
  const hubTotals = hubs.reduce(
    (acc, h) => ({
      active: acc.active + (h.activeStudents ?? 0),
      onHold: acc.onHold + (h.onHold ?? 0),
      pap: acc.pap + (h.papStudents ?? 0),
      upfront: acc.upfront + (h.upfrontStudents ?? 0),
    }),
    { active: 0, onHold: 0, pap: 0, upfront: 0 }
  );

  const sampleActive = students.filter((s) => s.domain.status === 'Active').length;
  const samplePap = students.filter((s) => s.domain.courseCategory === 'PAP').length;
  const sampleUpfront = students.filter((s) => s.domain.courseCategory === 'Upfront').length;
  const sampleHold = students.filter((s) => s.domain.status === 'On Hold').length;
  const sampleBreak = students.filter((s) => s.domain.status === 'On Break').length;

  const flaggedStudents = students.filter((s) => s.attentionFlags.length > 0);
  const avgAttendanceRate = avgOrNull(students.map((s) => s.attendancePercentage));

  // Exam & Review aggregates from /review
  const passedReviews = reviews.filter((r) => (r.status ?? '').toLowerCase() === 'passed').length;
  const failedReviews = reviews.filter((r) => {
    const st = (r.status ?? '').toLowerCase();
    return st === 'failed' || st === 'absent';
  }).length;
  const pendingReviews = reviews.filter((r) => !r.status || r.status.toLowerCase() === 'pending').length;
  const completedReviews = passedReviews + failedReviews;
  const overallExamPassRate =
    completedReviews > 0 ? round1((passedReviews / completedReviews) * 100) : null;

  // Performance distribution
  const perfCategories: PerformanceCategory[] = [
    'Excellent',
    'Good',
    'Average',
    'Needs Improvement',
    'Critical',
    'Unavailable',
  ];
  const performanceDistribution = perfCategories.map((category) => ({
    category,
    count: students.filter((s) => s.performanceCategory === category).length,
  }));

  // Status distribution
  const statuses: StudentStatus[] = ['Active', 'On Hold', 'On Break', 'Completed', 'Dropped'];
  const statusDistribution = statuses.map((status) => ({
    status,
    count: students.filter((s) => s.domain.status === status).length,
  }));

  // PAP vs Upfront comparison
  const papGroup = students.filter((s) => s.domain.courseCategory === 'PAP');
  const upfrontGroup = students.filter((s) => s.domain.courseCategory === 'Upfront');

  const computeGroupStats = (group: EnrichedStudent[]) => {
    const total = group.length;
    const active = group.filter((s) => s.domain.status === 'Active').length;
    const holdPct = total > 0 ? round1((group.filter((s) => s.domain.status === 'On Hold').length / total) * 100) : null;
    const passPct = avgOrNull(group.map((s) => s.examPassPercentage));
    const failPct = passPct !== null ? round1(100 - passPct) : null;
    const avgAtt = avgOrNull(group.map((s) => s.attendancePercentage));
    const revPct = avgOrNull(group.map((s) => s.reviewCompletionPercentage));
    return { total, active, passPct, failPct, avgAtt, holdPct, revPct };
  };

  const papStats = computeGroupStats(papGroup);
  const upfrontStats = computeGroupStats(upfrontGroup);

  const papVsUpfront: OverviewMetrics['papVsUpfront'] = [
    { metric: 'Total (Hubs)', pap: hubTotals.pap || papStats.total, upfront: hubTotals.upfront || upfrontStats.total, unit: 'count' },
    { metric: 'Sample Active', pap: papStats.active, upfront: upfrontStats.active, unit: 'count' },
    { metric: 'Pass %', pap: papStats.passPct, upfront: upfrontStats.passPct, unit: 'percent' },
    { metric: 'Fail %', pap: papStats.failPct, upfront: upfrontStats.failPct, unit: 'percent' },
    { metric: 'Attendance %', pap: papStats.avgAtt, upfront: upfrontStats.avgAtt, unit: 'percent' },
    { metric: 'Hold %', pap: papStats.holdPct, upfront: upfrontStats.holdPct, unit: 'percent' },
    { metric: 'Review Completion %', pap: papStats.revPct, upfront: upfrontStats.revPct, unit: 'percent' },
  ];

  // Monthly trends from /review
  const monthBuckets = new Map<string, { passed: number; failed: number; completed: number; total: number }>();
  for (const r of reviews) {
    const rawDate = r.reviewTime ?? r.startTime ?? r.scheduledOn;
    if (!rawDate) continue;
    const parsed = parseISO(rawDate);
    if (!isValid(parsed)) continue;
    const key = format(parsed, 'yyyy-MM');
    const bucket = monthBuckets.get(key) ?? { passed: 0, failed: 0, completed: 0, total: 0 };
    bucket.total += 1;
    const st = (r.status ?? '').toLowerCase();
    if (st === 'passed') {
      bucket.passed += 1;
      bucket.completed += 1;
    } else if (st === 'failed' || st === 'absent') {
      bucket.failed += 1;
      bucket.completed += 1;
    }
    monthBuckets.set(key, bucket);
  }

  const monthlyTrends = Array.from(monthBuckets.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .slice(-8)
    .map(([month, b]) => ({
      month,
      examPassRate: b.completed > 0 ? round1((b.passed / b.completed) * 100) : null,
      reviewCompletionRate: b.total > 0 ? round1((b.completed / b.total) * 100) : null,
      totalReviews: b.total,
    }));

  // Attendance distribution
  const attendanceAnalytics = {
    excellent: students.filter((s) => s.attendancePercentage !== null && s.attendancePercentage >= 85).length,
    moderate: students.filter(
      (s) => s.attendancePercentage !== null && s.attendancePercentage >= 65 && s.attendancePercentage < 85
    ).length,
    poor: students.filter((s) => s.attendancePercentage !== null && s.attendancePercentage < 65).length,
    unavailable: students.filter((s) => s.attendancePercentage === null).length,
  };

  // Attention list sorted by priority
  const attentionList = flaggedStudents
    .map((s) => {
      const highestPriority = s.attentionFlags.reduce<AttentionPriority>((best, f) => {
        return PRIORITY_WEIGHT[f.priority] > PRIORITY_WEIGHT[best] ? f.priority : best;
      }, 'Medium');
      return {
        studentId: s.domain.id,
        studentName: s.domain.name,
        studentCode: s.raw.studentCode ?? null,
        course: s.domain.course,
        courseCategory: s.domain.courseCategory,
        lastActivityDate: s.domain.lastActivityDate,
        highestPriority,
        flags: s.attentionFlags,
      };
    })
    .sort((a, b) => PRIORITY_WEIGHT[b.highestPriority] - PRIORITY_WEIGHT[a.highestPriority]);

  const noRecentExamCount = students.filter((s) =>
    s.attentionFlags.some((f) => f.ruleId === 'NO_RECENT_EXAM')
  ).length;

  return {
    kpis: {
      totalStudents: totalStudentsInApi,
      activeStudents: hubTotals.active || sampleActive,
      papStudents: hubTotals.pap || samplePap,
      upfrontStudents: hubTotals.upfront || sampleUpfront,
      onHoldStudents: hubTotals.onHold || sampleHold,
      onBreakStudents: sampleBreak,
      attentionRequired: flaggedStudents.length,
      avgAttendanceRate,
      overallExamPassRate,
      pendingReviews,
    },
    performanceDistribution,
    papVsUpfront,
    monthlyTrends,
    statusDistribution,
    examinationAnalytics: {
      totalAttended: completedReviews,
      passed: passedReviews,
      failed: failedReviews,
      pending: pendingReviews,
      noRecentExamCount,
    },
    attendanceAnalytics,
    attentionList,
    hubSummary: hubs
      .filter((h) => h.totalStudents > 0)
      .map((h) => ({
        name: h.name,
        location: h.location ?? null,
        activeStudents: h.activeStudents ?? 0,
        onHold: h.onHold ?? 0,
        papStudents: h.papStudents ?? 0,
        upfrontStudents: h.upfrontStudents ?? 0,
        placed: h.placed ?? 0,
      })),
  };
}
