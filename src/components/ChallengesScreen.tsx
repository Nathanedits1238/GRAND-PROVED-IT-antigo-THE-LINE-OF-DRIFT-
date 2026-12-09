import React from 'react';
import { ArrowLeft, Star } from 'lucide-react';
import { ChallengeModel, GameLanguage } from '../types/game';
import { normalizeLanguage, t } from '../i18n/translations';

interface ChallengesScreenProps {
  challenges: ChallengeModel[];
  language?: GameLanguage;
  onBack: () => void;
  onStartChallenge: (challenge: ChallengeModel) => void;
}

export const ChallengesScreen: React.FC<ChallengesScreenProps> = ({
  challenges,
  language,
  onBack,
  onStartChallenge
}) => {
  const lang = normalizeLanguage(language);

  return (
    <div className="w-full h-full min-h-screen bg-zinc-950 text-zinc-100 flex flex-col p-4 sm:p-6 overflow-y-auto">
      <header className="max-w-2xl mx-auto w-full flex items-center gap-3 pb-4 border-b border-zinc-800">
        <button
          onClick={onBack}
          className="p-2 rounded-lg bg-zinc-900 border border-zinc-800 hover:border-amber-500/70 text-zinc-200 hover:text-amber-400 transition"
          aria-label={t(lang, 'common.back')}
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <div>
          <h1 className="font-display text-2xl font-bold uppercase tracking-wide text-zinc-50">
            {t(lang, 'challenges.title')}
          </h1>
          <p className="text-xs text-zinc-400">{t(lang, 'challenges.subtitle')}</p>
        </div>
      </header>

      <div className="max-w-2xl mx-auto w-full flex flex-col gap-4 my-6">
        {challenges.map((ch) => (
          <div
            key={ch.id}
            className="p-5 rounded-xl bg-zinc-900 border border-zinc-800 hover:border-zinc-600 transition flex flex-col gap-3"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-zinc-950 border border-zinc-800 flex items-center justify-center text-amber-400">
                  <Star className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-zinc-100">{ch.title}</h3>
                  <span className="text-[11px] font-mono text-zinc-400 uppercase tabular-nums">
                    {ch.targetValue}{' '}
                    {ch.targetType === 'speed'
                      ? t(lang, 'hud.speedUnit')
                      : ch.targetType === 'escape'
                      ? t(lang, 'title.escapes')
                      : 'pts'}
                  </span>
                </div>
              </div>

              <span className="text-xs font-mono font-bold text-amber-400 tabular-nums">
                +${ch.reward.toLocaleString()}
              </span>
            </div>

            <p className="text-xs text-zinc-400 leading-relaxed">
              {ch.description}
            </p>

            <div className="pt-2 flex justify-end border-t border-zinc-800/80">
              <button
                onClick={() => onStartChallenge(ch)}
                className="bg-[#b3893b] hover:bg-[#c29747] text-zinc-950 font-bold text-xs px-4 py-2 rounded-lg transition"
              >
                {t(lang, 'challenges.start')}
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
