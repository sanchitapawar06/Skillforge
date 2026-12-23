import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  AreaChart,
  Area,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import type {
  DailyTask,
  FocusSession,
  Project,
  UserStreak,
  WeeklyReview,
  WorksheetResponseRow,
} from '../../types/database';
import { WORKSHEET_DEFINITIONS } from '../../lib/worksheets';
import { toDateKey } from '../../lib/supabase';

interface AnalyticsPageProps {
  worksheetResponses: WorksheetResponseRow[];
  worksheetCompletionMap: Record<string, number>;
  tasks: DailyTask[];
  projects: Project[];
  focusSessions: FocusSession[];
  reviews: WeeklyReview[];
  streak: UserStreak | null;
}

export function AnalyticsPage({
  worksheetResponses,
  worksheetCompletionMap,
  tasks,
  projects,
  focusSessions,
  reviews,
  streak,
}: AnalyticsPageProps) {
  const today = new Date();
  const hasAnyData =
    tasks.length > 0 ||
    projects.length > 0 ||
    focusSessions.length > 0 ||
    worksheetResponses.some((w) => w.completion_pct > 0);

  const overallWorkbookPct = Math.round(
    WORKSHEET_DEFINITIONS.reduce((acc, w) => acc + (worksheetCompletionMap[w.id] ?? 0), 0) /
      WORKSHEET_DEFINITIONS.length
  );

  const completedTasks = tasks.filter((t) => t.status === 'completed');
  const taskCompletionRate = tasks.length
    ? Math.round((completedTasks.length / tasks.length) * 100)
    : 0;

  const totalFocusMinutes =
    focusSessions.reduce((acc, s) => acc + (s.actual_minutes || 0), 0) +
    completedTasks
      .filter((t) => t.category === 'Deep Work')
      .reduce((acc, t) => acc + (t.actual_minutes || t.estimated_minutes), 0);

  const learningMinutes = completedTasks
    .filter((t) => t.category === 'Learning')
    .reduce((acc, t) => acc + (t.actual_minutes || t.estimated_minutes), 0);

  const buildingMinutes = completedTasks
    .filter((t) => t.category === 'Project')
    .reduce((acc, t) => acc + (t.actual_minutes || t.estimated_minutes), 0);

  const shippedProjects = projects.filter((p) => p.status === 'Shipped').length;
  const verifiedSkillsCount = (() => {
    const ws4 = worksheetResponses.find((w) => w.worksheet_id === 'ws-4');
    const rows: Record<string, string>[] = Array.isArray(ws4?.data?.skill_ratings)
      ? ws4!.data.skill_ratings
      : [];
    return rows.filter((r) => (r.skill || '').trim() && (r.proof || '').trim()).length;
  })();

  // Weekly activity chart (last 7 days)
  const weeklyActivity = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(today.getTime() - (6 - i) * 86400000);
    const key = toDateKey(d);
    const dayCompleted = completedTasks.filter((t) => t.task_date === key).length;
    const dayFocusHrs =
      Math.round(
        (focusSessions
          .filter((s) => (s.started_at || '').slice(0, 10) === key)
          .reduce((a, s) => a + s.actual_minutes, 0) /
          60) *
          10
      ) / 10;
    return {
      day: d.toLocaleDateString('en-US', { weekday: 'short' }),
      tasks: dayCompleted,
      focusHours: dayFocusHrs,
    };
  });

  // Monthly productivity (last 30 days)
  const monthlyProductivity = Array.from({ length: 30 }, (_, i) => {
    const d = new Date(today.getTime() - (29 - i) * 86400000);
    const key = toDateKey(d);
    return {
      date: key.slice(5),
      completed: completedTasks.filter((t) => t.task_date === key).length,
    };
  });

  // Project status breakdown
  const projectStatusData = [
    { name: 'Shipped', value: projects.filter((p) => p.status === 'Shipped').length },
    { name: 'In Progress', value: projects.filter((p) => p.status === 'In Progress' || p.status === 'Testing').length },
    { name: 'Planning', value: projects.filter((p) => p.status === 'Planning' || p.status === 'Not Started').length },
    { name: 'Delayed', value: projects.filter((p) => p.status === 'Delayed').length },
  ].filter((x) => x.value > 0);

  const learnVsBuild = [
    { name: 'Learning (hrs)', value: Math.round((learningMinutes / 60) * 10) / 10 },
    { name: 'Building (hrs)', value: Math.round((buildingMinutes / 60) * 10) / 10 },
  ];

  // GitHub-style 12-week (84-day) activity heatmap from real task & focus records
  const heatmapDays = Array.from({ length: 84 }, (_, i) => {
    const d = new Date(today.getTime() - (83 - i) * 86400000);
    const key = toDateKey(d);
    const count =
      completedTasks.filter((t) => t.task_date === key).length +
      focusSessions.filter((s) => (s.started_at || '').slice(0, 10) === key && s.completed).length;
    return { date: key, count };
  });

  const heatColor = (count: number) => {
    if (count === 0) return '#1B1B1B';
    if (count === 1) return '#5A4A1B';
    if (count === 2) return '#8F7525';
    if (count === 3) return '#B8962E';
    return '#D4AF37';
  };

  const tooltipStyle = {
    backgroundColor: '#151515',
    border: '1px solid rgba(212,175,55,0.35)',
    color: '#F5F3ED',
    fontSize: '12px',
  };

  return (
    <div className="space-y-8 animate-settle">
      <header className="pb-6 border-b hairline-gold">
        <p className="text-xs text-[#D4AF37]">Measured Execution</p>
        <h1 className="text-4xl font-medium mt-1">Progress &amp; Analytics</h1>
        <p className="text-sm text-[#A5A5A5] mt-1">
          Every figure below is computed strictly from your recorded workspace entries.
        </p>
      </header>

      {/* Primary KPI Grid */}
      <section className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-6 pb-8 border-b hairline-gold">
        <div>
          <p className="text-xs text-[#A5A5A5]">Workbook Completion</p>
          <p className="mt-1 font-mono tabular-nums text-2xl text-[#F0D98A]">{overallWorkbookPct}%</p>
        </div>
        <div>
          <p className="text-xs text-[#A5A5A5]">Task Completion Rate</p>
          <p className="mt-1 font-mono tabular-nums text-2xl">{taskCompletionRate}%</p>
        </div>
        <div>
          <p className="text-xs text-[#A5A5A5]">Current Streak</p>
          <p className="mt-1 font-mono tabular-nums text-2xl">
            {streak?.current_daily_streak ?? 0}d
          </p>
        </div>
        <div>
          <p className="text-xs text-[#A5A5A5]">Weekly Reviews</p>
          <p className="mt-1 font-mono tabular-nums text-2xl">{reviews.length}</p>
        </div>
        <div>
          <p className="text-xs text-[#A5A5A5]">Focused Hours</p>
          <p className="mt-1 font-mono tabular-nums text-2xl">
            {(totalFocusMinutes / 60).toFixed(1)}h
          </p>
        </div>
        <div>
          <p className="text-xs text-[#A5A5A5]">Learning Hours</p>
          <p className="mt-1 font-mono tabular-nums text-2xl">
            {(learningMinutes / 60).toFixed(1)}h
          </p>
        </div>
        <div>
          <p className="text-xs text-[#A5A5A5]">Building Hours</p>
          <p className="mt-1 font-mono tabular-nums text-2xl">
            {(buildingMinutes / 60).toFixed(1)}h
          </p>
        </div>
        <div>
          <p className="text-xs text-[#A5A5A5]">Completed Projects</p>
          <p className="mt-1 font-mono tabular-nums text-2xl">{shippedProjects}</p>
        </div>
        <div>
          <p className="text-xs text-[#A5A5A5]">Skills with Proof</p>
          <p className="mt-1 font-mono tabular-nums text-2xl">{verifiedSkillsCount}</p>
        </div>
        <div>
          <p className="text-xs text-[#A5A5A5]">Monthly Ship Progress</p>
          <p className="mt-1 font-mono tabular-nums text-2xl">{shippedProjects}/12</p>
        </div>
      </section>

      {!hasAnyData && (
        <div className="bg-[#151515] border hairline-gold p-8 text-center">
          <p className="text-sm text-[#A5A5A5]">
            Your charts will populate automatically once you complete worksheets, tasks, focus
            sessions, or projects. No sample data is shown.
          </p>
        </div>
      )}

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-[#151515] border hairline-gold p-6 space-y-4">
          <h2 className="text-xl font-medium">Weekly Activity</h2>
          <div className="h-[240px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={weeklyActivity}>
                <CartesianGrid stroke="#242424" strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="day" stroke="#888888" fontSize={11} />
                <YAxis stroke="#888888" fontSize={11} allowDecimals={false} />
                <Tooltip contentStyle={tooltipStyle} />
                <Bar dataKey="tasks" name="Tasks Completed" fill="#D4AF37" radius={[2, 2, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-[#151515] border hairline-gold p-6 space-y-4">
          <h2 className="text-xl font-medium">Monthly Productivity (30 Days)</h2>
          <div className="h-[240px]">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={monthlyProductivity}>
                <CartesianGrid stroke="#242424" strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="date" stroke="#888888" fontSize={10} interval={4} />
                <YAxis stroke="#888888" fontSize={11} allowDecimals={false} />
                <Tooltip contentStyle={tooltipStyle} />
                <Area
                  type="monotone"
                  dataKey="completed"
                  name="Completed Tasks"
                  stroke="#D4AF37"
                  fill="#D4AF37"
                  fillOpacity={0.18}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-[#151515] border hairline-gold p-6 space-y-4">
          <h2 className="text-xl font-medium">Learning vs. Building Time</h2>
          <div className="h-[220px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={learnVsBuild} layout="vertical">
                <CartesianGrid stroke="#242424" strokeDasharray="3 3" horizontal={false} />
                <XAxis type="number" stroke="#888888" fontSize={11} />
                <YAxis type="category" dataKey="name" stroke="#A5A5A5" fontSize={11} width={110} />
                <Tooltip contentStyle={tooltipStyle} />
                <Bar dataKey="value" fill="#F0D98A" radius={[0, 2, 2, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-[#151515] border hairline-gold p-6 space-y-4">
          <h2 className="text-xl font-medium">Project Completion</h2>
          {projectStatusData.length === 0 ? (
            <div className="h-[220px] flex items-center justify-center text-sm text-[#A5A5A5]">
              No projects recorded yet.
            </div>
          ) : (
            <div className="h-[220px]">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={projectStatusData}
                    dataKey="value"
                    nameKey="name"
                    innerRadius={52}
                    outerRadius={80}
                    paddingAngle={3}
                  >
                    {projectStatusData.map((_, i) => (
                      <Cell
                        key={i}
                        fill={['#D4AF37', '#F0D98A', '#5E5847', '#991B1B'][i % 4]}
                      />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={tooltipStyle} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>

      {/* GitHub-style Activity Heatmap */}
      <section className="bg-[#151515] border hairline-gold p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-medium">12-Week Activity Heatmap</h2>
          <span className="text-xs text-[#A5A5A5]">Completed tasks &amp; focus sessions</span>
        </div>
        <div className="overflow-x-auto pb-2">
          <div className="grid grid-flow-col grid-rows-7 gap-1.5 w-fit">
            {heatmapDays.map((cell) => (
              <div
                key={cell.date}
                title={`${cell.date}: ${cell.count} action(s)`}
                className="w-3.5 h-3.5 transition-transform hover:scale-110"
                style={{ backgroundColor: heatColor(cell.count) }}
              />
            ))}
          </div>
        </div>
        <div className="flex items-center gap-2 text-[11px] text-[#888888]">
          <span>Less</span>
          {[0, 1, 2, 3, 4].map((lvl) => (
            <span
              key={lvl}
              className="w-3 h-3 inline-block"
              style={{ backgroundColor: heatColor(lvl) }}
            />
          ))}
          <span>More</span>
        </div>
      </section>

      {/* Worksheet Progress */}
      <section className="bg-[#151515] border hairline-gold p-6 space-y-4">
        <h2 className="text-xl font-medium">Worksheet Completion Breakdown</h2>
        <div className="space-y-3">
          {WORKSHEET_DEFINITIONS.map((ws) => {
            const pct = worksheetCompletionMap[ws.id] ?? 0;
            return (
              <div key={ws.id} className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-[#F5F3ED]">
                    Worksheet {ws.number} · {ws.title}
                  </span>
                  <span className="font-mono tabular-nums text-[#F0D98A]">{pct}%</span>
                </div>
                <div className="h-1.5 bg-[#242424]">
                  <div className="h-full bg-[#D4AF37]" style={{ width: `${pct}%` }} />
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
