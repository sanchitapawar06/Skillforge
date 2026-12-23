export type UserRole = 'user' | 'admin';
export type AccountStatus = 'active' | 'suspended';
export type ExperienceLevel =
  | ''
  | 'student'
  | 'aspiring'
  | 'early_career'
  | 'switching'
  | 'creator'
  | 'experienced';

export type TaskCategory =
  | 'Deep Work'
  | 'Learning'
  | 'Project'
  | 'Sharing'
  | 'Exercise'
  | 'Recovery'
  | 'Personal';

export type TaskPriority = 'low' | 'medium' | 'high';
export type TaskStatus = 'pending' | 'completed' | 'skipped';

export type ProjectStatus =
  | 'Not Started'
  | 'Planning'
  | 'In Progress'
  | 'Testing'
  | 'Shipped'
  | 'Delayed';

export type ScheduleCategory = 'Deep Work' | 'Learning' | 'Sharing' | 'Recovery';
export type ContentPlatform = 'LinkedIn' | 'Instagram' | 'Twitter / X' | 'GitHub';
export type ContentStatus = 'Idea' | 'Drafting' | 'Scheduled' | 'Published';
export type FeedbackCategory = 'Feature Suggestion' | 'Bug Report' | 'General Feedback';
export type FeedbackStatus = 'Open' | 'In Review' | 'Planned' | 'Resolved' | 'Closed';

export interface Profile {
  id: string;
  email: string;
  full_name: string;
  display_name: string;
  career_interests: string[];
  experience_level: ExperienceLevel;
  daily_focus: string;
  onboarding_completed: boolean;
  status: AccountStatus;
  terms_accepted_at: string | null;
  last_active_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface UserRoleRow {
  id: string;
  user_id: string;
  role: UserRole;
  assigned_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface WorksheetResponseRow {
  id: string;
  user_id: string;
  worksheet_id: string;
  data: Record<string, any>;
  completion_pct: number;
  last_section: string;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface DailyTask {
  id: string;
  user_id: string;
  task_date: string;
  title: string;
  description: string;
  category: TaskCategory;
  priority: TaskPriority;
  estimated_minutes: number;
  actual_minutes: number;
  status: TaskStatus;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface DailyReflection {
  id: string;
  user_id: string;
  reflection_date: string;
  learned_today: string;
  built_today: string;
  struggled_with: string;
  accomplished: string;
  improve_tomorrow: string;
  is_recovery_day: boolean;
  created_at: string;
  updated_at: string;
}

export interface Project {
  id: string;
  user_id: string;
  month_index: number | null;
  title: string;
  problem_solved: string;
  target_users: string;
  skills_demonstrated: string;
  monthly_deadline: string | null;
  status: ProjectStatus;
  github_url: string;
  live_url: string;
  docs_url: string;
  feedback_notes: string;
  shipped_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface ProjectMilestone {
  id: string;
  user_id: string;
  project_id: string;
  title: string;
  due_date: string | null;
  is_completed: boolean;
  completed_at: string | null;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

export interface FocusSession {
  id: string;
  user_id: string;
  task_id: string | null;
  project_id: string | null;
  session_type: 'focus' | 'break';
  planned_minutes: number;
  actual_minutes: number;
  notes: string;
  completed: boolean;
  independent_coding: boolean;
  started_at: string;
  ended_at: string | null;
  created_at: string;
}

export interface WeeklyScheduleBlock {
  id: string;
  user_id: string;
  week_start: string;
  day_of_week: number; // 0 = Monday .. 6 = Sunday
  start_time: string;
  end_time: string;
  title: string;
  category: ScheduleCategory;
  completed: boolean;
  notes: string;
  created_at: string;
  updated_at: string;
}

export interface WeeklyReview {
  id: string;
  user_id: string;
  week_start: string;
  what_worked: string;
  what_didnt_work: string;
  what_completed: string;
  change_next_week: string;
  shipped_something: boolean;
  shipped_summary: string;
  planned_count: number;
  completed_count: number;
  created_at: string;
  updated_at: string;
}

export interface ContentPost {
  id: string;
  user_id: string;
  project_id: string | null;
  platform: ContentPlatform;
  title: string;
  notes: string;
  publish_date: string | null;
  status: ContentStatus;
  post_url: string;
  created_at: string;
  updated_at: string;
}

export interface AchievementDef {
  id: string;
  title: string;
  description: string;
  criteria_key: string;
  xp_reward: number;
  sort_order: number;
  active: boolean;
}

export interface UserAchievement {
  id: string;
  user_id: string;
  achievement_id: string;
  unlocked_at: string;
}

export interface XpTransaction {
  id: string;
  user_id: string;
  source_type: string;
  source_id: string;
  xp_amount: number;
  description: string;
  created_at: string;
}

export interface UserStreak {
  user_id: string;
  current_daily_streak: number;
  longest_daily_streak: number;
  current_weekly_streak: number;
  longest_weekly_streak: number;
  current_shipping_streak: number;
  longest_shipping_streak: number;
  recovery_days_used: number;
  last_activity_date: string | null;
  updated_at: string;
}

export interface UserConsent {
  user_id: string;
  allow_admin_workspace_inspection: boolean;
  granted_at: string | null;
  revoked_at: string | null;
  updated_at: string;
}

export interface AdminAuditLog {
  id: string;
  admin_id: string | null;
  admin_email: string;
  target_user_id: string | null;
  action: string;
  details: Record<string, any>;
  created_at: string;
}

export interface FeedbackItem {
  id: string;
  user_id: string | null;
  category: FeedbackCategory;
  subject: string;
  message: string;
  status: FeedbackStatus;
  admin_note: string;
  created_at: string;
  updated_at: string;
}

export interface XpConfig {
  task_completed: number;
  deep_work_session: number;
  learning_session: number;
  milestone_completed: number;
  weekly_review_completed: number;
  worksheet_completed: number;
  project_shipped: number;
}

export interface LevelThreshold {
  name: string;
  minXp: number;
}

export interface LandingContent {
  headline: string;
  subheadline: string;
  announcement: string;
}

export type AppPage =
  | 'dashboard'
  | 'ws-1'
  | 'ws-2'
  | 'ws-3'
  | 'ws-4'
  | 'ws-5'
  | 'ws-6'
  | 'daily-tracker'
  | 'projects'
  | 'weekly-planner'
  | 'content-tracker'
  | 'analytics'
  | 'achievements'
  | 'weekly-review'
  | 'focus-mode'
  | 'settings';

export type AdminPage =
  | 'overview'
  | 'users'
  | 'activity'
  | 'data-access'
  | 'platform'
  | 'feedback'
  | 'audit-log';
