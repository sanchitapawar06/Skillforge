import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import type {
  DailyReflection,
  DailyTask,
  Project,
  WeeklyReview,
  WorksheetResponseRow,
} from '../types/database';
import { WORKSHEET_DEFINITIONS, type WorksheetDefinition } from './worksheets';

const GOLD: [number, number, number] = [180, 142, 42];
const DARK: [number, number, number] = [20, 20, 20];
const MUTED: [number, number, number] = [100, 100, 100];

function addDocHeader(doc: jsPDF, title: string, subtitle: string) {
  doc.setFillColor(14, 14, 14);
  doc.rect(0, 0, doc.internal.pageSize.getWidth(), 34, 'F');

  doc.setTextColor(212, 175, 55);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.text('THE S BUILDBOOK', 14, 13);

  doc.setTextColor(245, 243, 237);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.text(title, 14, 22);

  doc.setTextColor(180, 180, 180);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.text(subtitle, 14, 29);

  return 42;
}

function appendWorksheet(doc: jsPDF, def: WorksheetDefinition, data: Record<string, any>, startY: number): number {
  let y = startY;
  const pageH = doc.internal.pageSize.getHeight();

  for (const section of def.sections) {
    if (y > pageH - 42) {
      doc.addPage();
      y = 20;
    }

    doc.setDrawColor(...GOLD);
    doc.setLineWidth(0.5);
    doc.line(14, y, doc.internal.pageSize.getWidth() - 14, y);
    y += 6;

    doc.setTextColor(...DARK);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.text(section.title, 14, y);
    y += 5;

    doc.setTextColor(...MUTED);
    doc.setFont('helvetica', 'italic');
    doc.setFontSize(8.5);
    const instLines = doc.splitTextToSize(section.instruction, 182);
    doc.text(instLines, 14, y);
    y += instLines.length * 4 + 4;

    if (section.fields?.length) {
      for (const field of section.fields) {
        if (y > pageH - 28) {
          doc.addPage();
          y = 20;
        }
        doc.setTextColor(...DARK);
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(9.5);
        doc.text(field.label, 14, y);
        y += 4.5;

        const rawVal = data[field.key];
        const textVal =
          typeof rawVal === 'boolean'
            ? rawVal
              ? 'Yes'
              : 'No'
            : String(rawVal ?? '').trim() || '(Blank)';

        doc.setTextColor(textVal === '(Blank)' ? 140 : 40, textVal === '(Blank)' ? 140 : 40, textVal === '(Blank)' ? 140 : 40);
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(9);
        const lines = doc.splitTextToSize(textVal, 180);
        doc.text(lines, 14, y);
        y += Math.max(6, lines.length * 4.5) + 3;
      }
    }

    if (section.table) {
      const rows: Record<string, string>[] = Array.isArray(data[section.table.key])
        ? data[section.table.key]
        : [];
      const head = [section.table.columns.map((c) => c.label)];
      const body = rows.map((r) => section.table!.columns.map((c) => r[c.key] || ''));

      autoTable(doc, {
        startY: y,
        head,
        body: body.length ? body : [section.table.columns.map(() => '—')],
        theme: 'grid',
        headStyles: {
          fillColor: [24, 24, 24],
          textColor: [240, 217, 138],
          fontSize: 8,
        },
        bodyStyles: {
          fontSize: 8,
          textColor: [30, 30, 30],
        },
        margin: { left: 14, right: 14 },
      });
      y = (doc as any).lastAutoTable?.finalY ? (doc as any).lastAutoTable.finalY + 10 : y + 20;
    }
  }

  return y;
}

export function exportWorksheetPdf(def: WorksheetDefinition, data: Record<string, any>) {
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  const y = addDocHeader(
    doc,
    `Worksheet ${def.number}: ${def.title}`,
    `Exported ${new Date().toLocaleDateString('en-US', { dateStyle: 'long' })} · ${def.subtitle}`
  );
  appendWorksheet(doc, def, data, y);
  doc.save(`the-s-buildbook-worksheet-${def.number}.pdf`);
}

export function exportAllWorksheetsPdf(responses: WorksheetResponseRow[]) {
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  const byId = new Map(responses.map((r) => [r.worksheet_id, r.data || {}]));

  WORKSHEET_DEFINITIONS.forEach((def, idx) => {
    if (idx > 0) doc.addPage();
    const y = addDocHeader(
      doc,
      `Worksheet ${def.number}: ${def.title}`,
      `Complete Buildbook Export · ${new Date().toLocaleDateString('en-US', { dateStyle: 'long' })}`
    );
    appendWorksheet(doc, def, byId.get(def.id) || {}, y);
  });

  doc.save('the-s-buildbook-complete-workbook.pdf');
}

export function exportProjectsCalendarPdf(projects: Project[]) {
  const doc = new jsPDF({ unit: 'mm', format: 'a4', orientation: 'landscape' });
  const y = addDocHeader(
    doc,
    '12-Month Project Shipping Calendar',
    `Exported ${new Date().toLocaleDateString('en-US', { dateStyle: 'long' })} · ${projects.length} project(s)`
  );

  autoTable(doc, {
    startY: y,
    head: [['Month', 'Title', 'Problem Solved', 'Target Users', 'Skills', 'Deadline', 'Status', 'Live / Repo']],
    body: projects.length
      ? projects.map((p) => [
          p.month_index ? `Month ${p.month_index}` : '—',
          p.title,
          p.problem_solved,
          p.target_users,
          p.skills_demonstrated,
          p.monthly_deadline || '—',
          p.status,
          p.live_url || p.github_url || '—',
        ])
      : [['—', 'No projects recorded yet', '', '', '', '', '', '']],
    theme: 'grid',
    headStyles: { fillColor: [24, 24, 24], textColor: [240, 217, 138], fontSize: 8 },
    bodyStyles: { fontSize: 7.5 },
    margin: { left: 14, right: 14 },
  });

  doc.save('the-s-buildbook-project-calendar.pdf');
}

export function exportActivityReportPdf(
  title: string,
  tasks: DailyTask[],
  reflections: DailyReflection[],
  reviews: WeeklyReview[]
) {
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  let y = addDocHeader(
    doc,
    title,
    `Generated ${new Date().toLocaleDateString('en-US', { dateStyle: 'long' })}`
  );

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(...DARK);
  doc.text('Tasks Log', 14, y);
  y += 4;

  autoTable(doc, {
    startY: y,
    head: [['Date', 'Task', 'Category', 'Priority', 'Est (m)', 'Actual (m)', 'Status']],
    body: tasks.length
      ? tasks.map((t) => [
          t.task_date,
          t.title,
          t.category,
          t.priority,
          String(t.estimated_minutes),
          String(t.actual_minutes),
          t.status,
        ])
      : [['—', 'No tasks recorded', '', '', '', '', '']],
    theme: 'grid',
    headStyles: { fillColor: [24, 24, 24], textColor: [240, 217, 138], fontSize: 8 },
    bodyStyles: { fontSize: 8 },
    margin: { left: 14, right: 14 },
  });

  y = ((doc as any).lastAutoTable?.finalY || y + 20) + 10;
  if (reflections.length) {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.text('Daily Reflections', 14, y);
    y += 4;
    autoTable(doc, {
      startY: y,
      head: [['Date', 'Learned', 'Built', 'Accomplished', 'Improve Tomorrow']],
      body: reflections.map((r) => [
        r.reflection_date,
        r.learned_today,
        r.built_today,
        r.accomplished,
        r.improve_tomorrow,
      ]),
      theme: 'grid',
      headStyles: { fillColor: [24, 24, 24], textColor: [240, 217, 138], fontSize: 8 },
      bodyStyles: { fontSize: 7.5 },
      margin: { left: 14, right: 14 },
    });
    y = ((doc as any).lastAutoTable?.finalY || y + 20) + 10;
  }

  if (reviews.length) {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.text('Weekly Reviews', 14, y);
    y += 4;
    autoTable(doc, {
      startY: y,
      head: [['Week Of', 'Worked', 'Did Not Work', 'Completed', 'Next Week', 'Shipped']],
      body: reviews.map((rv) => [
        rv.week_start,
        rv.what_worked,
        rv.what_didnt_work,
        rv.what_completed,
        rv.change_next_week,
        rv.shipped_something ? `Yes — ${rv.shipped_summary}` : 'No',
      ]),
      theme: 'grid',
      headStyles: { fillColor: [24, 24, 24], textColor: [240, 217, 138], fontSize: 8 },
      bodyStyles: { fontSize: 7.5 },
      margin: { left: 14, right: 14 },
    });
  }

  doc.save(`${title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.pdf`);
}

export function downloadJson(filename: string, payload: unknown) {
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
