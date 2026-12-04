import { NextResponse } from 'next/server';
import { fetchOperationalDataset } from '@/services/brototype-api';
import { handleApiRouteError } from '@/lib/api/route-handler';

export async function GET() {
  try {
    const dataset = await fetchOperationalDataset(300);

    return NextResponse.json({
      reviews: dataset.reviews,
      attendanceRequests: dataset.attendanceRequests,
      courses: dataset.courses.map((c) => c.name.trim()),
      students: dataset.students.map((s) => ({
        id: s.domain.id,
        name: s.domain.name,
        studentCode: s.raw.studentCode ?? null,
        course: s.domain.course,
        courseCategory: s.domain.courseCategory,
        examPassPercentage: s.examPassPercentage,
        reviewCompletionPercentage: s.reviewCompletionPercentage,
        attendancePercentage: s.attendancePercentage,
        lastExamDate: s.lastExamDate,
        lastReviewDate: s.lastReviewDate,
        attentionFlags: s.attentionFlags,
      })),
    });
  } catch (error) {
    return handleApiRouteError(error);
  }
}
