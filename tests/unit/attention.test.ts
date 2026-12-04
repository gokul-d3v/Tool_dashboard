import { describe, expect, it } from 'vitest';
import { DEFAULT_ATTENTION_THRESHOLDS, evaluateStudentAttention } from '@/services/attention';
import type { StudentRecord } from '@/types/domain';

describe('evaluateStudentAttention', () => {
  const refDate = new Date('2026-12-04T00:00:00Z');

  it('flags extended hold, poor attendance, consecutive failures, and pending reviews with clear reasons', () => {
    const student: StudentRecord = {
      id: 'STU-101',
      name: 'Test Student',
      course: 'Full Stack Engineering',
      courseCategory: 'PAP',
      enrollmentDate: '2026-06-01',
      expectedCompletionDate: '2027-01-01',
      status: 'On Hold',
      attendance: {
        attendedSessions: 10,
        totalExpectedSessions: 20,
        percentage: null,
      },
      examinations: [
        { id: 'e1', title: 'Module 1', examDate: '2026-10-01', score: 35, maxScore: 100, status: 'Failed' },
        { id: 'e2', title: 'Module 2', examDate: '2026-11-01', score: 30, maxScore: 100, status: 'Failed' },
      ],
      reviews: [
        { id: 'r1', title: 'Review 1', scheduledDate: '2026-11-10', completedDate: null, status: 'Pending' },
        { id: 'r2', title: 'Review 2', scheduledDate: '2026-11-20', completedDate: null, status: 'Pending' },
      ],
      holds: [
        {
          id: 'h1',
          startDate: '2026-11-01',
          endDate: null,
          expectedReturnDate: null,
          reason: 'Financial',
          status: 'Active',
        },
      ],
      breaks: [],
      lastActivityDate: '2026-11-01',
    };

    const flags = evaluateStudentAttention(student, DEFAULT_ATTENTION_THRESHOLDS, refDate);
    const ruleIds = flags.map((f) => f.ruleId);

    expect(ruleIds).toContain('EXTENDED_HOLD_CRITICAL');
    expect(ruleIds).toContain('POOR_ATTENDANCE');
    expect(ruleIds).toContain('CRITICAL_EXAM_PASS_RATE');
    expect(ruleIds).toContain('REPEATED_EXAM_FAILURES');
    expect(ruleIds).toContain('PENDING_REVIEWS');

    for (const flag of flags) {
      expect(flag.reason.length).toBeGreaterThan(10);
    }
  });

  it('returns no flags for a healthy active student', () => {
    const healthyStudent: StudentRecord = {
      id: 'STU-102',
      name: 'Healthy Student',
      course: 'Data Science',
      courseCategory: 'Upfront',
      enrollmentDate: '2026-08-01',
      expectedCompletionDate: '2027-02-01',
      status: 'Active',
      attendance: {
        attendedSessions: 19,
        totalExpectedSessions: 20,
        percentage: null,
      },
      examinations: [
        { id: 'e1', title: 'Module 1', examDate: '2026-11-25', score: 90, maxScore: 100, status: 'Passed' },
      ],
      reviews: [
        { id: 'r1', title: 'Review 1', scheduledDate: '2026-11-20', completedDate: '2026-11-20', status: 'Completed' },
      ],
      holds: [],
      breaks: [],
      lastActivityDate: '2026-11-25',
    };

    const flags = evaluateStudentAttention(healthyStudent, DEFAULT_ATTENTION_THRESHOLDS, refDate);
    expect(flags).toHaveLength(0);
  });
});
