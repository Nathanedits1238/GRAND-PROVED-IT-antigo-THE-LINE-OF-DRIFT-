import {
  DailyCheckInRecord,
  DailyCheckInState,
  DailyRewardTier,
  PlayerProfile
} from '../types/game';

export const REP_POINTS_PER_LEVEL = 500;

export function computeRepLevel(repPoints: number): number {
  const safePoints = Number.isFinite(repPoints) ? Math.max(0, repPoints) : 0;
  return Math.max(1, Math.floor(safePoints / REP_POINTS_PER_LEVEL) + 1);
}

export function getRepLevelProgress(repPoints: number): {
  level: number;
  currentIntoLevel: number;
  pointsForNextLevel: number;
  progressRatio: number;
} {
  const safePoints = Number.isFinite(repPoints) ? Math.max(0, repPoints) : 0;
  const level = computeRepLevel(safePoints);
  const currentIntoLevel = safePoints % REP_POINTS_PER_LEVEL;
  return {
    level,
    currentIntoLevel,
    pointsForNextLevel: REP_POINTS_PER_LEVEL,
    progressRatio: currentIntoLevel / REP_POINTS_PER_LEVEL
  };
}

export const DAILY_CHECKIN_REWARDS: DailyRewardTier[] = [
  { day: 1, cash: 2500, rep: 100 },
  { day: 2, cash: 4000, rep: 150 },
  { day: 3, cash: 6000, rep: 220 },
  { day: 4, cash: 8500, rep: 300 },
  { day: 5, cash: 12000, rep: 400 },
  { day: 6, cash: 16500, rep: 550 },
  { day: 7, cash: 25000, rep: 850, isMilestone: true }
];

export const DEFAULT_DAILY_CHECKIN: DailyCheckInState = {
  lastClaimDate: null,
  streak: 0,
  cycleDay: 0,
  totalClaims: 0,
  history: []
};

const DATE_KEY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

export function getLocalDateKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getYesterdayDateKey(date: Date = new Date()): string {
  const prev = new Date(date.getFullYear(), date.getMonth(), date.getDate() - 1);
  return getLocalDateKey(prev);
}

export function normalizeDailyCheckIn(value: unknown): DailyCheckInState {
  if (!value || typeof value !== 'object') {
    return { ...DEFAULT_DAILY_CHECKIN, history: [] };
  }
  const raw = value as Partial<DailyCheckInState>;
  const lastClaimDate =
    typeof raw.lastClaimDate === 'string' && DATE_KEY_PATTERN.test(raw.lastClaimDate)
      ? raw.lastClaimDate
      : null;
  const streak =
    typeof raw.streak === 'number' && Number.isFinite(raw.streak) && raw.streak >= 0
      ? Math.floor(raw.streak)
      : 0;
  const cycleDay =
    typeof raw.cycleDay === 'number' && Number.isFinite(raw.cycleDay)
      ? Math.max(0, Math.min(7, Math.floor(raw.cycleDay)))
      : 0;
  const totalClaims =
    typeof raw.totalClaims === 'number' && Number.isFinite(raw.totalClaims) && raw.totalClaims >= 0
      ? Math.floor(raw.totalClaims)
      : 0;
  const history = Array.isArray(raw.history)
    ? raw.history
        .filter(
          (entry): entry is DailyCheckInRecord =>
            Boolean(entry) &&
            typeof entry === 'object' &&
            typeof entry.date === 'string' &&
            DATE_KEY_PATTERN.test(entry.date) &&
            typeof entry.cycleDay === 'number' &&
            entry.cycleDay >= 1 &&
            entry.cycleDay <= 7 &&
            typeof entry.cashAwarded === 'number' &&
            typeof entry.repAwarded === 'number'
        )
        .slice(0, 30)
    : [];

  return {
    lastClaimDate,
    streak,
    cycleDay,
    totalClaims,
    history
  };
}

export interface DailyCheckInStatus {
  state: DailyCheckInState;
  todayKey: string;
  yesterdayKey: string;
  canClaimToday: boolean;
  claimedToday: boolean;
  streakBroken: boolean;
  effectiveStreak: number;
  activeCycleDay: number;
  nextRewardDay: number;
  nextReward: DailyRewardTier;
  claimedTodayRecord: DailyCheckInRecord | null;
  msUntilNextReset: number;
}

export function getDailyCheckInStatus(
  state: DailyCheckInState | undefined,
  now: Date = new Date()
): DailyCheckInStatus {
  const safe = normalizeDailyCheckIn(state);
  const todayKey = getLocalDateKey(now);
  const yesterdayKey = getYesterdayDateKey(now);

  const claimedToday = safe.lastClaimDate === todayKey;
  const claimedYesterday = safe.lastClaimDate === yesterdayKey;
  const hasPreviousClaim = safe.lastClaimDate !== null;
  const streakBroken = hasPreviousClaim && !claimedToday && !claimedYesterday;

  const canClaimToday = !claimedToday;
  const effectiveStreak = claimedToday || claimedYesterday ? safe.streak : 0;

  let nextRewardDay = 1;
  let activeCycleDay = 1;

  if (claimedToday) {
    const claimedDay = safe.cycleDay >= 1 && safe.cycleDay <= 7 ? safe.cycleDay : 1;
    activeCycleDay = claimedDay;
    nextRewardDay = (claimedDay % 7) + 1;
  } else if (claimedYesterday) {
    const prevDay = safe.cycleDay >= 1 && safe.cycleDay <= 7 ? safe.cycleDay : 1;
    nextRewardDay = (prevDay % 7) + 1;
    activeCycleDay = nextRewardDay;
  } else {
    nextRewardDay = 1;
    activeCycleDay = 1;
  }

  const nextReward = DAILY_CHECKIN_REWARDS[nextRewardDay - 1] ?? DAILY_CHECKIN_REWARDS[0];
  const claimedTodayRecord = claimedToday
    ? safe.history.find((h) => h.date === todayKey) ?? null
    : null;

  const nextMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 0, 0);
  const msUntilNextReset = Math.max(0, nextMidnight.getTime() - now.getTime());

  return {
    state: safe,
    todayKey,
    yesterdayKey,
    canClaimToday,
    claimedToday,
    streakBroken,
    effectiveStreak,
    activeCycleDay,
    nextRewardDay,
    nextReward,
    claimedTodayRecord,
    msUntilNextReset
  };
}

export interface DailyCheckInClaimResult {
  claimed: boolean;
  updatedProfile: PlayerProfile;
  reward: DailyRewardTier | null;
  record: DailyCheckInRecord | null;
  newLevelReached: boolean;
}

export function claimDailyCheckIn(
  profile: PlayerProfile,
  now: Date = new Date()
): DailyCheckInClaimResult {
  const status = getDailyCheckInStatus(profile.dailyCheckIn, now);
  if (!status.canClaimToday) {
    return {
      claimed: false,
      updatedProfile: profile,
      reward: null,
      record: status.claimedTodayRecord,
      newLevelReached: false
    };
  }

  const reward = status.nextReward;
  const nextStreak = status.effectiveStreak + 1;
  const nextCycleDay = status.nextRewardDay;

  const record: DailyCheckInRecord = {
    date: status.todayKey,
    cycleDay: nextCycleDay,
    cashAwarded: reward.cash,
    repAwarded: reward.rep,
    claimedAt: now.getTime()
  };

  const nextState: DailyCheckInState = {
    lastClaimDate: status.todayKey,
    streak: nextStreak,
    cycleDay: nextCycleDay,
    totalClaims: status.state.totalClaims + 1,
    history: [record, ...status.state.history].slice(0, 30)
  };

  const prevRepPoints = Math.max(0, profile.repPoints || 0);
  const nextRepPoints = prevRepPoints + reward.rep;
  const prevLevel = Math.max(1, profile.repLevel || 1);
  const nextLevel = Math.max(prevLevel, computeRepLevel(nextRepPoints));

  const updatedProfile: PlayerProfile = {
    ...profile,
    cash: Math.max(0, profile.cash || 0) + reward.cash,
    repPoints: nextRepPoints,
    repLevel: nextLevel,
    dailyCheckIn: nextState
  };

  return {
    claimed: true,
    updatedProfile,
    reward,
    record,
    newLevelReached: nextLevel > prevLevel
  };
}

export function formatCheckInCountdown(ms: number): string {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const hours = Math.floor(totalSec / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  return [hours, mins, secs].map((n) => String(n).padStart(2, '0')).join(':');
}
