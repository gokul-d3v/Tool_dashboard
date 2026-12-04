# AcademicOps — Student Performance & Operations Intelligence Dashboard

Enterprise academic operations dashboard built with Next.js (App Router), TypeScript (strict), Tailwind CSS, Recharts, TanStack Table, TanStack Query, and Zod, backed by the live Brocamp Tool API (`https://api.brototype.com/tool/api`).

## Features

- **Executive Operations Overview (`/`)**: 9 clickable KPI cards, rule-based **Students Requiring Attention** table, Performance Distribution, PAP vs Upfront comparison, Monthly Trends, Status Distribution, Examination Analytics, and Attendance Analytics.
- **Student Management (`/students`)**: High-performance TanStack Table with global search, combined multi-filters, sorting, pagination, column visibility, and drill-down to individual student profiles.
- **Individual Student Dashboard (`/students/[id]`)**: Complete profile, exam/review outcomes, chronological activity timeline, and attention indicators with explicit explanations.
- **Hold Monitoring (`/holds`) & Break Monitoring (`/breaks`)**: Separate operational tracking for held students (duration distribution, extended holds) and break students (start/expected/actual return dates, overdue alerts).
- **Exams & Reviews (`/academics`)**: Examination pass/fail analytics, course-wise comparison, review history, and live attendance/leave requests.
- **Report Generation (`/reports`)**: 9 configurable report types with live preview and full-dataset exports to **PDF**, **Excel (XLSX)**, and **CSV**.

## Setup

1. Install dependencies:
   ```bash
   npm install
   ```
2. Configure `.env.local` (never commit `.env.local`):
   ```bash
   cp .env.example .env.local
   ```
   Fill in `API_BASE_URL`, `API_TOKEN`, `API_USERNAME`, `API_PASSWORD`, and `API_TIMEOUT`.
3. Run development server:
   ```bash
   npm run dev
   ```
   *(In sandboxed environments where Turbopack child-process loopback is restricted, run `npx next dev --webpack`.)*

## Verification Commands

- `npm run typecheck` — TypeScript strict check
- `npm run lint` — ESLint
- `npm test` — Vitest unit & integration suite
- `npx next build --webpack` — Production build

## Documentation

- [API Mapping](docs/API_MAPPING.md)
- [Business Calculations](docs/BUSINESS_CALCULATIONS.md)
