import React, { useEffect, useState } from 'react';
import { CheckCircle2, Gift, Play, RefreshCw, Target, Trophy } from 'lucide-react';
import { DailyMission, PlayerProfile } from '../types/game';
import { normalizeLanguage, t } from '../i18n/translations';
import { formatCheckInCountdown } from '../utils/dailyCheckIn';
import {
  ensureDailyMissions,
  getDailyMissionResetMs,
  getLocalizedMissionCopy
} from '../utils/dailyMissions';
import { audioEngine } from '../audio/audioEngine';

interface DailyMissionsPanelProps {
  profile: PlayerProfile;
  onStartMission: (mission: DailyMission) => void;
  onClaimMission: (missionId: string) => {
    claimed: boolean;
    cashAwarded: number;
    repAwarded: number;
  };
  onClaimBonus: () => {
    claimed: boolean;
    cashAwarded: number;
    repAwarded: number;
  };
  onRerollMission: (missionId: string) => boolean;
}

export const DailyMissionsPanel: React.FC<DailyMissionsPanelProps> = ({
  profile,
  onStartMission,
  onClaimMission,
  onClaimBonus,
  onRerollMission
}) => {
  const [now, setNow] = useState<Date>(() => new Date());
  const [rewardBanner, setRewardBanner] = useState<string | null>(null);

  const lang = normalizeLanguage(profile.language);
  const state = ensureDailyMissions(profile.dailyMissions, profile.repLevel, now);
  const completedCount = state.missions.filter((m) => m.completed).length;
  const allCompleted = completedCount === state.missions.length;
  const rerollsLeft = Math.max(0, state.maxRerolls - state.rerollsUsed);
  const resetCountdown = formatCheckInCountdown(getDailyMissionResetMs(now));

  useEffect(() => {
    const timer = window.setInterval(() => {
      setNow(new Date());
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!rewardBanner) return;
    const timer = window.setTimeout(() => setRewardBanner(null), 4000);
    return () => window.clearTimeout(timer);
  }, [rewardBanner]);

  const handleClaim = (missionId: string) => {
    const res = onClaimMission(missionId);
    if (res.claimed) {
      audioEngine.playPickupSound();
      setRewardBanner(
        t(lang, 'missions.rewardToast', {
          cash: res.cashAwarded.toLocaleString(),
          rep: res.repAwarded
        })
      );
    }
  };

  const handleClaimBonus = () => {
    const res = onClaimBonus();
    if (res.claimed) {
      audioEngine.playPickupSound();
      setRewardBanner(
        t(lang, 'missions.bonusToast', {
          cash: res.cashAwarded.toLocaleString(),
          rep: res.repAwarded
        })
      );
    }
  };

  const handleReroll = (missionId: string) => {
    const ok = onRerollMission(missionId);
    if (ok) {
      audioEngine.playPhoneBeep();
    }
  };

  return (
    <section className="bg-zinc-900/95 border border-zinc-800 rounded-xl p-4 flex flex-col gap-3">
      {/* Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-zinc-800">
        <div className="flex items-center gap-2 min-w-0">
          <Target className="w-4 h-4 text-[#b3893b] shrink-0" />
          <h3 className="font-display text-base font-bold uppercase tracking-wider text-zinc-100 truncate">
            {t(lang, 'missions.title')}
          </h3>
        </div>

        <div className="flex items-center gap-2 text-[11px] font-mono text-zinc-400 tabular-nums shrink-0">
          <span className="text-[#b3893b] font-semibold">
            {t(lang, 'missions.progressCount', { done: completedCount })}
          </span>
          <span aria-hidden="true" className="text-zinc-600">
            ·
          </span>
          <span>{t(lang, 'missions.resetIn', { time: resetCountdown })}</span>
        </div>
      </div>

      {rewardBanner && (
        <div className="bg-zinc-950 border border-[#b3893b] rounded-lg px-3 py-2 flex items-center gap-2 text-xs font-semibold text-[#d4a954]">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{rewardBanner}</span>
        </div>
      )}

      {/* 3 Dynamic Daily Missions */}
      <div className="divide-y divide-zinc-800/80">
        {state.missions.map((mission) => {
          const copy = getLocalizedMissionCopy(mission, lang);
          const pct = Math.min(100, Math.round((mission.progress / mission.targetValue) * 100));
          const canReroll = !mission.completed && !mission.claimed && mission.progress === 0 && rerollsLeft > 0;

          return (
            <div key={mission.id} className="py-2.5 first:pt-0.5 last:pb-0.5 flex flex-col gap-1.5">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline gap-2 min-w-0">
                    <span
                      className={`text-xs font-bold truncate ${
                        mission.claimed ? 'text-zinc-500' : 'text-zinc-100'
                      }`}
                    >
                      {copy.title}
                    </span>
                    <span className="text-[10px] font-mono text-zinc-500 whitespace-nowrap shrink-0">
                      {copy.tierLabel}
                    </span>
                  </div>
                  <p className="text-[11px] text-zinc-400 leading-snug mt-0.5">{copy.description}</p>
                  <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-mono text-zinc-400 tabular-nums mt-1">
                    <span className={mission.claimed ? 'text-zinc-500' : 'text-stone-200 font-semibold'}>
                      +${mission.rewardCash.toLocaleString()}
                    </span>
                    <span aria-hidden="true" className="text-zinc-600">
                      ·
                    </span>
                    <span className={mission.claimed ? 'text-zinc-500' : 'text-[#b3893b] font-semibold'}>
                      +{mission.rewardRep} {t(lang, 'common.rep')}
                    </span>
                    <span aria-hidden="true" className="text-zinc-600">
                      ·
                    </span>
                    <span className="text-zinc-400">
                      {mission.progress.toLocaleString()}/{mission.targetValue.toLocaleString()} {copy.unitLabel}
                    </span>
                  </div>
                </div>

                {/* Right Action Control */}
                <div className="flex items-center gap-1.5 shrink-0 pt-0.5">
                  {canReroll && (
                    <button
                      type="button"
                      onClick={() => handleReroll(mission.id)}
                      title={`${t(lang, 'missions.reroll')} (${t(lang, 'missions.rerollsLeft', { count: rerollsLeft })})`}
                      aria-label={t(lang, 'missions.reroll')}
                      className="h-8 w-8 rounded-lg bg-zinc-950 hover:bg-zinc-800 border border-zinc-800 hover:border-zinc-600 text-zinc-400 hover:text-zinc-100 flex items-center justify-center transition"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                    </button>
                  )}

                  {mission.claimed ? (
                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-zinc-500 px-2 py-1 whitespace-nowrap">
                      <CheckCircle2 className="w-3.5 h-3.5 text-zinc-500" />
                      <span>{t(lang, 'missions.claimed')}</span>
                    </span>
                  ) : mission.completed ? (
                    <button
                      type="button"
                      onClick={() => handleClaim(mission.id)}
                      className="h-8 px-3 rounded-lg bg-[#b3893b] hover:bg-[#c29747] text-zinc-950 text-[11px] font-bold flex items-center gap-1.5 transition active:scale-[0.98] whitespace-nowrap"
                    >
                      <Gift className="w-3.5 h-3.5" />
                      <span>{t(lang, 'missions.claim')}</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onStartMission(mission)}
                      className="h-8 px-3 rounded-lg bg-zinc-950 hover:bg-zinc-800 border border-zinc-700 hover:border-[#b3893b] text-zinc-200 text-[11px] font-bold flex items-center gap-1.5 transition whitespace-nowrap"
                    >
                      <Play className="w-3 h-3 text-[#b3893b] fill-current" />
                      <span>{t(lang, 'missions.play')}</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Clean Progress Track */}
              <div className="h-1.5 w-full bg-zinc-950 rounded-full overflow-hidden border border-zinc-800/80">
                <div
                  className={`h-full transition-all duration-300 ${
                    mission.claimed
                      ? 'bg-zinc-600'
                      : mission.completed
                      ? 'bg-stone-200'
                      : 'bg-[#b3893b]'
                  }`}
                  style={{ width: `${pct}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>

      {/* Grand Daily Bonus Reward Footer */}
      <div className="pt-2.5 border-t border-zinc-800 flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-lg bg-zinc-950 border border-zinc-800 flex items-center justify-center text-[#b3893b] shrink-0">
            <Trophy className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <span className="block text-xs font-bold text-zinc-100 truncate">
              {t(lang, 'missions.bonusLabel')}
            </span>
            <span className="block text-[11px] font-mono text-zinc-400 tabular-nums">
              +${state.bonusCash.toLocaleString()} · +{state.bonusRep} {t(lang, 'common.rep')}
            </span>
          </div>
        </div>

        {state.bonusClaimed ? (
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-500 px-2 py-1 whitespace-nowrap">
            <CheckCircle2 className="w-4 h-4 text-zinc-500" />
            <span>{t(lang, 'missions.bonusClaimed')}</span>
          </span>
        ) : allCompleted ? (
          <button
            type="button"
            onClick={handleClaimBonus}
            className="h-9 px-4 rounded-lg bg-[#b3893b] hover:bg-[#c29747] text-zinc-950 text-xs font-bold flex items-center gap-1.5 transition active:scale-[0.98] whitespace-nowrap shrink-0"
          >
            <Gift className="w-4 h-4" />
            <span>{t(lang, 'missions.bonusClaim')}</span>
          </button>
        ) : (
          <span className="text-[11px] font-medium text-zinc-500 whitespace-nowrap">
            {t(lang, 'missions.bonusLocked')}
          </span>
        )}
      </div>
    </section>
  );
};
