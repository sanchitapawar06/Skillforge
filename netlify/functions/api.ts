import { createClient, type SupabaseClient } from '@supabase/supabase-js';

interface NetlifyEvent {
  httpMethod: string;
  path: string;
  headers: Record<string, string | undefined>;
  queryStringParameters?: Record<string, string | undefined>;
  body: string | null;
}

function getServiceClient(): SupabaseClient | null {
  const url = (process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || '').trim();
  const key = (process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();
  if (!url || !key) return null;
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
}

function json(statusCode: number, body: unknown, headers: Record<string, string> = {}) {
  return {
    statusCode,
    headers: { 'Content-Type': 'application/json', ...headers },
    body: JSON.stringify(body),
  };
}

function getAllowedOrigin(event: NetlifyEvent): string | null {
  const origin = event.headers.origin || event.headers.Origin;
  if (!origin) return null;
  const configured = process.env.ALLOWED_ORIGIN?.trim();
  if (configured && origin === configured) return origin;
  const host = event.headers['x-forwarded-host'] || event.headers.host;
  if (host) {
    try {
      if (new URL(origin).host === host) return origin;
    } catch {
      return null;
    }
  }
  return null;
}

export const handler = async (event: NetlifyEvent) => {
  const allowedOrigin = getAllowedOrigin(event);
  const corsHeaders: Record<string, string> = {
    'Access-Control-Allow-Methods': 'GET,POST,PUT,PATCH,DELETE,OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
  };
  if (allowedOrigin) {
    corsHeaders['Access-Control-Allow-Origin'] = allowedOrigin;
    corsHeaders['Vary'] = 'Origin';
  }

  if (event.httpMethod === 'OPTIONS') {
    return { statusCode: 204, headers: corsHeaders, body: '' };
  }

  const route = event.path.replace(/^\/(\.netlify\/functions\/api|api)/, '') || '/';

  if (route === '/status' && event.httpMethod === 'GET') {
    return json(200, {
      service: 'The S Buildbook Netlify Function',
      supabaseAdminConfigured: Boolean(
        (process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL) &&
          process.env.SUPABASE_SERVICE_ROLE_KEY
      ),
    }, corsHeaders);
  }

  const sb = getServiceClient();
  if (!sb) {
    return json(503, { error: 'Server-side Supabase credentials are not configured.' }, corsHeaders);
  }

  const authHeader = event.headers.authorization || event.headers.Authorization || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  if (!token) {
    return json(401, { error: 'Authentication token required.' }, corsHeaders);
  }

  const { data: userData, error: authErr } = await sb.auth.getUser(token);
  if (authErr || !userData.user) {
    return json(401, { error: 'Invalid or expired session.' }, corsHeaders);
  }

  const caller = { id: userData.user.id, email: userData.user.email || '' };

  if (route === '/account/delete' && event.httpMethod === 'POST') {
    const { error } = await sb.auth.admin.deleteUser(caller.id);
    if (error) return json(500, { error: error.message }, corsHeaders);
    return json(200, { deleted: true }, corsHeaders);
  }

  // Admin role gate
  const { data: roleRow } = await sb
    .from('user_roles')
    .select('role')
    .eq('user_id', caller.id)
    .maybeSingle();

  if (!roleRow || roleRow.role !== 'admin') {
    return json(403, { error: 'Administrator privileges required.' }, corsHeaders);
  }

  const body = event.body ? JSON.parse(event.body) : {};

  if (route === '/admin/overview' && event.httpMethod === 'GET') {
    const now = Date.now();
    const dayAgo = new Date(now - 86400000).toISOString();
    const weekAgo = new Date(now - 7 * 86400000).toISOString();
    const monthAgo = new Date(now - 30 * 86400000).toISOString();
    const [profilesRes, wsRes, projRes, taskRes, revRes, focusRes, fbRes] = await Promise.all([
      sb.from('profiles').select('id, created_at, last_active_at, status'),
      sb.from('worksheet_responses').select('worksheet_id, completion_pct'),
      sb.from('projects').select('id, status'),
      sb.from('daily_tasks').select('id'),
      sb.from('weekly_reviews').select('id'),
      sb.from('focus_sessions').select('id, actual_minutes'),
      sb.from('feedback').select('id, status'),
    ]);
    const profiles = profilesRes.data || [];
    const worksheets = wsRes.data || [];
    const projects = projRes.data || [];
    const wau = profiles.filter((p) => p.last_active_at && p.last_active_at >= weekAgo).length;
    const regTrend = Array.from({ length: 14 }, (_, idx) => {
      const d = new Date(now - (13 - idx) * 86400000).toISOString().slice(0, 10);
      return { date: d, registrations: profiles.filter((p) => (p.created_at || '').slice(0, 10) === d).length };
    });
    const worksheetBreakdown = ['ws-1', 'ws-2', 'ws-3', 'ws-4', 'ws-5', 'ws-6'].map((id, idx) => {
      const rows = worksheets.filter((w) => w.worksheet_id === id);
      return {
        id,
        label: `WS ${idx + 1}`,
        started: rows.length,
        completed: rows.filter((w) => w.completion_pct === 100).length,
        avgCompletion: rows.length ? Math.round(rows.reduce((a, b) => a + (b.completion_pct || 0), 0) / rows.length) : 0,
      };
    });
    return json(200, {
      totalUsers: profiles.length,
      new7d: profiles.filter((p) => p.created_at >= weekAgo).length,
      new30d: profiles.filter((p) => p.created_at >= monthAgo).length,
      activeUsers: wau,
      dau: profiles.filter((p) => p.last_active_at && p.last_active_at >= dayAgo).length,
      wau,
      mau: profiles.filter((p) => p.last_active_at && p.last_active_at >= monthAgo).length,
      retentionPct: profiles.length ? Math.round((wau / profiles.length) * 100) : 0,
      worksheetsCompleted: worksheets.filter((w) => w.completion_pct === 100).length,
      worksheetsStarted: worksheets.length,
      wsAvgCompletion: worksheets.length ? Math.round(worksheets.reduce((a, b) => a + (b.completion_pct || 0), 0) / worksheets.length) : 0,
      projectsCreated: projects.length,
      projectsShipped: projects.filter((p) => p.status === 'Shipped').length,
      totalTasks: (taskRes.data || []).length,
      totalFocusMinutes: (focusRes.data || []).reduce((a, f) => a + (f.actual_minutes || 0), 0),
      openFeedback: (fbRes.data || []).filter((f) => f.status === 'Open').length,
      regTrend,
      worksheetBreakdown,
      featureEngagement: [
        { feature: 'Worksheets', count: worksheets.length },
        { feature: 'Daily Tasks', count: (taskRes.data || []).length },
        { feature: 'Projects', count: projects.length },
        { feature: 'Weekly Reviews', count: (revRes.data || []).length },
        { feature: 'Focus Sessions', count: (focusRes.data || []).length },
      ],
    }, corsHeaders);
  }

  if (route === '/admin/users' && event.httpMethod === 'GET') {
    const q = event.queryStringParameters || {};
    const search = String(q.search || '').trim().toLowerCase();
    const statusFilter = String(q.status || 'all');
    const page = Math.max(1, Number(q.page || 1));
    const pageSize = Math.min(50, Math.max(5, Number(q.pageSize || 15)));
    const [profilesRes, rolesRes, wsRes, projRes, taskRes, consentRes] = await Promise.all([
      sb.from('profiles').select('id, email, full_name, display_name, status, last_active_at, created_at').order('created_at', { ascending: false }),
      sb.from('user_roles').select('user_id, role'),
      sb.from('worksheet_responses').select('user_id, completion_pct'),
      sb.from('projects').select('user_id, status'),
      sb.from('daily_tasks').select('user_id'),
      sb.from('user_consents').select('user_id, allow_admin_workspace_inspection, granted_at'),
    ]);
    const rolesMap = new Map((rolesRes.data || []).map((r) => [r.user_id, r.role]));
    const consentMap = new Map((consentRes.data || []).map((c) => [c.user_id, c]));
    let rows = (profilesRes.data || []).map((p) => {
      const wsRows = (wsRes.data || []).filter((w) => w.user_id === p.id);
      const projRows = (projRes.data || []).filter((pr) => pr.user_id === p.id);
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
        task_count: (taskRes.data || []).filter((t) => t.user_id === p.id).length,
        consent_granted: Boolean(consent?.allow_admin_workspace_inspection),
        consent_granted_at: consent?.granted_at || null,
      };
    });
    if (search) rows = rows.filter((r) => r.email.toLowerCase().includes(search) || r.name.toLowerCase().includes(search) || r.id.toLowerCase().includes(search));
    if (statusFilter === 'active' || statusFilter === 'suspended') rows = rows.filter((r) => r.status === statusFilter);
    else if (statusFilter === 'admin') rows = rows.filter((r) => r.role === 'admin');
    const start = (page - 1) * pageSize;
    return json(200, { users: rows.slice(start, start + pageSize), total: rows.length, page, pageSize }, corsHeaders);
  }

  const statusMatch = route.match(/^\/admin\/users\/([^/]+)\/status$/);
  if (statusMatch && event.httpMethod === 'PATCH') {
    const targetId = statusMatch[1];
    if (body.status !== 'active' && body.status !== 'suspended') return json(400, { error: 'Invalid status.' }, corsHeaders);
    if (targetId === caller.id && body.status === 'suspended') return json(400, { error: 'Cannot suspend self.' }, corsHeaders);
    const { error } = await sb.from('profiles').update({ status: body.status }).eq('id', targetId);
    if (error) return json(500, { error: error.message }, corsHeaders);
    await sb.from('admin_audit_logs').insert({
      admin_id: caller.id,
      admin_email: caller.email,
      target_user_id: targetId,
      action: body.status === 'suspended' ? 'account_suspended' : 'account_reactivated',
      details: { status: body.status },
    });
    return json(200, { ok: true, status: body.status }, corsHeaders);
  }

  const roleMatch = route.match(/^\/admin\/users\/([^/]+)\/role$/);
  if (roleMatch && event.httpMethod === 'PATCH') {
    const targetId = roleMatch[1];
    if (body.role !== 'user' && body.role !== 'admin') return json(400, { error: 'Invalid role.' }, corsHeaders);
    if (targetId === caller.id && body.role !== 'admin') return json(400, { error: 'Cannot revoke own admin role.' }, corsHeaders);
    const { error } = await sb.from('user_roles').upsert({ user_id: targetId, role: body.role, assigned_by: caller.id }, { onConflict: 'user_id' });
    if (error) return json(500, { error: error.message }, corsHeaders);
    await sb.from('admin_audit_logs').insert({
      admin_id: caller.id,
      admin_email: caller.email,
      target_user_id: targetId,
      action: 'role_changed',
      details: { role: body.role },
    });
    return json(200, { ok: true, role: body.role }, corsHeaders);
  }

  const dataMatch = route.match(/^\/admin\/user-data\/([^/]+)$/);
  if (dataMatch && event.httpMethod === 'GET') {
    const targetId = dataMatch[1];
    const [profileRes, consentRes, wsRes, projRes, taskRes, reflRes] = await Promise.all([
      sb.from('profiles').select('id, email, full_name, display_name, status, experience_level, created_at, last_active_at').eq('id', targetId).maybeSingle(),
      sb.from('user_consents').select('allow_admin_workspace_inspection, granted_at, revoked_at').eq('user_id', targetId).maybeSingle(),
      sb.from('worksheet_responses').select('worksheet_id, completion_pct, updated_at, data').eq('user_id', targetId),
      sb.from('projects').select('id, title, status, monthly_deadline, shipped_at').eq('user_id', targetId),
      sb.from('daily_tasks').select('id, task_date, category, status, title, description').eq('user_id', targetId).order('task_date', { ascending: false }).limit(50),
      sb.from('daily_reflections').select('reflection_date, learned_today, built_today, accomplished').eq('user_id', targetId).order('reflection_date', { ascending: false }).limit(14),
    ]);
    if (!profileRes.data) return json(404, { error: 'User not found.' }, corsHeaders);
    const consentAllowed = Boolean(consentRes.data?.allow_admin_workspace_inspection);
    await sb.from('admin_audit_logs').insert({
      admin_id: caller.id,
      admin_email: caller.email,
      target_user_id: targetId,
      action: consentAllowed ? 'consented_workspace_inspection' : 'viewed_account_summary',
      details: { consent_granted: consentAllowed },
    });
    return json(200, {
      profile: profileRes.data,
      consent: consentRes.data || { allow_admin_workspace_inspection: false },
      worksheetSummaries: (wsRes.data || []).map((w) => ({ worksheet_id: w.worksheet_id, completion_pct: w.completion_pct, updated_at: w.updated_at })),
      projectCount: (projRes.data || []).length,
      shippedCount: (projRes.data || []).filter((p) => p.status === 'Shipped').length,
      taskCount: (taskRes.data || []).length,
      privateContent: consentAllowed
        ? { worksheets: wsRes.data || [], projects: projRes.data || [], recentTasks: taskRes.data || [], recentReflections: reflRes.data || [] }
        : null,
    }, corsHeaders);
  }

  const settingMatch = route.match(/^\/admin\/settings\/([^/]+)$/);
  if (settingMatch && event.httpMethod === 'PUT') {
    const key = settingMatch[1];
    if (!['xp_config', 'level_thresholds', 'landing_content'].includes(key)) {
      return json(400, { error: 'Unsupported settings key.' }, corsHeaders);
    }
    const { error } = await sb.from('platform_settings').upsert({ key, value: body.value ?? {}, updated_by: caller.id }, { onConflict: 'key' });
    if (error) return json(500, { error: error.message }, corsHeaders);
    await sb.from('admin_audit_logs').insert({ admin_id: caller.id, admin_email: caller.email, action: 'platform_settings_updated', details: { key } });
    return json(200, { ok: true }, corsHeaders);
  }

  if (route === '/admin/audit/export' && event.httpMethod === 'POST') {
    await sb.from('admin_audit_logs').insert({ admin_id: caller.id, admin_email: caller.email, action: 'data_exported', details: { scope: String(body.scope || 'summary') } });
    return json(200, { ok: true }, corsHeaders);
  }

  return json(404, { error: 'API route not found.' }, corsHeaders);
};
