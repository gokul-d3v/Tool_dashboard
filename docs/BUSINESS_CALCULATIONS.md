# Business Calculations & Metric Definitions

All business calculations are centralized in `src/services/calculations.ts` and `src/services/attention.ts`.

## Core Metrics

1. **Attendance Percentage**
   - Formula: `(Attended Sessions / Total Expected Sessions) × 100`
   - Edge cases: Returns `null` (unavailable) if `Total Expected Sessions <= 0` or data is missing. Clamped to `0–100` and rounded to 1 decimal place.

2. **Examination Pass Percentage**
   - Formula: `(Passed Examinations / Completed Examinations) × 100`
   - Edge cases: `Cancelled` and `Pending` examinations are excluded from `Completed Examinations`. Returns `null` if no completed examinations exist.

3. **Review Completion Percentage**
   - Formula: `(Completed Reviews / Expected Reviews) × 100`
   - Edge cases: `Cancelled` reviews are excluded from `Expected Reviews`. Returns `null` if no expected reviews exist.

4. **Hold Days**
   - Active hold: Calendar days from `startDate` to `referenceDate` (current date).
   - Completed hold: Calendar days from `startDate` to `endDate`.
   - Cancelled or invalid-date holds are excluded (`null`).

5. **Break Days**
   - Active / Overdue break: Calendar days from `startDate` to `referenceDate`.
   - Completed break: Calendar days from `startDate` to `actualReturnDate` (falling back to `expectedReturnDate` if `actualReturnDate` is missing).

6. **Performance Categorization**
   - Uses the average of available Pass Percentage and Attendance Percentage:
     - `>= 85`: Excellent
     - `>= 75`: Good
     - `>= 60`: Average
     - `>= 45`: Needs Improvement
     - `< 45`: Critical
   - Returns `Unavailable` when neither metric is available.
