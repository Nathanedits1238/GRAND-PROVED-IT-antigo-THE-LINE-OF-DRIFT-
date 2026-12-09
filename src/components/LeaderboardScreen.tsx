import React, { useEffect, useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import { GameLanguage, LeaderboardEntry } from '../types/game';
import { INITIAL_LEADERBOARD } from '../data/gameData';
import { normalizeLanguage, t } from '../i18n/translations';

interface LeaderboardScreenProps {
  language?: GameLanguage;
  onBack: () => void;
}

export const LeaderboardScreen: React.FC<LeaderboardScreenProps> = ({ language, onBack }) => {
  const lang = normalizeLanguage(language);
  const [board, setBoard] = useState<LeaderboardEntry[]>(INITIAL_LEADERBOARD);

  useEffect(() => {
    fetch('/api/leaderboard')
      .then((res) => res.json())
      .then((data) => {
        if (Array.isArray(data) && data.length > 0) {
          setBoard(data);
        }
      })
      .catch(() => {});
  }, []);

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
            {t(lang, 'leaderboard.title')}
          </h1>
          <p className="text-xs text-zinc-400">{t(lang, 'leaderboard.subtitle')}</p>
        </div>
      </header>

      <div className="max-w-2xl mx-auto w-full my-6 flex flex-col gap-2.5">
        {board.length === 0 ? (
          <p className="text-xs text-zinc-500 text-center py-8">{t(lang, 'leaderboard.empty')}</p>
        ) : (
          board.map((entry) => {
            const isTop3 = entry.rank <= 3;
            const rankColor =
              entry.rank === 1
                ? 'text-amber-400 border-amber-500/60 bg-zinc-950'
                : entry.rank === 2
                ? 'text-zinc-200 border-zinc-500/60 bg-zinc-950'
                : entry.rank === 3
                ? 'text-amber-600 border-amber-700/60 bg-zinc-950'
                : 'text-zinc-500 border-zinc-800 bg-zinc-950';

            return (
              <div
                key={entry.rank}
                className={`flex items-center justify-between p-4 rounded-xl border transition ${
                  isTop3 ? 'bg-zinc-900 border-zinc-700' : 'bg-zinc-950 border-zinc-800/80'
                }`}
              >
                <div className="flex items-center gap-4">
                  <div
                    className={`w-9 h-9 rounded-lg border flex items-center justify-center font-mono font-bold text-sm shrink-0 tabular-nums ${rankColor}`}
                  >
                    #{entry.rank}
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-zinc-100">{entry.pilotName}</h3>
                    <span className="text-[11px] text-zinc-400 font-medium">
                      {entry.car} · {entry.track}
                    </span>
                  </div>
                </div>

                <div className="text-right">
                  <span className="text-xs font-mono font-bold text-amber-400 block tabular-nums">
                    {entry.scoreOrTime}
                  </span>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
