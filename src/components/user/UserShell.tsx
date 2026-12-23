import { useState, type ReactNode } from 'react';
import {
  LayoutDashboard,
  BookOpen,
  CheckSquare,
  FolderKanban,
  CalendarRange,
  Share2,
  BarChart3,
  Award,
  ClipboardCheck,
  Timer,
  Settings,
  LogOut,
  Menu,
  X,
  Shield,
} from 'lucide-react';
import { SignatureLogo } from '../SignatureLogo';
import type { AppPage, Profile, UserRole } from '../../types/database';
import type { LevelStatus } from '../../lib/gamification';
import { WORKSHEET_DEFINITIONS } from '../../lib/worksheets';

interface UserShellProps {
  activePage: AppPage;
  onNavigate: (page: AppPage) => void;
  profile: Profile;
  role: UserRole;
  levelStatus: LevelStatus;
  totalXp: number;
  worksheetCompletionMap: Record<string, number>;
  onSwitchToAdmin: () => void;
  onSignOut: () => void;
  children: ReactNode;
}

const PAGE_LABELS: Record<AppPage, string> = {
  dashboard: 'Dashboard',
  'ws-1': 'Worksheet 1 · Discover the Real World',
  'ws-2': 'Worksheet 2 · Find Your Gaps',
  'ws-3': 'Worksheet 3 · The 90-Day Proof Plan',
  'ws-4': 'Worksheet 4 · Your Unfair Combination',
  'ws-5': 'Worksheet 5 · 12 Months of Building',
  'ws-6': 'Worksheet 6 · Design Your Week',
  'daily-tracker': 'Daily Tracker',
  projects: 'Project Dashboard',
  'weekly-planner': 'Weekly Planner',
  'content-tracker': 'Content Tracker',
  analytics: 'Progress & Analytics',
  achievements: 'Achievements',
  'weekly-review': 'Weekly Review',
  'focus-mode': 'Focus Mode',
  settings: 'Account Settings',
};

export function UserShell({
  activePage,
  onNavigate,
  profile,
  role,
  levelStatus,
  totalXp,
  worksheetCompletionMap,
  onSwitchToAdmin,
  onSignOut,
  children,
}: UserShellProps) {
  const [drawerOpen, setDrawerOpen] = useState(false);

  const go = (page: AppPage) => {
    onNavigate(page);
    setDrawerOpen(false);
  };

  const navItemClass = (page: AppPage) =>
    `w-full flex items-center justify-between gap-2.5 px-3 py-2 text-[13px] transition-colors whitespace-nowrap shrink-0 ${
      activePage === page
        ? 'bg-[#D4AF37]/12 text-[#F0D98A]'
        : 'text-[#A5A5A5] hover:text-[#F5F3ED] hover:bg-[#1D1D1D]/70'
    }`;

  const sidebarContent = (
    <div className="flex flex-col h-full bg-[#111111] border-r hairline-gold">
      <div className="h-[68px] px-5 flex items-center justify-between border-b hairline-gold shrink-0">
        <button type="button" onClick={() => go('dashboard')} className="text-left">
          <SignatureLogo size={28} showWordmark />
        </button>
        <button
          type="button"
          onClick={() => setDrawerOpen(false)}
          className="lg:hidden text-[#A5A5A5] hover:text-[#F5F3ED]"
          aria-label="Close navigation menu"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-6">
        <div className="space-y-0.5">
          <button type="button" onClick={() => go('dashboard')} className={navItemClass('dashboard')}>
            <span className="inline-flex items-center gap-2.5">
              <LayoutDashboard className="w-4 h-4 shrink-0" />
              Dashboard
            </span>
          </button>
        </div>

        <div className="space-y-1">
          <p className="px-3 text-[11px] text-[#7A7A7A] mb-1.5">Six Worksheets</p>
          {WORKSHEET_DEFINITIONS.map((ws) => {
            const pct = worksheetCompletionMap[ws.id] ?? 0;
            const pageKey = ws.id as AppPage;
            return (
              <button
                key={ws.id}
                type="button"
                onClick={() => go(pageKey)}
                className={navItemClass(pageKey)}
              >
                <span className="inline-flex items-center gap-2.5 min-w-0">
                  <BookOpen className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">
                    {ws.number}. {ws.title}
                  </span>
                </span>
                <span className="font-mono tabular-nums text-[11px] text-[#A5A5A5] shrink-0">
                  {pct}%
                </span>
              </button>
            );
          })}
        </div>

        <div className="space-y-0.5">
          <p className="px-3 text-[11px] text-[#7A7A7A] mb-1.5">Execution</p>
          <button type="button" onClick={() => go('daily-tracker')} className={navItemClass('daily-tracker')}>
            <span className="inline-flex items-center gap-2.5">
              <CheckSquare className="w-4 h-4 shrink-0" />
              Daily Tracker
            </span>
          </button>
          <button type="button" onClick={() => go('projects')} className={navItemClass('projects')}>
            <span className="inline-flex items-center gap-2.5">
              <FolderKanban className="w-4 h-4 shrink-0" />
              Project Dashboard
            </span>
          </button>
          <button type="button" onClick={() => go('weekly-planner')} className={navItemClass('weekly-planner')}>
            <span className="inline-flex items-center gap-2.5">
              <CalendarRange className="w-4 h-4 shrink-0" />
              Weekly Planner
            </span>
          </button>
          <button type="button" onClick={() => go('content-tracker')} className={navItemClass('content-tracker')}>
            <span className="inline-flex items-center gap-2.5">
              <Share2 className="w-4 h-4 shrink-0" />
              Content Tracker
            </span>
          </button>
          <button type="button" onClick={() => go('focus-mode')} className={navItemClass('focus-mode')}>
            <span className="inline-flex items-center gap-2.5">
              <Timer className="w-4 h-4 shrink-0" />
              Focus Mode
            </span>
          </button>
        </div>

        <div className="space-y-0.5">
          <p className="px-3 text-[11px] text-[#7A7A7A] mb-1.5">Progress</p>
          <button type="button" onClick={() => go('analytics')} className={navItemClass('analytics')}>
            <span className="inline-flex items-center gap-2.5">
              <BarChart3 className="w-4 h-4 shrink-0" />
              Progress &amp; Analytics
            </span>
          </button>
          <button type="button" onClick={() => go('achievements')} className={navItemClass('achievements')}>
            <span className="inline-flex items-center gap-2.5">
              <Award className="w-4 h-4 shrink-0" />
              Achievements
            </span>
          </button>
          <button type="button" onClick={() => go('weekly-review')} className={navItemClass('weekly-review')}>
            <span className="inline-flex items-center gap-2.5">
              <ClipboardCheck className="w-4 h-4 shrink-0" />
              Weekly Review
            </span>
          </button>
        </div>

        <div className="space-y-0.5 pt-2 border-t border-[#222222]">
          <button type="button" onClick={() => go('settings')} className={navItemClass('settings')}>
            <span className="inline-flex items-center gap-2.5">
              <Settings className="w-4 h-4 shrink-0" />
              Account Settings
            </span>
          </button>
          {role === 'admin' && (
            <button
              type="button"
              onClick={onSwitchToAdmin}
              className="w-full flex items-center gap-2.5 px-3 py-2 text-[13px] text-[#D4AF37] hover:bg-[#D4AF37]/10 transition-colors whitespace-nowrap shrink-0"
            >
              <Shield className="w-4 h-4 shrink-0" />
              Open Admin Console
            </button>
          )}
        </div>
      </nav>

      {/* Quiet Account & Level Footer */}
      <div className="p-4 border-t hairline-gold space-y-3 shrink-0">
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs">
            <span className="text-[#F0D98A] font-medium truncate">
              {levelStatus.currentLevel.name}
            </span>
            <span className="font-mono tabular-nums text-[#A5A5A5]">{totalXp} XP</span>
          </div>
          <div className="h-1 bg-[#242424] overflow-hidden">
            <div
              className="h-full bg-[#D4AF37] transition-all duration-300"
              style={{ width: `${levelStatus.progressPct}%` }}
            />
          </div>
        </div>

        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <p className="text-xs font-medium text-[#F5F3ED] truncate">
              {profile.display_name || profile.full_name || profile.email}
            </p>
            <p className="text-[11px] text-[#888888] truncate">{profile.email}</p>
          </div>
          <button
            type="button"
            onClick={onSignOut}
            title="Sign out"
            className="p-1.5 text-[#A5A5A5] hover:text-[#F5F3ED] transition-colors shrink-0"
            aria-label="Sign out"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#0B0B0B] text-[#F5F3ED] flex">
      {/* Desktop sidebar */}
      <aside className="hidden lg:block w-[264px] shrink-0 h-screen sticky top-0">
        {sidebarContent}
      </aside>

      {/* Mobile drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-black/75" onClick={() => setDrawerOpen(false)} />
          <div className="relative z-10 w-[280px] max-w-[85vw] h-full">{sidebarContent}</div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 h-[68px] bg-[#0B0B0B]/92 backdrop-blur-md border-b hairline-gold px-4 sm:px-8 flex items-center justify-between gap-4 no-print">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              className="lg:hidden p-1.5 text-[#A5A5A5] hover:text-[#F5F3ED]"
              aria-label="Open navigation menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="text-[#7A7A7A] hidden sm:inline">Workspace</span>
              <span className="text-[#7A7A7A] hidden sm:inline" aria-hidden="true">/</span>
              <span className="text-[#F5F3ED] font-medium truncate">{PAGE_LABELS[activePage]}</span>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {activePage !== 'focus-mode' && (
              <button
                type="button"
                onClick={() => onNavigate('focus-mode')}
                className="px-3.5 py-1.5 text-xs font-medium border hairline-gold text-[#F0D98A] hover:border-[#D4AF37] transition-colors whitespace-nowrap shrink-0"
              >
                Start Focus
              </button>
            )}
          </div>
        </header>

        <main className="flex-1 w-full max-w-[1280px] mx-auto px-4 sm:px-8 py-8">
          {children}
        </main>
      </div>
    </div>
  );
}
