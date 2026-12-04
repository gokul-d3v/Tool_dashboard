import { NextRequest, NextResponse } from 'next/server';
import { fetchOperationalDataset } from '@/services/brototype-api';
import { handleApiRouteError } from '@/lib/api/route-handler';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const sampleSize = Math.min(500, Math.max(50, Number(searchParams.get('limit') ?? 300)));
    const dataset = await fetchOperationalDataset(sampleSize);

    const students = dataset.students.map((s) => ({
      id: s.domain.id,
      studentCode: s.raw.studentCode ?? null,
      name: s.domain.name,
      email: s.raw.email ?? null,
      mobile: s.raw.mobile ?? null,
      course: s.domain.course,
      domainName: s.raw.domainName ?? null,
      batchName: s.raw.batchName ?? null,
      hubName: s.raw.hubName ?? null,
      courseCategory: s.domain.courseCategory,
      enrollmentDate: s.domain.enrollmentDate,
      status: s.domain.status,
      rawStatus: s.raw.status ?? null,
      attendancePercentage: s.attendancePercentage,
      examPassPercentage: s.examPassPercentage,
      reviewCompletionPercentage: s.reviewCompletionPercentage,
      lastExamDate: s.lastExamDate,
      lastReviewDate: s.lastReviewDate,
      holdDays: s.holdDays,
      isOnHold: Boolean(s.raw.isOnHold),
      breakStatus: s.domain.breaks.find((b) => b.status === 'Active' || b.status === 'Overdue')?.status ?? (s.raw.isStudentOnBreak ? 'Active' : 'None'),
      breakDays: s.breakDays,
      performanceCategory: s.performanceCategory,
      attentionCount: s.attentionFlags.length,
      attentionFlags: s.attentionFlags,
      week: s.raw.week ?? null,
    }));

    return NextResponse.json({
      totalStudentsInApi: dataset.totalStudentsInApi,
      loadedCount: students.length,
      courses: dataset.courses.map((c) => c.name.trim()),
      students,
    });
  } catch (error) {
    return handleApiRouteError(error);
  }
}
