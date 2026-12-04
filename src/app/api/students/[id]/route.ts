import { NextResponse } from 'next/server';
import { fetchStudentProfile } from '@/services/brototype-api';
import { handleApiRouteError } from '@/lib/api/route-handler';

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const profile = await fetchStudentProfile(id);

    if (!profile) {
      return NextResponse.json({ error: 'Student not found' }, { status: 404 });
    }

    return NextResponse.json(profile);
  } catch (error) {
    return handleApiRouteError(error);
  }
}
