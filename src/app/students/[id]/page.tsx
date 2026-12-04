import { StudentProfileView } from '@/features/students/student-profile';

export default async function StudentDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <StudentProfileView studentId={id} />;
}
