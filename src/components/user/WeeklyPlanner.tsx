import { useEffect, useState, type FormEvent } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Plus,
  CheckCircle2,
  Circle,
  Trash2,
  Save,
  Download,
} from 'lucide-react';
import type {
  DailyReflection,
  DailyTask,
  ScheduleCategory,
  WeeklyReview,
  WeeklyScheduleBlock,
} from '../../types/database';
import { getWeekStart } from '../../lib/supabase';
import { exportActivityReportPdf } from '../../lib/export';
import { useToast } from '../Toast';

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const BLOCK_CATS: ScheduleCategory[] = ['Deep Work', 'Learning', 'Sharing', 'Recovery'];

interface WeeklyPlannerProps {
  mode: 'planner' | 'review';
  blocks: WeeklyScheduleBlock[];
  reviews: WeeklyReview[];
  tasks: DailyTask[];
  reflections: DailyReflection[];
  onCreateBlock: (b: Omit<WeeklyScheduleBlock, 'id' | 'user_id' | 'created_at' | 'updated_at'>) => Promise<void>;
  onUpdateBlock: (id: string, patch: Partial<WeeklyScheduleBlock>) => Promise<void>;
  onDeleteBlock: (id: string) => Promise<void>;
  onSaveReview: (r: Omit<WeeklyReview, 'id' | 'user_id' | 'created_at' | 'updated_at'>) => Promise<void>;
}

export function WeeklyPlanner({
  mode,
  blocks,
  reviews,
  tasks,
  reflections,
  onCreateBlock,
  onUpdateBlock,
  onDeleteBlock,
  onSaveReview,
}: WeeklyPlannerProps) {
  const { notify } = useToast();
  const [weekStart, setWeekStart] = useState(getWeekStart());
  const [tab, setTab] = useState<'planner' | 'review'>(mode);
  const [draggingId, setDraggingId] = useState<string | null>(null);

  const [title, setTitle] = useState('');
  const [dayOfWeek, setDayOfWeek] = useState(0);
  const [startTime, setStartTime] = useState('09:00');
  const [endTime, setEndTime] = useState('11:00');
  const [category, setCategory] = useState<ScheduleCategory>('Deep Work');

  const existingReview = reviews.find((r) => r.week_start === weekStart);
  const [worked, setWorked] = useState(existingReview?.what_worked || '');
  const [didntWork, setDidntWork] = useState(existingReview?.what_didnt_work || '');
  const [completed, setCompleted] = useState(existingReview?.what_completed || '');
  const [nextWeek, setNextWeek] = useState(existingReview?.change_next_week || '');
  const [shippedSomething, setShippedSomething] = useState(existingReview?.shipped_something || false);
  const [shippedSummary, setShippedSummary] = useState(existingReview?.shipped_summary || '');
  const [savingReview, setSavingReview] = useState(false);

  useEffect(() => {
    setTab(mode);
  }, [mode]);

  useEffect(() => {
    const r = reviews.find((x) => x.week_start === weekStart);
    setWorked(r?.what_worked || '');
    setDidntWork(r?.what_didnt_work || '');
    setCompleted(r?.what_completed || '');
    setNextWeek(r?.change_next_week || '');
    setShippedSomething(r?.shipped_something || false);
    setShippedSummary(r?.shipped_summary || '');
  }, [weekStart, reviews]);

  const shiftWeek = (deltaWeeks: number) => {
    const d = new Date(`${weekStart}T00:00:00`);
    d.setDate(d.getDate() + deltaWeeks * 7);
    setWeekStart(getWeekStart(d));
  };

  const weekBlocks = blocks.filter((b) => b.week_start === weekStart);
  const plannedCount = weekBlocks.length;
  const completedCount = weekBlocks.filter((b) => b.completed).length;

  const weekEnd = (() => {
    const d = new Date(`${weekStart}T00:00:00`);
    d.setDate(d.getDate() + 6);
    return d.toISOString().slice(0, 10);
  })();

  const weekTasks = tasks.filter((t) => t.task_date >= weekStart && t.task_date <= weekEnd);
  const weekTasksDone = weekTasks.filter((t) => t.status === 'completed').length;

  const handleAddBlock = async (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    await onCreateBlock({
      week_start: weekStart,
      day_of_week: dayOfWeek,
      start_time: startTime,
      end_time: endTime,
      title: title.trim(),
      category,
      completed: false,
      notes: '',
    });
    setTitle('');
    notify('success', 'Time block added.');
  };

  const handleSaveReview = async (e: FormEvent) => {
    e.preventDefault();
    setSavingReview(true);
    try {
      await onSaveReview({
        week_start: weekStart,
        what_worked: worked.trim(),
        what_didnt_work: didntWork.trim(),
        what_completed: completed.trim(),
        change_next_week: nextWeek.trim(),
        shipped_something: shippedSomething,
        shipped_summary: shippedSummary.trim(),
        planned_count: plannedCount + weekTasks.length,
        completed_count: completedCount + weekTasksDone,
      });
      notify('success', 'Weekly review saved.');
    } catch (err: any) {
      notify('error', err?.message || 'Failed to save review.');
    } finally {
      setSavingReview(false);
    }
  };

  return (
    <div className="space-y-8 animate-settle">
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b hairline-gold">
        <div>
          <p className="text-xs text-[#D4AF37]">Worksheet 6 Execution</p>
          <h1 className="text-4xl font-medium mt-1">
            {tab === 'planner' ? 'Weekly Planner' : 'Weekly Review'}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center border hairline-gold bg-[#151515]">
            <button
              type="button"
              onClick={() => shiftWeek(-1)}
              className="p-2 text-[#A5A5A5] hover:text-[#F5F3ED]"
              aria-label="Previous week"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="px-3 text-xs font-mono text-[#F5F3ED] whitespace-nowrap">
              Week of {weekStart}
            </span>
            <button
              type="button"
              onClick={() => shiftWeek(1)}
              className="p-2 text-[#A5A5A5] hover:text-[#F5F3ED]"
              aria-label="Next week"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
          <button
            type="button"
            onClick={() =>
              exportActivityReportPdf(
                `Weekly Report ${weekStart}`,
                weekTasks,
                reflections.filter((r) => r.reflection_date >= weekStart && r.reflection_date <= weekEnd),
                existingReview ? [existingReview] : []
              )
            }
            className="px-3.5 py-2 text-xs border border-[#2C2C2C] text-[#F5F3ED] hover:border-[#D4AF37] inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <Download className="w-3.5 h-3.5" />
            Export PDF
          </button>
        </div>
      </header>

      <div className="flex items-center gap-2 border-b hairline-gold">
        {(['planner', 'review'] as const).map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setTab(t)}
            className={`px-4 py-2.5 text-sm border-b-2 transition-colors ${
              tab === t
                ? 'border-[#D4AF37] text-[#F0D98A]'
                : 'border-transparent text-[#A5A5A5] hover:text-[#F5F3ED]'
            }`}
          >
            {t === 'planner' ? 'Monday–Sunday Schedule' : 'Weekly Review'}
          </button>
        ))}
      </div>

      {/* Planned vs Completed Comparison */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-5 pb-6 border-b hairline-gold">
        <div>
          <p className="text-xs text-[#A5A5A5]">Scheduled Blocks</p>
          <p className="mt-1 font-mono tabular-nums text-2xl">
            {completedCount}/{plannedCount}
          </p>
        </div>
        <div>
          <p className="text-xs text-[#A5A5A5]">Daily Tasks This Week</p>
          <p className="mt-1 font-mono tabular-nums text-2xl">
            {weekTasksDone}/{weekTasks.length}
          </p>
        </div>
        <div>
          <p className="text-xs text-[#A5A5A5]">Deep Work Blocks</p>
          <p className="mt-1 font-mono tabular-nums text-2xl">
            {weekBlocks.filter((b) => b.category === 'Deep Work').length}
          </p>
        </div>
        <div>
          <p className="text-xs text-[#A5A5A5]">Completion Rate</p>
          <p className="mt-1 font-mono tabular-nums text-2xl text-[#F0D98A]">
            {plannedCount + weekTasks.length > 0
              ? Math.round(((completedCount + weekTasksDone) / (plannedCount + weekTasks.length)) * 100)
              : 0}
            %
          </p>
        </div>
      </section>

      {tab === 'planner' ? (
        <div className="space-y-6">
          <form onSubmit={handleAddBlock} className="bg-[#151515] border hairline-gold p-5 grid grid-cols-1 sm:grid-cols-12 gap-3">
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Schedule block title (drag blocks between days below)"
              className="sm:col-span-4 bg-[#0B0B0B] border border-[#2C2C2C] focus:border-[#D4AF37] px-3 py-2 text-sm text-[#F5F3ED] outline-none"
            />
            <select
              value={dayOfWeek}
              onChange={(e) => setDayOfWeek(Number(e.target.value))}
              className="sm:col-span-2 bg-[#0B0B0B] border border-[#2C2C2C] px-2.5 py-2 text-xs text-[#F5F3ED] outline-none"
            >
              {DAYS.map((d, i) => (
                <option key={d} value={i}>
                  {d}
                </option>
              ))}
            </select>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as ScheduleCategory)}
              className="sm:col-span-2 bg-[#0B0B0B] border border-[#2C2C2C] px-2.5 py-2 text-xs text-[#F5F3ED] outline-none"
            >
              {BLOCK_CATS.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
            <input
              type="time"
              value={startTime}
              onChange={(e) => setStartTime(e.target.value)}
              className="sm:col-span-1 bg-[#0B0B0B] border border-[#2C2C2C] px-2 py-2 text-xs text-[#F5F3ED] outline-none"
            />
            <input
              type="time"
              value={endTime}
              onChange={(e) => setEndTime(e.target.value)}
              className="sm:col-span-1 bg-[#0B0B0B] border border-[#2C2C2C] px-2 py-2 text-xs text-[#F5F3ED] outline-none"
            />
            <button
              type="submit"
              className="sm:col-span-2 px-4 py-2 text-xs font-semibold bg-[#D4AF37] text-[#0B0B0B] hover:bg-[#F0D98A] inline-flex items-center justify-center gap-1.5"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Block
            </button>
          </form>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-7 gap-3">
            {DAYS.map((dayLabel, dayIdx) => {
              const items = weekBlocks
                .filter((b) => b.day_of_week === dayIdx)
                .sort((a, b) => a.start_time.localeCompare(b.start_time));

              return (
                <div
                  key={dayLabel}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={async (e) => {
                    e.preventDefault();
                    const id = e.dataTransfer.getData('text/plain') || draggingId;
                    setDraggingId(null);
                    if (!id) return;
                    const moving = weekBlocks.find((b) => b.id === id);
                    if (moving && moving.day_of_week !== dayIdx) {
                      await onUpdateBlock(id, { day_of_week: dayIdx });
                    }
                  }}
                  className="bg-[#151515] border hairline-gold min-h-[240px] flex flex-col"
                >
                  <div className="px-3 py-2.5 border-b border-[#242424] flex items-center justify-between">
                    <span className="text-xs font-medium text-[#F0D98A]">{dayLabel}</span>
                    <span className="font-mono text-[11px] text-[#7A7A7A]">{items.length}</span>
                  </div>
                  <div className="p-2.5 space-y-2 flex-1">
                    {items.length === 0 ? (
                      <p className="text-[11px] text-[#595959] py-4 text-center">Drop or add</p>
                    ) : (
                      items.map((block) => (
                        <div
                          key={block.id}
                          draggable
                          onDragStart={(e) => {
                            setDraggingId(block.id);
                            e.dataTransfer.setData('text/plain', block.id);
                          }}
                          className="bg-[#0B0B0B] border border-[#292929] hover:border-[#D4AF37]/60 p-2.5 space-y-1.5 cursor-grab active:cursor-grabbing"
                        >
                          <div className="flex items-start justify-between gap-1.5">
                            <button
                              type="button"
                              onClick={() =>
                                void onUpdateBlock(block.id, { completed: !block.completed })
                              }
                              className="text-left flex items-start gap-1.5 min-w-0 flex-1"
                            >
                              {block.completed ? (
                                <CheckCircle2 className="w-3.5 h-3.5 text-[#D4AF37] shrink-0 mt-0.5" />
                              ) : (
                                <Circle className="w-3.5 h-3.5 text-[#666666] shrink-0 mt-0.5" />
                              )}
                              <span
                                className={`text-xs leading-snug ${
                                  block.completed ? 'line-through text-[#7A7A7A]' : 'text-[#F5F3ED]'
                                }`}
                              >
                                {block.title}
                              </span>
                            </button>
                            <button
                              type="button"
                              onClick={() => void onDeleteBlock(block.id)}
                              className="text-[#555555] hover:text-[#FCA5A5] shrink-0"
                              aria-label="Delete block"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          </div>
                          <p className="font-mono text-[10px] text-[#888888]">
                            {block.start_time}–{block.end_time} · {block.category}
                          </p>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        <form onSubmit={handleSaveReview} className="bg-[#151515] border hairline-gold p-6 sm:p-8 space-y-5 max-w-3xl">
          <label className="block space-y-1.5">
            <span className="text-sm font-medium text-[#F5F3ED]">What worked?</span>
            <textarea
              rows={3}
              value={worked}
              onChange={(e) => setWorked(e.target.value)}
              className="w-full bg-[#0B0B0B] border border-[#2C2C2C] focus:border-[#D4AF37] px-3.5 py-2.5 text-sm text-[#F5F3ED] outline-none"
            />
          </label>
          <label className="block space-y-1.5">
            <span className="text-sm font-medium text-[#F5F3ED]">What didn&apos;t work?</span>
            <textarea
              rows={3}
              value={didntWork}
              onChange={(e) => setDidntWork(e.target.value)}
              className="w-full bg-[#0B0B0B] border border-[#2C2C2C] focus:border-[#D4AF37] px-3.5 py-2.5 text-sm text-[#F5F3ED] outline-none"
            />
          </label>
          <label className="block space-y-1.5">
            <span className="text-sm font-medium text-[#F5F3ED]">What did I complete?</span>
            <textarea
              rows={3}
              value={completed}
              onChange={(e) => setCompleted(e.target.value)}
              className="w-full bg-[#0B0B0B] border border-[#2C2C2C] focus:border-[#D4AF37] px-3.5 py-2.5 text-sm text-[#F5F3ED] outline-none"
            />
          </label>
          <label className="block space-y-1.5">
            <span className="text-sm font-medium text-[#F5F3ED]">What will I change next week?</span>
            <textarea
              rows={3}
              value={nextWeek}
              onChange={(e) => setNextWeek(e.target.value)}
              className="w-full bg-[#0B0B0B] border border-[#2C2C2C] focus:border-[#D4AF37] px-3.5 py-2.5 text-sm text-[#F5F3ED] outline-none"
            />
          </label>

          <div className="space-y-3 pt-2 border-t border-[#242424]">
            <label className="flex items-center gap-2.5 text-sm text-[#F5F3ED] cursor-pointer">
              <input
                type="checkbox"
                checked={shippedSomething}
                onChange={(e) => setShippedSomething(e.target.checked)}
                className="accent-[#D4AF37]"
              />
              <span>Did I ship something this week?</span>
            </label>
            {shippedSomething && (
              <input
                type="text"
                value={shippedSummary}
                onChange={(e) => setShippedSummary(e.target.value)}
                placeholder="Briefly describe what you shipped..."
                className="w-full bg-[#0B0B0B] border border-[#2C2C2C] focus:border-[#D4AF37] px-3.5 py-2.5 text-sm text-[#F5F3ED] outline-none"
              />
            )}
          </div>

          <button
            type="submit"
            disabled={savingReview}
            className="px-6 py-2.5 text-xs font-semibold bg-[#D4AF37] text-[#0B0B0B] hover:bg-[#F0D98A] inline-flex items-center gap-2 disabled:opacity-50"
          >
            <Save className="w-4 h-4" />
            {savingReview ? 'Saving…' : 'Save Weekly Review'}
          </button>
        </form>
      )}
    </div>
  );
}
