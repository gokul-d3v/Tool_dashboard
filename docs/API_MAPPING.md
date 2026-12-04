# API Mapping Documentation

> **API Base URL**: `https://api.brototype.com/tool/api`  
> **Discovered from**: `Brocamp Tool API v2.0.0` (`/docs/` + live portal `v2-app.brototype.com`)

## Authentication Mechanism

- **Login Endpoint**: `POST /auth/verifySignIn`
  - Payload: `{ mobile: "+91-<number>", password: "<password>", token: "<reCAPTCHA v3 token>" }`
  - Returns: `{ data: { token: "<JWT>", user: { name, mobile, role, email, employeeId }, permissions: [...] } }`
- **Required Request Headers** (on all `/tool/api/*` requests):
  - `Authorization: Bearer <JWT>`
  - `x-transaction-id: <UUID v4>`
  - `x-nonce: <base64(32 random bytes)>-<Date.now().toString(36)>`
- **Server-Side Token Configuration**:
  - Because `POST /auth/verifySignIn` requires a browser-issued Google reCAPTCHA v3 `token`, the Next.js server-side layer authenticates via `API_TOKEN` in `.env.local` (never exposed to the browser).

## Endpoint Mapping

| Requirement | API Endpoint | Available Fields | Notes / Gaps |
|---|---|---|---|
| **Students** | `GET /student?offset=0&pageSize=N` | `id`, `name`, `studentCode`, `email`, `mobile`, `course`, `courseId`, `courseType`, `domainName`, `domainId`, `batchName`, `batchId`, `hubName`, `paymentMethod`, `admissionDate`, `createdOn`, `status`, `statusCode`, `isActive`, `isOnHold`, `daysSinceHold`, `isStudentOnBreak`, `isSuspended`, `week`, `stage`, `repeatAbsentReviews`, `repAbsLimit`, `remainingLimit`, `advisorName`, `batchAssociate`, `toiStatus`, `toiAttempts` | Supports server-side pagination (`offset`, `pageSize`) and filtering (`studentId`, `isOnHold`, `isStudentOnBreak`, etc.). |
| **Student Detail** | `GET /student/details?studentId=<id>` | `coordinator`, `batch`, `domain`, `course`, `contact` (`policies`, `educationQualification`), `stage`, `exitDate`, `paymentMethod`, `week`, `studentCode` | Complements `/student?studentId=<id>`. |
| **Course** | `GET /course?offset=0&pageSize=10` | `id`, `name`, `noOfWeeks`, `repAbsLimit`, `type` | 3 active courses (`7 Months Course`, `1 Year Course`, `1 Year Premium Program`). |
| **Course Category (PAP / Upfront)** | `paymentMethod` on `GET /student` & `papStudents` / `upfrontStudents` on `GET /batch` and `GET /hub` | `paymentMethod` (`"PAP"`, `"Upfront"`, `"ISA"`, etc.) | Mapped directly to `PAP`, `Upfront`, or `Other/Unknown`. |
| **Examination & Reviews** | `GET /review?offset=0&pageSize=N` & `GET /review/student-reviews?studentId=<id>` & `GET /student/student-review-counts?studentId=<id>` | `reviewType`, `specialType` (`"Foundation"`, `"technical"`, `"Cool Off QA"`, `"Normal"`, etc.), `status` (`"passed"`, `"failed"`, `"absent"`, `null`), `scheduledOn`, `startTime`, `reviewTime`, `week`, `reviewer`; counts: `totalCount`, `passedCount`, `failedCount`, `absentCount`, `toiCount`, `qaCount`, `specialCount`, `normalCount` | Both examinations (Foundation / Technical / TOI / QA) and weekly reviews are served by `/review`. |
| **Attendance** | `GET /student/attendance/requests?offset=0&pageSize=N` & `GET /student/attendance/exceptions?studentId=<id>` | Leave / Late-Early requests (`requestType`, `requestSubType`, `status`, `startDate`, `endDate`, `totalLeaveDays`), exception types (`INTERNSHIP`, `TOI_FAILED`, `OTHER`) | **Limitation**: Raw daily session counts (`attendedSessions` / `totalExpectedSessions`) are not exposed by the API. Attendance health is derived from `absentCount` / `repeatAbsentReviews` vs `repAbsLimit` and leave/attendance requests where available, and raw session % is marked `Unavailable` rather than fabricated. |
| **Hold Status** | `isOnHold`, `daysSinceHold` on `GET /student`; `GET /student/heldHistory?studentId=<id>&status=0` | `isOnHold`, `daysSinceHold`, plus per-student hold history records | `daysSinceHold` is provided directly by the API for held students. |
| **Break Status** | `GET /student-break?offset=0&pageSize=N` & `GET /student-break/history?studentId=<id>&status=0` & `GET /student-break/counts?studentId=<id>&status=0` | `studentBreakId`, `studentId`, `studentName`, `batchName`, `domainName`, `courseName`, `week`, `startDate`, `endDate`, `status`, `breakType`, `breakReason`, `remarks` | Active/released break counts and start/end dates are available. |
| **Batches / Domains / Hubs** | `GET /batch`, `GET /domain/overall-stats`, `GET /domain/domain-wise-analytics`, `GET /hub` | Aggregate counts (`activeStudents`, `onHold`, `papStudents`, `upfrontStudents`, `quit`, `terminated`, `placed`, `passed`, `failed`) | Useful for macro-level operational context. |

## Known Limitations / Unavailable Fields

1. **Daily Session Attendance Percentage**: The API does not expose `(Attended Sessions / Total Expected Sessions)`. We display leave requests and review absence metrics (`absentCount`, `repeatAbsentReviews` vs `repAbsLimit`) and mark raw session attendance percentage as unavailable when not provided.
2. **Permission-Scoped Endpoints (403)**: For the current `QA_Associate_With_Review_Access` role, `/student/suspension`, `/student-break/break-stats`, and `/student-break/break-summary` return `403`. Break statistics are computed directly from `GET /student-break` and `GET /student?isStudentOnBreak=true`.
3. **reCAPTCHA on Sign-In**: `POST /auth/verifySignIn` requires a browser-generated reCAPTCHA v3 `token`. The server-side integration uses `API_TOKEN` in `.env.local` (with `API_USERNAME` and `API_PASSWORD` retained for reference/Playwright E2E).
