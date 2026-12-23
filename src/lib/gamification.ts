import type { LevelThreshold, XpConfig } from '../types/database';

export const DEFAULT_XP_CONFIG: XpConfig = {
  task_completed: 15,
  deep_work_session: 30,
  learning_session: 20,
  milestone_completed: 40,
  weekly_review_completed: 50,
  worksheet_completed: 100,
  project_shipped: 200,
};

export const DEFAULT_LEVEL_THRESHOLDS: LevelThreshold[] = [
  { name: 'Beginner', minXp: 0 },
  { name: 'Explorer', minXp: 150 },
  { name: 'Builder', minXp: 400 },
  { name: 'Practitioner', minXp: 800 },
  { name: 'Creator', minXp: 1400 },
  { name: 'Innovator', minXp: 2200 },
  { name: 'Master Builder', minXp: 3500 },
];

export interface LevelStatus {
  currentLevel: LevelThreshold;
  nextLevel: LevelThreshold | null;
  progressPct: number;
  xpIntoLevel: number;
  xpForNext: number | null;
}

export function computeLevel(totalXp: number, thresholds: LevelThreshold[] = DEFAULT_LEVEL_THRESHOLDS): LevelStatus {
  const sorted = [...thresholds].sort((a, b) => a.minXp - b.minXp);
  if (!sorted.length) {
    return {
      currentLevel: { name: 'Beginner', minXp: 0 },
      nextLevel: null,
      progressPct: 0,
      xpIntoLevel: 0,
      xpForNext: null,
    };
  }

  let currentIdx = 0;
  for (let i = 0; i < sorted.length; i++) {
    if (totalXp >= sorted[i].minXp) {
      currentIdx = i;
    } else {
      break;
    }
  }

  const currentLevel = sorted[currentIdx];
  const nextLevel = sorted[currentIdx + 1] || null;
  if (!nextLevel) {
    return {
      currentLevel,
      nextLevel: null,
      progressPct: 100,
      xpIntoLevel: totalXp - currentLevel.minXp,
      xpForNext: null,
    };
  }

  const span = Math.max(1, nextLevel.minXp - currentLevel.minXp);
  const xpIntoLevel = Math.max(0, totalXp - currentLevel.minXp);
  return {
    currentLevel,
    nextLevel,
    progressPct: Math.min(100, Math.round((xpIntoLevel / span) * 100)),
    xpIntoLevel,
    xpForNext: Math.max(0, nextLevel.minXp - totalXp),
  };
}
