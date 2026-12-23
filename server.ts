import 'dotenv/config';
import express, { type Request, type Response, type NextFunction } from 'express';
import path from 'path';
import fs from 'fs';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

function getServerSupabase(): SupabaseClient | null {
  const url = (process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || '').trim();
  const serviceKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();
  if (!url || !serviceKey) return null;
  return createClient(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

function getAllowedOrigin(req: Request): string | null {
  const origin = req.headers.origin;
  if (!origin) return null;
  const configured = process.env.ALLOWED_ORIGIN?.trim();
  if (configured && origin === configured) return origin;
  const appUrl = process.env.APP_URL?.trim();
  if (appUrl && origin === appUrl) return origin;
  const host = (req.headers['x-forwarded-host'] as string) || req.headers.host;
  if (host) {
    try {
      const parsed = new URL(origin);
      if (parsed.host === host) return origin;
    } catch {
      return null;
    }
  }
  return null;
}

async function requireAuthenticatedUser(req: Request, res: Response): Promise<{
  sb: SupabaseClient;
  user: { id: string; email: string };
} | null> {
  const sb = getServerSupabase();
  if (!sb) {
    res.status(503).json({
      error: 'Server-side Supabase credentials (SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY) are not configured.',
    });
    return null;
  }

  const authHeader = req.headers.authorization || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  if (!token) {
    res.status(401).json({ error: 'Authentication token required.' });
    return null;
  }

  const { data, error } = await sb.auth.getUser(token);
  if (error || !data.user) {
    res.status(401).json({ error: 'Invalid or expired authentication session.' });
    return null;
  }

  return { sb, user: { id: data.user.id, email: data.user.email || '' } };
}

async function requireAdmin(req: Request, res: Response) {
  const auth = await requireAuthenticatedUser(req, res);
  if (!auth) return null;

  const { data: roleRow, error } = await auth.sb
    .from('user_roles')
    .select('role')
    .eq('user_id', auth.user.id)
    .maybeSingle();

  if (error || !roleRow || roleRow.role !== 'admin') {
    res.status(403).json({ error: 'Administrator privileges required.' });
    return null;
  }

  return auth;
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '1mb' }));

  // Scoped CORS (never wildcard for authenticated routes)
  app.use('/api', (req: Request, res: Response, next: NextFunction) => {
    const allowed = getAllowedOrigin(req);
    if (allowed) {
      res.setHeader('Access-Control-Allow-Origin', allowed);
      res.setHeader('Vary', 'Origin');
    }
    res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PUT,PATCH,DELETE,OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
    if (req.method === 'OPTIONS') {
      res.status(204).end();
      return;
    }
    next();
  });

  // Honest backend configuration status
  app.get('/api/status', (_req: Request, res: Response) => {
    res.json({
      service: 'The S Buildbook API',
      supabasePublicConfigured: Boolean(process.env.VITE_SUPABASE_URL && process.env.VITE_SUPABASE_ANON_KEY),
      supabaseAdminConfigured: Boolean(
        (process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL) &&
          process.env.SUPABASE_SERVICE_ROLE_KEY
      ),
    });
  });

  // User self-deletion (deletes own auth user and cascades all personal records)
  app.post('/api/account/delete', async (req: Request, res: Response) => {
    const auth = await requireAuthenticatedUser(req, res);
    if (!auth) return;

    const { error } = await auth.sb.auth.admin.deleteUser(auth.user.id);
    if (error) {
      res.status(500).json({ error: error.message || 'Failed to delete account.' });
      return;
    }
    res.json({ deleted: true });
  });

  // Admin Overview KPIs & trends (aggregated strictly from DB)
  app.get('/api/admin/overview', async (req: Request, res: Response) => {
    const auth = await requireAdmin(req, res);
    if (!auth) return;

    const sb = auth.sb;
    const now = Date.now();
    const dayAgo = new Date(now - 24 * 60 * 60 * 1000).toISOString();
    const weekAgo = new Date(now - 7 * 24 * 60 * 60 * 1000).toISOString();
    const monthAgo = new Date(now - 30 * 24 * 60 * 60 * 1000).toISOString();

    const [
      profilesRes,
      worksheetsRes,
      projectsRes,
      tasksRes,
      reviewsRes,
      focusRes,
      feedbackRes,
    ] = await Promise.all([
      sb.from('profiles').select('id, created_at, last_active_at, status'),
      sb.from('worksheet_responses').select('worksheet_id, completion_pct, user_id'),
      sb.from('projects').select('id, status, created_at, user_id'),
      sb.from('daily_tasks').select('id, task_date, status, user_id'),
      sb.from('weekly_reviews').select('id, created_at, user_id'),
      sb.from('focus_sessions').select('id, actual_minutes, started_at, user_id'),
      sb.from('feedback').select('id, status'),
    ]);

    const profiles = profilesRes.data || [];
    const worksheets = worksheetsRes.data || [];
    const projects = projectsRes.data || [];
    const tasks = tasksRes.data || [];
    const reviews = reviewsRes.data || [];
    const focus = focusRes.data || [];
    const feedback = feedbackRes.data || [];

    const totalUsers = profiles.length;
    const new7d = profiles.filter((p) => p.created_at >= weekAgo).length;
    const new30d = profiles.filter((p) => p.created_at >= monthAgo).length;
    const dau = profiles.filter((p) => p.last_active_at && p.last_active_at >= dayAgo).length;
    const wau = profiles.filter((p) => p.last_active_at && p.last_active_at >= weekAgo).length;
    const mau = profiles.filter((p) => p.last_active_at && p.last_active_at >= monthAgo).length;
    const retentionPct = totalUsers > 0 ? Math.round((wau / totalUsers) * 100) : 0;

    const wsCompleted = worksheets.filter((w) => w.completion_pct === 100).length;
    const wsAvgCompletion = worksheets.length
      ? Math.round(worksheets.reduce((acc, w) => acc + (w.completion_pct || 0), 0) / worksheets.length)
      : 0;

    const projectsCreated = projects.length;
    const projectsShipped = projects.filter((p) => p.status === 'Shipped').length;

    // 14-day registration trend
    const regTrend: { date: string; registrations: number }[] = [];
    for (let i = 13; i >= 0; i--) {
      const d = new Date(now - i * 86400000).toISOString().slice(0, 10);
      regTrend.push({
        date: d,
        registrations: profiles.filter((p) => (p.created_at || '').slice(0, 10) === d).length,
      });
    }

    // Per-worksheet usage stats
    const wsIds = ['ws-1', 'ws-2', 'ws-3', 'ws-4', 'ws-5', 'ws-6'];
    const worksheetBreakdown = wsIds.map((id, idx) => {
      const rows = worksheets.filter((w) => w.worksheet_id === id);
      const completed = rows.filter((w) => w.completion_pct === 100).length;
      const avg = rows.length
        ? Math.round(rows.reduce((a, b) => a + (b.completion_pct || 0), 0) / rows.length)
        : 0;
      return { id, label: `WS ${idx + 1}`, started: rows.length, completed, avgCompletion: avg };
    });

    const featureEngagement = [
      { feature: 'Worksheets', count: worksheets.length },
      { feature: 'Daily Tasks', count: tasks.length },
      { feature: 'Projects', count: projects.length },
      { feature: 'Weekly Reviews', count: reviews.length },
      { feature: 'Focus Sessions', count: focus.length },
    ];

    res.json({
      totalUsers,
      new7d,
      new30d,
      activeUsers: wau,
      dau,
      wau,
      mau,
      retentionPct,
      worksheetsCompleted: wsCompleted,
      worksheetsStarted: worksheets.length,
      wsAvgCompletion,
      projectsCreated,
      projectsShipped,
      totalTasks: tasks.length,
      totalFocusMinutes: focus.reduce((a, f) => a + (f.actual_minutes || 0), 0),
      openFeedback: feedback.filter((f) => f.status === 'Open').length,
      regTrend,
      worksheetBreakdown,
      featureEngagement,
    });
  });

  // Paginated searchable user directory (summaries only — no private content)
  app.get('/api/admin/users', async (req: Request, res: Response) => {
    const auth = await requireAdmin(req, res);
    if (!auth) return;

    const search = String(req.query.search || '').trim().toLowerCase();
    const statusFilter = String(req.query.status || 'all');
    const page = Math.max(1, Number(req.query.page || 1));
    const pageSize = Math.min(50, Math.max(5, Number(req.query.pageSize || 15)));

    const [profilesRes, rolesRes, wsRes, projRes, taskRes, consentRes] = await Promise.all([
      auth.sb.from('profiles').select('id, email, full_name, display_name, status, last_active_at, created_at').order('created_at', { ascending: false }),
      auth.sb.from('user_roles').select('user_id, role'),
      auth.sb.from('worksheet_responses').select('user_id, completion_pct'),
      auth.sb.from('projects').select('user_id, status'),
      auth.sb.from('daily_tasks').select('user_id'),
      auth.sb.from('user_consents').select('user_id, allow_admin_workspace_inspection, granted_at'),
    ]);

    const rolesMap = new Map((rolesRes.data || []).map((r) => [r.user_id, r.role]));
    const consentMap = new Map((consentRes.data || []).map((c) => [c.user_id, c]));

    let rows = (profilesRes.data || []).map((p) => {
      const wsRows = (wsRes.data || []).filter((w) => w.user_id === p.id);
      const projRows = (projRes.data || []).filter((pr) => pr.user_id === p.id);
      const taskCount = (taskRes.data || []).filter((t) => t.user_id === p.id).length;
      const consent = consentMap.get(p.id);
      return {
        id: p.id,
        email: p.email,
        name: p.display_name || p.full_name || '—',
        role: rolesMap.get(p.id) || 'user',
        status: p.status,
        created_at: p.created_at,
        last_active_at: p.last_active_at,
        worksheets_completed: wsRows.filter((w) => w.completion_pct === 100).length,
        worksheets_started: wsRows.length,
        projects_created: projRows.length,
        projects_shipped: projRows.filter((pr) => pr.status === 'Shipped').length,
        task_count: taskCount,
        consent_granted: Boolean(consent?.allow_admin_workspace_inspection),
        consent_granted_at: consent?.granted_at || null,
      };
    });

    if (search) {
      rows = rows.filter(
        (r) =>
          r.email.toLowerCase().includes(search) ||
          r.name.toLowerCase().includes(search) ||
          r.id.toLowerCase().includes(search)
      );
    }
    if (statusFilter === 'active' || statusFilter === 'suspended') {
      rows = rows.filter((r) => r.status === statusFilter);
    } else if (statusFilter === 'admin') {
      rows = rows.filter((r) => r.role === 'admin');
    }

    const total = rows.length;
    const start = (page - 1) * pageSize;
    res.json({
      users: rows.slice(start, start + pageSize),
      total,
      page,
      pageSize,
    });
  });

  // Suspend or reactivate user account
  app.patch('/api/admin/users/:userId/status', async (req: Request, res: Response) => {
    const auth = await requireAdmin(req, res);
    if (!auth) return;

    const targetId = req.params.userId;
    const nextStatus = req.body?.status;
    if (nextStatus !== 'active' && nextStatus !== 'suspended') {
      res.status(400).json({ error: 'Invalid account status.' });
      return;
    }
    if (targetId === auth.user.id && nextStatus === 'suspended') {
      res.status(400).json({ error: 'You cannot suspend your own administrator account.' });
      return;
    }

    const { error } = await auth.sb
      .from('profiles')
      .update({ status: nextStatus })
      .eq('id', targetId);

    if (error) {
      res.status(500).json({ error: error.message });
      return;
    }

    await auth.sb.from('admin_audit_logs').insert({
      admin_id: auth.user.id,
      admin_email: auth.user.email,
      target_user_id: targetId,
      action: nextStatus === 'suspended' ? 'account_suspended' : 'account_reactivated',
      details: { status: nextStatus },
    });

    res.json({ ok: true, status: nextStatus });
  });

  // Change user role securely
  app.patch('/api/admin/users/:userId/role', async (req: Request, res: Response) => {
    const auth = await requireAdmin(req, res);
    if (!auth) return;

    const targetId = req.params.userId;
    const nextRole = req.body?.role;
    if (nextRole !== 'user' && nextRole !== 'admin') {
      res.status(400).json({ error: 'Invalid role.' });
      return;
    }
    if (targetId === auth.user.id && nextRole !== 'admin') {
      res.status(400).json({ error: 'You cannot revoke your own administrator role.' });
      return;
    }

    const { error } = await auth.sb.from('user_roles').upsert(
      { user_id: targetId, role: nextRole, assigned_by: auth.user.id },
      { onConflict: 'user_id' }
    );

    if (error) {
      res.status(500).json({ error: error.message });
      return;
    }

    await auth.sb.from('admin_audit_logs').insert({
      admin_id: auth.user.id,
      admin_email: auth.user.email,
      target_user_id: targetId,
      action: 'role_changed',
      details: { role: nextRole },
    });

    res.json({ ok: true, role: nextRole });
  });

  // Consent-gated user data inspection — NEVER returns private content without explicit opt-in consent
  app.get('/api/admin/user-data/:userId', async (req: Request, res: Response) => {
    const auth = await requireAdmin(req, res);
    if (!auth) return;

    const targetId = req.params.userId;
    const [profileRes, consentRes, wsRes, projRes, taskRes, reflRes] = await Promise.all([
      auth.sb.from('profiles').select('id, email, full_name, display_name, status, experience_level, created_at, last_active_at').eq('id', targetId).maybeSingle(),
      auth.sb.from('user_consents').select('allow_admin_workspace_inspection, granted_at, revoked_at').eq('user_id', targetId).maybeSingle(),
      auth.sb.from('worksheet_responses').select('worksheet_id, completion_pct, updated_at, data').eq('user_id', targetId),
      auth.sb.from('projects').select('id, title, status, monthly_deadline, shipped_at').eq('user_id', targetId),
      auth.sb.from('daily_tasks').select('id, task_date, category, status, title, description').eq('user_id', targetId).order('task_date', { ascending: false }).limit(50),
      auth.sb.from('daily_reflections').select('reflection_date, learned_today, built_today, accomplished').eq('user_id', targetId).order('reflection_date', { ascending: false }).limit(14),
    ]);

    if (!profileRes.data) {
      res.status(404).json({ error: 'User not found.' });
      return;
    }

    const consentAllowed = Boolean(consentRes.data?.allow_admin_workspace_inspection);

    // Log summary or full inspection access to immutable audit log
    await auth.sb.from('admin_audit_logs').insert({
      admin_id: auth.user.id,
      admin_email: auth.user.email,
      target_user_id: targetId,
      action: consentAllowed ? 'consented_workspace_inspection' : 'viewed_account_summary',
      details: { consent_granted: consentAllowed },
    });

    const summary = {
      profile: profileRes.data,
      consent: consentRes.data || { allow_admin_workspace_inspection: false },
      worksheetSummaries: (wsRes.data || []).map((w) => ({
        worksheet_id: w.worksheet_id,
        completion_pct: w.completion_pct,
        updated_at: w.updated_at,
      })),
      projectCount: (projRes.data || []).length,
      shippedCount: (projRes.data || []).filter((p) => p.status === 'Shipped').length,
      taskCount: (taskRes.data || []).length,
    };

    if (!consentAllowed) {
      res.json({ ...summary, privateContent: null });
      return;
    }

    res.json({
      ...summary,
      privateContent: {
        worksheets: wsRes.data || [],
        projects: projRes.data || [],
        recentTasks: taskRes.data || [],
        recentReflections: reflRes.data || [],
      },
    });
  });

  // Update platform settings with audit trail
  app.put('/api/admin/settings/:key', async (req: Request, res: Response) => {
    const auth = await requireAdmin(req, res);
    if (!auth) return;

    const key = req.params.key;
    if (!['xp_config', 'level_thresholds', 'landing_content'].includes(key)) {
      res.status(400).json({ error: 'Unsupported settings key.' });
      return;
    }

    const { error } = await auth.sb.from('platform_settings').upsert(
      { key, value: req.body?.value ?? {}, updated_by: auth.user.id },
      { onConflict: 'key' }
    );

    if (error) {
      res.status(500).json({ error: error.message });
      return;
    }

    await auth.sb.from('admin_audit_logs').insert({
      admin_id: auth.user.id,
      admin_email: auth.user.email,
      action: 'platform_settings_updated',
      details: { key },
    });

    res.json({ ok: true });
  });

  // Record admin export event
  app.post('/api/admin/audit/export', async (req: Request, res: Response) => {
    const auth = await requireAdmin(req, res);
    if (!auth) return;

    await auth.sb.from('admin_audit_logs').insert({
      admin_id: auth.user.id,
      admin_email: auth.user.email,
      action: 'data_exported',
      details: { scope: String(req.body?.scope || 'summary') },
    });

    res.json({ ok: true });
  });

  // Vite middleware (dev) or static dist serving (prod)
  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(process.cwd(), 'dist');
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distPath, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`The S Buildbook server running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
