export type CourseCategory = 'PAP' | 'Upfront' | 'Unknown';

export type StudentStatus =
  | 'Active'
  | 'On Hold'
  | 'On Break'
  | 'Completed'
  | 'Dropped'
  | 'Unknown';

export type PerformanceCategory =
  | 'Excellent'
  | 'Good'
  | 'Average'
  | 'Needs Improvement'
  | 'Critical'
  | 'Unavailable';

export type AttentionPriority = 'Critical' | 'High' | 'Medium';

export interface HoldRecord {
  id: string;
  startDate: string;
  endDate: string | null;
  expectedReturnDate: string | null;
  reason: string | null;
  status: 'Active' | 'Completed' | 'Cancelled';
}

export interface BreakRecord {
  id: string;
  startDate: string;
  expectedReturnDate: string | null;
  actualReturnDate: string | null;
  reason: string | null;
  status: 'Active' | 'Completed' | 'Overdue' | 'Cancelled';
}

export interface ExaminationRecord {
  id: string;
  title: string | null;
  examDate: string | null;
  score: number | null;
  maxScore: number | null;
  status: 'Passed' | 'Failed' | 'Pending' | 'Cancelled';
}

export interface ReviewRecord {
  id: string;
  title: string | null;
  scheduledDate: string | null;
  completedDate: string | null;
  status: 'Completed' | 'Pending' | 'Missed' | 'Cancelled';
}

export interface AttendanceSummary {
  attendedSessions: number | null;
  totalExpectedSessions: number | null;
  percentage: number | null;
}

export interface AttentionFlag {
  ruleId: string;
  title: string;
  reason: string;
  metricLabel: string;
  priority: AttentionPriority;
}

export interface AttentionThresholds {
  minAttendancePercentage: number;
  maxHoldDaysWarning: number;
  maxHoldDaysCritical: number;
  maxBreakDaysWarning: number;
  daysSinceLastExamWarning: number;
  minPassPercentageWarning: number;
  minPassPercentageCritical: number;
  maxPendingReviewsWarning: number;
  consecutiveFailuresCritical: number;
}

export interface StudentRecord {
  id: string;
  name: string;
  course: string | null;
  courseCategory: CourseCategory;
  enrollmentDate: string | null;
  expectedCompletionDate: string | null;
  status: StudentStatus;
  attendance: AttendanceSummary;
  examinations: ExaminationRecord[];
  reviews: ReviewRecord[];
  holds: HoldRecord[];
  breaks: BreakRecord[];
  lastActivityDate: string | null;
}
