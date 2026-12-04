import { NextResponse } from 'next/server';
import { fetchOperationalDataset } from '@/services/brototype-api';
import { handleApiRouteError } from '@/lib/api/route-handler';

export async function GET() {
  try {
    const dataset = await fetchOperationalDataset(300);

    const heldStudents = dataset.students
      .filter((s) => s.raw.isOnHold || s.domain.status === 'On Hold')
      .map((s) => ({
        id: s.domain.id,
        studentCode: s.raw.studentCode ?? null,
        name: s.domain.name,
        course: s.domain.course,
        courseCategory: s.domain.courseCategory,
        batchName: s.raw.batchName ?? null,
        hubName: s.raw.hubName ?? null,
        holdStartDate: s.domain.holds[0]?.startDate ?? null,
        holdDays: s.holdDays,
        holdReason: s.domain.holds[0]?.reason ?? null,
        expectedReturnDate: s.domain.holds[0]?.expectedReturnDate ?? null,
        isExtended: s.holdDays >= 14,
      }))
      .sort((a, b) => b.holdDays - a.holdDays);

    const breakRecords = dataset.breaks.map(({ raw, mapped }) => ({
      id: mapped.id,
      studentId: raw.studentId,
      studentName: raw.studentName ?? 'Unknown',
      course: raw.courseName ?? raw.course ?? null,
      domainName: raw.domainName ?? raw.domain ?? null,
      batchName: raw.batchName ?? raw.batch ?? null,
      startDate: mapped.startDate,
      expectedReturnDate: mapped.expectedReturnDate,
      actualReturnDate: mapped.actualReturnDate,
      status: mapped.status,
      reason: mapped.reason,
    }));

    return NextResponse.json({
      heldStudents,
      breakRecords,
      courses: dataset.courses.map((c) => c.name.trim()),
    });
  } catch (error) {
    return handleApiRouteError(error);
  }
}
