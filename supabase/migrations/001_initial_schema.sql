-- ============================================================================
-- THE S BUILDBOOK — INITIAL SUPABASE POSTGRESQL SCHEMA
-- Complete 20-table relational model with strict Row Level Security (RLS)
-- Zero Firebase dependencies. Zero hardcoded secrets. Zero hidden backdoors.
-- ============================================================================

create extension if not exists "pgcrypto";

-- Helper: updated_at trigger function
create or replace function public.handle_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ----------------------------------------------------------------------------
-- 1. PROFILES
-- ----------------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  full_name text not null default '',
  display_name text not null default '',
  career_interests text[] not null default '{}',
  experience_level text not null default '' check (experience_level in ('', 'student', 'aspiring', 'early_career', 'switching', 'creator', 'experienced')),
  daily_focus text not null default '',
  onboarding_completed boolean not null default false,
  status text not null default 'active' check (status in ('active', 'suspended')),
  terms_accepted_at timestamptz,
  last_active_at timestamptz default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_profiles_email on public.profiles(email);
create index if not exists idx_profiles_status on public.profiles(status);
create index if not exists idx_profiles_created_at on public.profiles(created_at desc);

create trigger trg_profiles_updated_at
  before update on public.profiles
  for each row execute function public.handle_updated_at();

-- ----------------------------------------------------------------------------
-- 2. USER ROLES (Strictly isolated from editable profiles!)
-- ----------------------------------------------------------------------------
create table if not exists public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users(id) on delete cascade,
  role text not null default 'user' check (role in ('user', 'admin')),
  assigned_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_user_roles_role on public.user_roles(role);

create trigger trg_user_roles_updated_at
  before update on public.user_roles
  for each row execute function public.handle_updated_at();

-- Security definer helper to check admin role without RLS recursion
create or replace function public.is_admin(check_user_id uuid default auth.uid())
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.user_roles
    where user_id = check_user_id
      and role = 'admin'
  );
$$;

-- ----------------------------------------------------------------------------
-- 3. WORKSHEETS (Catalog metadata for the 6 Buildbook worksheets)
-- ----------------------------------------------------------------------------
create table if not exists public.worksheets (
  id text primary key,
  number integer not null unique,
  title text not null,
  subtitle text not null,
  description text not null,
  sections_json jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);

-- ----------------------------------------------------------------------------
-- 4. WORKSHEET RESPONSES (Private user answers, 1 row per user per worksheet)
-- ----------------------------------------------------------------------------
create table if not exists public.worksheet_responses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  worksheet_id text not null references public.worksheets(id) on delete cascade,
  data jsonb not null default '{}'::jsonb,
  completion_pct integer not null default 0 check (completion_pct >= 0 and completion_pct <= 100),
  last_section text not null default '',
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(user_id, worksheet_id)
);

create index if not exists idx_worksheet_responses_user on public.worksheet_responses(user_id);

create trigger trg_worksheet_responses_updated_at
  before update on public.worksheet_responses
  for each row execute function public.handle_updated_at();

-- ----------------------------------------------------------------------------
-- 5. DAILY TASKS
-- ----------------------------------------------------------------------------
create table if not exists public.daily_tasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  task_date date not null default current_date,
  title text not null,
  description text not null default '',
  category text not null default 'Deep Work' check (category in ('Deep Work', 'Learning', 'Project', 'Sharing', 'Exercise', 'Recovery', 'Personal')),
  priority text not null default 'medium' check (priority in ('low', 'medium', 'high')),
  estimated_minutes integer not null default 30 check (estimated_minutes >= 0 and estimated_minutes <= 1440),
  actual_minutes integer not null default 0 check (actual_minutes >= 0 and actual_minutes <= 1440),
  status text not null default 'pending' check (status in ('pending', 'completed', 'skipped')),
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_daily_tasks_user_date on public.daily_tasks(user_id, task_date desc);

create trigger trg_daily_tasks_updated_at
  before update on public.daily_tasks
  for each row execute function public.handle_updated_at();

-- ----------------------------------------------------------------------------
-- 6. DAILY REFLECTIONS
-- ----------------------------------------------------------------------------
create table if not exists public.daily_reflections (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  reflection_date date not null default current_date,
  learned_today text not null default '',
  built_today text not null default '',
  struggled_with text not null default '',
  accomplished text not null default '',
  improve_tomorrow text not null default '',
  is_recovery_day boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(user_id, reflection_date)
);

create index if not exists idx_daily_reflections_user_date on public.daily_reflections(user_id, reflection_date desc);

create trigger trg_daily_reflections_updated_at
  before update on public.daily_reflections
  for each row execute function public.handle_updated_at();

-- ----------------------------------------------------------------------------
-- 7. PROJECTS (12-Month Shipping Dashboard)
-- ----------------------------------------------------------------------------
create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  month_index integer check (month_index is null or (month_index >= 1 and month_index <= 12)),
  title text not null,
  problem_solved text not null default '',
  target_users text not null default '',
  skills_demonstrated text not null default '',
  monthly_deadline date,
  status text not null default 'Not Started' check (status in ('Not Started', 'Planning', 'In Progress', 'Testing', 'Shipped', 'Delayed')),
  github_url text not null default '',
  live_url text not null default '',
  docs_url text not null default '',
  feedback_notes text not null default '',
  shipped_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_projects_user on public.projects(user_id, month_index);

create trigger trg_projects_updated_at
  before update on public.projects
  for each row execute function public.handle_updated_at();

-- ----------------------------------------------------------------------------
-- 8. PROJECT MILESTONES
-- ----------------------------------------------------------------------------
create table if not exists public.project_milestones (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  project_id uuid not null references public.projects(id) on delete cascade,
  title text not null,
  due_date date,
  is_completed boolean not null default false,
  completed_at timestamptz,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_project_milestones_project on public.project_milestones(project_id, sort_order);

create trigger trg_project_milestones_updated_at
  before update on public.project_milestones
  for each row execute function public.handle_updated_at();

-- ----------------------------------------------------------------------------
-- 9. FOCUS SESSIONS (Pomodoro & Deep Work tracker)
-- ----------------------------------------------------------------------------
create table if not exists public.focus_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  task_id uuid references public.daily_tasks(id) on delete set null,
  project_id uuid references public.projects(id) on delete set null,
  session_type text not null default 'focus' check (session_type in ('focus', 'break')),
  planned_minutes integer not null default 25 check (planned_minutes > 0 and planned_minutes <= 240),
  actual_minutes integer not null default 0 check (actual_minutes >= 0 and actual_minutes <= 240),
  notes text not null default '',
  completed boolean not null default false,
  independent_coding boolean not null default false,
  started_at timestamptz not null default now(),
  ended_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists idx_focus_sessions_user_date on public.focus_sessions(user_id, started_at desc);

-- ----------------------------------------------------------------------------
-- 10. WEEKLY SCHEDULES (Monday–Sunday blocks)
-- ----------------------------------------------------------------------------
create table if not exists public.weekly_schedules (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  week_start date not null,
  day_of_week integer not null check (day_of_week >= 0 and day_of_week <= 6),
  start_time text not null default '09:00',
  end_time text not null default '11:00',
  title text not null,
  category text not null default 'Deep Work' check (category in ('Deep Work', 'Learning', 'Sharing', 'Recovery')),
  completed boolean not null default false,
  notes text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_weekly_schedules_user_week on public.weekly_schedules(user_id, week_start);

create trigger trg_weekly_schedules_updated_at
  before update on public.weekly_schedules
  for each row execute function public.handle_updated_at();

-- ----------------------------------------------------------------------------
-- 11. WEEKLY REVIEWS
-- ----------------------------------------------------------------------------
create table if not exists public.weekly_reviews (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  week_start date not null,
  what_worked text not null default '',
  what_didnt_work text not null default '',
  what_completed text not null default '',
  change_next_week text not null default '',
  shipped_something boolean not null default false,
  shipped_summary text not null default '',
  planned_count integer not null default 0,
  completed_count integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(user_id, week_start)
);

create index if not exists idx_weekly_reviews_user_week on public.weekly_reviews(user_id, week_start desc);

create trigger trg_weekly_reviews_updated_at
  before update on public.weekly_reviews
  for each row execute function public.handle_updated_at();

-- ----------------------------------------------------------------------------
-- 12. CONTENT POSTS (Sharing Tracker)
-- ----------------------------------------------------------------------------
create table if not exists public.content_posts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  project_id uuid references public.projects(id) on delete set null,
  platform text not null check (platform in ('LinkedIn', 'Instagram', 'Twitter / X', 'GitHub')),
  title text not null,
  notes text not null default '',
  publish_date date,
  status text not null default 'Idea' check (status in ('Idea', 'Drafting', 'Scheduled', 'Published')),
  post_url text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_content_posts_user_date on public.content_posts(user_id, publish_date desc);

create trigger trg_content_posts_updated_at
  before update on public.content_posts
  for each row execute function public.handle_updated_at();

-- ----------------------------------------------------------------------------
-- 13. ACHIEVEMENTS (Definitions)
-- ----------------------------------------------------------------------------
create table if not exists public.achievements (
  id text primary key,
  title text not null,
  description text not null,
  criteria_key text not null unique,
  xp_reward integer not null default 0,
  sort_order integer not null default 0,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger trg_achievements_updated_at
  before update on public.achievements
  for each row execute function public.handle_updated_at();

-- ----------------------------------------------------------------------------
-- 14. USER ACHIEVEMENTS
-- ----------------------------------------------------------------------------
create table if not exists public.user_achievements (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  achievement_id text not null references public.achievements(id) on delete cascade,
  unlocked_at timestamptz not null default now(),
  unique(user_id, achievement_id)
);

create index if not exists idx_user_achievements_user on public.user_achievements(user_id);

-- ----------------------------------------------------------------------------
-- 15. XP TRANSACTIONS
-- ----------------------------------------------------------------------------
create table if not exists public.xp_transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  source_type text not null,
  source_id text not null default '',
  xp_amount integer not null,
  description text not null,
  created_at timestamptz not null default now()
);

create index if not exists idx_xp_transactions_user on public.xp_transactions(user_id, created_at desc);

-- ----------------------------------------------------------------------------
-- 16. USER STREAKS
-- ----------------------------------------------------------------------------
create table if not exists public.user_streaks (
  user_id uuid primary key references auth.users(id) on delete cascade,
  current_daily_streak integer not null default 0,
  longest_daily_streak integer not null default 0,
  current_weekly_streak integer not null default 0,
  longest_weekly_streak integer not null default 0,
  current_shipping_streak integer not null default 0,
  longest_shipping_streak integer not null default 0,
  recovery_days_used integer not null default 0,
  last_activity_date date,
  updated_at timestamptz not null default now()
);

create trigger trg_user_streaks_updated_at
  before update on public.user_streaks
  for each row execute function public.handle_updated_at();

-- ----------------------------------------------------------------------------
-- 17. USER CONSENTS (Explicit permission before any admin inspects content)
-- ----------------------------------------------------------------------------
create table if not exists public.user_consents (
  user_id uuid primary key references auth.users(id) on delete cascade,
  allow_admin_workspace_inspection boolean not null default false,
  granted_at timestamptz,
  revoked_at timestamptz,
  updated_at timestamptz not null default now()
);

create trigger trg_user_consents_updated_at
  before update on public.user_consents
  for each row execute function public.handle_updated_at();

-- ----------------------------------------------------------------------------
-- 18. ADMIN AUDIT LOGS (Immutable record of sensitive admin actions)
-- ----------------------------------------------------------------------------
create table if not exists public.admin_audit_logs (
  id uuid primary key default gen_random_uuid(),
  admin_id uuid references auth.users(id) on delete set null,
  admin_email text not null default '',
  target_user_id uuid references auth.users(id) on delete set null,
  action text not null,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_admin_audit_logs_created on public.admin_audit_logs(created_at desc);
create index if not exists idx_admin_audit_logs_target on public.admin_audit_logs(target_user_id);

-- ----------------------------------------------------------------------------
-- 19. FEEDBACK (Feature suggestions, bug reports, general feedback)
-- ----------------------------------------------------------------------------
create table if not exists public.feedback (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete set null,
  category text not null check (category in ('Feature Suggestion', 'Bug Report', 'General Feedback')),
  subject text not null,
  message text not null,
  status text not null default 'Open' check (status in ('Open', 'In Review', 'Planned', 'Resolved', 'Closed')),
  admin_note text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_feedback_status on public.feedback(status, created_at desc);

create trigger trg_feedback_updated_at
  before update on public.feedback
  for each row execute function public.handle_updated_at();

-- ----------------------------------------------------------------------------
-- 20. PLATFORM SETTINGS (XP config, levels, landing copy, announcements)
-- ----------------------------------------------------------------------------
create table if not exists public.platform_settings (
  key text primary key,
  value jsonb not null default '{}'::jsonb,
  updated_by uuid references auth.users(id) on delete set null,
  updated_at timestamptz not null default now()
);

create trigger trg_platform_settings_updated_at
  before update on public.platform_settings
  for each row execute function public.handle_updated_at();

-- ----------------------------------------------------------------------------
-- AUTOMATIC BOOTSTRAP ON NEW USER REGISTRATION
-- Never grants admin role via signup metadata.
-- ----------------------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name, display_name, terms_accepted_at)
  values (
    new.id,
    coalesce(new.email, ''),
    coalesce(new.raw_user_meta_data->>'full_name', ''),
    coalesce(new.raw_user_meta_data->>'display_name', new.raw_user_meta_data->>'full_name', ''),
    now()
  )
  on conflict (id) do nothing;

  insert into public.user_roles (user_id, role)
  values (new.id, 'user')
  on conflict (user_id) do nothing;

  insert into public.user_streaks (user_id)
  values (new.id)
  on conflict (user_id) do nothing;

  insert into public.user_consents (user_id, allow_admin_workspace_inspection)
  values (new.id, false)
  on conflict (user_id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ============================================================================
-- ROW LEVEL SECURITY (RLS) ON EVERY SINGLE TABLE
-- ============================================================================

alter table public.profiles enable row level security;
alter table public.user_roles enable row level security;
alter table public.worksheets enable row level security;
alter table public.worksheet_responses enable row level security;
alter table public.daily_tasks enable row level security;
alter table public.daily_reflections enable row level security;
alter table public.projects enable row level security;
alter table public.project_milestones enable row level security;
alter table public.focus_sessions enable row level security;
alter table public.weekly_schedules enable row level security;
alter table public.weekly_reviews enable row level security;
alter table public.content_posts enable row level security;
alter table public.achievements enable row level security;
alter table public.user_achievements enable row level security;
alter table public.xp_transactions enable row level security;
alter table public.user_streaks enable row level security;
alter table public.user_consents enable row level security;
alter table public.admin_audit_logs enable row level security;
alter table public.feedback enable row level security;
alter table public.platform_settings enable row level security;

-- Profiles: users own their row; cannot modify status or escalate roles
create policy "Users can view own profile" on public.profiles
  for select using (auth.uid() = id or public.is_admin());
create policy "Users can update own profile fields" on public.profiles
  for update using (auth.uid() = id)
  with check (
    auth.uid() = id
    and status = (select p.status from public.profiles p where p.id = auth.uid())
  );
create policy "Users can delete own profile" on public.profiles
  for delete using (auth.uid() = id);

-- User Roles: read own role only; admin writes happen server-side via service role
create policy "Users can read own role" on public.user_roles
  for select using (auth.uid() = user_id or public.is_admin());

-- Worksheets catalog: public readable
create policy "Anyone can read worksheets catalog" on public.worksheets
  for select using (true);

-- Worksheet responses: strict owner-only (admin reads go via consent-checked server endpoint + audit log)
create policy "Users manage own worksheet responses" on public.worksheet_responses
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Daily tasks: strict owner-only
create policy "Users manage own daily tasks" on public.daily_tasks
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Daily reflections: strict owner-only
create policy "Users manage own daily reflections" on public.daily_reflections
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Projects: strict owner-only
create policy "Users manage own projects" on public.projects
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Project milestones: strict owner-only
create policy "Users manage own milestones" on public.project_milestones
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Focus sessions: strict owner-only
create policy "Users manage own focus sessions" on public.focus_sessions
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Weekly schedules: strict owner-only
create policy "Users manage own weekly schedules" on public.weekly_schedules
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Weekly reviews: strict owner-only
create policy "Users manage own weekly reviews" on public.weekly_reviews
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Content posts: strict owner-only
create policy "Users manage own content posts" on public.content_posts
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Achievements catalog: readable by authenticated & public; admin managed server-side
create policy "Anyone can read achievements" on public.achievements
  for select using (true);
create policy "Admins manage achievements" on public.achievements
  for all using (public.is_admin()) with check (public.is_admin());

-- User achievements: strict owner read/insert
create policy "Users read own achievements" on public.user_achievements
  for select using (auth.uid() = user_id);
create policy "Users insert own achievements" on public.user_achievements
  for insert with check (auth.uid() = user_id);

-- XP transactions: strict owner read/insert
create policy "Users read own xp" on public.xp_transactions
  for select using (auth.uid() = user_id);
create policy "Users insert own xp" on public.xp_transactions
  for insert with check (auth.uid() = user_id);

-- User streaks: strict owner
create policy "Users manage own streaks" on public.user_streaks
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- User consents: strict owner manage; admins can view consent status (not private content)
create policy "Users manage own consents" on public.user_consents
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "Admins can view consent flag" on public.user_consents
  for select using (public.is_admin());

-- Admin audit logs: users can see entries targeting THEIR account (transparency requirement!); admins can read all
create policy "Users see audit entries for their own data" on public.admin_audit_logs
  for select using (target_user_id = auth.uid() or public.is_admin());
create policy "Admins insert audit logs" on public.admin_audit_logs
  for insert with check (public.is_admin());

-- Feedback: users submit & view own; admins view & update all
create policy "Users submit feedback" on public.feedback
  for insert with check (auth.uid() = user_id);
create policy "Users read own feedback" on public.feedback
  for select using (auth.uid() = user_id or public.is_admin());
create policy "Admins update feedback" on public.feedback
  for update using (public.is_admin()) with check (public.is_admin());

-- Platform settings: readable publicly for landing/XP rules; admins update
create policy "Anyone can read platform settings" on public.platform_settings
  for select using (true);
create policy "Admins update platform settings" on public.platform_settings
  for all using (public.is_admin()) with check (public.is_admin());

-- ============================================================================
-- INITIAL STATIC REFERENCE DATA (No fake users or sample personal data!)
-- ============================================================================

insert into public.worksheets (id, number, title, subtitle, description) values
  ('ws-1', 1, 'Discover the Real World', 'Job Market Intelligence & Honest Mirror', 'Analyze live roles, identify recurring expectations, reflect honestly on where you stand, and capture what moves forward.'),
  ('ws-2', 2, 'Find Your Gaps', 'Gap Testing, Ranking & Root Causes', 'Bring forward insights from Worksheet 1, run each capability through the Gap Test, prioritize high-leverage gaps, and diagnose root causes.'),
  ('ws-3', 3, 'The 90-Day Proof Plan', 'Tangible Proof & Anti-Tutorial Commitment', 'Convert prioritized gaps into concrete proof artifacts scheduled across 90 days with an explicit commitment against passive consumption.'),
  ('ws-4', 4, 'Your Unfair Combination', 'Skill Inventory & Strategic Differentiation', 'Map existing abilities, rate them across Beginner, Intermediate, and Advanced levels, define your rare combination, and plan a 90-day skill add.'),
  ('ws-5', 5, '12 Months of Building', 'Annual Shipping Calendar & Sharing', 'Consolidate your direction into twelve monthly project slots with concrete shipping milestones, sharing commitments, and an annual review.'),
  ('ws-6', 6, 'Design Your Week', 'Sustainable Execution & Decision Filter', 'Audit your current reality, architect an ideal week, lock three non-negotiables, define your decision filter, and run a 1-week test.')
on conflict (id) do nothing;

insert into public.achievements (id, title, description, criteria_key, xp_reward, sort_order) values
  ('ach-first-task', 'First Execution', 'Complete your first planned daily task.', 'first_task', 25, 1),
  ('ach-7-day-streak', 'Seven-Day Rhythm', 'Maintain a 7-day activity streak.', 'streak_7', 100, 2),
  ('ach-independent-coding', 'Solo Builder', 'Log your first independent coding focus session.', 'first_independent_coding', 50, 3),
  ('ach-first-milestone', 'First Milestone', 'Complete your first project milestone.', 'first_milestone', 60, 4),
  ('ach-first-worksheet', 'First Chapter Closed', 'Complete any Buildbook worksheet to 100%.', 'first_worksheet', 120, 5),
  ('ach-first-shipped', 'First Shipped Artifact', 'Move a real-world project to Shipped status.', 'first_shipped_project', 200, 6),
  ('ach-30-day-streak', 'Thirty-Day Standard', 'Reach a 30-day consistency milestone.', 'streak_30', 300, 7),
  ('ach-all-worksheets', 'Complete Buildbook', 'Complete all six career-planning worksheets.', 'all_worksheets', 500, 8),
  ('ach-12-projects', 'Year of Shipping', 'Complete twelve monthly shipped projects.', 'twelve_projects', 1000, 9)
on conflict (id) do nothing;

insert into public.platform_settings (key, value) values
  ('xp_config', '{
    "task_completed": 15,
    "deep_work_session": 30,
    "learning_session": 20,
    "milestone_completed": 40,
    "weekly_review_completed": 50,
    "worksheet_completed": 100,
    "project_shipped": 200
  }'::jsonb),
  ('level_thresholds', '[
    {"name": "Beginner", "minXp": 0},
    {"name": "Explorer", "minXp": 150},
    {"name": "Builder", "minXp": 400},
    {"name": "Practitioner", "minXp": 800},
    {"name": "Creator", "minXp": 1400},
    {"name": "Innovator", "minXp": 2200},
    {"name": "Master Builder", "minXp": 3500}
  ]'::jsonb),
  ('landing_content', '{
    "headline": "Build a career rooted in real proof, not passive theory.",
    "subheadline": "The S Buildbook turns six structured career-planning worksheets into a private execution system for students, engineers, creators, and early-career builders.",
    "announcement": ""
  }'::jsonb)
on conflict (key) do nothing;
