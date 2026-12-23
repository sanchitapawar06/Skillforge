import { useCallback, useEffect, useState } from 'react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import {
  ArrowLeft,
  Download,
  Search,
  Shield,
  Lock,
  CheckCircle2,
  LogOut,
  Save,
  RefreshCw,
} from 'lucide-react';
import { SignatureLogo } from '../SignatureLogo';
import type {
  AchievementDef,
  AdminAuditLog,
  AdminPage,
  FeedbackItem,
  FeedbackStatus,
  LandingContent,
  LevelThreshold,
  XpConfig,
} from '../../types/database';
import { apiRequest, formatShortDate, supabase } from '../../lib/supabase';
import { downloadJson } from '../../lib/export';
import { useToast } from '../Toast';

interface AdminOverviewData {
  totalUsers: number;
  new7d: number;
  new30d: number;
  activeUsers: number;
  dau: number;
  wau: number;
  mau: number;
  retentionPct: number;
  worksheetsCompleted: number;
  worksheetsStarted: number;
  wsAvgCompletion: number;
  projectsCreated: number;
  projectsShipped: number;
  totalTasks: number;
  totalFocusMinutes: number;
  openFeedback: number;
  regTrend: { date: string; registrations: number }[];
  worksheetBreakdown: {
    id: string;
    label: string;
    started: number;
    completed: number;
    avgCompletion: number;
  }[];
  featureEngagement: { feature: string; count: number }[];
}

interface AdminUserRow {
  id: string;
  email: string;
  name: string;
  role: 'user' | 'admin';
  status: 'active' | 'suspended';
  created_at: string;
  last_active_at: string | null;
  worksheets_completed: number;
  worksheets_started: number;
  projects_created: number;
  projects_shipped: number;
  task_count: number;
  consent_granted: boolean;
  consent_granted_at: string | null;
}

interface AdminUserDataPayload {
  profile: {
    id: string;
    email: string;
    full_name: string;
    display_name: string;
    status: string;
    experience_level: string;
    created_at: string;
    last_active_at: string | null;
  };
  consent: {
    allow_admin_workspace_inspection: boolean;
    granted_at?: string | null;
    revoked_at?: string | null;
  };
  worksheetSummaries: { worksheet_id: string; completion_pct: number; updated_at: string }[];
  projectCount: number;
  shippedCount: number;
  taskCount: number;
  privateContent: null | {
    worksheets: { worksheet_id: string; completion_pct: number; data: Record<string, any> }[];
    projects: { id: string; title: string; status: string; monthly_deadline: string | null }[];
    recentTasks: { id: string; task_date: string; category: string; status: string; title: string; description: string }[];
    recentReflections: { reflection_date: string; learned_today: string; built_today: string; accomplished: string }[];
  };
}

interface AdminConsoleProps {
  adminEmail: string;
  xpConfig: XpConfig;
  levelThresholds: LevelThreshold[];
  landingContent: LandingContent;
  achievements: AchievementDef[];
  onRefreshSettings: () => Promise<void>;
  onBackToWorkspace: () => void;
  onSignOut: () => void;
}

const ADMIN_TABS: { id: AdminPage; label: string }[] = [
  { id: 'overview', label: 'Overview' },
  { id: 'users', label: 'Users' },
  { id: 'activity', label: 'Activity' },
  { id: 'data-access', label: 'User Data Access' },
  { id: 'platform', label: 'Platform' },
  { id: 'feedback', label: 'Feedback' },
  { id: 'audit-log', label: 'Audit Log' },
];

export function AdminConsole({
  adminEmail,
  xpConfig,
  levelThresholds,
  landingContent,
  achievements,
  onRefreshSettings,
  onBackToWorkspace,
  onSignOut,
}: AdminConsoleProps) {
  const { notify } = useToast();
  const [tab, setTab] = useState<AdminPage>('overview');
  const [overview, setOverview] = useState<AdminOverviewData | null>(null);
  const [loadingOverview, setLoadingOverview] = useState(false);
  const [serverError, setServerError] = useState('');

  // Users
  const [users, setUsers] = useState<AdminUserRow[]>([]);
  const [userTotal, setUserTotal] = useState(0);
  const [userSearch, setUserSearch] = useState('');
  const [userFilter, setUserFilter] = useState('all');
  const [userPage, setUserPage] = useState(1);

  // Consent-gated data access
  const [inspectedData, setInspectedData] = useState<AdminUserDataPayload | null>(null);
  const [inspectingId, setInspectingId] = useState('');

  // Feedback & Audit Log
  const [feedbackItems, setFeedbackItems] = useState<FeedbackItem[]>([]);
  const [auditLogs, setAuditLogs] = useState<AdminAuditLog[]>([]);

  // Platform configuration drafts
  const [xpDraft, setXpDraft] = useState<XpConfig>(xpConfig);
  const [levelsDraft, setLevelsDraft] = useState<LevelThreshold[]>(levelThresholds);
  const [landingDraft, setLandingDraft] = useState<LandingContent>(landingContent);
  const [achDrafts, setAchDrafts] = useState<AchievementDef[]>(achievements);

  useEffect(() => {
    setXpDraft(xpConfig);
    setLevelsDraft(levelThresholds);
    setLandingDraft(landingContent);
    setAchDrafts(achievements);
  }, [xpConfig, levelThresholds, landingContent, achievements]);

  const loadOverview = useCallback(async () => {
    setLoadingOverview(true);
    setServerError('');
    try {
      const data = await apiRequest<AdminOverviewData>('/api/admin/overview');
      setOverview(data);
    } catch (err: any) {
      setServerError(err?.message || 'Unable to load admin overview.');
    } finally {
      setLoadingOverview(false);
    }
  }, []);

  const loadUsers = useCallback(async () => {
    setServerError('');
    try {
      const q = new URLSearchParams({
        search: userSearch,
        status: userFilter,
        page: String(userPage),
        pageSize: '15',
      });
      const data = await apiRequest<{ users: AdminUserRow[]; total: number }>(
        `/api/admin/users?${q.toString()}`
      );
      setUsers(data.users);
      setUserTotal(data.total);
    } catch (err: any) {
      setServerError(err?.message || 'Unable to load users directory.');
    }
  }, [userSearch, userFilter, userPage]);

  const loadFeedbackAndAudit = useCallback(async () => {
    if (!supabase) return;
    const [fbRes, logRes] = await Promise.all([
      supabase.from('feedback').select('*').order('created_at', { ascending: false }).limit(100),
      supabase
        .from('admin_audit_logs')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(150),
    ]);
    if (fbRes.data) setFeedbackItems(fbRes.data as FeedbackItem[]);
    if (logRes.data) setAuditLogs(logRes.data as AdminAuditLog[]);
  }, []);

  useEffect(() => {
    void loadOverview();
    void loadUsers();
    void loadFeedbackAndAudit();
  }, [loadOverview, loadUsers, loadFeedbackAndAudit]);

  const toggleUserStatus = async (row: AdminUserRow) => {
    const next = row.status === 'active' ? 'suspended' : 'active';
    try {
      await apiRequest(`/api/admin/users/${row.id}/status`, {
        method: 'PATCH',
        body: { status: next },
      });
      notify('success', `Account ${next === 'suspended' ? 'suspended' : 'reactivated'}.`);
      await loadUsers();
      await loadFeedbackAndAudit();
    } catch (err: any) {
      notify('error', err?.message || 'Status update failed.');
    }
  };

  const toggleUserRole = async (row: AdminUserRow) => {
    const next = row.role === 'admin' ? 'user' : 'admin';
    try {
      await apiRequest(`/api/admin/users/${row.id}/role`, {
        method: 'PATCH',
        body: { role: next },
      });
      notify('success', `Role updated to ${next}.`);
      await loadUsers();
      await loadFeedbackAndAudit();
    } catch (err: any) {
      notify('error', err?.message || 'Role update failed.');
    }
  };

  const inspectUser = async (userId: string) => {
    setInspectingId(userId);
    setTab('data-access');
    try {
      const data = await apiRequest<AdminUserDataPayload>(`/api/admin/user-data/${userId}`);
      setInspectedData(data);
      await loadFeedbackAndAudit();
    } catch (err: any) {
      notify('error', err?.message || 'Unable to inspect user summary.');
    }
  };

  const saveSetting = async (key: 'xp_config' | 'level_thresholds' | 'landing_content', value: unknown) => {
    try {
      await apiRequest(`/api/admin/settings/${key}`, {
        method: 'PUT',
        body: { value },
      });
      await onRefreshSettings();
      await loadFeedbackAndAudit();
      notify('success', 'Platform setting updated.');
    } catch (err: any) {
      notify('error', err?.message || 'Failed to save setting.');
    }
  };

  const saveAchievementDef = async (ach: AchievementDef) => {
    if (!supabase) return;
    const { error } = await supabase
      .from('achievements')
      .update({
        title: ach.title,
        description: ach.description,
        xp_reward: Number(ach.xp_reward) || 0,
        active: ach.active,
      })
      .eq('id', ach.id);
    if (error) {
      notify('error', error.message);
      return;
    }
    notify('success', `Updated achievement: ${ach.title}`);
    await onRefreshSettings();
  };

  const updateFeedbackItem = async (id: string, status: FeedbackStatus, admin_note: string) => {
    if (!supabase) return;
    const { error } = await supabase.from('feedback').update({ status, admin_note }).eq('id', id);
    if (error) {
      notify('error', error.message);
      return;
    }
    notify('success', 'Feedback updated.');
    await loadFeedbackAndAudit();
  };

  const exportOverviewReport = async () => {
    if (!overview) return;
    downloadJson('the-s-buildbook-admin-summary.json', {
      exportedAt: new Date().toISOString(),
      overview,
    });
    await apiRequest('/api/admin/audit/export', {
      method: 'POST',
      body: { scope: 'admin_overview_summary' },
    }).catch(() => {});
    await loadFeedbackAndAudit();
    notify('success', 'Summary report exported and logged.');
  };

  const tooltipStyle = {
    backgroundColor: '#111111',
    border: '1px solid rgba(212,175,55,0.35)',
    color: '#F5F3ED',
    fontSize: '12px',
  };

  return (
    <div className="min-h-screen bg-[#0D0D0D] text-[#F5F3ED] flex flex-col">
      {/* Executive Admin Top Navigation (intentionally distinct from User Workspace sidebar) */}
      <header className="sticky top-0 z-40 bg-[#141414] border-b border-[#D4AF37]/30">
        <div className="max-w-[1360px] mx-auto px-6 h-[68px] flex items-center justify-between gap-6">
          <div className="flex items-center gap-4 min-w-0">
            <SignatureLogo size={28} />
            <div className="min-w-0">
              <p className="font-editorial text-xl leading-none text-[#F5F3ED] whitespace-nowrap">
                Administration Console
              </p>
              <p className="text-[11px] text-[#A5A5A5] truncate mt-0.5">{adminEmail}</p>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={onBackToWorkspace}
              className="px-3.5 py-1.5 text-xs border hairline-gold text-[#F5F3ED] hover:border-[#D4AF37] inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              User Workspace
            </button>
            <button
              type="button"
              onClick={onSignOut}
              className="p-2 text-[#A5A5A5] hover:text-[#F5F3ED]"
              aria-label="Sign out"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>

        <nav className="max-w-[1360px] mx-auto px-6 flex items-center gap-1 overflow-x-auto border-t border-[#242424]">
          {ADMIN_TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`px-4 py-3 text-xs font-medium border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                tab === t.id
                  ? 'border-[#D4AF37] text-[#F0D98A]'
                  : 'border-transparent text-[#A5A5A5] hover:text-[#F5F3ED]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </nav>
      </header>

      <main className="flex-1 max-w-[1360px] w-full mx-auto px-6 py-8 space-y-8">
        {serverError && (
          <div className="border border-[#DC2626]/50 bg-[#DC2626]/10 px-4 py-3 text-xs text-[#FCA5A5] flex items-center justify-between gap-4">
            <span>{serverError}</span>
            <button
              type="button"
              onClick={() => {
                void loadOverview();
                void loadUsers();
              }}
              className="underline shrink-0"
            >
              Retry
            </button>
          </div>
        )}

        {/* A. OVERVIEW */}
        {tab === 'overview' && (
          <div className="space-y-8 animate-settle">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div>
                <h1 className="text-4xl font-medium">Platform Overview</h1>
                <p className="text-sm text-[#A5A5A5] mt-1">
                  Live aggregated metrics from PostgreSQL records. Zero sample figures.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => void loadOverview()}
                  className="px-3.5 py-2 text-xs border border-[#2C2C2C] text-[#F5F3ED] hover:border-[#D4AF37] inline-flex items-center gap-1.5"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${loadingOverview ? 'animate-spin' : ''}`} />
                  Refresh
                </button>
                <button
                  type="button"
                  onClick={() => void exportOverviewReport()}
                  className="px-3.5 py-2 text-xs font-medium border hairline-gold text-[#F0D98A] hover:border-[#D4AF37] inline-flex items-center gap-1.5"
                >
                  <Download className="w-3.5 h-3.5" />
                  Export Summary
                </button>
              </div>
            </div>

            {overview && (
              <>
                <section className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-5 pb-6 border-b hairline-gold">
                  <div>
                    <p className="text-xs text-[#A5A5A5]">Total Users</p>
                    <p className="mt-1 font-mono tabular-nums text-2xl text-[#F0D98A]">{overview.totalUsers}</p>
                  </div>
                  <div>
                    <p className="text-xs text-[#A5A5A5]">New (7d / 30d)</p>
                    <p className="mt-1 font-mono tabular-nums text-2xl">
                      {overview.new7d} / {overview.new30d}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-[#A5A5A5]">DAU / WAU / MAU</p>
                    <p className="mt-1 font-mono tabular-nums text-2xl">
                      {overview.dau} / {overview.wau} / {overview.mau}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-[#A5A5A5]">Weekly Retention</p>
                    <p className="mt-1 font-mono tabular-nums text-2xl">{overview.retentionPct}%</p>
                  </div>
                  <div>
                    <p className="text-xs text-[#A5A5A5]">Avg WS Completion</p>
                    <p className="mt-1 font-mono tabular-nums text-2xl">{overview.wsAvgCompletion}%</p>
                  </div>
                  <div>
                    <p className="text-xs text-[#A5A5A5]">Projects Shipped</p>
                    <p className="mt-1 font-mono tabular-nums text-2xl">
                      {overview.projectsShipped}/{overview.projectsCreated}
                    </p>
                  </div>
                </section>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  <div className="bg-[#151515] border hairline-gold p-6 space-y-4">
                    <h2 className="text-xl font-medium">14-Day Registration Trend</h2>
                    <div className="h-[240px]">
                      <ResponsiveContainer width="100%" height="100%">
                        <AreaChart data={overview.regTrend}>
                          <CartesianGrid stroke="#242424" strokeDasharray="3 3" vertical={false} />
                          <XAxis dataKey="date" stroke="#888888" fontSize={10} />
                          <YAxis stroke="#888888" fontSize={11} allowDecimals={false} />
                          <Tooltip contentStyle={tooltipStyle} />
                          <Area type="monotone" dataKey="registrations" stroke="#D4AF37" fill="#D4AF37" fillOpacity={0.18} />
                        </AreaChart>
                      </ResponsiveContainer>
                    </div>
                  </div>
                  <div className="bg-[#151515] border hairline-gold p-6 space-y-4">
                    <h2 className="text-xl font-medium">Worksheet Completion Stats</h2>
                    <div className="h-[240px]">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={overview.worksheetBreakdown}>
                          <CartesianGrid stroke="#242424" strokeDasharray="3 3" vertical={false} />
                          <XAxis dataKey="label" stroke="#888888" fontSize={11} />
                          <YAxis stroke="#888888" fontSize={11} allowDecimals={false} />
                          <Tooltip contentStyle={tooltipStyle} />
                          <Bar dataKey="started" name="Started" fill="#5A4A1B" />
                          <Bar dataKey="completed" name="Completed" fill="#D4AF37" />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </div>
                </div>
              </>
            )}
          </div>
        )}

        {/* B. USER MANAGEMENT */}
        {tab === 'users' && (
          <div className="space-y-6 animate-settle">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <h1 className="text-4xl font-medium">User Management</h1>
              <div className="flex flex-wrap items-center gap-2">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-[#7A7A7A] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={userSearch}
                    onChange={(e) => {
                      setUserSearch(e.target.value);
                      setUserPage(1);
                    }}
                    placeholder="Search name, email, or ID..."
                    className="bg-[#151515] border border-[#2C2C2C] focus:border-[#D4AF37] pl-8 pr-3 py-2 text-xs text-[#F5F3ED] outline-none w-60"
                  />
                </div>
                <select
                  value={userFilter}
                  onChange={(e) => {
                    setUserFilter(e.target.value);
                    setUserPage(1);
                  }}
                  className="bg-[#151515] border border-[#2C2C2C] px-3 py-2 text-xs text-[#F5F3ED] outline-none"
                >
                  <option value="all">All accounts</option>
                  <option value="active">Active</option>
                  <option value="suspended">Suspended</option>
                  <option value="admin">Admins</option>
                </select>
              </div>
            </div>

            <div className="bg-[#151515] border hairline-gold overflow-x-auto">
              <table className="w-full min-w-[920px] text-left border-collapse text-xs">
                <thead className="bg-[#1D1D1D] border-b border-[#2A2A2A] text-[#F0D98A]">
                  <tr>
                    <th className="px-4 py-3 font-medium">User</th>
                    <th className="px-4 py-3 font-medium">Role</th>
                    <th className="px-4 py-3 font-medium">Status</th>
                    <th className="px-4 py-3 font-medium">Registered</th>
                    <th className="px-4 py-3 font-medium">Last Active</th>
                    <th className="px-4 py-3 font-medium text-right">WS Done</th>
                    <th className="px-4 py-3 font-medium text-right">Projects</th>
                    <th className="px-4 py-3 font-medium">Consent</th>
                    <th className="px-4 py-3 font-medium text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#222222]">
                  {users.length === 0 ? (
                    <tr>
                      <td colSpan={9} className="px-4 py-10 text-center text-[#A5A5A5]">
                        No matching user accounts found.
                      </td>
                    </tr>
                  ) : (
                    users.map((u) => (
                      <tr key={u.id} className="hover:bg-[#191919]">
                        <td className="px-4 py-3">
                          <p className="text-[#F5F3ED] font-medium">{u.name}</p>
                          <p className="text-[#888888]">{u.email}</p>
                        </td>
                        <td className="px-4 py-3 capitalize text-[#F0D98A]">{u.role}</td>
                        <td className="px-4 py-3 capitalize">{u.status}</td>
                        <td className="px-4 py-3 font-mono text-[#A5A5A5]">{formatShortDate(u.created_at)}</td>
                        <td className="px-4 py-3 font-mono text-[#A5A5A5]">{formatShortDate(u.last_active_at)}</td>
                        <td className="px-4 py-3 font-mono tabular-nums text-right">{u.worksheets_completed}/6</td>
                        <td className="px-4 py-3 font-mono tabular-nums text-right">
                          {u.projects_shipped}/{u.projects_created}
                        </td>
                        <td className="px-4 py-3 text-[#A5A5A5]">
                          {u.consent_granted ? 'Opted in' : 'Private'}
                        </td>
                        <td className="px-4 py-3 text-right space-x-2 whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => void inspectUser(u.id)}
                            className="text-[#D4AF37] hover:underline"
                          >
                            Inspect
                          </button>
                          <button
                            type="button"
                            onClick={() => void toggleUserStatus(u)}
                            className="text-[#A5A5A5] hover:text-[#F5F3ED]"
                          >
                            {u.status === 'active' ? 'Suspend' : 'Reactivate'}
                          </button>
                          <button
                            type="button"
                            onClick={() => void toggleUserRole(u)}
                            className="text-[#A5A5A5] hover:text-[#F0D98A]"
                          >
                            {u.role === 'admin' ? 'Make User' : 'Make Admin'}
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            <div className="flex items-center justify-between text-xs text-[#A5A5A5]">
              <span>Showing page {userPage} · {userTotal} total accounts</span>
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={userPage <= 1}
                  onClick={() => setUserPage((p) => Math.max(1, p - 1))}
                  className="px-3 py-1.5 border border-[#2C2C2C] disabled:opacity-40"
                >
                  Previous
                </button>
                <button
                  type="button"
                  disabled={userPage * 15 >= userTotal}
                  onClick={() => setUserPage((p) => p + 1)}
                  className="px-3 py-1.5 border border-[#2C2C2C] disabled:opacity-40"
                >
                  Next
                </button>
              </div>
            </div>
          </div>
        )}

        {/* C. ACTIVITY ANALYTICS */}
        {tab === 'activity' && overview && (
          <div className="space-y-6 animate-settle">
            <h1 className="text-4xl font-medium">Aggregated Activity Analytics</h1>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="bg-[#151515] border hairline-gold p-6 space-y-4">
                <h2 className="text-xl font-medium">Feature Engagement Totals</h2>
                <div className="h-[260px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={overview.featureEngagement}>
                      <CartesianGrid stroke="#242424" strokeDasharray="3 3" vertical={false} />
                      <XAxis dataKey="feature" stroke="#888888" fontSize={11} />
                      <YAxis stroke="#888888" fontSize={11} allowDecimals={false} />
                      <Tooltip contentStyle={tooltipStyle} />
                      <Bar dataKey="count" fill="#D4AF37" />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
              <div className="bg-[#151515] border hairline-gold p-6 space-y-4">
                <h2 className="text-xl font-medium">Platform Execution Totals</h2>
                <div className="divide-y divide-[#222222] text-sm">
                  <div className="py-3 flex justify-between">
                    <span className="text-[#A5A5A5]">Total Tasks Recorded</span>
                    <span className="font-mono tabular-nums">{overview.totalTasks}</span>
                  </div>
                  <div className="py-3 flex justify-between">
                    <span className="text-[#A5A5A5]">Total Focused Hours</span>
                    <span className="font-mono tabular-nums">
                      {(overview.totalFocusMinutes / 60).toFixed(1)}h
                    </span>
                  </div>
                  <div className="py-3 flex justify-between">
                    <span className="text-[#A5A5A5]">Worksheets Started</span>
                    <span className="font-mono tabular-nums">{overview.worksheetsStarted}</span>
                  </div>
                  <div className="py-3 flex justify-between">
                    <span className="text-[#A5A5A5]">Worksheets Completed</span>
                    <span className="font-mono tabular-nums">{overview.worksheetsCompleted}</span>
                  </div>
                  <div className="py-3 flex justify-between">
                    <span className="text-[#A5A5A5]">Open Feedback Items</span>
                    <span className="font-mono tabular-nums">{overview.openFeedback}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* D. CONSENT-GATED USER DATA ACCESS */}
        {tab === 'data-access' && (
          <div className="space-y-6 animate-settle">
            <div className="space-y-1">
              <h1 className="text-4xl font-medium">Permission-Controlled User Data</h1>
              <p className="text-sm text-[#A5A5A5]">
                Private worksheet answers, reflections, and task details remain strictly blocked
                unless the user explicitly grants consent inside Account Settings. Every access is
                logged in the immutable audit trail.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <select
                value={inspectingId}
                onChange={(e) => {
                  if (e.target.value) void inspectUser(e.target.value);
                }}
                className="bg-[#151515] border hairline-gold px-3 py-2 text-xs text-[#F5F3ED] min-w-[280px] outline-none"
              >
                <option value="">Select user account to inspect…</option>
                {users.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.name} ({u.email}) — {u.consent_granted ? 'Consent Granted' : 'Private'}
                  </option>
                ))}
              </select>
            </div>

            {inspectedData && (
              <div className="space-y-6">
                <section className="bg-[#151515] border hairline-gold p-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5 text-sm">
                  <div>
                    <p className="text-xs text-[#A5A5A5]">Account</p>
                    <p className="mt-1 text-[#F5F3ED] font-medium">{inspectedData.profile.email}</p>
                    <p className="text-xs text-[#7A7A7A] capitalize">{inspectedData.profile.status}</p>
                  </div>
                  <div>
                    <p className="text-xs text-[#A5A5A5]">Projects Shipped / Total</p>
                    <p className="mt-1 font-mono tabular-nums text-xl">
                      {inspectedData.shippedCount} / {inspectedData.projectCount}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-[#A5A5A5]">Total Tasks Count</p>
                    <p className="mt-1 font-mono tabular-nums text-xl">{inspectedData.taskCount}</p>
                  </div>
                  <div>
                    <p className="text-xs text-[#A5A5A5]">Private Content Consent</p>
                    <p className="mt-1 inline-flex items-center gap-1.5 text-sm">
                      {inspectedData.consent.allow_admin_workspace_inspection ? (
                        <>
                          <CheckCircle2 className="w-4 h-4 text-[#D4AF37]" />
                          <span className="text-[#F0D98A]">Granted</span>
                        </>
                      ) : (
                        <>
                          <Lock className="w-4 h-4 text-[#A5A5A5]" />
                          <span className="text-[#A5A5A5]">Protected (Not Granted)</span>
                        </>
                      )}
                    </p>
                  </div>
                </section>

                <section className="bg-[#151515] border hairline-gold p-6 space-y-3">
                  <h2 className="text-xl font-medium">Worksheet Completion Summary</h2>
                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 text-xs">
                    {['ws-1', 'ws-2', 'ws-3', 'ws-4', 'ws-5', 'ws-6'].map((id) => {
                      const row = inspectedData.worksheetSummaries.find((w) => w.worksheet_id === id);
                      return (
                        <div key={id} className="bg-[#0B0B0B] border border-[#262626] p-3">
                          <p className="font-mono text-[#D4AF37] uppercase">{id}</p>
                          <p className="font-mono tabular-nums text-lg mt-1">
                            {row?.completion_pct ?? 0}%
                          </p>
                        </div>
                      );
                    })}
                  </div>
                </section>

                {inspectedData.privateContent ? (
                  <section className="bg-[#151515] border border-[#D4AF37]/50 p-6 space-y-5">
                    <div className="flex items-center gap-2 text-xs text-[#F0D98A]">
                      <Shield className="w-4 h-4" />
                      <span>
                        Viewing consented workspace content. Access recorded in Audit Log.
                      </span>
                    </div>
                    <div className="space-y-2 text-xs">
                      <h3 className="text-lg font-medium text-[#F5F3ED]">Recent Tasks</h3>
                      {inspectedData.privateContent.recentTasks.length === 0 ? (
                        <p className="text-[#A5A5A5]">None recorded.</p>
                      ) : (
                        inspectedData.privateContent.recentTasks.slice(0, 10).map((t) => (
                          <div key={t.id} className="border-b border-[#242424] py-2">
                            <span className="font-mono text-[#888888] mr-2">{t.task_date}</span>
                            <span className="text-[#F5F3ED]">{t.title}</span>
                          </div>
                        ))
                      )}
                    </div>
                  </section>
                ) : (
                  <div className="bg-[#151515] border border-[#282828] p-8 text-center text-sm text-[#A5A5A5]">
                    Private worksheet answers, reflections, and task descriptions are hidden because
                    this user has not granted inspection consent.
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* E. PLATFORM MANAGEMENT */}
        {tab === 'platform' && (
          <div className="space-y-8 animate-settle max-w-4xl">
            <h1 className="text-4xl font-medium">Platform Configuration</h1>

            <section className="bg-[#151515] border hairline-gold p-6 space-y-4">
              <h2 className="text-2xl font-medium">XP Reward Values</h2>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 text-xs">
                {(Object.keys(xpDraft) as (keyof XpConfig)[]).map((k) => (
                  <label key={k} className="block space-y-1.5">
                    <span className="text-[#A5A5A5] capitalize">{k.replace(/_/g, ' ')}</span>
                    <input
                      type="number"
                      min={0}
                      value={xpDraft[k]}
                      onChange={(e) =>
                        setXpDraft((prev) => ({ ...prev, [k]: Number(e.target.value) || 0 }))
                      }
                      className="w-full bg-[#0B0B0B] border border-[#2C2C2C] px-3 py-2 font-mono text-[#F5F3ED] outline-none"
                    />
                  </label>
                ))}
              </div>
              <button
                type="button"
                onClick={() => void saveSetting('xp_config', xpDraft)}
                className="px-4 py-2 text-xs font-semibold bg-[#D4AF37] text-[#0B0B0B] hover:bg-[#F0D98A] inline-flex items-center gap-1.5"
              >
                <Save className="w-3.5 h-3.5" />
                Save XP Config
              </button>
            </section>

            <section className="bg-[#151515] border hairline-gold p-6 space-y-4">
              <h2 className="text-2xl font-medium">Level Thresholds</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                {levelsDraft.map((lvl, i) => (
                  <div key={i} className="flex items-center gap-2">
                    <input
                      type="text"
                      value={lvl.name}
                      onChange={(e) => {
                        const copy = [...levelsDraft];
                        copy[i] = { ...copy[i], name: e.target.value };
                        setLevelsDraft(copy);
                      }}
                      className="flex-1 bg-[#0B0B0B] border border-[#2C2C2C] px-3 py-2 text-[#F5F3ED] outline-none"
                    />
                    <input
                      type="number"
                      min={0}
                      value={lvl.minXp}
                      onChange={(e) => {
                        const copy = [...levelsDraft];
                        copy[i] = { ...copy[i], minXp: Number(e.target.value) || 0 };
                        setLevelsDraft(copy);
                      }}
                      className="w-24 bg-[#0B0B0B] border border-[#2C2C2C] px-3 py-2 font-mono text-[#F5F3ED] outline-none"
                    />
                  </div>
                ))}
              </div>
              <button
                type="button"
                onClick={() => void saveSetting('level_thresholds', levelsDraft)}
                className="px-4 py-2 text-xs font-semibold bg-[#D4AF37] text-[#0B0B0B] hover:bg-[#F0D98A] inline-flex items-center gap-1.5"
              >
                <Save className="w-3.5 h-3.5" />
                Save Level Thresholds
              </button>
            </section>

            <section className="bg-[#151515] border hairline-gold p-6 space-y-4">
              <h2 className="text-2xl font-medium">Landing Page &amp; Announcement</h2>
              <label className="block space-y-1.5 text-xs">
                <span className="text-[#A5A5A5]">Headline</span>
                <input
                  type="text"
                  value={landingDraft.headline}
                  onChange={(e) => setLandingDraft((p) => ({ ...p, headline: e.target.value }))}
                  className="w-full bg-[#0B0B0B] border border-[#2C2C2C] px-3 py-2 text-sm text-[#F5F3ED] outline-none"
                />
              </label>
              <label className="block space-y-1.5 text-xs">
                <span className="text-[#A5A5A5]">Subheadline</span>
                <textarea
                  rows={2}
                  value={landingDraft.subheadline}
                  onChange={(e) => setLandingDraft((p) => ({ ...p, subheadline: e.target.value }))}
                  className="w-full bg-[#0B0B0B] border border-[#2C2C2C] px-3 py-2 text-sm text-[#F5F3ED] outline-none"
                />
              </label>
              <label className="block space-y-1.5 text-xs">
                <span className="text-[#A5A5A5]">Top Announcement Banner (leave blank to hide)</span>
                <input
                  type="text"
                  value={landingDraft.announcement}
                  onChange={(e) => setLandingDraft((p) => ({ ...p, announcement: e.target.value }))}
                  className="w-full bg-[#0B0B0B] border border-[#2C2C2C] px-3 py-2 text-sm text-[#F5F3ED] outline-none"
                />
              </label>
              <button
                type="button"
                onClick={() => void saveSetting('landing_content', landingDraft)}
                className="px-4 py-2 text-xs font-semibold bg-[#D4AF37] text-[#0B0B0B] hover:bg-[#F0D98A] inline-flex items-center gap-1.5"
              >
                <Save className="w-3.5 h-3.5" />
                Save Landing Content
              </button>
            </section>

            <section className="bg-[#151515] border hairline-gold p-6 space-y-4">
              <h2 className="text-2xl font-medium">Achievement Definitions</h2>
              <div className="space-y-3">
                {achDrafts.map((ach, idx) => (
                  <div
                    key={ach.id}
                    className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center border-b border-[#242424] pb-3 text-xs"
                  >
                    <input
                      type="text"
                      value={ach.title}
                      onChange={(e) => {
                        const c = [...achDrafts];
                        c[idx] = { ...c[idx], title: e.target.value };
                        setAchDrafts(c);
                      }}
                      className="sm:col-span-3 bg-[#0B0B0B] border border-[#2C2C2C] px-2.5 py-1.5 text-[#F5F3ED]"
                    />
                    <input
                      type="text"
                      value={ach.description}
                      onChange={(e) => {
                        const c = [...achDrafts];
                        c[idx] = { ...c[idx], description: e.target.value };
                        setAchDrafts(c);
                      }}
                      className="sm:col-span-5 bg-[#0B0B0B] border border-[#2C2C2C] px-2.5 py-1.5 text-[#A5A5A5]"
                    />
                    <input
                      type="number"
                      value={ach.xp_reward}
                      onChange={(e) => {
                        const c = [...achDrafts];
                        c[idx] = { ...c[idx], xp_reward: Number(e.target.value) || 0 };
                        setAchDrafts(c);
                      }}
                      className="sm:col-span-2 bg-[#0B0B0B] border border-[#2C2C2C] px-2.5 py-1.5 font-mono text-[#F0D98A]"
                    />
                    <button
                      type="button"
                      onClick={() => void saveAchievementDef(achDrafts[idx])}
                      className="sm:col-span-2 px-3 py-1.5 border hairline-gold text-[#F0D98A] hover:border-[#D4AF37]"
                    >
                      Save
                    </button>
                  </div>
                ))}
              </div>
            </section>
          </div>
        )}

        {/* F. FEEDBACK MANAGEMENT */}
        {tab === 'feedback' && (
          <div className="space-y-6 animate-settle">
            <h1 className="text-4xl font-medium">Feedback Management</h1>
            <div className="bg-[#151515] border hairline-gold divide-y divide-[#232323]">
              {feedbackItems.length === 0 ? (
                <p className="p-10 text-center text-sm text-[#A5A5A5]">
                  No user feedback submitted yet.
                </p>
              ) : (
                feedbackItems.map((item) => (
                  <div key={item.id} className="p-5 space-y-3 text-sm">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="font-medium text-[#F5F3ED]">{item.subject}</p>
                        <p className="text-xs text-[#888888]">
                          {item.category} · {formatShortDate(item.created_at)}
                        </p>
                      </div>
                      <select
                        value={item.status}
                        onChange={(e) =>
                          void updateFeedbackItem(
                            item.id,
                            e.target.value as FeedbackStatus,
                            item.admin_note
                          )
                        }
                        className="bg-[#0B0B0B] border border-[#2C2C2C] px-2.5 py-1 text-xs text-[#F0D98A]"
                      >
                        {(['Open', 'In Review', 'Planned', 'Resolved', 'Closed'] as FeedbackStatus[]).map((s) => (
                          <option key={s} value={s}>
                            {s}
                          </option>
                        ))}
                      </select>
                    </div>
                    <p className="text-xs text-[#D6D3CB] leading-relaxed">{item.message}</p>
                    <input
                      type="text"
                      defaultValue={item.admin_note}
                      placeholder="Add admin response note (press Enter or blur to save)"
                      onBlur={(e) => {
                        if (e.target.value !== item.admin_note) {
                          void updateFeedbackItem(item.id, item.status, e.target.value);
                        }
                      }}
                      className="w-full bg-[#0B0B0B] border border-[#2C2C2C] px-3 py-1.5 text-xs text-[#F5F3ED] outline-none focus:border-[#D4AF37]"
                    />
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* G. AUDIT LOG */}
        {tab === 'audit-log' && (
          <div className="space-y-6 animate-settle">
            <h1 className="text-4xl font-medium">Admin Audit Log</h1>
            <div className="bg-[#151515] border hairline-gold overflow-x-auto">
              <table className="w-full min-w-[720px] border-collapse text-left text-xs">
                <thead className="bg-[#1D1D1D] border-b border-[#2A2A2A] text-[#F0D98A]">
                  <tr>
                    <th className="px-4 py-3 font-medium">Timestamp</th>
                    <th className="px-4 py-3 font-medium">Administrator</th>
                    <th className="px-4 py-3 font-medium">Action</th>
                    <th className="px-4 py-3 font-medium">Target User ID</th>
                    <th className="px-4 py-3 font-medium">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#222222]">
                  {auditLogs.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-4 py-10 text-center text-[#A5A5A5]">
                        No sensitive administrator actions logged yet.
                      </td>
                    </tr>
                  ) : (
                    auditLogs.map((log) => (
                      <tr key={log.id}>
                        <td className="px-4 py-3 font-mono text-[#A5A5A5] whitespace-nowrap">
                          {new Date(log.created_at).toLocaleString()}
                        </td>
                        <td className="px-4 py-3 text-[#F5F3ED]">{log.admin_email || log.admin_id || '—'}</td>
                        <td className="px-4 py-3 text-[#F0D98A]">{log.action.replace(/_/g, ' ')}</td>
                        <td className="px-4 py-3 font-mono text-[#888888]">{log.target_user_id || '—'}</td>
                        <td className="px-4 py-3 font-mono text-[#888888]">
                          {JSON.stringify(log.details || {})}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
