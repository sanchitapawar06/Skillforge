import { useEffect, useRef, useState } from 'react';
import { Play, Pause, RotateCcw, Check } from 'lucide-react';
import type { DailyTask, FocusSession, Project } from '../../types/database';
import { formatShortDate } from '../../lib/supabase';
import { useToast } from '../Toast';

interface FocusModeProps {
  tasks: DailyTask[];
  projects: Project[];
  sessions: FocusSession[];
  onSaveSession: (session: {
    task_id: string | null;
    project_id: string | null;
    session_type: 'focus' | 'break';
    planned_minutes: number;
    actual_minutes: number;
    notes: string;
    completed: boolean;
    independent_coding: boolean;
    started_at: string;
    ended_at: string;
  }) => Promise<void>;
}

export function FocusMode({ tasks, projects, sessions, onSaveSession }: FocusModeProps) {
  const { notify } = useToast();
  const [sessionType, setSessionType] = useState<'focus' | 'break'>('focus');
  const [focusDuration, setFocusDuration] = useState(25);
  const [breakDuration, setBreakDuration] = useState(5);
  const [secondsLeft, setSecondsLeft] = useState(25 * 60);
  const [running, setRunning] = useState(false);
  const [selectedTaskId, setSelectedTaskId] = useState('');
  const [selectedProjectId, setSelectedProjectId] = useState('');
  const [notes, setNotes] = useState('');
  const [independentCoding, setIndependentCoding] = useState(false);
  const startedAtRef = useRef<string | null>(null);

  const plannedMinutes = sessionType === 'focus' ? focusDuration : breakDuration;

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setRunning(false);
          void finishSession(plannedMinutes, true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [running, plannedMinutes]);

  const switchMode = (next: 'focus' | 'break') => {
    setRunning(false);
    setSessionType(next);
    setSecondsLeft((next === 'focus' ? focusDuration : breakDuration) * 60);
    startedAtRef.current = null;
  };

  const toggleRun = () => {
    if (!running && !startedAtRef.current) {
      startedAtRef.current = new Date().toISOString();
    }
    setRunning((r) => !r);
  };

  const resetTimer = () => {
    setRunning(false);
    setSecondsLeft(plannedMinutes * 60);
    startedAtRef.current = null;
  };

  const finishSession = async (actualMins: number, completed: boolean) => {
    const mins = Math.max(1, actualMins);
    const startedAt = startedAtRef.current || new Date(Date.now() - mins * 60000).toISOString();
    try {
      await onSaveSession({
        task_id: selectedTaskId || null,
        project_id: selectedProjectId || null,
        session_type: sessionType,
        planned_minutes: plannedMinutes,
        actual_minutes: mins,
        notes: notes.trim(),
        completed,
        independent_coding: sessionType === 'focus' && independentCoding,
        started_at: startedAt,
        ended_at: new Date().toISOString(),
      });
      notify('success', `${sessionType === 'focus' ? 'Focus' : 'Break'} session logged (${mins}m).`);
      setNotes('');
      startedAtRef.current = null;
      setSecondsLeft(plannedMinutes * 60);
    } catch (err: any) {
      notify('error', err?.message || 'Could not log session.');
    }
  };

  const minsDisplay = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const secsDisplay = String(secondsLeft % 60).padStart(2, '0');
  const progress = plannedMinutes > 0 ? 1 - secondsLeft / (plannedMinutes * 60) : 0;
  const elapsedMinutes = Math.max(1, Math.round((plannedMinutes * 60 - secondsLeft) / 60));

  return (
    <div className="space-y-10 animate-settle max-w-4xl mx-auto">
      <div className="text-center space-y-2">
        <p className="text-xs text-[#D4AF37]">Distraction-Free Workspace</p>
        <h1 className="text-4xl font-medium">Focus Mode</h1>
      </div>

      {/* Minimal Matte Black & Gold Timer */}
      <section className="bg-[#0B0B0B] border hairline-gold py-12 px-6 sm:px-10 text-center space-y-8">
        <div className="inline-flex border hairline-gold p-1 bg-[#151515]">
          <button
            type="button"
            onClick={() => switchMode('focus')}
            className={`px-5 py-1.5 text-xs transition-colors ${
              sessionType === 'focus' ? 'bg-[#D4AF37] text-[#0B0B0B] font-semibold' : 'text-[#A5A5A5]'
            }`}
          >
            Focus
          </button>
          <button
            type="button"
            onClick={() => switchMode('break')}
            className={`px-5 py-1.5 text-xs transition-colors ${
              sessionType === 'break' ? 'bg-[#D4AF37] text-[#0B0B0B] font-semibold' : 'text-[#A5A5A5]'
            }`}
          >
            Break
          </button>
        </div>

        <div className="relative mx-auto w-60 h-60 flex items-center justify-center">
          <svg viewBox="0 0 220 220" className="w-full h-full -rotate-90">
            <circle cx="110" cy="110" r="98" fill="none" stroke="#1E1E1E" strokeWidth="3" />
            <circle
              cx="110"
              cy="110"
              r="98"
              fill="none"
              stroke="#D4AF37"
              strokeWidth="3"
              strokeLinecap="round"
              strokeDasharray={2 * Math.PI * 98}
              strokeDashoffset={2 * Math.PI * 98 * (1 - progress)}
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="font-mono tabular-nums text-5xl text-[#F0D98A] tracking-tight">
              {minsDisplay}:{secsDisplay}
            </span>
            <span className="mt-2 text-xs text-[#7A7A7A] capitalize">{sessionType} session</span>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={toggleRun}
            className="px-7 py-3 text-sm font-semibold bg-[#D4AF37] text-[#0B0B0B] hover:bg-[#F0D98A] inline-flex items-center gap-2"
          >
            {running ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
            {running ? 'Pause' : 'Start Timer'}
          </button>
          <button
            type="button"
            onClick={resetTimer}
            className="px-4 py-3 text-sm border border-[#2C2C2C] text-[#A5A5A5] hover:text-[#F5F3ED] inline-flex items-center gap-1.5"
          >
            <RotateCcw className="w-4 h-4" />
            Reset
          </button>
          <button
            type="button"
            onClick={() => void finishSession(elapsedMinutes, true)}
            className="px-4 py-3 text-sm border hairline-gold text-[#F0D98A] hover:border-[#D4AF37] inline-flex items-center gap-1.5"
          >
            <Check className="w-4 h-4" />
            Complete &amp; Log
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-left pt-6 border-t border-[#1E1E1E]">
          <label className="block space-y-1.5 text-xs">
            <span className="text-[#A5A5A5]">Custom focus duration (minutes)</span>
            <input
              type="number"
              min={5}
              max={180}
              value={focusDuration}
              disabled={running}
              onChange={(e) => {
                const v = Math.max(5, Math.min(180, Number(e.target.value) || 25));
                setFocusDuration(v);
                if (sessionType === 'focus') setSecondsLeft(v * 60);
              }}
              className="w-full bg-[#151515] border border-[#2C2C2C] px-3 py-2 font-mono text-[#F5F3ED] outline-none"
            />
          </label>
          <label className="block space-y-1.5 text-xs">
            <span className="text-[#A5A5A5]">Custom break duration (minutes)</span>
            <input
              type="number"
              min={1}
              max={60}
              value={breakDuration}
              disabled={running}
              onChange={(e) => {
                const v = Math.max(1, Math.min(60, Number(e.target.value) || 5));
                setBreakDuration(v);
                if (sessionType === 'break') setSecondsLeft(v * 60);
              }}
              className="w-full bg-[#151515] border border-[#2C2C2C] px-3 py-2 font-mono text-[#F5F3ED] outline-none"
            />
          </label>
          <label className="block space-y-1.5 text-xs">
            <span className="text-[#A5A5A5]">Link to task (optional)</span>
            <select
              value={selectedTaskId}
              onChange={(e) => setSelectedTaskId(e.target.value)}
              className="w-full bg-[#151515] border border-[#2C2C2C] px-3 py-2 text-[#F5F3ED] outline-none"
            >
              <option value="">None</option>
              {tasks.filter((t) => t.status === 'pending').map((t) => (
                <option key={t.id} value={t.id}>
                  {t.title}
                </option>
              ))}
            </select>
          </label>
          <label className="block space-y-1.5 text-xs">
            <span className="text-[#A5A5A5]">Link to project (optional)</span>
            <select
              value={selectedProjectId}
              onChange={(e) => setSelectedProjectId(e.target.value)}
              className="w-full bg-[#151515] border border-[#2C2C2C] px-3 py-2 text-[#F5F3ED] outline-none"
            >
              <option value="">None</option>
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.title}
                </option>
              ))}
            </select>
          </label>
          <label className="sm:col-span-2 block space-y-1.5 text-xs">
            <span className="text-[#A5A5A5]">Session notes</span>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="What did you finish or unblock during this session?"
              className="w-full bg-[#151515] border border-[#2C2C2C] px-3 py-2 text-sm text-[#F5F3ED] outline-none"
            />
          </label>
          <label className="sm:col-span-2 flex items-center gap-2 text-xs text-[#A5A5A5] cursor-pointer">
            <input
              type="checkbox"
              checked={independentCoding}
              onChange={(e) => setIndependentCoding(e.target.checked)}
              className="accent-[#D4AF37]"
            />
            <span>This session was independent coding/building (without copying a tutorial)</span>
          </label>
        </div>
      </section>

      {/* Session History */}
      <section className="bg-[#151515] border hairline-gold p-6 space-y-4">
        <h2 className="text-xl font-medium">Recent Sessions</h2>
        {sessions.length === 0 ? (
          <p className="text-sm text-[#A5A5A5]">No focus sessions logged yet.</p>
        ) : (
          <ul className="divide-y divide-[#222222] text-sm">
            {sessions.slice(0, 10).map((s) => (
              <li key={s.id} className="py-3 flex items-center justify-between gap-4">
                <div>
                  <p className="text-[#F5F3ED] capitalize">
                    {s.session_type} session · {s.actual_minutes}m
                    {s.independent_coding ? ' · Solo build' : ''}
                  </p>
                  {s.notes && <p className="text-xs text-[#A5A5A5] mt-0.5">{s.notes}</p>}
                </div>
                <span className="font-mono text-xs text-[#7A7A7A] shrink-0">
                  {formatShortDate(s.started_at)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
