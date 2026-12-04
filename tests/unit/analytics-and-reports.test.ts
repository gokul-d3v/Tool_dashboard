import { describe, expect, it } from 'vitest';
import { buildOverviewMetrics } from '@/services/analytics';
import { enrichStudent, transformStudent } from '@/services/brototype-api';
import { buildCsvContent } from '@/services/report-export';
import type { RawHub, RawReview, RawStudent } from '@/lib/validations/brototype';

describe('transformStudent & buildOverviewMetrics', () => {
  const refDate = new Date('2026-12-04T00:00:00Z');

  it('transforms raw Brocamp student, calculates hold days, and aggregates PAP vs Upfront', () => {
    const rawPap: RawStudent = {
      id: 's1',
      name: 'Alice',
      studentCode: 'BKL/1',
      course: '1 Year Course',
      paymentMethod: 'PAP',
      status: 'Ongoing',
      isActive: true,
      isOnHold: true,
      daysSinceHold: 20,
      isStudentOnBreak: false,
      repeatAbsentReviews: '2',
      repAbsLimit: 10,
      admissionDate: '2026-06-01T00:00:00Z',
    };

    const rawUpfront: RawStudent = {
      id: 's2',
      name: 'Bob',
      studentCode: 'BKL/2',
      course: '7 Months Course',
      paymentMethod: 'Upfront',
      status: 'Ongoing',
      isActive: true,
      isOnHold: false,
      daysSinceHold: null,
      isStudentOnBreak: false,
      repeatAbsentReviews: '0',
      repAbsLimit: 10,
      admissionDate: '2026-07-01T00:00:00Z',
    };

    const reviews: RawReview[] = [
      {
        id: 'r1',
        studentId: 's1',
        reviewType: 'Foundation',
        specialType: 'technical',
        status: 'failed',
        reviewTime: '2026-11-10T10:00:00Z',
      },
      {
        id: 'r2',
        studentId: 's2',
        reviewType: 'Foundation',
        specialType: 'technical',
        status: 'passed',
        reviewTime: '2026-11-12T10:00:00Z',
      },
    ];

    const s1 = enrichStudent(transformStudent(rawPap, [], [reviews[0]], refDate), rawPap, refDate);
    const s2 = enrichStudent(transformStudent(rawUpfront, [], [reviews[1]], refDate), rawUpfront, refDate);

    expect(s1.domain.courseCategory).toBe('PAP');
    expect(s1.domain.status).toBe('On Hold');
    expect(s1.holdDays).toBe(20);
    expect(s1.attendancePercentage).toBe(80);
    expect(s1.examPassPercentage).toBe(0);

    expect(s2.domain.courseCategory).toBe('Upfront');
    expect(s2.attendancePercentage).toBe(100);
    expect(s2.examPassPercentage).toBe(100);

    const hubs: RawHub[] = [
      {
        id: 'h1',
        name: 'BCE',
        activeStudents: 100,
        onHold: 5,
        papStudents: 40,
        upfrontStudents: 60,
        isaStudents: 0,
        placed: 10,
        quit: 2,
        terminated: 1,
        totalStudents: 113,
      },
    ];

    const overview = buildOverviewMetrics({
      totalStudentsInApi: 2,
      students: [s1, s2],
      reviews,
      hubs,
    });

    expect(overview.kpis.totalStudents).toBe(2);
    expect(overview.kpis.overallExamPassRate).toBe(50);
    expect(overview.attentionList.length).toBeGreaterThanOrEqual(1);
    expect(overview.monthlyTrends).toHaveLength(1);
    expect(overview.monthlyTrends[0].month).toBe('2026-11');
  });
});

describe('buildCsvContent', () => {
  it('escapes commas and quotes properly across full datasets', () => {
    const csv = buildCsvContent([
      {
        id: '1',
        studentCode: 'BKL/1',
        name: 'Doe, Jane',
        course: '1 Year Course',
        courseCategory: 'PAP',
        status: 'Active',
        enrollmentDate: '2026-06-01',
        attendancePercentage: 90,
        examPassPercentage: 100,
        reviewCompletionPercentage: 85,
        holdDays: 0,
        breakDays: 0,
        performanceCategory: 'Excellent',
        attentionFlags: 'None',
      },
    ]);

    expect(csv).toContain('"Doe, Jane"');
    expect(csv).toContain('BKL/1');
    expect(csv.split('\n')).toHaveLength(2);
  });
});
