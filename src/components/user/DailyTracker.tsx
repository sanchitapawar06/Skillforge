import { useEffect, useState, type FormEvent } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Plus,
  CheckCircle2,
  Circle,
  MinusCircle,
  Trash2,
  Pencil,
  Download,
  Save,
} from 'lucide-react';
import type {
  DailyReflection,
  DailyTask,
  TaskCategory,
  TaskPriority,
  TaskStatus,
  WeeklyReview,
} from '../../types/database';
import { toDateKey } from '../../lib/supabase';
import { exportActivityReportPdf } from '../../lib/export';
import { useToast } from '../Toast';

const CATEGORIES: TaskCategory[] = [
  'Deep Work',
  'Learning',
  'Project',
  'Sharing',
  'Exercise',
  'Recovery',
  'Personal',
];

const PRIORITIES: TaskPriority[] = ['high', 'medium', 'low'];

interface DailyTrackerProps {
  tasks: DailyTask[];
  reflections: DailyReflection[];
  reviews: WeeklyReview[];
  onCreateTask: (task: Omit<DailyTask, 'id' | 'user_id' | 'created_at' | 'updated_at' | 'completed_at'>) => Promise<void>;
  onUpdateTask: (id: string, patch: Partial<DailyTask>) => Promise<void>;
  onDeleteTask: (id: string) => Promise<void>;
  onSaveReflection: (reflection: Omit<DailyReflection, 'id' | 'user_id' | 'created_at' | 'updated_at'>) => Promise<void>;
}

export function DailyTracker({
  tasks,
  reflections,
  reviews,
  onCreateTask,
  onUpdateTask,
  onDeleteTask,
  onSaveReflection,
}: DailyTrackerProps) {
  const { notify } = useToast();
  const [selectedDate, setSelectedDate] = useState(toDateKey());
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<TaskCategory>('Deep Work');
  const [priority, setPriority] = useState<TaskPriority>('medium');
  const [estimatedMinutes, setEstimatedMinutes] = useState(45);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const existingReflection = reflections.find((r) => r.reflection_date === selectedDate);
  const [learned, setLearned] = useState(existingReflection?.learned_today || '');
  const [built, setBuilt] = useState(existingReflection?.built_today || '');
  const [struggled, setStruggled] = useState(existingReflection?.struggled_with || '');
  const [accomplished, setAccomplished] = useState(existingReflection?.accomplished || '');
  const [improve, setImprove] = useState(existingReflection?.improve_tomorrow || '');
  const [recoveryDay, setRecoveryDay] = useState(existingReflection?.is_recovery_day || false);
  const [savingReflection, setSavingReflection] = useState(false);

  useEffect(() => {
    const r = reflections.find((x) => x.reflection_date === selectedDate);
    setLearned(r?.learned_today || '');
    setBuilt(r?.built_today || '');
    setStruggled(r?.struggled_with || '');
    setAccomplished(r?.accomplished || '');
    setImprove(r?.improve_tomorrow || '');
    setRecoveryDay(r?.is_recovery_day || false);
  }, [selectedDate, reflections]);

  const shiftDate = (delta: number) => {
    const d = new Date(`${selectedDate}T00:00:00`);
    d.setDate(d.getDate() + delta);
    setSelectedDate(toDateKey(d));
  };

  const dayTasks = tasks.filter((t) => t.task_date === selectedDate);
  const completedTasks = dayTasks.filter((t) => t.status === 'completed');

  const minutesFor = (cats: TaskCategory[]) =>
    completedTasks
      .filter((t) => cats.includes(t.category))
      .reduce((acc, t) => acc + (t.actual_minutes > 0 ? t.actual_minutes : t.estimated_minutes), 0);

  const resetForm = () => {
    setTitle('');
    setDescription('');
    setCategory('Deep Work');
    setPriority('medium');
    setEstimatedMinutes(45);
    setEditingId(null);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      notify('error', 'Enter a task title.');
      return;
    }
    setSubmitting(true);
    try {
      if (editingId) {
        await onUpdateTask(editingId, {
          title: title.trim(),
          description: description.trim(),
          category,
          priority,
          estimated_minutes: Math.max(5, Number(estimatedMinutes) || 30),
        });
        notify('success', 'Task updated.');
      } else {
        await onCreateTask({
          task_date: selectedDate,
          title: title.trim(),
          description: description.trim(),
          category,
          priority,
          estimated_minutes: Math.max(5, Number(estimatedMinutes) || 30),
          actual_minutes: 0,
          status: 'pending',
        });
        notify('success', 'Task added.');
      }
      resetForm();
    } catch (err: any) {
      notify('error', err?.message || 'Could not save task.');
    } finally {
      setSubmitting(false);
    }
  };

  const startEdit = (t: DailyTask) => {
    setEditingId(t.id);
    setTitle(t.title);
    setDescription(t.description);
    setCategory(t.category);
    setPriority(t.priority);
    setEstimatedMinutes(t.estimated_minutes);
  };

  const cycleStatus = async (task: DailyTask, nextStatus: TaskStatus) => {
    await onUpdateTask(task.id, {
      status: nextStatus,
      completed_at: nextStatus === 'completed' ? new Date().toISOString() : null,
      actual_minutes:
        nextStatus === 'completed' && task.actual_minutes === 0
          ? task.estimated_minutes
          : task.actual_minutes,
    });
  };

  const handleReflectionSave = async (e: FormEvent) => {
    e.preventDefault();
    setSavingReflection(true);
    try {
      await onSaveReflection({
        reflection_date: selectedDate,
        learned_today: learned.trim(),
        built_today: built.trim(),
        struggled_with: struggled.trim(),
        accomplished: accomplished.trim(),
        improve_tomorrow: improve.trim(),
        is_recovery_day: recoveryDay,
      });
      notify('success', 'Daily reflection saved.');
    } catch (err: any) {
      notify('error', err?.message || 'Failed to save reflection.');
    } finally {
      setSavingReflection(false);
    }
  };

  return (
    <div className="space-y-8 animate-settle">
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b hairline-gold">
        <div>
          <p className="text-xs text-[#D4AF37]">Daily Execution</p>
          <h1 className="text-4xl font-medium mt-1">Daily Tracker</h1>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center border hairline-gold bg-[#151515]">
            <button
              type="button"
              onClick={() => shiftDate(-1)}
              className="p-2 text-[#A5A5A5] hover:text-[#F5F3ED]"
              aria-label="Previous day"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="bg-transparent px-2 py-1.5 text-xs font-mono text-[#F5F3ED] outline-none"
            />
            <button
              type="button"
              onClick={() => shiftDate(1)}
              className="p-2 text-[#A5A5A5] hover:text-[#F5F3ED]"
              aria-label="Next day"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <button
            type="button"
            onClick={() =>
              exportActivityReportPdf(
                `Daily Report ${selectedDate}`,
                dayTasks,
                existingReflection ? [existingReflection] : [],
                reviews.slice(0, 1)
              )
            }
            className="px-3.5 py-2 text-xs border border-[#2C2C2C] text-[#F5F3ED] hover:border-[#D4AF37] inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <Download className="w-3.5 h-3.5" />
            Export PDF
          </button>
        </div>
      </header>

      {/* Summary Strip */}
      <section className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4 pb-6 border-b hairline-gold">
        <div>
          <p className="text-xs text-[#A5A5A5]">Tasks Done</p>
          <p className="mt-1 font-mono tabular-nums text-2xl text-[#F0D98A]">
            {completedTasks.length}/{dayTasks.length}
          </p>
        </div>
        <div>
          <p className="text-xs text-[#A5A5A5]">Deep Work</p>
          <p className="mt-1 font-mono tabular-nums text-2xl">{minutesFor(['Deep Work'])}m</p>
        </div>
        <div>
          <p className="text-xs text-[#A5A5A5]">Learning</p>
          <p className="mt-1 font-mono tabular-nums text-2xl">{minutesFor(['Learning'])}m</p>
        </div>
        <div>
          <p className="text-xs text-[#A5A5A5]">Project Build</p>
          <p className="mt-1 font-mono tabular-nums text-2xl">{minutesFor(['Project'])}m</p>
        </div>
        <div>
          <p className="text-xs text-[#A5A5A5]">Sharing</p>
          <p className="mt-1 font-mono tabular-nums text-2xl">{minutesFor(['Sharing'])}m</p>
        </div>
        <div>
          <p className="text-xs text-[#A5A5A5]">Recovery</p>
          <p className="mt-1 font-mono tabular-nums text-2xl">
            {minutesFor(['Recovery', 'Exercise'])}m
          </p>
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Tasks Column */}
        <div className="lg:col-span-7 space-y-6">
          <form onSubmit={handleSubmit} className="bg-[#151515] border hairline-gold p-5 space-y-4">
            <h2 className="text-xl font-medium">
              {editingId ? 'Edit Task' : 'Add Unlimited Daily Task'}
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Task title"
                className="sm:col-span-2 bg-[#0B0B0B] border border-[#2C2C2C] focus:border-[#D4AF37] px-3 py-2 text-sm text-[#F5F3ED] outline-none"
              />
              <textarea
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Optional details or done criteria"
                className="sm:col-span-2 bg-[#0B0B0B] border border-[#2C2C2C] focus:border-[#D4AF37] px-3 py-2 text-xs text-[#F5F3ED] outline-none"
              />
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as TaskCategory)}
                className="bg-[#0B0B0B] border border-[#2C2C2C] focus:border-[#D4AF37] px-3 py-2 text-xs text-[#F5F3ED] outline-none"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
              <div className="flex gap-2">
                <select
                  value={priority}
                  onChange={(e) => setPriority(e.target.value as TaskPriority)}
                  className="flex-1 bg-[#0B0B0B] border border-[#2C2C2C] focus:border-[#D4AF37] px-3 py-2 text-xs text-[#F5F3ED] outline-none capitalize"
                >
                  {PRIORITIES.map((p) => (
                    <option key={p} value={p}>
                      {p} priority
                    </option>
                  ))}
                </select>
                <input
                  type="number"
                  min={5}
                  max={720}
                  value={estimatedMinutes}
                  onChange={(e) => setEstimatedMinutes(Number(e.target.value))}
                  aria-label="Estimated minutes"
                  className="w-24 bg-[#0B0B0B] border border-[#2C2C2C] focus:border-[#D4AF37] px-2.5 py-2 text-xs font-mono text-[#F5F3ED] outline-none"
                />
              </div>
            </div>
            <div className="flex items-center justify-end gap-2">
              {editingId && (
                <button
                  type="button"
                  onClick={resetForm}
                  className="px-4 py-2 text-xs text-[#A5A5A5] hover:text-[#F5F3ED]"
                >
                  Cancel
                </button>
              )}
              <button
                type="submit"
                disabled={submitting}
                className="px-5 py-2 text-xs font-semibold bg-[#D4AF37] text-[#0B0B0B] hover:bg-[#F0D98A] inline-flex items-center gap-1.5 disabled:opacity-50"
              >
                <Plus className="w-3.5 h-3.5" />
                {editingId ? 'Save Changes' : 'Add Task'}
              </button>
            </div>
          </form>

          <div className="bg-[#151515] border hairline-gold">
            {dayTasks.length === 0 ? (
              <div className="py-12 px-6 text-center text-sm text-[#A5A5A5]">
                No tasks logged for {selectedDate}. Add your first priority above.
              </div>
            ) : (
              <ul className="divide-y divide-[#232323]">
                {dayTasks.map((t) => (
                  <li key={t.id} className="p-4 flex items-start justify-between gap-4">
                    <div className="flex items-start gap-3 min-w-0 flex-1">
                      <div className="flex items-center gap-1 mt-0.5 shrink-0">
                        <button
                          type="button"
                          onClick={() =>
                            void cycleStatus(t, t.status === 'completed' ? 'pending' : 'completed')
                          }
                          aria-label={t.status === 'completed' ? 'Mark pending' : 'Mark completed'}
                          className="text-[#D4AF37] hover:text-[#F0D98A]"
                        >
                          {t.status === 'completed' ? (
                            <CheckCircle2 className="w-4 h-4" />
                          ) : (
                            <Circle className="w-4 h-4 text-[#666666]" />
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            void cycleStatus(t, t.status === 'skipped' ? 'pending' : 'skipped')
                          }
                          title="Mark skipped"
                          aria-label="Mark skipped"
                          className={
                            t.status === 'skipped'
                              ? 'text-[#F0D98A]'
                              : 'text-[#555555] hover:text-[#A5A5A5]'
                          }
                        >
                          <MinusCircle className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <div className="min-w-0 flex-1">
                        <p
                          className={`text-sm font-medium ${
                            t.status === 'completed'
                              ? 'line-through text-[#7A7A7A]'
                              : t.status === 'skipped'
                              ? 'line-through text-[#6E6A60]'
                              : 'text-[#F5F3ED]'
                          }`}
                        >
                          {t.title}
                        </p>
                        {t.description && (
                          <p className="text-xs text-[#A5A5A5] mt-1 leading-relaxed">
                            {t.description}
                          </p>
                        )}
                        <p className="text-[11px] text-[#888888] mt-1.5 capitalize font-mono tabular-nums">
                          {t.category} · {t.priority} · {t.estimated_minutes}m · {t.status}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => startEdit(t)}
                        className="p-1.5 text-[#7A7A7A] hover:text-[#F5F3ED]"
                        aria-label="Edit task"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => void onDeleteTask(t.id)}
                        className="p-1.5 text-[#7A7A7A] hover:text-[#FCA5A5]"
                        aria-label="Delete task"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        {/* Daily Reflection Column */}
        <form
          onSubmit={handleReflectionSave}
          className="lg:col-span-5 bg-[#151515] border hairline-gold p-6 space-y-4 h-fit"
        >
          <div className="flex items-center justify-between border-b border-[#242424] pb-3">
            <h2 className="text-2xl font-medium">Daily Reflection</h2>
            <span className="font-mono text-xs text-[#A5A5A5]">{selectedDate}</span>
          </div>

          <label className="block space-y-1.5">
            <span className="text-xs text-[#A5A5A5]">What did I learn today?</span>
            <textarea
              rows={2}
              value={learned}
              onChange={(e) => setLearned(e.target.value)}
              className="w-full bg-[#0B0B0B] border border-[#2C2C2C] focus:border-[#D4AF37] px-3 py-2 text-sm text-[#F5F3ED] outline-none"
            />
          </label>
          <label className="block space-y-1.5">
            <span className="text-xs text-[#A5A5A5]">What did I build today?</span>
            <textarea
              rows={2}
              value={built}
              onChange={(e) => setBuilt(e.target.value)}
              className="w-full bg-[#0B0B0B] border border-[#2C2C2C] focus:border-[#D4AF37] px-3 py-2 text-sm text-[#F5F3ED] outline-none"
            />
          </label>
          <label className="block space-y-1.5">
            <span className="text-xs text-[#A5A5A5]">What did I struggle with?</span>
            <textarea
              rows={2}
              value={struggled}
              onChange={(e) => setStruggled(e.target.value)}
              className="w-full bg-[#0B0B0B] border border-[#2C2C2C] focus:border-[#D4AF37] px-3 py-2 text-sm text-[#F5F3ED] outline-none"
            />
          </label>
          <label className="block space-y-1.5">
            <span className="text-xs text-[#A5A5A5]">What did I accomplish?</span>
            <textarea
              rows={2}
              value={accomplished}
              onChange={(e) => setAccomplished(e.target.value)}
              className="w-full bg-[#0B0B0B] border border-[#2C2C2C] focus:border-[#D4AF37] px-3 py-2 text-sm text-[#F5F3ED] outline-none"
            />
          </label>
          <label className="block space-y-1.5">
            <span className="text-xs text-[#A5A5A5]">What should I improve tomorrow?</span>
            <textarea
              rows={2}
              value={improve}
              onChange={(e) => setImprove(e.target.value)}
              className="w-full bg-[#0B0B0B] border border-[#2C2C2C] focus:border-[#D4AF37] px-3 py-2 text-sm text-[#F5F3ED] outline-none"
            />
          </label>

          <label className="flex items-center gap-2.5 text-xs text-[#A5A5A5] cursor-pointer pt-1">
            <input
              type="checkbox"
              checked={recoveryDay}
              onChange={(e) => setRecoveryDay(e.target.checked)}
              className="accent-[#D4AF37]"
            />
            <span>Mark as recovery day (protects your daily streak)</span>
          </label>

          <button
            type="submit"
            disabled={savingReflection}
            className="w-full py-2.5 text-xs font-semibold bg-[#D4AF37] text-[#0B0B0B] hover:bg-[#F0D98A] inline-flex items-center justify-center gap-1.5 disabled:opacity-50"
          >
            <Save className="w-3.5 h-3.5" />
            {savingReflection ? 'Saving…' : 'Save Reflection'}
          </button>
        </form>
      </div>
    </div>
  );
}
