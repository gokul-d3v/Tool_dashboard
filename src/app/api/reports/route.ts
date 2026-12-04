import { NextRequest, NextResponse } from 'next/server';
import { fetchOperationalDataset } from '@/services/brototype-api';
import { buildOverviewMetrics } from '@/services/analytics';
import { handleApiRouteError } from '@/lib/api/route-handler';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const courseFilter = searchParams.get('course') ?? '';
    const categoryFilter = searchParams.get('category') ?? '';
    const statusFilter = searchParams.get('status') ?? '';

    const dataset = await fetchOperationalDataset(400);

    const filtered = dataset.students.filter((s) => {
      if (courseFilter && (s.domain.course ?? '').trim() !== courseFilter.trim()) return false;
      if (categoryFilter && s.domain.courseCategory !== categoryFilter) return false;
      if (statusFilter && s.domain.status !== statusFilter) return false;
      return true;
    });

    const summary = buildOverviewMetrics({
      totalStudentsInApi: filtered.length,
      students: filtered,
      reviews: dataset.reviews,
      hubs: dataset.hubs,
    });

    return NextResponse.json({
      generatedAt: new Date().toISOString(),
      appliedFilters: {
        course: courseFilter || 'All',
        category: categoryFilter || 'All',
        status: statusFilter || 'All',
      },
      summary,
      rows: filtered.map((s) => ({
        id: s.domain.id,
        studentCode: s.raw.studentCode ?? '',
        name: s.domain.name,
        course: s.domain.course ?? 'N/A',
        courseCategory: s.domain.courseCategory,
        status: s.domain.status,
        enrollmentDate: s.domain.enrollmentDate ?? '',
        attendancePercentage: s.attendancePercentage,
        examPassPercentage: s.examPassPercentage,
        reviewCompletionPercentage: s.reviewCompletionPercentage,
        holdDays: s.holdDays,
        breakDays: s.breakDays,
        performanceCategory: s.performanceCategory,
        attentionFlags: s.attentionFlags.map((f) => f.title).join('; '),
      })),
      courses: dataset.courses.map((c) => c.name.trim()),
    });
  } catch (error) {
    return handleApiRouteError(error);
  }
}
