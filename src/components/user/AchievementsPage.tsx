import { Award, Lock } from 'lucide-react';
import type {
  AchievementDef,
  LevelThreshold,
  UserAchievement,
  UserStreak,
  XpTransaction,
} from '../../types/database';
import type { LevelStatus } from '../../lib/gamification';
import { formatShortDate } from '../../lib/supabase';

interface AchievementsPageProps {
  achievements: AchievementDef[];
  userAchievements: UserAchievement[];
  xpTransactions: XpTransaction[];
  totalXp: number;
  levelStatus: LevelStatus;
  levelThresholds: LevelThreshold[];
  streak: UserStreak | null;
}

export function AchievementsPage({
  achievements,
  userAchievements,
  xpTransactions,
  totalXp,
  levelStatus,
  levelThresholds,
  streak,
}: AchievementsPageProps) {
  const unlockedMap = new Map(userAchievements.map((ua) => [ua.achievement_id, ua]));

  return (
    <div className="space-y-8 animate-settle">
      <header className="pb-6 border-b hairline-gold">
        <p className="text-xs text-[#D4AF37]">Earned Through Real Execution</p>
        <h1 className="text-4xl font-medium mt-1">Achievements &amp; Levels</h1>
      </header>

      {/* Current Level & Progress */}
      <section className="bg-[#151515] border hairline-gold p-6 sm:p-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <p className="text-xs text-[#A5A5A5]">Current Level</p>
            <h2 className="text-4xl font-medium text-[#F0D98A] mt-1">
              {levelStatus.currentLevel.name}
            </h2>
          </div>
          <div className="text-left sm:text-right">
            <p className="font-mono tabular-nums text-2xl text-[#F5F3ED]">{totalXp} XP</p>
            <p className="text-xs text-[#A5A5A5]">
              {levelStatus.nextLevel
                ? `${levelStatus.xpForNext} XP to ${levelStatus.nextLevel.name}`
                : 'Highest tier achieved'}
            </p>
          </div>
        </div>

        <div className="h-2 bg-[#252525] overflow-hidden">
          <div
            className="h-full bg-[#D4AF37] transition-all duration-300"
            style={{ width: `${levelStatus.progressPct}%` }}
          />
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3 pt-2">
          {levelThresholds.map((tier) => {
            const reached = totalXp >= tier.minXp;
            return (
              <div
                key={tier.name}
                className={`p-3 border text-xs ${
                  reached
                    ? 'border-[#D4AF37]/50 bg-[#D4AF37]/10 text-[#F0D98A]'
                    : 'border-[#262626] bg-[#0B0B0B] text-[#7A7A7A]'
                }`}
              >
                <p className="font-medium truncate">{tier.name}</p>
                <p className="font-mono tabular-nums mt-1 text-[11px]">{tier.minXp} XP</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Streaks */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <div className="bg-[#151515] border hairline-gold p-5 space-y-2">
          <p className="text-xs text-[#A5A5A5]">Daily Activity Streak</p>
          <p className="font-mono tabular-nums text-3xl text-[#F0D98A]">
            {streak?.current_daily_streak ?? 0} days
          </p>
          <p className="text-xs text-[#7A7A7A] font-mono tabular-nums">
            Longest: {streak?.longest_daily_streak ?? 0}d · Recovery days used:{' '}
            {streak?.recovery_days_used ?? 0}
          </p>
        </div>
        <div className="bg-[#151515] border hairline-gold p-5 space-y-2">
          <p className="text-xs text-[#A5A5A5]">Weekly Consistency Streak</p>
          <p className="font-mono tabular-nums text-3xl text-[#F5F3ED]">
            {streak?.current_weekly_streak ?? 0} weeks
          </p>
          <p className="text-xs text-[#7A7A7A] font-mono tabular-nums">
            Longest: {streak?.longest_weekly_streak ?? 0} weeks
          </p>
        </div>
        <div className="bg-[#151515] border hairline-gold p-5 space-y-2">
          <p className="text-xs text-[#A5A5A5]">Project Shipping Streak</p>
          <p className="font-mono tabular-nums text-3xl text-[#F5F3ED]">
            {streak?.current_shipping_streak ?? 0} shipped
          </p>
          <p className="text-xs text-[#7A7A7A] font-mono tabular-nums">
            Longest: {streak?.longest_shipping_streak ?? 0} shipped
          </p>
        </div>
      </section>

      {/* Achievements Grid */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-2xl font-medium">Milestones &amp; Recognition</h2>
          <span className="font-mono tabular-nums text-xs text-[#A5A5A5]">
            {userAchievements.length} / {achievements.length} unlocked
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {achievements.map((ach) => {
            const unlocked = unlockedMap.get(ach.id);
            return (
              <div
                key={ach.id}
                className={`p-5 border space-y-3 ${
                  unlocked
                    ? 'bg-[#151515] border-[#D4AF37]/60'
                    : 'bg-[#111111] border-[#242424]'
                }`}
              >
                <div className="flex items-center justify-between">
                  {unlocked ? (
                    <Award className="w-5 h-5 text-[#D4AF37]" />
                  ) : (
                    <Lock className="w-4 h-4 text-[#555555]" />
                  )}
                  <span className="font-mono tabular-nums text-xs text-[#F0D98A]">
                    +{ach.xp_reward} XP
                  </span>
                </div>
                <div>
                  <h3 className={`text-xl font-medium ${unlocked ? 'text-[#F5F3ED]' : 'text-[#A5A5A5]'}`}>
                    {ach.title}
                  </h3>
                  <p className="text-xs text-[#888888] mt-1 leading-relaxed">{ach.description}</p>
                </div>
                <p className="text-[11px] font-mono text-[#7A7A7A]">
                  {unlocked ? `Unlocked ${formatShortDate(unlocked.unlocked_at)}` : 'Locked'}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* XP Ledger */}
      <section className="bg-[#151515] border hairline-gold p-6 space-y-4">
        <h2 className="text-xl font-medium">Recent XP Ledger</h2>
        {xpTransactions.length === 0 ? (
          <p className="text-sm text-[#A5A5A5]">
            XP transactions appear strictly as you complete real tasks, focus sessions, worksheets,
            weekly reviews, and shipped projects.
          </p>
        ) : (
          <ul className="divide-y divide-[#222222] text-sm">
            {xpTransactions.slice(0, 15).map((tx) => (
              <li key={tx.id} className="py-2.5 flex items-center justify-between gap-4">
                <div>
                  <p className="text-[#F5F3ED]">{tx.description}</p>
                  <p className="text-[11px] text-[#7A7A7A] font-mono">
                    {formatShortDate(tx.created_at)}
                  </p>
                </div>
                <span className="font-mono tabular-nums text-[#F0D98A] shrink-0">
                  +{tx.xp_amount} XP
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
