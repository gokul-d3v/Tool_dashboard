import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import * as XLSX from 'xlsx';

export interface ReportRow {
  id: string;
  studentCode: string;
  name: string;
  course: string;
  courseCategory: string;
  status: string;
  enrollmentDate: string;
  attendancePercentage: number | null;
  examPassPercentage: number | null;
  reviewCompletionPercentage: number | null;
  holdDays: number;
  breakDays: number;
  performanceCategory: string;
  attentionFlags: string;
}

export interface ReportMetadata {
  reportTitle: string;
  generatedAt: string;
  appliedFilters: {
    course: string;
    category: string;
    status: string;
    dateFrom?: string;
    dateTo?: string;
  };
}

export function buildCsvContent(rows: ReportRow[]): string {
  const headers = [
    'Student ID',
    'Name',
    'Course',
    'Category',
    'Status',
    'Enrolled',
    'Attendance %',
    'Exam Pass %',
    'Review Completion %',
    'Hold Days',
    'Break Days',
    'Performance',
    'Attention Flags',
  ];

  const escapeCsv = (val: unknown) => {
    const str = val === null || val === undefined ? '' : String(val);
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const lines = [
    headers.join(','),
    ...rows.map((r) =>
      [
        r.studentCode || r.id,
        r.name,
        r.course,
        r.courseCategory,
        r.status,
        r.enrollmentDate ? r.enrollmentDate.slice(0, 10) : '',
        r.attendancePercentage ?? 'N/A',
        r.examPassPercentage ?? 'N/A',
        r.reviewCompletionPercentage ?? 'N/A',
        r.holdDays,
        r.breakDays,
        r.performanceCategory,
        r.attentionFlags,
      ]
        .map(escapeCsv)
        .join(',')
    ),
  ];

  return lines.join('\n');
}

export function downloadCsv(rows: ReportRow[], filename: string) {
  const csv = buildCsvContent(rows);
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${filename}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

export function downloadXlsx(rows: ReportRow[], metadata: ReportMetadata, filename: string) {
  const wb = XLSX.utils.book_new();
  const sheetData = rows.map((r) => ({
    'Student ID': r.studentCode || r.id,
    Name: r.name,
    Course: r.course,
    Category: r.courseCategory,
    Status: r.status,
    'Enrollment Date': r.enrollmentDate ? r.enrollmentDate.slice(0, 10) : '',
    'Attendance %': r.attendancePercentage ?? 'N/A',
    'Exam Pass %': r.examPassPercentage ?? 'N/A',
    'Review Completion %': r.reviewCompletionPercentage ?? 'N/A',
    'Hold Days': r.holdDays,
    'Break Days': r.breakDays,
    Performance: r.performanceCategory,
    'Attention Flags': r.attentionFlags,
  }));

  const ws = XLSX.utils.json_to_sheet(sheetData);
  XLSX.utils.book_append_sheet(wb, ws, 'Report Data');

  const metaSheet = XLSX.utils.json_to_sheet([
    { Key: 'Report', Value: metadata.reportTitle },
    { Key: 'Generated At', Value: metadata.generatedAt },
    { Key: 'Course Filter', Value: metadata.appliedFilters.course },
    { Key: 'Category Filter', Value: metadata.appliedFilters.category },
    { Key: 'Status Filter', Value: metadata.appliedFilters.status },
    { Key: 'Total Exported Rows', Value: rows.length },
  ]);
  XLSX.utils.book_append_sheet(wb, metaSheet, 'Metadata');
  XLSX.writeFile(wb, `${filename}.xlsx`);
}

export function downloadPdf(rows: ReportRow[], metadata: ReportMetadata, filename: string) {
  const doc = new jsPDF({ orientation: 'landscape' });
  doc.setFontSize(14);
  doc.text(metadata.reportTitle, 14, 16);
  doc.setFontSize(9);
  doc.text(
    `Generated: ${new Date(metadata.generatedAt).toLocaleString()} | Course: ${metadata.appliedFilters.course} | Category: ${metadata.appliedFilters.category} | Status: ${metadata.appliedFilters.status} | Rows: ${rows.length}`,
    14,
    23
  );

  autoTable(doc, {
    startY: 28,
    head: [
      [
        'ID',
        'Name',
        'Course',
        'Category',
        'Status',
        'Att %',
        'Pass %',
        'Hold d',
        'Break d',
        'Performance',
      ],
    ],
    body: rows.map((r) => [
      r.studentCode || r.id.slice(0, 8),
      r.name,
      r.course,
      r.courseCategory,
      r.status,
      r.attendancePercentage !== null ? `${r.attendancePercentage}%` : 'N/A',
      r.examPassPercentage !== null ? `${r.examPassPercentage}%` : 'N/A',
      `${r.holdDays}d`,
      `${r.breakDays}d`,
      r.performanceCategory,
    ]),
    styles: { fontSize: 8 },
    headStyles: { fillColor: [30, 41, 59] },
  });

  doc.save(`${filename}.pdf`);
}
