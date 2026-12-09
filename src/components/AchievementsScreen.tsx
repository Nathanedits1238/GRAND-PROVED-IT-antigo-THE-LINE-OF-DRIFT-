import React, { useMemo, useState } from 'react';
import { ArrowLeft, Award, CheckCircle2, Lock } from 'lucide-react';
import { AchievementModel, GameLanguage } from '../types/game';
import { normalizeLanguage, t } from '../i18n/translations';

interface AchievementsScreenProps {
  achievements: AchievementModel[];
  language?: GameLanguage;
  onBack: () => void;
}

export const AchievementsScreen: React.FC<AchievementsScreenProps> = ({
  achievements,
  language,
  onBack
}) => {
  const lang = normalizeLanguage(language);
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');

  const categories = useMemo(() => {
    const unique = Array.from(new Set(achievements.map((a) => a.category)));
    return ['ALL', ...unique];
  }, [achievements]);

  const filteredAchievements = useMemo(() => {
    if (selectedCategory === 'ALL') return achievements;
    return achievements.filter((a) => a.category === selectedCategory);
  }, [achievements, selectedCategory]);

  const unlockedCount = achievements.filter((a) => a.unlocked).length;
  const totalCount = achievements.length;
  const progressPct = totalCount > 0 ? Math.round((unlockedCount / totalCount) * 100) : 0;
  const totalEarnedBonus = achievements
    .filter((a) => a.unlocked)
    .reduce((sum, a) => sum + a.rewardCash, 0);

  return (
    <div className="w-full h-full min-h-screen bg-zinc-950 text-zinc-100 flex flex-col p-4 sm:p-6 overflow-y-auto">
      <header className="max-w-5xl mx-auto w-full flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-4 border-b border-zinc-800">
        <div className="flex items-center gap-3">
          <button
            onClick={onBack}
            className="p-2.5 rounded-lg bg-zinc-900 border border-zinc-800 hover:border-amber-500/70 text-zinc-200 hover:text-amber-400 transition shrink-0"
            aria-label={t(lang, 'common.back')}
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h1 className="font-display text-2xl font-bold uppercase tracking-wide text-zinc-50">
              {t(lang, 'achievements.title')}
            </h1>
            <p className="text-xs text-zinc-400">
              {t(lang, 'achievements.subtitle')}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-5 bg-zinc-900 border border-zinc-800 rounded-lg px-4 py-2.5 shrink-0">
          <div className="flex flex-col">
            <span className="text-[11px] text-zinc-400">{t(lang, 'achievements.unlockedCount')}</span>
            <span className="text-sm font-mono font-bold text-zinc-100 tabular-nums">
              {unlockedCount} / {totalCount} ({progressPct}%)
            </span>
          </div>
          <div className="h-7 w-px bg-zinc-800" />
          <div className="flex flex-col">
            <span className="text-[11px] text-zinc-400">{t(lang, 'toast.bonus')}</span>
            <span className="text-sm font-mono font-bold text-amber-400 tabular-nums">
              +${totalEarnedBonus.toLocaleString()}
            </span>
          </div>
        </div>
      </header>

      <div className="max-w-5xl mx-auto w-full mt-5 flex flex-col gap-5 pb-8">
        <div className="w-full bg-zinc-900 border border-zinc-800 rounded-lg p-3.5 flex flex-col gap-2">
          <div className="flex items-center justify-between text-xs text-zinc-400">
            <span>{t(lang, 'achievements.unlockedCount')}</span>
            <span className="font-mono font-semibold text-amber-400 tabular-nums">{progressPct}%</span>
          </div>
          <div className="w-full h-2 bg-zinc-950 rounded-full overflow-hidden border border-zinc-800">
            <div
              className="h-full bg-[#b3893b] transition-all duration-300"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 bg-zinc-900 border border-zinc-800 p-1.5 rounded-lg w-fit">
          {categories.map((cat) => {
            const active = selectedCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-stone-200 text-zinc-950'
                    : 'text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800/70'
                }`}
              >
                {cat === 'ALL' ? `${totalCount}` : cat}
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {filteredAchievements.map((ach) => (
            <div
              key={ach.id}
              className={`p-4 rounded-xl border flex items-center justify-between gap-4 transition ${
                ach.unlocked
                  ? 'bg-zinc-900 border-[#b3893b]/50'
                  : 'bg-zinc-900/40 border-zinc-800/90 opacity-75'
              }`}
            >
              <div className="flex items-start gap-3.5 min-w-0">
                <div
                  className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 border mt-0.5 ${
                    ach.unlocked
                      ? 'bg-zinc-950 text-[#b3893b] border-zinc-700'
                      : 'bg-zinc-950 text-zinc-600 border-zinc-800'
                  }`}
                >
                  <Award className="w-5 h-5" />
                </div>

                <div className="min-w-0">
                  <div className="flex items-center gap-2 text-[11px] text-zinc-400 mb-0.5">
                    <span>{ach.category}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono text-amber-400 font-semibold tabular-nums">
                      +${ach.rewardCash.toLocaleString()}
                    </span>
                  </div>
                  <h3 className="text-sm font-bold text-zinc-100 truncate">{ach.title}</h3>
                  <p className="text-xs text-zinc-400 mt-0.5 leading-relaxed">{ach.description}</p>
                </div>
              </div>

              <div className="shrink-0">
                {ach.unlocked ? (
                  <span className="inline-flex items-center gap-1 text-[11px] font-mono text-amber-400 font-bold whitespace-nowrap">
                    <CheckCircle2 className="w-3.5 h-3.5" /> {t(lang, 'common.unlocked')}
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 text-[11px] font-mono text-zinc-500 font-semibold whitespace-nowrap">
                    <Lock className="w-3.5 h-3.5" /> {t(lang, 'common.locked')}
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
