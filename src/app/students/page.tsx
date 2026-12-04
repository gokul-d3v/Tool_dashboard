import * as React from 'react';
import { StudentsDirectory } from '@/features/students/students-directory';
import { Skeleton } from '@/components/ui/skeleton';

export default function StudentsPage() {
  return (
    <React.Suspense fallback={<Skeleton className="h-96 w-full rounded-xl" />}>
      <StudentsDirectory />
    </React.Suspense>
  );
}
