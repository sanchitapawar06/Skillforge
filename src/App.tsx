import { useCallback, useEffect, useMemo, useState } from 'react';
import type { Session } from '@supabase/supabase-js';
import { ToastProvider, useToast } from './components/Toast';
import { PublicLanding } from './components/PublicLanding';
import { AuthPages, type AuthMode } from './components/AuthPages';
import { LegalPages, type LegalView } from './components/LegalPages';
import { OnboardingFlow } from './components/OnboardingFlow';
import { UserShell } from './components/user/UserShell';
import { UserDashboard } from './components/user/UserDashboard';
import { WorksheetEditor } from './components/user/WorksheetEditor';
import { DailyTracker } from './components/user/DailyTracker';
import { ProjectDashboard } from './components/user/ProjectDashboard';
import { WeeklyPlanner } from './components/user/WeeklyPlanner';
import { ContentTracker } from './components/user/ContentTracker';
import { AnalyticsPage } from './components/user/AnalyticsPage';
import { AchievementsPage } from './components/user/AchievementsPage';
import { FocusMode } from './components/user/FocusMode';
import { AccountSettings } from './components/user/AccountSettings';
import { AdminConsole } from './components/admin/AdminConsole';
import { SignatureLogo } from './components/SignatureLogo';
import { isSupabaseConfigured, supabase, toDateKey } from './lib/supabase';
import {
  DEFAULT_LEVEL_THRESHOLDS,
  DEFAULT_XP_CONFIG,
  computeLevel,
} from './lib/gamification';
import {
  WORKSHEET_DEFINITIONS,
  getWorksheetById,
} from './lib/worksheets';
import type {
  AchievementDef,
  AdminAuditLog,
  AppPage,
  ContentPost,
  DailyReflection,
  DailyTask,
  ExperienceLevel,
  FeedbackCategory,
  FeedbackItem,
  FocusSession,
  LandingContent,
  LevelThreshold,
  Profile,
  Project,
  ProjectMilestone,
  UserAchievement,
  UserConsent,
  UserRole,
  UserStreak,
  WeeklyReview,
  WeeklyScheduleBlock,
  WorksheetResponseRow,
  XpConfig,
  XpTransaction,
} from './types/database';

const DEFAULT_LANDING_CONTENT: LandingContent = {
  headline: 'Build a career rooted in real proof, not passive theory.',
  subheadline:
    'The S Buildbook turns six structured career-planning worksheets into a private execution system for students, engineers, creators, and early-career builders.',
  announcement: '',
};

type TopRoute = 'landing' | 'auth' | 'legal' | 'workspace' | 'admin';

function BuildbookApp() {
  const { notify } = useToast();

  // Route state
  const [topRoute, setTopRoute] = useState<TopRoute>('landing');
  const [authMode, setAuthMode] = useState<AuthMode>('login');
  const [legalView, setLegalView] = useState<LegalView>('privacy');
  const [returnRouteAfterLegal, setReturnRouteAfterLegal] = useState<TopRoute>('landing');
  const [activePage, setActivePage] = useState<AppPage>('dashboard');

  // Auth & Boot
  const [session, setSession] = useState<Session | null>(null);
  const [booting, setBooting] = useState<boolean>(isSupabaseConfigured);
  const [loadingWorkspace, setLoadingWorkspace] = useState(false);

  // Platform settings (public readable)
  const [xpConfig, setXpConfig] = useState<XpConfig>(DEFAULT_XP_CONFIG);
  const [levelThresholds, setLevelThresholds] = useState<LevelThreshold[]>(DEFAULT_LEVEL_THRESHOLDS);
  const [landingContent, setLandingContent] = useState<LandingContent>(DEFAULT_LANDING_CONTENT);
  const [achievementDefs, setAchievementDefs] = useState<AchievementDef[]>([]);

  // Authenticated user data
  const [profile, setProfile] = useState<Profile | null>(null);
  const [role, setRole] = useState<UserRole>('user');
  const [worksheetResponses, setWorksheetResponses] = useState<WorksheetResponseRow[]>([]);
  const [tasks, setTasks] = useState<DailyTask[]>([]);
  const [reflections, setReflections] = useState<DailyReflection[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [milestones, setMilestones] = useState<ProjectMilestone[]>([]);
  const [focusSessions, setFocusSessions] = useState<FocusSession[]>([]);
  const [scheduleBlocks, setScheduleBlocks] = useState<WeeklyScheduleBlock[]>([]);
  const [weeklyReviews, setWeeklyReviews] = useState<WeeklyReview[]>([]);
  const [contentPosts, setContentPosts] = useState<ContentPost[]>([]);
  const [userAchievements, setUserAchievements] = useState<UserAchievement[]>([]);
  const [xpTransactions, setXpTransactions] = useState<XpTransaction[]>([]);
  const [streak, setStreak] = useState<UserStreak | null>(null);
  const [consent, setConsent] = useState<UserConsent | null>(null);
  const [auditLogsForUser, setAuditLogsForUser] = useState<AdminAuditLog[]>([]);
  const [feedbackList, setFeedbackList] = useState<FeedbackItem[]>([]);

  const loadPlatformSettings = useCallback(async () => {
    if (!supabase) return;
    const [settingsRes, achRes] = await Promise.all([
      supabase.from('platform_settings').select('key, value'),
      supabase.from('achievements').select('*').eq('active', true).order('sort_order', { ascending: true }),
    ]);

    if (settingsRes.data) {
      for (const row of settingsRes.data) {
        if (row.key === 'xp_config' && row.value) {
          setXpConfig({ ...DEFAULT_XP_CONFIG, ...row.value });
        } else if (row.key === 'level_thresholds' && Array.isArray(row.value)) {
          setLevelThresholds(row.value as LevelThreshold[]);
        } else if (row.key === 'landing_content' && row.value) {
          setLandingContent({ ...DEFAULT_LANDING_CONTENT, ...row.value });
        }
      }
    }
    if (achRes.data) setAchievementDefs(achRes.data as AchievementDef[]);
  }, []);

  const loadWorkspace = useCallback(async (userId: string) => {
    if (!supabase) return;
    setLoadingWorkspace(true);
    try {
      const [
        profileRes,
        roleRes,
        wsRes,
        tasksRes,
        reflRes,
        projRes,
        msRes,
        focusRes,
        schedRes,
        revRes,
        postRes,
        uaRes,
        xpRes,
        streakRes,
        consentRes,
        auditRes,
        fbRes,
      ] = await Promise.all([
        supabase.from('profiles').select('*').eq('id', userId).maybeSingle(),
        supabase.from('user_roles').select('role').eq('user_id', userId).maybeSingle(),
        supabase.from('worksheet_responses').select('*').eq('user_id', userId),
        supabase.from('daily_tasks').select('*').eq('user_id', userId).order('task_date', { ascending: false }),
        supabase.from('daily_reflections').select('*').eq('user_id', userId).order('reflection_date', { ascending: false }),
        supabase.from('projects').select('*').eq('user_id', userId).order('month_index', { ascending: true, nullsFirst: false }),
        supabase.from('project_milestones').select('*').eq('user_id', userId).order('sort_order', { ascending: true }),
        supabase.from('focus_sessions').select('*').eq('user_id', userId).order('started_at', { ascending: false }),
        supabase.from('weekly_schedules').select('*').eq('user_id', userId),
        supabase.from('weekly_reviews').select('*').eq('user_id', userId).order('week_start', { ascending: false }),
        supabase.from('content_posts').select('*').eq('user_id', userId).order('publish_date', { ascending: false }),
        supabase.from('user_achievements').select('*').eq('user_id', userId),
        supabase.from('xp_transactions').select('*').eq('user_id', userId).order('created_at', { ascending: false }),
        supabase.from('user_streaks').select('*').eq('user_id', userId).maybeSingle(),
        supabase.from('user_consents').select('*').eq('user_id', userId).maybeSingle(),
        supabase.from('admin_audit_logs').select('*').eq('target_user_id', userId).order('created_at', { ascending: false }).limit(20),
        supabase.from('feedback').select('*').eq('user_id', userId).order('created_at', { ascending: false }),
      ]);

      if (profileRes.data) {
        setProfile(profileRes.data as Profile);
        void supabase
          .from('profiles')
          .update({ last_active_at: new Date().toISOString() })
          .eq('id', userId);
      }
      setRole(roleRes.data?.role === 'admin' ? 'admin' : 'user');
      setWorksheetResponses((wsRes.data || []) as WorksheetResponseRow[]);
      setTasks((tasksRes.data || []) as DailyTask[]);
      setReflections((reflRes.data || []) as DailyReflection[]);
      setProjects((projRes.data || []) as Project[]);
      setMilestones((msRes.data || []) as ProjectMilestone[]);
      setFocusSessions((focusRes.data || []) as FocusSession[]);
      setScheduleBlocks((schedRes.data || []) as WeeklyScheduleBlock[]);
      setWeeklyReviews((revRes.data || []) as WeeklyReview[]);
      setContentPosts((postRes.data || []) as ContentPost[]);
      setUserAchievements((uaRes.data || []) as UserAchievement[]);
      setXpTransactions((xpRes.data || []) as XpTransaction[]);
      setStreak((streakRes.data || null) as UserStreak | null);
      setConsent((consentRes.data || null) as UserConsent | null);
      setAuditLogsForUser((auditRes.data || []) as AdminAuditLog[]);
      setFeedbackList((fbRes.data || []) as FeedbackItem[]);
    } finally {
      setLoadingWorkspace(false);
    }
  }, []);

  useEffect(() => {
    void loadPlatformSettings();

    if (!isSupabaseConfigured || !supabase) {
      setBooting(false);
      return;
    }

    const params = new URLSearchParams(window.location.search);
    if (params.get('mode') === 'reset') {
      setAuthMode('reset');
      setTopRoute('auth');
    }

    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      if (data.session?.user) {
        void loadWorkspace(data.session.user.id).then(() => {
          setTopRoute((prev) => (prev === 'auth' && authMode === 'reset' ? 'auth' : 'workspace'));
        });
      }
      setBooting(false);
    });

    const { data: sub } = supabase.auth.onAuthStateChange((event, nextSession) => {
      setSession(nextSession);
      if (event === 'PASSWORD_RECOVERY') {
        setAuthMode('reset');
        setTopRoute('auth');
        return;
      }
      if (nextSession?.user) {
        void loadWorkspace(nextSession.user.id);
        setTopRoute((prev) => (prev === 'landing' || prev === 'auth' ? 'workspace' : prev));
      } else {
        setProfile(null);
        setRole('user');
        setTopRoute((prev) => (prev === 'workspace' || prev === 'admin' ? 'landing' : prev));
      }
    });

    return () => {
      sub.subscription.unsubscribe();
    };
  }, [loadPlatformSettings, loadWorkspace]);

  // Derived totals (strictly from real DB rows)
  const totalXp = useMemo(
    () => xpTransactions.reduce((acc, tx) => acc + (tx.xp_amount || 0), 0),
    [xpTransactions]
  );

  const levelStatus = useMemo(
    () => computeLevel(totalXp, levelThresholds),
    [totalXp, levelThresholds]
  );

  const worksheetCompletionMap = useMemo(() => {
    const map: Record<string, number> = {};
    for (const def of WORKSHEET_DEFINITIONS) {
      const row = worksheetResponses.find((w) => w.worksheet_id === def.id);
      map[def.id] = row?.completion_pct ?? 0;
    }
    return map;
  }, [worksheetResponses]);

  // Helper: award real XP once per unique source key
  const awardXp = useCallback(
    async (sourceType: string, sourceId: string, amount: number, description: string) => {
      if (!supabase || !session?.user || amount <= 0) return;
      if (
        xpTransactions.some(
          (tx) => tx.source_type === sourceType && tx.source_id === sourceId
        )
      ) {
        return;
      }
      const { data, error } = await supabase
        .from('xp_transactions')
        .insert({
          user_id: session.user.id,
          source_type: sourceType,
          source_id: sourceId,
          xp_amount: amount,
          description,
        })
        .select('*')
        .single();
      if (!error && data) {
        setXpTransactions((prev) => [data as XpTransaction, ...prev]);
      }
    },
    [session?.user, xpTransactions]
  );

  // Helper: unlock an earned achievement
  const tryUnlockAchievement = useCallback(
    async (criteriaKey: string) => {
      if (!supabase || !session?.user) return;
      const def = achievementDefs.find((a) => a.criteria_key === criteriaKey);
      if (!def) return;
      if (userAchievements.some((ua) => ua.achievement_id === def.id)) return;

      const { data, error } = await supabase
        .from('user_achievements')
        .insert({ user_id: session.user.id, achievement_id: def.id })
        .select('*')
        .single();

      if (!error && data) {
        setUserAchievements((prev) => [...prev, data as UserAchievement]);
        if (def.xp_reward > 0) {
          await awardXp('achievement', def.id, def.xp_reward, `Achievement unlocked: ${def.title}`);
        }
        notify('success', `Achievement unlocked: ${def.title}`);
      }
    },
    [session?.user, achievementDefs, userAchievements, awardXp, notify]
  );

  // Helper: bump real daily streak on genuine activity or recovery day
  const recordDailyActivity = useCallback(
    async (activityDate: string, isRecovery = false) => {
      if (!supabase || !session?.user) return;
      const current = streak;
      if (current?.last_activity_date === activityDate) return;

      let nextDaily = 1;
      if (current?.last_activity_date) {
        const last = new Date(`${current.last_activity_date}T00:00:00`);
        const cur = new Date(`${activityDate}T00:00:00`);
        const diffDays = Math.round((cur.getTime() - last.getTime()) / 86400000);
        if (diffDays === 1) nextDaily = current.current_daily_streak + 1;
        else if (diffDays <= 0) return;
        else nextDaily = isRecovery ? current.current_daily_streak : 1;
      }

      const patch = {
        user_id: session.user.id,
        current_daily_streak: nextDaily,
        longest_daily_streak: Math.max(current?.longest_daily_streak ?? 0, nextDaily),
        recovery_days_used: (current?.recovery_days_used ?? 0) + (isRecovery ? 1 : 0),
        last_activity_date: activityDate,
      };

      const { data } = await supabase
        .from('user_streaks')
        .upsert(patch, { onConflict: 'user_id' })
        .select('*')
        .single();
      if (data) setStreak(data as UserStreak);

      if (nextDaily >= 7) await tryUnlockAchievement('streak_7');
      if (nextDaily >= 30) await tryUnlockAchievement('streak_30');
    },
    [session?.user, streak, tryUnlockAchievement]
  );

  // CRUD handlers
  const handleSaveWorksheet = async (
    worksheetId: string,
    data: Record<string, any>,
    completionPct: number,
    lastSection: string
  ) => {
    if (!supabase || !session?.user) return;
    const completedAt = completionPct === 100 ? new Date().toISOString() : null;
    const { data: saved, error } = await supabase
      .from('worksheet_responses')
      .upsert(
        {
          user_id: session.user.id,
          worksheet_id: worksheetId,
          data,
          completion_pct: completionPct,
          last_section: lastSection,
          completed_at: completedAt,
        },
        { onConflict: 'user_id,worksheet_id' }
      )
      .select('*')
      .single();
    if (error) {
      notify('error', error.message);
      throw error;
    }
    const nextList = [
      ...worksheetResponses.filter((w) => w.worksheet_id !== worksheetId),
      saved as WorksheetResponseRow,
    ];
    setWorksheetResponses(nextList);

    if (completionPct === 100) {
      await awardXp('worksheet_completed', worksheetId, xpConfig.worksheet_completed, `Completed ${worksheetId.toUpperCase()}`);
      await tryUnlockAchievement('first_worksheet');
      const doneCount = nextList.filter((w) => w.completion_pct === 100).length;
      if (doneCount >= 6) await tryUnlockAchievement('all_worksheets');
    }
  };

  const handleResetWorksheet = async (worksheetId: string) => {
    if (!supabase || !session?.user) return;
    const { error } = await supabase
      .from('worksheet_responses')
      .delete()
      .eq('user_id', session.user.id)
      .eq('worksheet_id', worksheetId);
    if (error) throw error;
    setWorksheetResponses((prev) => prev.filter((w) => w.worksheet_id !== worksheetId));
  };

  const handleCreateTask = async (
    task: Omit<DailyTask, 'id' | 'user_id' | 'created_at' | 'updated_at' | 'completed_at'>
  ) => {
    if (!supabase || !session?.user) return;
    const { data, error } = await supabase
      .from('daily_tasks')
      .insert({ ...task, user_id: session.user.id })
      .select('*')
      .single();
    if (error) throw error;
    setTasks((prev) => [data as DailyTask, ...prev]);
  };

  const handleUpdateTask = async (id: string, patch: Partial<DailyTask>) => {
    if (!supabase || !session?.user) return;
    const { data, error } = await supabase
      .from('daily_tasks')
      .update(patch)
      .eq('id', id)
      .eq('user_id', session.user.id)
      .select('*')
      .single();
    if (error) throw error;
    setTasks((prev) => prev.map((t) => (t.id === id ? (data as DailyTask) : t)));
    if (patch.status === 'completed') {
      await awardXp('task_completed', id, xpConfig.task_completed, `Completed task: ${(data as DailyTask).title}`);
      await recordDailyActivity((data as DailyTask).task_date);
      await tryUnlockAchievement('first_task');
    }
  };

  const handleDeleteTask = async (id: string) => {
    if (!supabase || !session?.user) return;
    const { error } = await supabase
      .from('daily_tasks')
      .delete()
      .eq('id', id)
      .eq('user_id', session.user.id);
    if (error) {
      notify('error', error.message);
      return;
    }
    setTasks((prev) => prev.filter((t) => t.id !== id));
  };

  const handleSaveReflection = async (
    reflection: Omit<DailyReflection, 'id' | 'user_id' | 'created_at' | 'updated_at'>
  ) => {
    if (!supabase || !session?.user) return;
    const { data, error } = await supabase
      .from('daily_reflections')
      .upsert(
        { ...reflection, user_id: session.user.id },
        { onConflict: 'user_id,reflection_date' }
      )
      .select('*')
      .single();
    if (error) throw error;
    setReflections((prev) => [
      data as DailyReflection,
      ...prev.filter((r) => r.reflection_date !== reflection.reflection_date),
    ]);
    if (reflection.is_recovery_day) {
      await recordDailyActivity(reflection.reflection_date, true);
    }
  };

  const handleCreateProject = async (
    proj: Omit<Project, 'id' | 'user_id' | 'created_at' | 'updated_at' | 'shipped_at'>
  ) => {
    if (!supabase || !session?.user) return;
    const { data, error } = await supabase
      .from('projects')
      .insert({ ...proj, user_id: session.user.id })
      .select('*')
      .single();
    if (error) throw error;
    setProjects((prev) => [...prev, data as Project]);
  };

  const handleUpdateProject = async (id: string, patch: Partial<Project>) => {
    if (!supabase || !session?.user) return;
    const prev = projects.find((p) => p.id === id);
    const { data, error } = await supabase
      .from('projects')
      .update(patch)
      .eq('id', id)
      .eq('user_id', session.user.id)
      .select('*')
      .single();
    if (error) {
      notify('error', error.message);
      return;
    }
    const nextList = projects.map((p) => (p.id === id ? (data as Project) : p));
    setProjects(nextList);

    if (patch.status === 'Shipped' && prev?.status !== 'Shipped') {
      await awardXp('project_shipped', id, xpConfig.project_shipped, `Shipped project: ${(data as Project).title}`);
      await tryUnlockAchievement('first_shipped_project');
      const shippedCount = nextList.filter((p) => p.status === 'Shipped').length;
      if (shippedCount >= 12) await tryUnlockAchievement('twelve_projects');
      if (streak) {
        const nextShip = Math.max(streak.current_shipping_streak + 1, shippedCount);
        const { data: sd } = await supabase
          .from('user_streaks')
          .update({
            current_shipping_streak: nextShip,
            longest_shipping_streak: Math.max(streak.longest_shipping_streak, nextShip),
          })
          .eq('user_id', session.user.id)
          .select('*')
          .single();
        if (sd) setStreak(sd as UserStreak);
      }
    }
  };

  const handleDeleteProject = async (id: string) => {
    if (!supabase || !session?.user) return;
    await supabase.from('projects').delete().eq('id', id).eq('user_id', session.user.id);
    setProjects((prev) => prev.filter((p) => p.id !== id));
    setMilestones((prev) => prev.filter((m) => m.project_id !== id));
  };

  const handleCreateMilestone = async (projectId: string, title: string, dueDate: string | null) => {
    if (!supabase || !session?.user) return;
    const { data, error } = await supabase
      .from('project_milestones')
      .insert({
        user_id: session.user.id,
        project_id: projectId,
        title,
        due_date: dueDate,
        sort_order: milestones.filter((m) => m.project_id === projectId).length,
      })
      .select('*')
      .single();
    if (error) {
      notify('error', error.message);
      return;
    }
    setMilestones((prev) => [...prev, data as ProjectMilestone]);
  };

  const handleToggleMilestone = async (m: ProjectMilestone) => {
    if (!supabase || !session?.user) return;
    const nextDone = !m.is_completed;
    const { data, error } = await supabase
      .from('project_milestones')
      .update({
        is_completed: nextDone,
        completed_at: nextDone ? new Date().toISOString() : null,
      })
      .eq('id', m.id)
      .eq('user_id', session.user.id)
      .select('*')
      .single();
    if (error) return;
    setMilestones((prev) => prev.map((x) => (x.id === m.id ? (data as ProjectMilestone) : x)));
    if (nextDone) {
      await awardXp('milestone_completed', m.id, xpConfig.milestone_completed, `Milestone: ${m.title}`);
      await tryUnlockAchievement('first_milestone');
    }
  };

  const handleDeleteMilestone = async (id: string) => {
    if (!supabase || !session?.user) return;
    await supabase.from('project_milestones').delete().eq('id', id).eq('user_id', session.user.id);
    setMilestones((prev) => prev.filter((m) => m.id !== id));
  };

  const handleCreateBlock = async (
    b: Omit<WeeklyScheduleBlock, 'id' | 'user_id' | 'created_at' | 'updated_at'>
  ) => {
    if (!supabase || !session?.user) return;
    const { data, error } = await supabase
      .from('weekly_schedules')
      .insert({ ...b, user_id: session.user.id })
      .select('*')
      .single();
    if (error) throw error;
    setScheduleBlocks((prev) => [...prev, data as WeeklyScheduleBlock]);
  };

  const handleUpdateBlock = async (id: string, patch: Partial<WeeklyScheduleBlock>) => {
    if (!supabase || !session?.user) return;
    const { data } = await supabase
      .from('weekly_schedules')
      .update(patch)
      .eq('id', id)
      .eq('user_id', session.user.id)
      .select('*')
      .single();
    if (data) setScheduleBlocks((prev) => prev.map((x) => (x.id === id ? (data as WeeklyScheduleBlock) : x)));
  };

  const handleDeleteBlock = async (id: string) => {
    if (!supabase || !session?.user) return;
    await supabase.from('weekly_schedules').delete().eq('id', id).eq('user_id', session.user.id);
    setScheduleBlocks((prev) => prev.filter((x) => x.id !== id));
  };

  const handleSaveWeeklyReview = async (
    r: Omit<WeeklyReview, 'id' | 'user_id' | 'created_at' | 'updated_at'>
  ) => {
    if (!supabase || !session?.user) return;
    const { data, error } = await supabase
      .from('weekly_reviews')
      .upsert({ ...r, user_id: session.user.id }, { onConflict: 'user_id,week_start' })
      .select('*')
      .single();
    if (error) throw error;
    setWeeklyReviews((prev) => [data as WeeklyReview, ...prev.filter((x) => x.week_start !== r.week_start)]);
    await awardXp('weekly_review_completed', r.week_start, xpConfig.weekly_review_completed, `Weekly review: ${r.week_start}`);
    if (streak) {
      const nextWk = streak.current_weekly_streak + 1;
      const { data: sd } = await supabase
        .from('user_streaks')
        .update({
          current_weekly_streak: nextWk,
          longest_weekly_streak: Math.max(streak.longest_weekly_streak, nextWk),
        })
        .eq('user_id', session.user.id)
        .select('*')
        .single();
      if (sd) setStreak(sd as UserStreak);
    }
  };

  const handleCreatePost = async (
    p: Omit<ContentPost, 'id' | 'user_id' | 'created_at' | 'updated_at'>
  ) => {
    if (!supabase || !session?.user) return;
    const { data, error } = await supabase
      .from('content_posts')
      .insert({ ...p, user_id: session.user.id })
      .select('*')
      .single();
    if (error) throw error;
    setContentPosts((prev) => [data as ContentPost, ...prev]);
  };

  const handleUpdatePost = async (id: string, patch: Partial<ContentPost>) => {
    if (!supabase || !session?.user) return;
    const { data } = await supabase
      .from('content_posts')
      .update(patch)
      .eq('id', id)
      .eq('user_id', session.user.id)
      .select('*')
      .single();
    if (data) setContentPosts((prev) => prev.map((x) => (x.id === id ? (data as ContentPost) : x)));
  };

  const handleDeletePost = async (id: string) => {
    if (!supabase || !session?.user) return;
    await supabase.from('content_posts').delete().eq('id', id).eq('user_id', session.user.id);
    setContentPosts((prev) => prev.filter((x) => x.id !== id));
  };

  const handleSaveFocusSession = async (s: {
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
  }) => {
    if (!supabase || !session?.user) return;
    const { data, error } = await supabase
      .from('focus_sessions')
      .insert({ ...s, user_id: session.user.id })
      .select('*')
      .single();
    if (error) throw error;
    setFocusSessions((prev) => [data as FocusSession, ...prev]);
    if (s.session_type === 'focus' && s.completed) {
      await awardXp('deep_work_session', (data as FocusSession).id, xpConfig.deep_work_session, `Focus session (${s.actual_minutes}m)`);
      await recordDailyActivity(toDateKey());
      if (s.independent_coding) await tryUnlockAchievement('first_independent_coding');
    }
  };

  const handleUpdateProfile = async (patch: Partial<Profile>) => {
    if (!supabase || !session?.user) return;
    const { data, error } = await supabase
      .from('profiles')
      .update(patch)
      .eq('id', session.user.id)
      .select('*')
      .single();
    if (error) throw error;
    setProfile(data as Profile);
  };

  const handleUpdateConsent = async (allow: boolean) => {
    if (!supabase || !session?.user) return;
    const { data, error } = await supabase
      .from('user_consents')
      .upsert(
        {
          user_id: session.user.id,
          allow_admin_workspace_inspection: allow,
          granted_at: allow ? new Date().toISOString() : consent?.granted_at || null,
          revoked_at: allow ? null : new Date().toISOString(),
        },
        { onConflict: 'user_id' }
      )
      .select('*')
      .single();
    if (error) {
      notify('error', error.message);
      return;
    }
    setConsent(data as UserConsent);
    notify(
      'success',
      allow
        ? 'Inspection consent enabled. Any admin access will appear in your audit log.'
        : 'Inspection consent revoked. Your workspace content is strictly private.'
    );
  };

  const handleSubmitFeedback = async (
    category: FeedbackCategory,
    subject: string,
    message: string
  ) => {
    if (!supabase || !session?.user) return;
    const { data, error } = await supabase
      .from('feedback')
      .insert({ user_id: session.user.id, category, subject, message })
      .select('*')
      .single();
    if (error) throw error;
    setFeedbackList((prev) => [data as FeedbackItem, ...prev]);
  };

  const handleSignOut = async (scope: 'local' | 'global' = 'local') => {
    if (!supabase) return;
    await supabase.auth.signOut({ scope });
    setSession(null);
    setProfile(null);
    setRole('user');
    setTopRoute('landing');
    notify('info', scope === 'global' ? 'Signed out from all sessions.' : 'Signed out.');
  };

  const openLegal = (view: LegalView) => {
    setReturnRouteAfterLegal(topRoute);
    setLegalView(view);
    setTopRoute('legal');
  };

  if (booting) {
    return (
      <div className="min-h-screen bg-[#0B0B0B] flex flex-col items-center justify-center gap-4">
        <SignatureLogo size={44} />
        <p className="text-xs text-[#A5A5A5]">Loading The S Buildbook…</p>
      </div>
    );
  }

  if (topRoute === 'legal') {
    return (
      <LegalPages
        view={legalView}
        onBack={() => setTopRoute(returnRouteAfterLegal)}
        onSwitchView={setLegalView}
      />
    );
  }

  if (topRoute === 'auth') {
    return (
      <AuthPages
        mode={authMode}
        onModeChange={setAuthMode}
        onBackHome={() => setTopRoute('landing')}
        onOpenLegal={openLegal}
        onSuccessLogin={() => setTopRoute('workspace')}
      />
    );
  }

  // Protected routes: redirect unauthenticated visitors to landing/auth
  if ((topRoute === 'workspace' || topRoute === 'admin') && !session) {
    return (
      <AuthPages
        mode="login"
        onModeChange={setAuthMode}
        onBackHome={() => setTopRoute('landing')}
        onOpenLegal={openLegal}
        onSuccessLogin={() => setTopRoute('workspace')}
      />
    );
  }

  if (topRoute === 'workspace' || topRoute === 'admin') {
    if (loadingWorkspace || !profile) {
      return (
        <div className="min-h-screen bg-[#0B0B0B] flex flex-col items-center justify-center gap-4">
          <SignatureLogo size={40} />
          <p className="text-xs text-[#A5A5A5]">Preparing your private workspace…</p>
        </div>
      );
    }

    if (profile.status === 'suspended') {
      return (
        <div className="min-h-screen bg-[#0B0B0B] text-[#F5F3ED] flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-[#151515] border border-[#DC2626]/50 p-8 text-center space-y-4">
            <SignatureLogo size={36} />
            <h1 className="text-3xl font-medium">Account Suspended</h1>
            <p className="text-sm text-[#A5A5A5]">
              Your account access is currently suspended by an administrator. Contact platform support
              for more details.
            </p>
            <button
              type="button"
              onClick={() => void handleSignOut('local')}
              className="px-5 py-2.5 text-xs font-semibold bg-[#D4AF37] text-[#0B0B0B]"
            >
              Sign Out
            </button>
          </div>
        </div>
      );
    }

    // Section B — Separate Admin Platform (strictly gated by role)
    if (topRoute === 'admin') {
      if (role !== 'admin') {
        setTopRoute('workspace');
        return null;
      }
      return (
        <AdminConsole
          adminEmail={profile.email}
          xpConfig={xpConfig}
          levelThresholds={levelThresholds}
          landingContent={landingContent}
          achievements={achievementDefs}
          onRefreshSettings={loadPlatformSettings}
          onBackToWorkspace={() => setTopRoute('workspace')}
          onSignOut={() => void handleSignOut('local')}
        />
      );
    }

    // Optional First-Time Onboarding
    if (!profile.onboarding_completed) {
      return (
        <OnboardingFlow
          profile={profile}
          onComplete={async (updates: {
            display_name: string;
            career_interests: string[];
            experience_level: ExperienceLevel;
            daily_focus: string;
          }) => {
            await handleUpdateProfile({ ...updates, onboarding_completed: true });
            notify('success', 'Workspace ready.');
          }}
          onSkip={async () => {
            await handleUpdateProfile({ onboarding_completed: true });
          }}
        />
      );
    }

    const activeWsDef = activePage.startsWith('ws-') ? getWorksheetById(activePage) : undefined;
    const nextWsPage = activeWsDef && activeWsDef.number < 6 ? (`ws-${activeWsDef.number + 1}` as AppPage) : undefined;

    return (
      <UserShell
        activePage={activePage}
        onNavigate={setActivePage}
        profile={profile}
        role={role}
        levelStatus={levelStatus}
        totalXp={totalXp}
        worksheetCompletionMap={worksheetCompletionMap}
        onSwitchToAdmin={() => setTopRoute('admin')}
        onSignOut={() => void handleSignOut('local')}
      >
        {activePage === 'dashboard' && (
          <UserDashboard
            profile={profile}
            totalXp={totalXp}
            levelStatus={levelStatus}
            streak={streak}
            worksheetCompletionMap={worksheetCompletionMap}
            tasks={tasks}
            projects={projects}
            milestones={milestones}
            contentPosts={contentPosts}
            onNavigate={setActivePage}
            onUpdateDailyFocus={(focus) => handleUpdateProfile({ daily_focus: focus })}
            onToggleTaskStatus={(t) =>
              handleUpdateTask(t.id, {
                status: t.status === 'completed' ? 'pending' : 'completed',
                completed_at: t.status === 'completed' ? null : new Date().toISOString(),
              })
            }
          />
        )}

        {activeWsDef && (
          <WorksheetEditor
            key={activeWsDef.id}
            definition={activeWsDef}
            initialRow={worksheetResponses.find((r) => r.worksheet_id === activeWsDef.id)}
            allResponses={worksheetResponses}
            onSave={handleSaveWorksheet}
            onReset={handleResetWorksheet}
            onNextWorksheet={nextWsPage ? () => setActivePage(nextWsPage) : undefined}
          />
        )}

        {activePage === 'daily-tracker' && (
          <DailyTracker
            tasks={tasks}
            reflections={reflections}
            reviews={weeklyReviews}
            onCreateTask={handleCreateTask}
            onUpdateTask={handleUpdateTask}
            onDeleteTask={handleDeleteTask}
            onSaveReflection={handleSaveReflection}
          />
        )}

        {activePage === 'projects' && (
          <ProjectDashboard
            projects={projects}
            milestones={milestones}
            onCreateProject={handleCreateProject}
            onUpdateProject={handleUpdateProject}
            onDeleteProject={handleDeleteProject}
            onCreateMilestone={handleCreateMilestone}
            onToggleMilestone={handleToggleMilestone}
            onDeleteMilestone={handleDeleteMilestone}
          />
        )}

        {(activePage === 'weekly-planner' || activePage === 'weekly-review') && (
          <WeeklyPlanner
            mode={activePage === 'weekly-review' ? 'review' : 'planner'}
            blocks={scheduleBlocks}
            reviews={weeklyReviews}
            tasks={tasks}
            reflections={reflections}
            onCreateBlock={handleCreateBlock}
            onUpdateBlock={handleUpdateBlock}
            onDeleteBlock={handleDeleteBlock}
            onSaveReview={handleSaveWeeklyReview}
          />
        )}

        {activePage === 'content-tracker' && (
          <ContentTracker
            posts={contentPosts}
            projects={projects}
            onCreatePost={handleCreatePost}
            onUpdatePost={handleUpdatePost}
            onDeletePost={handleDeletePost}
          />
        )}

        {activePage === 'analytics' && (
          <AnalyticsPage
            worksheetResponses={worksheetResponses}
            worksheetCompletionMap={worksheetCompletionMap}
            tasks={tasks}
            projects={projects}
            focusSessions={focusSessions}
            reviews={weeklyReviews}
            streak={streak}
          />
        )}

        {activePage === 'achievements' && (
          <AchievementsPage
            achievements={achievementDefs}
            userAchievements={userAchievements}
            xpTransactions={xpTransactions}
            totalXp={totalXp}
            levelStatus={levelStatus}
            levelThresholds={levelThresholds}
            streak={streak}
          />
        )}

        {activePage === 'focus-mode' && (
          <FocusMode
            tasks={tasks}
            projects={projects}
            sessions={focusSessions}
            onSaveSession={handleSaveFocusSession}
          />
        )}

        {activePage === 'settings' && (
          <AccountSettings
            profile={profile}
            consent={consent}
            auditLogsForUser={auditLogsForUser}
            feedbackList={feedbackList}
            worksheetResponses={worksheetResponses}
            fullWorkspaceSnapshot={{
              exportedAt: new Date().toISOString(),
              profile,
              worksheetResponses,
              tasks,
              reflections,
              projects,
              milestones,
              focusSessions,
              scheduleBlocks,
              weeklyReviews,
              contentPosts,
              userAchievements,
              xpTransactions,
              streak,
              consent,
            }}
            onUpdateProfile={handleUpdateProfile}
            onUpdateConsent={handleUpdateConsent}
            onSubmitFeedback={handleSubmitFeedback}
            onDeletedAccount={() => {
              setSession(null);
              setProfile(null);
              setTopRoute('landing');
            }}
            onSignOutAll={() => handleSignOut('global')}
          />
        )}
      </UserShell>
    );
  }

  return (
    <PublicLanding
      landingContent={landingContent}
      isConfigured={isSupabaseConfigured}
      onLogin={() => {
        setAuthMode('login');
        setTopRoute('auth');
      }}
      onRegister={() => {
        setAuthMode('register');
        setTopRoute('auth');
      }}
      onOpenLegal={openLegal}
    />
  );
}

export default function App() {
  return (
    <ToastProvider>
      <BuildbookApp />
    </ToastProvider>
  );
}
