import { NextResponse } from 'next/server';
import { fetchOperationalDataset } from '@/services/brototype-api';
import { buildOverviewMetrics } from '@/services/analytics';
import { handleApiRouteError } from '@/lib/api/route-handler';

export async function GET() {
  try {
    const dataset = await fetchOperationalDataset(250);
    const overview = buildOverviewMetrics({
      totalStudentsInApi: dataset.totalStudentsInApi,
      students: dataset.students,
      reviews: dataset.reviews,
      hubs: dataset.hubs,
    });

    return NextResponse.json({
      generatedAt: new Date().toISOString(),
      sampleSize: dataset.students.length,
      totalStudentsInApi: dataset.totalStudentsInApi,
      overview,
      domainOverallStats: dataset.domainOverallStats,
      domainAnalytics: dataset.domainAnalytics.slice(0, 12),
      courses: dataset.courses,
    });
  } catch (error) {
    return handleApiRouteError(error);
  }
}
