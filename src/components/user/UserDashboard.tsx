import { useState } from 'react';
import { ArrowRight, CheckCircle2, Circle, Plus, Save } from 'lucide-react';
import { SignatureLogo } from '../SignatureLogo';
import type {
  AppPage,
  ContentPost,
  DailyTask,
  Profile,
  Project,
  ProjectMilestone,
  UserStreak,
} from '../../types/database';
import type { LevelStatus } from '../../lib/gamification';
import { WORKSHEET_DEFINITIONS } from '../../lib/worksheets';
import { formatShortDate, toDateKey } from '../../lib/supabase';

interface UserDashboardProps {
  profile: Profile;
  totalXp: number;
  levelStatus: LevelStatus;
  streak: UserStreak | null;
  worksheetCompletionMap: Record<string, number>;
  tasks: DailyTask[];
  projects: Project[];
  milestones: ProjectMilestone[];
  contentPosts: ContentPost[];
  onNavigate: (page: AppPage) => void;
  onUpdateDailyFocus: (focus: string) => Promise<void>;
  onToggleTaskStatus: (task: DailyTask) => Promise<void>;
}

export function UserDashboard({
  profile,
  totalXp,
  levelStatus,
  streak,
  worksheetCompletionMap,
  tasks,
  projects,
  milestones,
  contentPosts,
  onNavigate,
  onUpdateDailyFocus,
  onToggleTaskStatus,
}: UserDashboardProps) {
  const [editingFocus, setEditingFocus] = useState(false);
  const [focusDraft, setFocusDraft] = useState(profile.daily_focus || '');

  const today = toDateKey();
  const formattedToday = new Date().toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });

  const displayName = profile.display_name || profile.full_name?.split(' ')[0] || 'Builder';
  const todaysTasks = tasks.filter((t) => t.task_date === today);
  const completedToday = todaysTasks.filter((t) => t.status === 'completed').length;
  const learningPriority = todaysTasks.find((t) => t.category === 'Learning' && t.status === 'pending');
  const sharingToday = contentPosts.find((p) => p.publish_date === today || p.status === 'Scheduled');

  const overallWorksheetPct = Math.round(
    WORKSHEET_DEFINITIONS.reduce((acc, w) => acc + (worksheetCompletionMap[w.id] ?? 0), 0) /
      WORKSHEET_DEFINITIONS.length
  );

  const activeProject =
    projects.find((p) => p.status === 'In Progress' || p.status === 'Testing') ||
    projects.find((p) => p.status === 'Planning') ||
    projects[0] ||
    null;

  const nextMilestone = activeProject
    ? milestones.find((m) => m.project_id === activeProject.id && !m.is_completed) || null
    : null;

  const saveFocus = async () => {
    await onUpdateDailyFocus(focusDraft.trim());
    setEditingFocus(false);
  };

  const weeklyTaskPct = (() => {
    const sevenDaysAgo = toDateKey(new Date(Date.now() - 6 * 86400000));
    const recent = tasks.filter((t) => t.task_date >= sevenDaysAgo && t.task_date <= today);
    if (!recent.length) return 0;
    return Math.round((recent.filter((t) => t.status === 'completed').length / recent.length) * 100);
  })();

  return (
    <div className="space-y-10 animate-settle">
      {/* Welcome Section */}
      <section className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-8 border-b hairline-gold">
        <div className="space-y-3">
          <div className="flex items-center gap-3 text-xs text-[#A5A5A5]">
            <SignatureLogo size={26} />
            <span aria-hidden="true">·</span>
            <span>{formattedToday}</span>
          </div>
          <h1 className="text-[clamp(2rem,3.4vw,3rem)] leading-[1.08] font-medium">
            Welcome back, {displayName}.
          </h1>

          {editingFocus ? (
            <div className="flex items-center gap-2 max-w-xl pt-1">
              <input
                type="text"
                value={focusDraft}
                onChange={(e) => setFocusDraft(e.target.value)}
                placeholder="Set your single focus for today..."
                className="flex-1 bg-[#151515] border border-[#D4AF37]/50 px-3 py-1.5 text-sm text-[#F5F3ED] outline-none"
              />
              <button
                type="button"
                onClick={saveFocus}
                className="px-3 py-1.5 text-xs font-medium bg-[#D4AF37] text-[#0B0B0B] hover:bg-[#F0D98A] inline-flex items-center gap-1"
              >
                <Save className="w-3.5 h-3.5" />
                Save
              </button>
              <button
                type="button"
                onClick={() => setEditingFocus(false)}
                className="px-2.5 py-1.5 text-xs text-[#A5A5A5] hover:text-[#F5F3ED]"
              >
                Cancel
              </button>
            </div>
          ) : (
            <p className="text-sm text-[#A5A5A5]">
              Daily focus:{' '}
              <button
                type="button"
                onClick={() => {
                  setFocusDraft(profile.daily_focus || '');
                  setEditingFocus(true);
                }}
                className="text-[#F0D98A] hover:underline underline-offset-4"
              >
                {profile.daily_focus || 'Set today’s primary focus'}
              </button>
            </p>
          )}
        </div>

        {/* Quick Actions */}
        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => onNavigate('daily-tracker')}
            className="px-4 py-2 text-xs font-semibold bg-[#D4AF37] text-[#0B0B0B] hover:bg-[#F0D98A] transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            Add Task
          </button>
          <button
            type="button"
            onClick={() => onNavigate('focus-mode')}
            className="px-4 py-2 text-xs border hairline-gold text-[#F5F3ED] hover:border-[#D4AF37] transition-colors whitespace-nowrap shrink-0"
          >
            Start Focus Session
          </button>
          <button
            type="button"
            onClick={() => onNavigate('projects')}
            className="px-4 py-2 text-xs border hairline-gold text-[#F5F3ED] hover:border-[#D4AF37] transition-colors whitespace-nowrap shrink-0"
          >
            Update Project
          </button>
          <button
            type="button"
            onClick={() => onNavigate('weekly-review')}
            className="px-4 py-2 text-xs border hairline-gold text-[#F5F3ED] hover:border-[#D4AF37] transition-colors whitespace-nowrap shrink-0"
          >
            Weekly Review
          </button>
        </div>
      </section>

      {/* Progress Overview Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-5 gap-6 pb-8 border-b hairline-gold">
        <div>
          <p className="text-xs text-[#A5A5A5]">Workbook Completion</p>
          <p className="mt-1.5 font-mono tabular-nums text-3xl text-[#F5F3ED]">
            {overallWorksheetPct}%
          </p>
        </div>
        <div>
          <p className="text-xs text-[#A5A5A5]">Current Level</p>
          <p className="mt-1.5 text-2xl font-editorial text-[#F0D98A]">
            {levelStatus.currentLevel.name}
          </p>
        </div>
        <div>
          <p className="text-xs text-[#A5A5A5]">Total XP</p>
          <p className="mt-1.5 font-mono tabular-nums text-3xl text-[#F5F3ED]">{totalXp}</p>
        </div>
        <div>
          <p className="text-xs text-[#A5A5A5]">Current Streak</p>
          <p className="mt-1.5 font-mono tabular-nums text-3xl text-[#F5F3ED]">
            {streak?.current_daily_streak ?? 0}d
          </p>
        </div>
        <div>
          <p className="text-xs text-[#A5A5A5]">Weekly Progress</p>
          <p className="mt-1.5 font-mono tabular-nums text-3xl text-[#F5F3ED]">{weeklyTaskPct}%</p>
        </div>
      </section>

      {/* Main Split: Today's Priorities & Current Project */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Today's Priorities */}
        <div className="lg:col-span-7 bg-[#151515] border hairline-gold p-6 space-y-5">
          <div className="flex items-center justify-between gap-4 border-b border-[#242424] pb-4">
            <div>
              <h2 className="text-2xl font-medium">Today&apos;s Priorities</h2>
              <p className="text-xs text-[#A5A5A5] font-mono tabular-nums mt-0.5">
                {completedToday} / {todaysTasks.length} tasks completed today
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('daily-tracker')}
              className="text-xs text-[#D4AF37] hover:text-[#F0D98A] inline-flex items-center gap-1 whitespace-nowrap shrink-0"
            >
              Open Daily Tracker
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {todaysTasks.length === 0 ? (
            <div className="py-10 text-center space-y-3">
              <p className="text-sm text-[#A5A5A5]">
                No tasks planned for today yet. Add a clear priority to start tracking real execution.
              </p>
              <button
                type="button"
                onClick={() => onNavigate('daily-tracker')}
                className="px-4 py-2 text-xs font-medium border hairline-gold text-[#F0D98A] hover:border-[#D4AF37]"
              >
                Add First Task
              </button>
            </div>
          ) : (
            <ul className="divide-y divide-[#222222]">
              {todaysTasks.slice(0, 6).map((task) => {
                const done = task.status === 'completed';
                return (
                  <li key={task.id} className="py-3 flex items-center justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => onToggleTaskStatus(task)}
                      className="flex items-center gap-3 text-left min-w-0 flex-1"
                    >
                      {done ? (
                        <CheckCircle2 className="w-4 h-4 text-[#D4AF37] shrink-0" />
                      ) : (
                        <Circle className="w-4 h-4 text-[#666666] hover:text-[#D4AF37] shrink-0" />
                      )}
                      <span
                        className={`text-sm truncate ${
                          done ? 'line-through text-[#7A7A7A]' : 'text-[#F5F3ED]'
                        }`}
                      >
                        {task.title}
                      </span>
                    </button>
                    <span className="text-xs text-[#A5A5A5] whitespace-nowrap shrink-0">
                      {task.category} · {task.estimated_minutes}m
                    </span>
                  </li>
                );
              })}
            </ul>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-[#242424] text-xs">
            <div>
              <p className="text-[#7A7A7A]">Learning Priority</p>
              <p className="mt-1 text-[#F5F3ED]">
                {learningPriority ? learningPriority.title : 'None scheduled today'}
              </p>
            </div>
            <div>
              <p className="text-[#7A7A7A]">Sharing Commitment</p>
              <p className="mt-1 text-[#F5F3ED]">
                {sharingToday
                  ? `${sharingToday.platform} — ${sharingToday.title}`
                  : 'No scheduled post today'}
              </p>
            </div>
          </div>
        </div>

        {/* Current Monthly Project */}
        <div className="lg:col-span-5 bg-[#151515] border hairline-gold p-6 flex flex-col justify-between gap-6">
          <div className="space-y-4">
            <div className="flex items-center justify-between border-b border-[#242424] pb-4">
              <h2 className="text-2xl font-medium">Current Project</h2>
              <button
                type="button"
                onClick={() => onNavigate('projects')}
                className="text-xs text-[#D4AF37] hover:text-[#F0D98A] inline-flex items-center gap-1 whitespace-nowrap shrink-0"
              >
                All Projects
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {activeProject ? (
              <div className="space-y-4">
                <div>
                  <p className="text-xs text-[#D4AF37] font-mono">
                    {activeProject.month_index ? `Month ${activeProject.month_index}` : 'Active'} ·{' '}
                    {activeProject.status}
                  </p>
                  <h3 className="mt-1 text-2xl font-medium text-[#F5F3ED]">
                    {activeProject.title}
                  </h3>
                  {activeProject.problem_solved && (
                    <p className="mt-2 text-sm text-[#A5A5A5] leading-relaxed">
                      {activeProject.problem_solved}
                    </p>
                  )}
                </div>

                <div className="space-y-2 text-sm border-t border-[#242424] pt-4">
                  <div className="flex items-center justify-between">
                    <span className="text-[#7A7A7A]">Target Deadline</span>
                    <span className="font-mono tabular-nums text-[#F5F3ED]">
                      {formatShortDate(activeProject.monthly_deadline)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-[#7A7A7A] shrink-0">Next Milestone</span>
                    <span className="text-[#F0D98A] truncate">
                      {nextMilestone ? nextMilestone.title : 'All current milestones done'}
                    </span>
                  </div>
                </div>
              </div>
            ) : (
              <div className="py-8 text-center space-y-3">
                <p className="text-sm text-[#A5A5A5]">
                  No project created yet. Start your 12-month shipping calendar with Month 1.
                </p>
                <button
                  type="button"
                  onClick={() => onNavigate('projects')}
                  className="px-4 py-2 text-xs font-medium border hairline-gold text-[#F0D98A] hover:border-[#D4AF37]"
                >
                  Create First Project
                </button>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => onNavigate('daily-tracker')}
            className="w-full py-2.5 text-xs border border-[#2C2C2C] text-[#F5F3ED] hover:border-[#D4AF37] transition-colors"
          >
            Complete Daily Reflection
          </button>
        </div>
      </section>

      {/* Six Worksheets Progress Row */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-2xl font-medium">Your Six Worksheets</h2>
          <button
            type="button"
            onClick={() => onNavigate('ws-1')}
            className="text-xs text-[#D4AF37] hover:text-[#F0D98A] inline-flex items-center gap-1"
          >
            Continue Buildbook
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {WORKSHEET_DEFINITIONS.map((ws) => {
            const pct = worksheetCompletionMap[ws.id] ?? 0;
            return (
              <button
                key={ws.id}
                type="button"
                onClick={() => onNavigate(ws.id as AppPage)}
                className="text-left bg-[#151515] border hairline-gold hover:border-[#D4AF37]/60 p-5 transition-colors space-y-3"
              >
                <div className="flex items-center justify-between text-xs">
                  <span className="font-mono text-[#D4AF37]">Worksheet 0{ws.number}</span>
                  <span className="font-mono tabular-nums text-[#A5A5A5]">{pct}%</span>
                </div>
                <p className="font-editorial text-xl text-[#F5F3ED]">{ws.title}</p>
                <div className="h-1 bg-[#262626] overflow-hidden">
                  <div className="h-full bg-[#D4AF37]" style={{ width: `${pct}%` }} />
                </div>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
}
