import { describe, expect, it } from 'vitest';
import {
  calculateAttendancePercentage,
  calculateBreakDays,
  calculateExamPassPercentage,
  calculateHoldDays,
  calculateReviewCompletionPercentage,
  calculateTotalHoldDays,
  categorizePerformance,
} from '@/services/calculations';
import type { BreakRecord, ExaminationRecord, HoldRecord, ReviewRecord } from '@/types/domain';

describe('calculateAttendancePercentage', () => {
  it('computes percentage from attended and total expected sessions', () => {
    expect(
      calculateAttendancePercentage({
        attendedSessions: 17,
        totalExpectedSessions: 20,
        percentage: null,
      })
    ).toBe(85);
  });

  it('avoids division by zero and distinguishes zero from unavailable', () => {
    expect(
      calculateAttendancePercentage({
        attendedSessions: 0,
        totalExpectedSessions: 0,
        percentage: null,
      })
    ).toBeNull();

    expect(
      calculateAttendancePercentage({
        attendedSessions: 0,
        totalExpectedSessions: 10,
        percentage: null,
      })
    ).toBe(0);
  });

  it('returns null when attendance is null', () => {
    expect(calculateAttendancePercentage(null)).toBeNull();
  });
});

describe('calculateExamPassPercentage', () => {
  it('excludes pending and cancelled exams from denominator', () => {
    const exams: ExaminationRecord[] = [
      { id: '1', title: 'Exam 1', examDate: '2026-10-01', score: 80, maxScore: 100, status: 'Passed' },
      { id: '2', title: 'Exam 2', examDate: '2026-10-15', score: 40, maxScore: 100, status: 'Failed' },
      { id: '3', title: 'Exam 3', examDate: '2026-11-01', score: null, maxScore: 100, status: 'Pending' },
      { id: '4', title: 'Exam 4', examDate: '2026-11-10', score: null, maxScore: 100, status: 'Cancelled' },
    ];
    expect(calculateExamPassPercentage(exams)).toBe(50);
  });

  it('returns null when no completed exams exist', () => {
    expect(calculateExamPassPercentage([])).toBeNull();
  });
});

describe('calculateReviewCompletionPercentage', () => {
  it('excludes cancelled reviews from expected reviews', () => {
    const reviews: ReviewRecord[] = [
      { id: '1', title: 'R1', scheduledDate: '2026-10-01', completedDate: '2026-10-01', status: 'Completed' },
      { id: '2', title: 'R2', scheduledDate: '2026-10-15', completedDate: null, status: 'Pending' },
      { id: '3', title: 'R3', scheduledDate: '2026-10-20', completedDate: null, status: 'Missed' },
      { id: '4', title: 'R4', scheduledDate: '2026-10-25', completedDate: null, status: 'Cancelled' },
    ];
    expect(calculateReviewCompletionPercentage(reviews)).toBe(33.3);
  });
});

describe('calculateHoldDays & calculateTotalHoldDays', () => {
  const refDate = new Date('2026-12-04T00:00:00Z');

  it('computes active hold days up to reference date and completed hold days up to endDate', () => {
    const activeHold: HoldRecord = {
      id: 'h1',
      startDate: '2026-11-24',
      endDate: null,
      expectedReturnDate: null,
      reason: 'Medical',
      status: 'Active',
    };
    const completedHold: HoldRecord = {
      id: 'h2',
      startDate: '2026-10-01',
      endDate: '2026-10-06',
      expectedReturnDate: null,
      reason: 'Personal',
      status: 'Completed',
    };
    const cancelledHold: HoldRecord = {
      id: 'h3',
      startDate: '2026-09-01',
      endDate: null,
      expectedReturnDate: null,
      reason: null,
      status: 'Cancelled',
    };

    expect(calculateHoldDays(activeHold, refDate)).toBe(10);
    expect(calculateHoldDays(completedHold, refDate)).toBe(5);
    expect(calculateHoldDays(cancelledHold, refDate)).toBeNull();
    expect(calculateTotalHoldDays([activeHold, completedHold, cancelledHold], refDate)).toBe(15);
  });

  it('handles invalid dates safely', () => {
    const invalidHold: HoldRecord = {
      id: 'h4',
      startDate: 'not-a-date',
      endDate: null,
      expectedReturnDate: null,
      reason: null,
      status: 'Active',
    };
    expect(calculateHoldDays(invalidHold, refDate)).toBeNull();
  });
});

describe('calculateBreakDays', () => {
  const refDate = new Date('2026-12-04T00:00:00Z');

  it('computes active and completed break days accurately', () => {
    const activeBreak: BreakRecord = {
      id: 'b1',
      startDate: '2026-11-20',
      expectedReturnDate: '2026-11-30',
      actualReturnDate: null,
      reason: 'Family',
      status: 'Overdue',
    };
    const completedBreak: BreakRecord = {
      id: 'b2',
      startDate: '2026-09-01',
      expectedReturnDate: '2026-09-05',
      actualReturnDate: '2026-09-07',
      reason: 'Travel',
      status: 'Completed',
    };

    expect(calculateBreakDays(activeBreak, refDate)).toBe(14);
    expect(calculateBreakDays(completedBreak, refDate)).toBe(6);
  });
});

describe('categorizePerformance', () => {
  it('categorizes performance across thresholds and handles unavailable data', () => {
    expect(categorizePerformance(90, 90)).toBe('Excellent');
    expect(categorizePerformance(80, 75)).toBe('Good');
    expect(categorizePerformance(65, 65)).toBe('Average');
    expect(categorizePerformance(50, 50)).toBe('Needs Improvement');
    expect(categorizePerformance(30, 40)).toBe('Critical');
    expect(categorizePerformance(null, null)).toBe('Unavailable');
  });
});
