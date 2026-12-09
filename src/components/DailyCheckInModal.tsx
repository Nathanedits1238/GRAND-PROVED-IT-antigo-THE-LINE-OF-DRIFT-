import React, { useEffect, useState } from 'react';
import { Calendar, CheckCircle2, Gift, Lock, Trophy, X } from 'lucide-react';
import { PlayerProfile } from '../types/game';
import {
  DAILY_CHECKIN_REWARDS,
  DailyCheckInClaimResult,
  formatCheckInCountdown,
  getDailyCheckInStatus,
  getRepLevelProgress
} from '../utils/dailyCheckIn';
import { normalizeLanguage, t } from '../i18n/translations';
import { audioEngine } from '../audio/audioEngine';

interface DailyCheckInModalProps {
  isOpen: boolean;
  onClose: () => void;
  profile: PlayerProfile;
  onClaim: () => DailyCheckInClaimResult;
}

export const DailyCheckInModal: React.FC<DailyCheckInModalProps> = ({
  isOpen,
  onClose,
  profile,
  onClaim
}) => {
  const [now, setNow] = useState<Date>(() => new Date());
  const [claimFeedback, setClaimFeedback] = useState<DailyCheckInClaimResult | null>(null);

  const lang = normalizeLanguage(profile.language);
  const status = getDailyCheckInStatus(profile.dailyCheckIn, now);
  const repProgress = getRepLevelProgress(profile.repPoints);

  useEffect(() => {
    if (!isOpen) {
      setClaimFeedback(null);
      return;
    }
    setNow(new Date());
    const interval = window.setInterval(() => {
      setNow(new Date());
    }, 1000);
    return () => window.clearInterval(interval);
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleClaimClick = () => {
    if (!status.canClaimToday) return;
    const result = onClaim();
    if (result.claimed) {
      audioEngine.playPickupSound();
      setClaimFeedback(result);
      setNow(new Date());
    }
  };

  const getDayCardState = (day: number): 'claimed' | 'ready' | 'upcoming' => {
    if (status.claimedToday) {
      if (day <= status.activeCycleDay) return 'claimed';
      return 'upcoming';
    }
    if (day < status.nextRewardDay) return 'claimed';
    if (day === status.nextRewardDay) return 'ready';
    return 'upcoming';
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="daily-checkin-title"
    >
      <div
        className="relative w-full max-w-2xl bg-zinc-900 border border-zinc-800 rounded-xl p-5 sm:p-6 flex flex-col gap-5 max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4 pb-4 border-b border-zinc-800">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-lg bg-zinc-950 border border-zinc-800 flex items-center justify-center text-[#b3893b] shrink-0">
              <Calendar className="w-5 h-5" />
            </div>
            <div>
              <h2
                id="daily-checkin-title"
                className="font-display text-xl sm:text-2xl font-bold uppercase tracking-wide text-zinc-50 leading-tight"
              >
                {t(lang, 'checkin.modalTitle')}
              </h2>
              <p className="text-xs text-zinc-400 mt-1 leading-relaxed">
                {t(lang, 'checkin.modalSubtitle')}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={t(lang, 'common.close')}
            className="w-10 h-10 rounded-lg bg-zinc-950 hover:bg-zinc-800 border border-zinc-800 text-zinc-300 hover:text-zinc-50 flex items-center justify-center transition shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Summary Metrics Strip (Unboxed Typography with Separators) */}
        <div className="grid grid-cols-3 gap-3 bg-zinc-950 border border-zinc-800 rounded-lg p-3.5">
          <div className="flex flex-col">
            <span className="text-[11px] font-semibold text-zinc-400">
              {t(lang, 'checkin.streakLabel')}
            </span>
            <span className="text-base sm:text-lg font-mono font-bold text-zinc-100 tabular-nums mt-0.5">
              {t(lang, 'checkin.streakDays', { count: status.effectiveStreak })}
            </span>
          </div>

          <div className="flex flex-col border-l border-zinc-800 pl-3">
            <span className="text-[11px] font-semibold text-zinc-400">
              {t(lang, 'checkin.totalLabel')}
            </span>
            <span className="text-base sm:text-lg font-mono font-bold text-zinc-100 tabular-nums mt-0.5">
              {status.state.totalClaims}
            </span>
          </div>

          <div className="flex flex-col border-l border-zinc-800 pl-3">
            <span className="text-[11px] font-semibold text-zinc-400">
              {t(lang, 'checkin.repLevelLabel')}
            </span>
            <span className="text-base sm:text-lg font-mono font-bold text-[#b3893b] tabular-nums mt-0.5">
              LVL {Math.max(profile.repLevel, repProgress.level)} · {profile.repPoints.toLocaleString()}
            </span>
          </div>
        </div>

        {/* Feedback / Streak Reset Notices */}
        {claimFeedback?.claimed && claimFeedback.reward && (
          <div className="bg-zinc-950 border border-[#b3893b] rounded-lg px-4 py-3 flex flex-col gap-1">
            <div className="flex items-center gap-2 text-xs font-bold text-[#b3893b]">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>
                {t(lang, 'checkin.rewardSuccess', {
                  day: claimFeedback.reward.day,
                  cash: claimFeedback.reward.cash.toLocaleString(),
                  rep: claimFeedback.reward.rep
                })}
              </span>
            </div>
            {claimFeedback.newLevelReached && (
              <span className="text-xs font-semibold text-zinc-200 pl-6">
                {t(lang, 'checkin.levelUpNotice', { level: profile.repLevel })}
              </span>
            )}
          </div>
        )}

        {status.streakBroken && !claimFeedback && (
          <div className="bg-zinc-950 border border-zinc-700 rounded-lg px-4 py-2.5 text-xs text-zinc-300">
            {t(lang, 'checkin.streakResetNotice')}
          </div>
        )}

        {/* 7-Day Reward Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          {DAILY_CHECKIN_REWARDS.map((tier) => {
            const cardState = getDayCardState(tier.day);
            const isDay7 = tier.day === 7;
            const isReady = cardState === 'ready';
            const isClaimed = cardState === 'claimed';

            return (
              <div
                key={tier.day}
                className={`rounded-lg border p-3.5 flex flex-col justify-between gap-3 transition ${
                  isDay7 ? 'col-span-2 sm:col-span-2' : ''
                } ${
                  isReady
                    ? 'bg-zinc-950 border-[#b3893b]'
                    : isClaimed
                    ? 'bg-zinc-950/60 border-zinc-800'
                    : 'bg-zinc-950/90 border-zinc-800/80'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`text-xs font-bold ${
                      isReady ? 'text-[#b3893b]' : isClaimed ? 'text-zinc-400' : 'text-zinc-200'
                    }`}
                  >
                    {t(lang, 'checkin.dayLabel', { day: tier.day })}
                    {isDay7 ? ` · ${t(lang, 'checkin.milestoneTag')}` : ''}
                  </span>

                  {isClaimed ? (
                    <CheckCircle2 className="w-4 h-4 text-zinc-400 shrink-0" />
                  ) : isReady ? (
                    isDay7 ? (
                      <Trophy className="w-4 h-4 text-[#b3893b] shrink-0" />
                    ) : (
                      <Gift className="w-4 h-4 text-[#b3893b] shrink-0" />
                    )
                  ) : (
                    <Lock className="w-3.5 h-3.5 text-zinc-600 shrink-0" />
                  )}
                </div>

                <div className="flex flex-col gap-0.5">
                  <span
                    className={`text-base font-mono font-bold tabular-nums ${
                      isClaimed ? 'text-zinc-500' : 'text-zinc-100'
                    }`}
                  >
                    +${tier.cash.toLocaleString()}
                  </span>
                  <span
                    className={`text-xs font-mono font-semibold tabular-nums ${
                      isClaimed
                        ? 'text-zinc-500'
                        : isReady
                        ? 'text-[#b3893b]'
                        : 'text-zinc-400'
                    }`}
                  >
                    +{tier.rep} {t(lang, 'common.rep')}
                  </span>
                </div>

                <div className="pt-2 border-t border-zinc-800/80 flex items-center justify-between text-[11px] font-medium">
                  <span
                    className={
                      isReady
                        ? 'text-[#b3893b] font-semibold'
                        : isClaimed
                        ? 'text-zinc-500'
                        : 'text-zinc-500'
                    }
                  >
                    {isClaimed
                      ? t(lang, 'checkin.statusClaimed')
                      : isReady
                      ? t(lang, 'checkin.statusReady')
                      : t(lang, 'checkin.statusLocked')}
                  </span>
                </div>
              </div>
            );
          })}
        </div>

        {/* Footer CTA */}
        <div className="pt-2 border-t border-zinc-800 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs text-zinc-400 font-mono tabular-nums">
            <span>{t(lang, 'common.cash')}: ${profile.cash.toLocaleString()}</span>
            <span aria-hidden="true">·</span>
            <span>
              {t(lang, 'common.rep')}: {profile.repPoints.toLocaleString()}
            </span>
          </div>

          <button
            type="button"
            onClick={handleClaimClick}
            disabled={!status.canClaimToday}
            className={`h-11 px-5 rounded-lg font-bold text-xs sm:text-sm transition flex items-center justify-center gap-2 whitespace-nowrap shrink-0 ${
              status.canClaimToday
                ? 'bg-[#b3893b] hover:bg-[#c29747] text-zinc-950 active:scale-[0.99]'
                : 'bg-zinc-950 border border-zinc-800 text-zinc-400 cursor-not-allowed'
            }`}
          >
            {status.canClaimToday ? (
              <>
                <Gift className="w-4 h-4 shrink-0" />
                <span>
                  {t(lang, 'checkin.claimAction', {
                    day: status.nextReward.day,
                    cash: status.nextReward.cash.toLocaleString(),
                    rep: status.nextReward.rep
                  })}
                </span>
              </>
            ) : (
              <>
                <CheckCircle2 className="w-4 h-4 text-zinc-400 shrink-0" />
                <span className="font-mono tabular-nums">
                  {t(lang, 'checkin.claimedTodayAction', {
                    time: formatCheckInCountdown(status.msUntilNextReset)
                  })}
                </span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
