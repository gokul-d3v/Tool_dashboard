import { differenceInCalendarDays, isValid, parseISO, startOfDay } from 'date-fns';
import type {
  AttentionFlag,
  AttentionThresholds,
  StudentRecord,
} from '@/types/domain';
import {
  calculateAttendancePercentage,
  calculateBreakDays,
  calculateExamPassPercentage,
  calculateHoldDays,
  getMostRecentDate,
} from './calculations';

export const DEFAULT_ATTENTION_THRESHOLDS: AttentionThresholds = {
  minAttendancePercentage: 75,
  maxHoldDaysWarning: 14,
  maxHoldDaysCritical: 30,
  maxBreakDaysWarning: 14,
  daysSinceLastExamWarning: 30,
  minPassPercentageWarning: 60,
  minPassPercentageCritical: 40,
  maxPendingReviewsWarning: 2,
  consecutiveFailuresCritical: 2,
};

function parseDateSafe(value: string | null | undefined): Date | null {
  if (!value) return null;
  const parsed = parseISO(value);
  return isValid(parsed) ? startOfDay(parsed) : null;
}

/**
 * Evaluates a student against configurable operational & academic thresholds.
 * Every returned flag includes an explicit, human-readable reason.
 */
export function evaluateStudentAttention(
  student: StudentRecord,
  thresholds: AttentionThresholds = DEFAULT_ATTENTION_THRESHOLDS,
  referenceDate: Date = new Date()
): AttentionFlag[] {
  const flags: AttentionFlag[] = [];
  const refDay = startOfDay(referenceDate);

  // 1. Active hold duration check
  const activeHold = student.holds.find((h) => h.status === 'Active');
  if (activeHold) {
    const holdDays = calculateHoldDays(activeHold, refDay);
    if (holdDays !== null) {
      if (holdDays >= thresholds.maxHoldDaysCritical) {
        flags.push({
          ruleId: 'EXTENDED_HOLD_CRITICAL',
          title: 'Critical Hold Duration',
          reason: `Student has been on hold for ${holdDays} days (critical threshold: ${thresholds.maxHoldDaysCritical} days).`,
          metricLabel: `${holdDays}d on hold`,
          priority: 'Critical',
        });
      } else if (holdDays >= thresholds.maxHoldDaysWarning) {
        flags.push({
          ruleId: 'EXTENDED_HOLD_WARNING',
          title: 'Extended Hold Period',
          reason: `Student has been on hold for ${holdDays} days (warning threshold: ${thresholds.maxHoldDaysWarning} days).`,
          metricLabel: `${holdDays}d on hold`,
          priority: 'High',
        });
      }
    }
  }

  // 2. Break duration / overdue check
  const activeBreak = student.breaks.find(
    (b) => b.status === 'Active' || b.status === 'Overdue'
  );
  if (activeBreak) {
    const expectedReturn = parseDateSafe(activeBreak.expectedReturnDate);
    if (
      activeBreak.status === 'Overdue' ||
      (expectedReturn && differenceInCalendarDays(refDay, expectedReturn) > 0)
    ) {
      const overdueDays = expectedReturn
        ? Math.max(1, differenceInCalendarDays(refDay, expectedReturn))
        : 0;
      flags.push({
        ruleId: 'OVERDUE_BREAK',
        title: 'Overdue Break Return',
        reason:
          overdueDays > 0
            ? `Break return is overdue by ${overdueDays} days.`
            : 'Student break is marked as overdue.',
        metricLabel: overdueDays > 0 ? `${overdueDays}d overdue` : 'Overdue',
        priority: 'Critical',
      });
    } else {
      const breakDays = calculateBreakDays(activeBreak, refDay);
      if (breakDays !== null && breakDays >= thresholds.maxBreakDaysWarning) {
        flags.push({
          ruleId: 'EXTENDED_BREAK',
          title: 'Extended Break Period',
          reason: `Student has been on break for ${breakDays} days (threshold: ${thresholds.maxBreakDaysWarning} days).`,
          metricLabel: `${breakDays}d on break`,
          priority: 'Medium',
        });
      }
    }
  }

  // 3. Poor attendance check
  const attendancePct = calculateAttendancePercentage(student.attendance);
  if (attendancePct !== null && attendancePct < thresholds.minAttendancePercentage) {
    flags.push({
      ruleId: 'POOR_ATTENDANCE',
      title: 'Low Attendance Rate',
      reason: `Attendance is ${attendancePct}% (below minimum ${thresholds.minAttendancePercentage}%).`,
      metricLabel: `${attendancePct}% attendance`,
      priority: attendancePct < thresholds.minAttendancePercentage - 15 ? 'Critical' : 'High',
    });
  }

  // 4. Examination pass rate & consecutive failures
  const passPct = calculateExamPassPercentage(student.examinations);
  if (passPct !== null) {
    if (passPct < thresholds.minPassPercentageCritical) {
      flags.push({
        ruleId: 'CRITICAL_EXAM_PASS_RATE',
        title: 'Critical Exam Performance',
        reason: `Examination pass rate is ${passPct}% (below critical threshold ${thresholds.minPassPercentageCritical}%).`,
        metricLabel: `${passPct}% pass rate`,
        priority: 'Critical',
      });
    } else if (passPct < thresholds.minPassPercentageWarning) {
      flags.push({
        ruleId: 'LOW_EXAM_PASS_RATE',
        title: 'Low Exam Pass Rate',
        reason: `Examination pass rate is ${passPct}% (below warning threshold ${thresholds.minPassPercentageWarning}%).`,
        metricLabel: `${passPct}% pass rate`,
        priority: 'High',
      });
    }
  }

  const completedExams = student.examinations
    .filter((e) => e.status === 'Passed' || e.status === 'Failed')
    .sort((a, b) => (b.examDate ?? '').localeCompare(a.examDate ?? ''));

  let consecutiveFailures = 0;
  for (const exam of completedExams) {
    if (exam.status === 'Failed') consecutiveFailures += 1;
    else break;
  }

  if (consecutiveFailures >= thresholds.consecutiveFailuresCritical) {
    flags.push({
      ruleId: 'REPEATED_EXAM_FAILURES',
      title: 'Repeated Exam Failures',
      reason: `Student failed the last ${consecutiveFailures} consecutive examinations.`,
      metricLabel: `${consecutiveFailures} consecutive fails`,
      priority: 'Critical',
    });
  }

  // 5. No recent examination attendance (for Active students)
  if (student.status === 'Active') {
    const latestExamDate = getMostRecentDate(
      student.examinations
        .filter((e) => e.status !== 'Cancelled' && e.status !== 'Pending')
        .map((e) => e.examDate)
    );
    const parsedLatest = parseDateSafe(latestExamDate);
    if (parsedLatest) {
      const daysSince = differenceInCalendarDays(refDay, parsedLatest);
      if (daysSince >= thresholds.daysSinceLastExamWarning) {
        flags.push({
          ruleId: 'NO_RECENT_EXAM',
          title: 'No Recent Exam Activity',
          reason: `No examination attended in the last ${daysSince} days (threshold: ${thresholds.daysSinceLastExamWarning} days).`,
          metricLabel: `${daysSince}d since exam`,
          priority: 'Medium',
        });
      }
    }
  }

  // 6. Pending reviews
  const pendingReviews = student.reviews.filter((r) => r.status === 'Pending').length;
  if (pendingReviews >= thresholds.maxPendingReviewsWarning) {
    flags.push({
      ruleId: 'PENDING_REVIEWS',
      title: 'Pending Reviews',
      reason: `Student has ${pendingReviews} pending reviews (threshold: ${thresholds.maxPendingReviewsWarning}).`,
      metricLabel: `${pendingReviews} pending`,
      priority: 'Medium',
    });
  }

  return flags;
}
