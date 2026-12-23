import { useEffect, useRef, useState } from 'react';
import {
  Download,
  Printer,
  RotateCcw,
  Plus,
  Trash2,
  CheckCircle2,
  ArrowRight,
  Save,
} from 'lucide-react';
import {
  calculateSectionProgress,
  calculateWorksheetProgress,
  createEmptyWorksheetData,
  getFirstIncompleteSectionId,
  type WorksheetDefinition,
} from '../../lib/worksheets';
import { exportAllWorksheetsPdf, exportWorksheetPdf } from '../../lib/export';
import type { WorksheetResponseRow } from '../../types/database';
import { ConfirmModal } from '../ConfirmModal';
import { useToast } from '../Toast';

interface WorksheetEditorProps {
  definition: WorksheetDefinition;
  initialRow: WorksheetResponseRow | undefined;
  allResponses: WorksheetResponseRow[];
  onSave: (
    worksheetId: string,
    data: Record<string, any>,
    completionPct: number,
    lastSection: string
  ) => Promise<void>;
  onReset: (worksheetId: string) => Promise<void>;
  onNextWorksheet?: () => void;
}

export function WorksheetEditor({
  definition,
  initialRow,
  allResponses,
  onSave,
  onReset,
  onNextWorksheet,
}: WorksheetEditorProps) {
  const { notify } = useToast();
  const [data, setData] = useState<Record<string, any>>(() => ({
    ...createEmptyWorksheetData(definition),
    ...(initialRow?.data || {}),
  }));
  const [activeSectionId, setActiveSectionId] = useState<string>(
    () =>
      initialRow?.last_section ||
      getFirstIncompleteSectionId(definition, {
        ...createEmptyWorksheetData(definition),
        ...(initialRow?.data || {}),
      })
  );
  const [saveState, setSaveState] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const [resetOpen, setResetOpen] = useState(false);
  const [resetting, setResetting] = useState(false);
  const saveTimerRef = useRef<number | null>(null);
  const hydratedRef = useRef<string>('');

  // Reset state cleanly whenever switching worksheets
  useEffect(() => {
    if (hydratedRef.current !== definition.id) {
      const merged = {
        ...createEmptyWorksheetData(definition),
        ...(initialRow?.data || {}),
      };
      setData(merged);
      setActiveSectionId(
        initialRow?.last_section || getFirstIncompleteSectionId(definition, merged)
      );
      setSaveState('idle');
      hydratedRef.current = definition.id;
    }
  }, [definition, initialRow]);

  useEffect(() => {
    return () => {
      if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current);
    };
  }, []);

  const persistNow = async (nextData: Record<string, any>, sectionId: string) => {
    setSaveState('saving');
    try {
      const pct = calculateWorksheetProgress(definition, nextData);
      await onSave(definition.id, nextData, pct, sectionId);
      setSaveState('saved');
    } catch {
      setSaveState('error');
    }
  };

  const scheduleSave = (nextData: Record<string, any>, sectionId: string) => {
    setSaveState('saving');
    if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current);
    saveTimerRef.current = window.setTimeout(() => {
      void persistNow(nextData, sectionId);
    }, 650);
  };

  const updateField = (key: string, value: any) => {
    const next = { ...data, [key]: value };
    setData(next);
    scheduleSave(next, activeSectionId);
  };

  const updateTableCell = (tableKey: string, rowIdx: number, colKey: string, value: string) => {
    const currentRows: Record<string, string>[] = Array.isArray(data[tableKey])
      ? [...data[tableKey]]
      : [];
    currentRows[rowIdx] = { ...(currentRows[rowIdx] || {}), [colKey]: value };
    const next = { ...data, [tableKey]: currentRows };
    setData(next);
    scheduleSave(next, activeSectionId);
  };

  const addTableRow = (tableKey: string, colKeys: string[]) => {
    const currentRows: Record<string, string>[] = Array.isArray(data[tableKey])
      ? [...data[tableKey]]
      : [];
    const emptyRow: Record<string, string> = {};
    colKeys.forEach((k) => {
      emptyRow[k] = '';
    });
    const next = { ...data, [tableKey]: [...currentRows, emptyRow] };
    setData(next);
    scheduleSave(next, activeSectionId);
  };

  const removeTableRow = (tableKey: string, rowIdx: number) => {
    const currentRows: Record<string, string>[] = Array.isArray(data[tableKey])
      ? [...data[tableKey]]
      : [];
    if (currentRows.length <= 1) return;
    currentRows.splice(rowIdx, 1);
    const next = { ...data, [tableKey]: currentRows };
    setData(next);
    scheduleSave(next, activeSectionId);
  };

  const handleConfirmReset = async () => {
    setResetting(true);
    try {
      await onReset(definition.id);
      const blank = createEmptyWorksheetData(definition);
      setData(blank);
      setActiveSectionId(definition.sections[0]?.id || '');
      setSaveState('idle');
      setResetOpen(false);
      notify('success', `Worksheet ${definition.number} cleared.`);
    } catch (err: any) {
      notify('error', err?.message || 'Failed to reset worksheet.');
    } finally {
      setResetting(false);
    }
  };

  const overallPct = calculateWorksheetProgress(definition, data);

  return (
    <div className="space-y-8 animate-settle print-surface">
      {/* Header */}
      <header className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-6 border-b hairline-gold">
        <div className="space-y-2 max-w-2xl">
          <p className="text-xs font-mono text-[#D4AF37] tabular-nums">
            Worksheet 0{definition.number} of 06 · {overallPct}% complete
          </p>
          <h1 className="text-[clamp(2rem,3.4vw,3rem)] font-medium leading-[1.08]">
            {definition.title}
          </h1>
          <p className="text-sm leading-relaxed text-[#A5A5A5]">{definition.description}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0 no-print">
          <button
            type="button"
            onClick={() => void persistNow(data, activeSectionId)}
            className="px-3.5 py-2 text-xs border hairline-gold text-[#F0D98A] hover:border-[#D4AF37] inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <Save className="w-3.5 h-3.5" />
            {saveState === 'saving'
              ? 'Saving…'
              : saveState === 'saved'
              ? 'Saved'
              : saveState === 'error'
              ? 'Retry Save'
              : 'Save'}
          </button>
          <button
            type="button"
            onClick={() => exportWorksheetPdf(definition, data)}
            className="px-3.5 py-2 text-xs border border-[#2C2C2C] text-[#F5F3ED] hover:border-[#D4AF37] inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <Download className="w-3.5 h-3.5" />
            PDF
          </button>
          <button
            type="button"
            onClick={() => exportAllWorksheetsPdf(allResponses)}
            className="px-3.5 py-2 text-xs border border-[#2C2C2C] text-[#F5F3ED] hover:border-[#D4AF37] inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <Download className="w-3.5 h-3.5" />
            All 6 PDF
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="px-3.5 py-2 text-xs border border-[#2C2C2C] text-[#F5F3ED] hover:border-[#D4AF37] inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <Printer className="w-3.5 h-3.5" />
            Print
          </button>
          <button
            type="button"
            onClick={() => setResetOpen(true)}
            className="px-3.5 py-2 text-xs border border-[#2C2C2C] text-[#A5A5A5] hover:text-[#FCA5A5] hover:border-[#DC2626]/60 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset
          </button>
        </div>
      </header>

      {/* Progress & Section Jump Bar */}
      <div className="space-y-4 no-print">
        <div className="h-1 bg-[#1D1D1D] overflow-hidden">
          <div
            className="h-full bg-[#D4AF37] transition-all duration-300"
            style={{ width: `${overallPct}%` }}
          />
        </div>
        <div className="flex flex-wrap gap-2">
          {definition.sections.map((section, idx) => {
            const sp = calculateSectionProgress(section, data);
            const active = activeSectionId === section.id;
            return (
              <a
                key={section.id}
                href={`#${section.id}`}
                onClick={() => setActiveSectionId(section.id)}
                className={`px-3 py-1.5 text-xs border transition-colors inline-flex items-center gap-2 whitespace-nowrap shrink-0 ${
                  active
                    ? 'border-[#D4AF37] bg-[#D4AF37]/12 text-[#F0D98A]'
                    : 'border-[#2A2A2A] bg-[#151515] text-[#A5A5A5] hover:text-[#F5F3ED]'
                }`}
              >
                {sp === 100 && <CheckCircle2 className="w-3 h-3 text-[#D4AF37]" />}
                <span>
                  {idx + 1}. {section.title}
                </span>
                <span className="font-mono tabular-nums text-[11px] opacity-75">{sp}%</span>
              </a>
            );
          })}
        </div>
      </div>

      {/* Sections */}
      <div className="space-y-10">
        {definition.sections.map((section, idx) => {
          const sp = calculateSectionProgress(section, data);
          const rows: Record<string, string>[] = section.table
            ? Array.isArray(data[section.table.key])
              ? data[section.table.key]
              : []
            : [];

          return (
            <section
              key={section.id}
              id={section.id}
              onFocusCapture={() => setActiveSectionId(section.id)}
              className="bg-[#151515] border hairline-gold p-6 sm:p-8 space-y-6"
            >
              <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2 border-b border-[#242424] pb-4">
                <div>
                  <h2 className="text-2xl sm:text-3xl font-medium text-[#F5F3ED]">
                    Part {idx + 1}. {section.title}
                  </h2>
                  <p className="mt-1.5 text-sm text-[#A5A5A5] leading-relaxed max-w-2xl">
                    {section.instruction}
                  </p>
                </div>
                <span className="font-mono tabular-nums text-xs text-[#D4AF37] shrink-0">
                  {sp}% complete
                </span>
              </div>

              {section.table && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-[#A5A5A5]">{section.table.label}</span>
                    {section.table.allowAddRemove && (
                      <button
                        type="button"
                        onClick={() =>
                          addTableRow(
                            section.table!.key,
                            section.table!.columns.map((c) => c.key)
                          )
                        }
                        className="text-xs text-[#D4AF37] hover:text-[#F0D98A] inline-flex items-center gap-1 no-print"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        Add row
                      </button>
                    )}
                  </div>

                  <div className="overflow-x-auto border border-[#262626]">
                    <table className="w-full min-w-[680px] border-collapse text-left text-sm">
                      <thead className="bg-[#1D1D1D] border-b border-[#2B2B2B]">
                        <tr>
                          {section.table.columns.map((col) => (
                            <th
                              key={col.key}
                              className="px-3 py-2.5 text-xs font-medium text-[#F0D98A] whitespace-nowrap"
                            >
                              {col.label}
                            </th>
                          ))}
                          {section.table.allowAddRemove && (
                            <th className="w-10 px-2 py-2.5 no-print" aria-label="Row actions" />
                          )}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#222222] bg-[#0B0B0B]">
                        {rows.map((row, rIdx) => (
                          <tr key={rIdx} className="align-top">
                            {section.table!.columns.map((col, cIdx) => {
                              const isFixedLabel =
                                cIdx === 0 &&
                                Boolean(section.table!.fixedFirstColValues?.[rIdx]) &&
                                !section.table!.allowAddRemove;

                              return (
                                <td key={col.key} className="p-2">
                                  {isFixedLabel ? (
                                    <span className="inline-block px-2 py-1.5 text-xs font-medium text-[#F0D98A] whitespace-nowrap">
                                      {row[col.key]}
                                    </span>
                                  ) : col.kind === 'select' ? (
                                    <select
                                      value={row[col.key] || ''}
                                      onChange={(e) =>
                                        updateTableCell(
                                          section.table!.key,
                                          rIdx,
                                          col.key,
                                          e.target.value
                                        )
                                      }
                                      className="w-full bg-[#151515] border border-[#2A2A2A] focus:border-[#D4AF37] px-2.5 py-1.5 text-xs text-[#F5F3ED] outline-none"
                                    >
                                      {(col.options || []).map((opt) => (
                                        <option key={opt} value={opt}>
                                          {opt || 'Select…'}
                                        </option>
                                      ))}
                                    </select>
                                  ) : (
                                    <textarea
                                      rows={2}
                                      value={row[col.key] || ''}
                                      onChange={(e) =>
                                        updateTableCell(
                                          section.table!.key,
                                          rIdx,
                                          col.key,
                                          e.target.value
                                        )
                                      }
                                      placeholder={col.placeholder || ''}
                                      className="w-full bg-[#151515] border border-[#2A2A2A] focus:border-[#D4AF37] px-2.5 py-1.5 text-xs text-[#F5F3ED] placeholder:text-[#555555] outline-none resize-y min-h-[38px]"
                                    />
                                  )}
                                </td>
                              );
                            })}
                            {section.table!.allowAddRemove && (
                              <td className="p-2 text-center no-print">
                                <button
                                  type="button"
                                  onClick={() => removeTableRow(section.table!.key, rIdx)}
                                  disabled={rows.length <= 1}
                                  className="p-1 text-[#666666] hover:text-[#FCA5A5] disabled:opacity-25 transition-colors"
                                  aria-label={`Remove row ${rIdx + 1}`}
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </td>
                            )}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {section.fields && section.fields.length > 0 && (
                <div className="space-y-5">
                  {section.fields.map((field) => (
                    <label key={field.key} className="block space-y-2">
                      <span className="text-sm font-medium text-[#F5F3ED] block">
                        {field.label}
                      </span>
                      {field.kind === 'textarea' ? (
                        <textarea
                          rows={field.rows || 4}
                          value={data[field.key] || ''}
                          onChange={(e) => updateField(field.key, e.target.value)}
                          placeholder={field.placeholder}
                          className="w-full bg-[#0B0B0B] border border-[#2B2B2B] focus:border-[#D4AF37] px-3.5 py-2.5 text-sm text-[#F5F3ED] placeholder:text-[#595959] outline-none leading-relaxed resize-y"
                        />
                      ) : field.kind === 'select' ? (
                        <select
                          value={data[field.key] || ''}
                          onChange={(e) => updateField(field.key, e.target.value)}
                          className="w-full sm:w-72 bg-[#0B0B0B] border border-[#2B2B2B] focus:border-[#D4AF37] px-3.5 py-2.5 text-sm text-[#F5F3ED] outline-none"
                        >
                          {(field.options || []).map((opt) => (
                            <option key={opt} value={opt}>
                              {opt || 'Select…'}
                            </option>
                          ))}
                        </select>
                      ) : field.kind === 'date' ? (
                        <input
                          type="date"
                          value={data[field.key] || ''}
                          onChange={(e) => updateField(field.key, e.target.value)}
                          className="bg-[#0B0B0B] border border-[#2B2B2B] focus:border-[#D4AF37] px-3.5 py-2.5 text-sm text-[#F5F3ED] outline-none"
                        />
                      ) : (
                        <input
                          type="text"
                          value={data[field.key] || ''}
                          onChange={(e) => updateField(field.key, e.target.value)}
                          placeholder={field.placeholder}
                          className="w-full bg-[#0B0B0B] border border-[#2B2B2B] focus:border-[#D4AF37] px-3.5 py-2.5 text-sm text-[#F5F3ED] placeholder:text-[#595959] outline-none"
                        />
                      )}
                    </label>
                  ))}
                </div>
              )}
            </section>
          );
        })}
      </div>

      {/* Bottom Next Worksheet Step */}
      {onNextWorksheet && (
        <div className="flex items-center justify-between pt-6 border-t hairline-gold no-print">
          <span className="text-xs text-[#A5A5A5]">
            {overallPct === 100
              ? 'Worksheet complete.'
              : 'Changes autosave to your private Supabase workspace.'}
          </span>
          <button
            type="button"
            onClick={onNextWorksheet}
            className="px-5 py-2.5 text-sm font-medium bg-[#D4AF37] text-[#0B0B0B] hover:bg-[#F0D98A] transition-colors inline-flex items-center gap-2"
          >
            Next Worksheet
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      )}

      <ConfirmModal
        open={resetOpen}
        title={`Reset Worksheet ${definition.number}?`}
        description="This permanently clears your saved answers in this worksheet and restores all fields to blank."
        confirmLabel="Reset Worksheet"
        destructive
        loading={resetting}
        onConfirm={handleConfirmReset}
        onCancel={() => setResetOpen(false)}
      />
    </div>
  );
}
