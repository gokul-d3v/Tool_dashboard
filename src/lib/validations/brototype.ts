import { z } from 'zod';

export const rawStudentSchema = z
  .object({
    id: z.string(),
    name: z.string(),
    studentCode: z.string().nullable().optional(),
    email: z.string().nullable().optional(),
    mobile: z.string().nullable().optional(),
    course: z.string().nullable().optional(),
    courseId: z.string().nullable().optional(),
    courseType: z.number().nullable().optional(),
    domainName: z.string().nullable().optional(),
    domainId: z.string().nullable().optional(),
    batchName: z.string().nullable().optional(),
    batchId: z.string().nullable().optional(),
    hubName: z.string().nullable().optional(),
    paymentMethod: z.string().nullable().optional(),
    admissionDate: z.string().nullable().optional(),
    createdOn: z.string().nullable().optional(),
    status: z.string().nullable().optional(),
    statusCode: z.number().nullable().optional(),
    isActive: z.boolean().nullable().optional(),
    isOnHold: z.boolean().nullable().optional(),
    daysSinceHold: z.number().nullable().optional(),
    isStudentOnBreak: z.boolean().nullable().optional(),
    isSuspended: z.boolean().nullable().optional(),
    week: z.number().nullable().optional(),
    stage: z.string().nullable().optional(),
    repeatAbsentReviews: z.union([z.string(), z.number()]).nullable().optional(),
    repAbsLimit: z.number().nullable().optional(),
    remainingLimit: z.union([z.string(), z.number()]).nullable().optional(),
    advisorName: z.string().nullable().optional(),
    batchAssociate: z.string().nullable().optional(),
    toiStatus: z.number().nullable().optional(),
    toiAttempts: z.number().nullable().optional(),
  })
  .passthrough();

export const studentsResponseSchema = z.object({
  data: z.array(rawStudentSchema),
  totalCount: z.union([z.string(), z.number()]).optional(),
});

export const rawCourseSchema = z
  .object({
    id: z.string(),
    name: z.string(),
    noOfWeeks: z.number().nullable().optional(),
    repAbsLimit: z.number().nullable().optional(),
    type: z.number().nullable().optional(),
  })
  .passthrough();

export const coursesResponseSchema = z.object({
  data: z.array(rawCourseSchema),
  totalCount: z.union([z.string(), z.number()]).optional(),
});

export const rawReviewSchema = z
  .object({
    id: z.string().optional(),
    reviewId: z.string().optional(),
    week: z.number().nullable().optional(),
    studentId: z.string().nullable().optional(),
    studentName: z.string().nullable().optional(),
    statusCode: z.number().nullable().optional(),
    status: z.string().nullable().optional(),
    specialTypeCode: z.number().nullable().optional(),
    specialType: z.string().nullable().optional(),
    reviewTypeCode: z.number().nullable().optional(),
    reviewType: z.string().nullable().optional(),
    scheduledOn: z.string().nullable().optional(),
    startTime: z.string().nullable().optional(),
    reviewTime: z.string().nullable().optional(),
    reviewer: z.string().nullable().optional(),
  })
  .passthrough();

export const reviewsResponseSchema = z.object({
  data: z.array(rawReviewSchema),
  totalCount: z.union([z.string(), z.number()]).optional(),
});

export const rawBreakSchema = z
  .object({
    studentBreakId: z.string().optional(),
    id: z.string().optional(),
    studentId: z.string(),
    studentName: z.string().nullable().optional(),
    batchName: z.string().nullable().optional(),
    batch: z.string().nullable().optional(),
    domainName: z.string().nullable().optional(),
    domain: z.string().nullable().optional(),
    courseName: z.string().nullable().optional(),
    course: z.string().nullable().optional(),
    week: z.number().nullable().optional(),
    startDate: z.string().nullable().optional(),
    endDate: z.string().nullable().optional(),
    releasedOn: z.string().nullable().optional(),
    status: z.number().nullable().optional(),
    breakType: z.number().nullable().optional(),
    breakReason: z.string().nullable().optional(),
    remarks: z.string().nullable().optional(),
  })
  .passthrough();

export const breaksResponseSchema = z.object({
  data: z.array(rawBreakSchema),
  totalCount: z.union([z.string(), z.number()]).optional(),
});

export const rawHubSchema = z
  .object({
    id: z.string(),
    name: z.string(),
    location: z.string().nullable().optional(),
    activeStudents: z.number().optional().default(0),
    onHold: z.number().optional().default(0),
    papStudents: z.number().optional().default(0),
    upfrontStudents: z.number().optional().default(0),
    isaStudents: z.number().optional().default(0),
    placed: z.number().optional().default(0),
    quit: z.number().optional().default(0),
    terminated: z.number().optional().default(0),
    totalStudents: z.number().optional().default(0),
  })
  .passthrough();

export const hubsResponseSchema = z.object({
  data: z.array(rawHubSchema),
});

export const domainOverallStatsResponseSchema = z.object({
  totalCount: z.number().optional(),
  data: z.array(
    z
      .object({
        activeStudents: z.number().optional().default(0),
        totalDomains: z.number().optional().default(0),
        totalFailed: z.number().optional().default(0),
        totalQuit: z.number().optional().default(0),
        totalTerminated: z.number().optional().default(0),
        totalToiPass: z.number().optional().default(0),
        totalPlaced: z.number().optional().default(0),
      })
      .passthrough()
  ),
});

export const domainWiseAnalyticsResponseSchema = z.object({
  totalCount: z.number().optional(),
  data: z.array(
    z
      .object({
        domainId: z.string(),
        domainName: z.string(),
        totalStudents: z.number().optional().default(0),
        totalPlaced: z.number().optional().default(0),
        placedPercentage: z.string().optional().default('0'),
      })
      .passthrough()
  ),
});

export const studentReviewCountsSchema = z
  .object({
    absentCount: z.union([z.string(), z.number()]).optional(),
    failedCount: z.union([z.string(), z.number()]).optional(),
    passedCount: z.union([z.string(), z.number()]).optional(),
    totalCount: z.union([z.string(), z.number()]).optional(),
    normalCount: z.union([z.string(), z.number()]).optional(),
    specialCount: z.union([z.string(), z.number()]).optional(),
    toiCount: z.union([z.string(), z.number()]).optional(),
    qaCount: z.union([z.string(), z.number()]).optional(),
    repAbsLimit: z.union([z.string(), z.number()]).optional(),
    remainingLimit: z.union([z.string(), z.number()]).optional(),
    reviewConcernCount: z.union([z.string(), z.number()]).optional(),
  })
  .passthrough();

export const attendanceRequestsResponseSchema = z.object({
  totalCount: z.number().optional().default(0),
  items: z.array(
    z
      .object({
        requestId: z.string(),
        requestType: z.string().nullable().optional(),
        requestSubType: z.string().nullable().optional(),
        status: z.string().nullable().optional(),
        studentId: z.string().nullable().optional(),
        studentName: z.string().nullable().optional(),
        studentCode: z.string().nullable().optional(),
        domainName: z.string().nullable().optional(),
        batchName: z.string().nullable().optional(),
        startDate: z.string().nullable().optional(),
        endDate: z.string().nullable().optional(),
        totalLeaveDays: z.number().nullable().optional(),
        createdAt: z.string().nullable().optional(),
      })
      .passthrough()
  ),
});

export const heldHistoryResponseSchema = z.object({
  data: z.array(z.record(z.string(), z.unknown())).optional().default([]),
  totalCount: z.number().optional().default(0),
});

export const studentDetailResponseSchema = z
  .object({
    id: z.string(),
    studentCode: z.string().nullable().optional(),
    week: z.number().nullable().optional(),
    stage: z.number().nullable().optional(),
    paymentMethod: z.string().nullable().optional(),
    exitDate: z.string().nullable().optional(),
    district: z.string().nullable().optional(),
    state: z.string().nullable().optional(),
    educationQualification: z.string().nullable().optional(),
    coordinator: z.object({ name: z.string().nullable().optional() }).nullable().optional(),
    batch: z
      .object({
        name: z.string().nullable().optional(),
        startDate: z.string().nullable().optional(),
        hub: z.object({ name: z.string().nullable().optional() }).nullable().optional(),
      })
      .nullable()
      .optional(),
    domain: z.object({ name: z.string().nullable().optional() }).nullable().optional(),
    course: z.object({ name: z.string().nullable().optional() }).nullable().optional(),
    contact: z
      .object({
        name: z.string().nullable().optional(),
        email: z.string().nullable().optional(),
        mobile: z.string().nullable().optional(),
      })
      .nullable()
      .optional(),
  })
  .passthrough();

export type RawStudent = z.infer<typeof rawStudentSchema>;
export type RawReview = z.infer<typeof rawReviewSchema>;
export type RawBreak = z.infer<typeof rawBreakSchema>;
export type RawHub = z.infer<typeof rawHubSchema>;
