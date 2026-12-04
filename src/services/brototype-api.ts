import { format, parseISO, isValid, subDays } from 'date-fns';
import { ApiClient } from '@/lib/api/client';
import { getBrototypeAuthHeaders } from '@/lib/api/auth';
import { getServerEnv } from '@/lib/validations/env';
import {
  attendanceRequestsResponseSchema,
  breaksResponseSchema,
  coursesResponseSchema,
  domainOverallStatsResponseSchema,
  domainWiseAnalyticsResponseSchema,
  heldHistoryResponseSchema,
  hubsResponseSchema,
  reviewsResponseSchema,
  studentDetailResponseSchema,
  studentReviewCountsSchema,
  studentsResponseSchema,
  type RawBreak,
  type RawReview,
  type RawStudent,
} from '@/lib/validations/brototype';
import type {
  AttentionFlag,
  BreakRecord,
  CourseCategory,
  ExaminationRecord,
  HoldRecord,
  PerformanceCategory,
  ReviewRecord,
  StudentRecord,
  StudentStatus,
} from '@/types/domain';
import {
  calculateAttendancePercentage,
  calculateBreakDays,
  calculateExamPassPercentage,
  calculateHoldDays,
  calculateReviewCompletionPercentage,
  categorizePerformance,
  getMostRecentDate,
} from './calculations';
import { DEFAULT_ATTENTION_THRESHOLDS, evaluateStudentAttention } from './attention';

function createServerClient(): ApiClient {
  const env = getServerEnv();
  return new ApiClient({
    baseUrl: env.API_BASE_URL,
    timeoutMs: env.API_TIMEOUT,
    getAuthHeaders: getBrototypeAuthHeaders,
  });
}

export function mapCourseCategory(paymentMethod: string | null | undefined): CourseCategory {
  if (!paymentMethod) return 'Unknown';
  const normalized = paymentMethod.trim().toLowerCase();
  if (normalized === 'pap' || normalized.includes('pap')) return 'PAP';
  if (normalized === 'upfront' || normalized.includes('upfront')) return 'Upfront';
  return 'Unknown';
}

export function mapStudentStatus(raw: RawStudent): StudentStatus {
  if (raw.isOnHold) return 'On Hold';
  if (raw.isStudentOnBreak) return 'On Break';
  const s = (raw.status ?? '').trim().toLowerCase();
  if (s === 'ongoing' || s === 'active' || raw.isActive === true) return 'Active';
  if (s === 'placed' || s === 'completed' || s === 'passed') return 'Completed';
  if (s === 'quit' || s === 'terminated' || s === 'dropped' || raw.isSuspended) return 'Dropped';
  return 'Unknown';
}

function mapReviewStatus(rawStatus: string | null | undefined): 'Passed' | 'Failed' | 'Pending' | 'Cancelled' {
  const s = (rawStatus ?? '').trim().toLowerCase();
  if (s === 'passed' || s === 'pass' || s === 'completed') return 'Passed';
  if (s === 'failed' || s === 'fail' || s === 'absent') return 'Failed';
  if (s === 'cancelled' || s === 'canceled') return 'Cancelled';
  return 'Pending';
}

function isExamType(review: RawReview): boolean {
  const rt = (review.reviewType ?? '').toLowerCase();
  const st = (review.specialType ?? '').toLowerCase();
  return (
    rt.includes('foundation') ||
    rt.includes('toi') ||
    rt.includes('exam') ||
    rt.includes('test') ||
    st.includes('technical') ||
    st.includes('foundation') ||
    st.includes('toi')
  );
}

export function mapRawBreak(b: RawBreak, referenceDate = new Date()): BreakRecord {
  const startDate = b.startDate ?? '';
  const expectedReturnDate = b.endDate ?? null;
  const actualReturnDate = b.releasedOn ?? null;
  const isReleased = b.status === 1 || Boolean(actualReturnDate);

  let status: BreakRecord['status'] = 'Active';
  if (isReleased) {
    status = 'Completed';
  } else if (expectedReturnDate) {
    const parsedEnd = parseISO(expectedReturnDate);
    if (isValid(parsedEnd) && parsedEnd.getTime() < referenceDate.getTime()) {
      status = 'Overdue';
    }
  }

  return {
    id: b.studentBreakId ?? b.id ?? `${b.studentId}-${startDate}`,
    startDate,
    expectedReturnDate,
    actualReturnDate,
    reason: b.breakReason || b.remarks || null,
    status,
  };
}

export function mapRawReviewToExam(r: RawReview, idx: number): ExaminationRecord {
  return {
    id: r.id ?? r.reviewId ?? `exam-${idx}`,
    title: [r.reviewType, r.specialType].filter(Boolean).join(' · ') || 'Examination',
    examDate: r.reviewTime ?? r.startTime ?? r.scheduledOn ?? null,
    score: null,
    maxScore: null,
    status: mapReviewStatus(r.status),
  };
}

export function mapRawReviewToReview(r: RawReview, idx: number): ReviewRecord {
  const rawStatus = (r.status ?? '').trim().toLowerCase();
  let status: ReviewRecord['status'] = 'Pending';
  if (rawStatus === 'passed' || rawStatus === 'failed' || rawStatus === 'completed') {
    status = 'Completed';
  } else if (rawStatus === 'absent' || rawStatus === 'missed') {
    status = 'Missed';
  } else if (rawStatus === 'cancelled' || rawStatus === 'canceled') {
    status = 'Cancelled';
  }

  return {
    id: r.id ?? r.reviewId ?? `rev-${idx}`,
    title: [r.reviewType, r.specialType, r.week ? `Week ${r.week}` : null]
      .filter(Boolean)
      .join(' · ') || 'Review',
    scheduledDate: r.scheduledOn ?? r.startTime ?? null,
    completedDate: r.reviewTime ?? null,
    status,
  };
}

export function transformStudent(
  raw: RawStudent,
  breaksForStudent: BreakRecord[] = [],
  reviewsForStudent: RawReview[] = [],
  referenceDate = new Date()
): StudentRecord {
  const holds: HoldRecord[] = [];
  if (raw.isOnHold) {
    const days = raw.daysSinceHold ?? 0;
    const startDate = format(subDays(referenceDate, Math.max(0, days)), 'yyyy-MM-dd');
    holds.push({
      id: `active-hold-${raw.id}`,
      startDate,
      endDate: null,
      expectedReturnDate: null,
      reason: null,
      status: 'Active',
    });
  }

  const examinations: ExaminationRecord[] = [];
  const reviews: ReviewRecord[] = [];

  reviewsForStudent.forEach((r, idx) => {
    if (isExamType(r)) {
      examinations.push(mapRawReviewToExam(r, idx));
    }
    reviews.push(mapRawReviewToReview(r, idx));
  });

  // Derive review-presence % if repAbsLimit and repeatAbsentReviews are present
  const repAbs = raw.repeatAbsentReviews !== null && raw.repeatAbsentReviews !== undefined
    ? Number(raw.repeatAbsentReviews)
    : null;
  const repLimit = raw.repAbsLimit ?? null;
  const attendance =
    repAbs !== null && Number.isFinite(repAbs) && repLimit !== null && repLimit > 0
      ? {
          attendedSessions: Math.max(0, repLimit - repAbs),
          totalExpectedSessions: repLimit,
          percentage: null,
        }
      : {
          attendedSessions: null,
          totalExpectedSessions: null,
          percentage: null,
        };

  const lastActivityDate = getMostRecentDate([
    ...examinations.map((e) => e.examDate),
    ...reviews.map((r) => r.completedDate ?? r.scheduledDate),
    raw.admissionDate,
    raw.createdOn,
  ]);

  return {
    id: raw.id,
    name: raw.name,
    course: raw.course?.trim() || raw.domainName?.trim() || null,
    courseCategory: mapCourseCategory(raw.paymentMethod),
    enrollmentDate: raw.admissionDate ?? raw.createdOn ?? null,
    expectedCompletionDate: null,
    status: mapStudentStatus(raw),
    attendance,
    examinations,
    reviews,
    holds,
    breaks: breaksForStudent,
    lastActivityDate,
  };
}

export interface EnrichedStudent {
  raw: RawStudent;
  domain: StudentRecord;
  attendancePercentage: number | null;
  examPassPercentage: number | null;
  reviewCompletionPercentage: number | null;
  holdDays: number;
  breakDays: number;
  performanceCategory: PerformanceCategory;
  lastExamDate: string | null;
  lastReviewDate: string | null;
  attentionFlags: AttentionFlag[];
}

export function enrichStudent(student: StudentRecord, raw: RawStudent, refDate = new Date()): EnrichedStudent {
  const attendancePercentage = calculateAttendancePercentage(student.attendance);
  const examPassPercentage = calculateExamPassPercentage(student.examinations);
  const reviewCompletionPercentage = calculateReviewCompletionPercentage(student.reviews);

  const activeHold = student.holds.find((h) => h.status === 'Active');
  const holdDays = activeHold
    ? (calculateHoldDays(activeHold, refDate) ?? raw.daysSinceHold ?? 0)
    : (raw.daysSinceHold ?? 0);

  const activeBreak = student.breaks.find((b) => b.status === 'Active' || b.status === 'Overdue');
  const breakDays = activeBreak ? (calculateBreakDays(activeBreak, refDate) ?? 0) : 0;

  const performanceCategory = categorizePerformance(examPassPercentage, attendancePercentage);
  const lastExamDate = getMostRecentDate(student.examinations.map((e) => e.examDate));
  const lastReviewDate = getMostRecentDate(
    student.reviews.map((r) => r.completedDate ?? r.scheduledDate)
  );
  const attentionFlags = evaluateStudentAttention(student, DEFAULT_ATTENTION_THRESHOLDS, refDate);

  return {
    raw,
    domain: student,
    attendancePercentage,
    examPassPercentage,
    reviewCompletionPercentage,
    holdDays,
    breakDays,
    performanceCategory,
    lastExamDate,
    lastReviewDate,
    attentionFlags,
  };
}

export async function fetchOperationalDataset(sampleSize = 200) {
  const client = createServerClient();
  const revalidateOpt = { next: { revalidate: 60 } };

  const [
    studentsRes,
    coursesRes,
    breaksRes,
    reviewsRes,
    hubsRes,
    domainStatsRes,
    domainAnalyticsRes,
    attendanceReqRes,
  ] = await Promise.all([
    client.request({
      path: '/student',
      query: { offset: 0, pageSize: sampleSize },
      schema: studentsResponseSchema,
      ...revalidateOpt,
    }),
    client.request({
      path: '/course',
      query: { offset: 0, pageSize: 20 },
      schema: coursesResponseSchema,
      ...revalidateOpt,
    }),
    client.request({
      path: '/student-break',
      query: { offset: 0, pageSize: 200 },
      schema: breaksResponseSchema,
      ...revalidateOpt,
    }),
    client.request({
      path: '/review',
      query: { offset: 0, pageSize: 250 },
      schema: reviewsResponseSchema,
      ...revalidateOpt,
    }),
    client.request({
      path: '/hub',
      schema: hubsResponseSchema,
      ...revalidateOpt,
    }),
    client.request({
      path: '/domain/overall-stats',
      schema: domainOverallStatsResponseSchema,
      ...revalidateOpt,
    }),
    client.request({
      path: '/domain/domain-wise-analytics',
      schema: domainWiseAnalyticsResponseSchema,
      ...revalidateOpt,
    }),
    client.request({
      path: '/student/attendance/requests',
      query: { offset: 0, pageSize: 50 },
      schema: attendanceRequestsResponseSchema,
      ...revalidateOpt,
    }),
  ]);

  const refDate = new Date();
  const breaksByStudent = new Map<string, BreakRecord[]>();
  for (const b of breaksRes.data) {
    const mapped = mapRawBreak(b, refDate);
    const list = breaksByStudent.get(b.studentId) ?? [];
    list.push(mapped);
    breaksByStudent.set(b.studentId, list);
  }

  const reviewsByStudent = new Map<string, RawReview[]>();
  for (const r of reviewsRes.data) {
    if (!r.studentId) continue;
    const list = reviewsByStudent.get(r.studentId) ?? [];
    list.push(r);
    reviewsByStudent.set(r.studentId, list);
  }

  const enrichedStudents = studentsRes.data.map((raw) => {
    const domain = transformStudent(
      raw,
      breaksByStudent.get(raw.id) ?? [],
      reviewsByStudent.get(raw.id) ?? [],
      refDate
    );
    return enrichStudent(domain, raw, refDate);
  });

  return {
    totalStudentsInApi: Number(studentsRes.totalCount ?? studentsRes.data.length),
    students: enrichedStudents,
    courses: coursesRes.data,
    breaks: breaksRes.data.map((b) => ({ raw: b, mapped: mapRawBreak(b, refDate) })),
    reviews: reviewsRes.data,
    hubs: hubsRes.data,
    domainOverallStats: domainStatsRes.data[0] ?? null,
    domainAnalytics: domainAnalyticsRes.data,
    attendanceRequests: attendanceReqRes,
  };
}

export async function fetchStudentProfile(studentId: string) {
  const client = createServerClient();
  const revalidateOpt = { next: { revalidate: 30 } };

  const [
    studentRes,
    detailRes,
    reviewCountsRes,
    reviewsRes,
    breaksRes,
    heldHistoryRes,
  ] = await Promise.all([
    client.request({
      path: '/student',
      query: { studentId },
      schema: studentsResponseSchema,
      ...revalidateOpt,
    }),
    client
      .request({
        path: '/student/details',
        query: { studentId },
        schema: studentDetailResponseSchema,
        ...revalidateOpt,
      })
      .catch(() => null),
    client
      .request({
        path: '/student/student-review-counts',
        query: { studentId },
        schema: studentReviewCountsSchema,
        ...revalidateOpt,
      })
      .catch(() => null),
    client
      .request({
        path: '/review/student-reviews',
        query: { studentId, offset: 0, pageSize: 100 },
        schema: reviewsResponseSchema,
        ...revalidateOpt,
      })
      .catch(() => ({ data: [], totalCount: 0 })),
    client
      .request({
        path: '/student-break/history',
        query: { studentId, status: 0 },
        schema: breaksResponseSchema,
        ...revalidateOpt,
      })
      .catch(() => ({ data: [], totalCount: 0 })),
    client
      .request({
        path: '/student/heldHistory',
        query: { studentId, status: 0 },
        schema: heldHistoryResponseSchema,
        ...revalidateOpt,
      })
      .catch(() => ({ data: [], totalCount: 0 })),
  ]);

  const raw = studentRes.data[0];
  if (!raw) return null;

  const refDate = new Date();
  const mappedBreaks = breaksRes.data.map((b) => mapRawBreak(b, refDate));
  const domain = transformStudent(raw, mappedBreaks, reviewsRes.data, refDate);
  const enriched = enrichStudent(domain, raw, refDate);

  return {
    enriched,
    detail: detailRes,
    reviewCounts: reviewCountsRes,
    rawReviews: reviewsRes.data,
    rawBreaks: breaksRes.data,
    heldHistory: heldHistoryRes.data,
  };
}
