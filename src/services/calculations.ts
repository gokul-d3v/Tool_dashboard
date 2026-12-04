import { differenceInCalendarDays, isValid, parseISO, startOfDay } from 'date-fns';
import type {
  AttendanceSummary,
  BreakRecord,
  ExaminationRecord,
  HoldRecord,
  PerformanceCategory,
  ReviewRecord,
} from '@/types/domain';

function parseDateSafe(value: string | null | undefined): Date | null {
  if (!value) return null;
  const parsed = parseISO(value);
  if (isValid(parsed)) return startOfDay(parsed);
  const fallback = new Date(value);
  return isValid(fallback) ? startOfDay(fallback) : null;
}

function roundToOneDecimal(value: number): number {
  return Math.round(value * 10) / 10;
}

/**
 * Calculates attendance percentage: (Attended / Total Expected) * 100.
 * Returns null when data is unavailable or totalExpectedSessions <= 0.
 */
export function calculateAttendancePercentage(
  attendance: AttendanceSummary | null | undefined
): number | null {
  if (!attendance) return null;

  const { attendedSessions, totalExpectedSessions, percentage } = attendance;
  if (
    attendedSessions !== null &&
    totalExpectedSessions !== null &&
    Number.isFinite(attendedSessions) &&
    Number.isFinite(totalExpectedSessions) &&
    totalExpectedSessions > 0
  ) {
    const raw = (Math.max(0, attendedSessions) / totalExpectedSessions) * 100;
    return roundToOneDecimal(Math.min(100, raw));
  }

  if (percentage !== null && Number.isFinite(percentage)) {
    return roundToOneDecimal(Math.min(100, Math.max(0, percentage)));
  }

  return null;
}

/**
 * Calculates examination pass percentage: (Passed / Completed) * 100.
 * Excludes Cancelled and Pending examinations from the denominator.
 * Returns null when no completed examinations exist.
 */
export function calculateExamPassPercentage(
  examinations: ExaminationRecord[]
): number | null {
  const completed = examinations.filter(
    (exam) => exam.status === 'Passed' || exam.status === 'Failed'
  );
  if (completed.length === 0) return null;

  const passedCount = completed.filter((exam) => exam.status === 'Passed').length;
  return roundToOneDecimal((passedCount / completed.length) * 100);
}

/**
 * Calculates review completion percentage: (Completed / Expected) * 100.
 * Excludes Cancelled reviews from the denominator.
 * Returns null when no expected reviews exist.
 */
export function calculateReviewCompletionPercentage(
  reviews: ReviewRecord[]
): number | null {
  const expected = reviews.filter((review) => review.status !== 'Cancelled');
  if (expected.length === 0) return null;

  const completedCount = expected.filter((review) => review.status === 'Completed').length;
  return roundToOneDecimal((completedCount / expected.length) * 100);
}

/**
 * Calculates duration in calendar days for a single hold record.
 * Active holds measure from startDate to referenceDate.
 * Completed holds measure from startDate to endDate.
 * Cancelled or invalid-date records return null.
 */
export function calculateHoldDays(
  hold: HoldRecord,
  referenceDate: Date = new Date()
): number | null {
  if (hold.status === 'Cancelled') return null;

  const start = parseDateSafe(hold.startDate);
  if (!start) return null;

  const end =
    hold.status === 'Completed'
      ? parseDateSafe(hold.endDate)
      : startOfDay(referenceDate);

  if (!end) return null;

  return Math.max(0, differenceInCalendarDays(end, start));
}

/**
 * Sums total non-cancelled hold days across a student's hold history.
 */
export function calculateTotalHoldDays(
  holds: HoldRecord[],
  referenceDate: Date = new Date()
): number {
  return holds.reduce((total, hold) => {
    const days = calculateHoldDays(hold, referenceDate);
    return days !== null ? total + days : total;
  }, 0);
}

/**
 * Calculates duration in calendar days for a single break record.
 * Active/Overdue breaks measure from startDate to referenceDate.
 * Completed breaks measure from startDate to actualReturnDate (or expectedReturnDate if missing).
 */
export function calculateBreakDays(
  brk: BreakRecord,
  referenceDate: Date = new Date()
): number | null {
  if (brk.status === 'Cancelled') return null;

  const start = parseDateSafe(brk.startDate);
  if (!start) return null;

  const end =
    brk.status === 'Completed'
      ? parseDateSafe(brk.actualReturnDate ?? brk.expectedReturnDate)
      : startOfDay(referenceDate);

  if (!end) return null;

  return Math.max(0, differenceInCalendarDays(end, start));
}

/**
 * Categorizes student performance using available pass rate and attendance rate.
 * Returns 'Unavailable' when neither metric is present.
 */
export function categorizePerformance(
  passPercentage: number | null,
  attendancePercentage: number | null
): PerformanceCategory {
  if (passPercentage === null && attendancePercentage === null) {
    return 'Unavailable';
  }

  const metrics: number[] = [];
  if (passPercentage !== null) metrics.push(passPercentage);
  if (attendancePercentage !== null) metrics.push(attendancePercentage);

  const composite = metrics.reduce((sum, val) => sum + val, 0) / metrics.length;

  if (composite >= 85) return 'Excellent';
  if (composite >= 75) return 'Good';
  if (composite >= 60) return 'Average';
  if (composite >= 45) return 'Needs Improvement';
  return 'Critical';
}

/**
 * Returns the most recent date string from a list of ISO date strings.
 */
export function getMostRecentDate(dates: Array<string | null | undefined>): string | null {
  let latest: Date | null = null;
  let latestRaw: string | null = null;

  for (const raw of dates) {
    const parsed = parseDateSafe(raw);
    if (parsed && (!latest || parsed.getTime() > latest.getTime())) {
      latest = parsed;
      latestRaw = raw ?? null;
    }
  }

  return latestRaw;
}
